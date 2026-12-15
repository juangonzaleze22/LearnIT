import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityFormat, LessonStatus } from '@prisma/client';
import type { CefrLevel } from '@prisma/client';

import { StreakService } from '../progress/streak.service';
import type { CheckAnswerDto } from './dto/check-answer.dto';
import type { CompleteLessonDto } from './dto/complete-lesson.dto';
import {
  evaluateLessonSubmission,
  gradeActivity,
  isScorableFormat,
  nextLessonsToUnlock,
} from './curriculum.grading';
import { CurriculumPersistence } from './curriculum.persistence';
import { readExerciseContent } from './lesson-content';
import { lessonSelectionSeed, selectLessonActivities } from './lesson-selection';

export { nextLessonsToUnlock };

@Injectable()
export class CurriculumService {
  constructor(
    private readonly persistence: CurriculumPersistence,
    private readonly streak: StreakService,
  ) {}

  async getSummary(userId: string) {
    const path = await this.persistence.ensurePath(userId);
    const completedLessons = path.orderedLessons.filter(
      (lesson) => path.progressByLesson.get(lesson.id)?.status === LessonStatus.COMPLETED,
    ).length;
    const [dueReviews, streak] = await Promise.all([
      this.persistence.countDueReviews(userId),
      this.streak.getSummary(userId),
    ]);
    const currentLesson =
      path.orderedLessons.find((lesson) => {
        const status = path.progressByLesson.get(lesson.id)?.status;
        return status === LessonStatus.IN_PROGRESS;
      }) ??
      path.orderedLessons.find((lesson) => {
        const status = path.progressByLesson.get(lesson.id)?.status;
        return status === LessonStatus.UNLOCKED;
      }) ??
      null;

    return {
      estimatedCefr: path.estimatedCefr,
      totalLessons: path.orderedLessons.length,
      completedLessons,
      dueReviews,
      streak,
      currentLesson: currentLesson
        ? {
            id: currentLesson.id,
            slug: currentLesson.slug,
            title: currentLesson.title,
            cefrLevel: currentLesson.cefrLevel,
            sectionTitle: currentLesson.sectionTitle,
          }
        : null,
    };
  }

  async getPath(userId: string) {
    const path = await this.persistence.ensurePath(userId);

    return {
      estimatedCefr: path.estimatedCefr,
      sections: path.sections.map((section) => {
        const lessons = section.units.flatMap((unit) =>
          unit.lessons.map((lesson) => {
            const progress = path.progressByLesson.get(lesson.id);

            return {
              id: lesson.id,
              slug: lesson.slug,
              title: lesson.title,
              description: lesson.description,
              position: lesson.position,
              estimatedMinutes: lesson.estimatedMinutes,
              activityCount: lesson._count.activities,
              status: progress?.status ?? LessonStatus.LOCKED,
              bestScore: progress?.bestScore ?? null,
            };
          }),
        );
        const completedLessons = lessons.filter(
          (lesson) => lesson.status === LessonStatus.COMPLETED,
        ).length;

        return {
          id: section.id,
          slug: section.slug,
          title: section.title,
          subtitle: section.subtitle,
          description: section.description,
          cefrLevel: section.cefrLevel,
          position: section.position,
          completedLessons,
          totalLessons: lessons.length,
          units: section.units.map((unit) => ({
            id: unit.id,
            slug: unit.slug,
            title: unit.title,
            description: unit.description,
            category: unit.category,
            icon: unit.icon,
            position: unit.position,
            lessons: lessons.filter((lesson) =>
              unit.lessons.some((unitLesson) => unitLesson.id === lesson.id),
            ),
          })),
        };
      }),
    };
  }

  async getLesson(userId: string, lessonId: string) {
    const path = await this.persistence.ensurePath(userId);
    const lesson = await this.persistence.findLessonDetail(lessonId);

    if (!lesson) {
      throw new NotFoundException('Lección no encontrada.');
    }

    let progress = path.progressByLesson.get(lesson.id);

    if (!progress) {
      throw new ForbiddenException('Esta lección todavía está bloqueada.');
    }

    if (progress.status === LessonStatus.LOCKED) {
      throw new ForbiddenException('Completa la lección anterior para desbloquear esta.');
    }

    if (progress.status === LessonStatus.UNLOCKED) {
      progress = await this.persistence.markLessonInProgress(
        userId,
        lessonId,
        progress.startedAt,
      );
    }

    const selectedActivities = selectLessonActivities(
      lesson.activities,
      lessonSelectionSeed(userId, lesson.id, progress.attempts),
    );

    return {
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      description: lesson.description,
      estimatedMinutes: lesson.estimatedMinutes,
      status: progress.status,
      bestScore: progress.bestScore,
      section: {
        id: lesson.unit.section.id,
        title: lesson.unit.section.title,
        cefrLevel: lesson.unit.section.cefrLevel,
      },
      unit: {
        id: lesson.unit.id,
        title: lesson.unit.title,
      },
      activities: selectedActivities.map((activity, index) => ({
        id: activity.id,
        code: activity.code,
        type: activity.type,
        format: activity.format,
        position: index + 1,
        content: readExerciseContent(activity.format, activity.content),
      })),
    };
  }

  async checkAnswer(userId: string, lessonId: string, dto: CheckAnswerDto) {
    const path = await this.persistence.ensurePath(userId);
    const progress = path.progressByLesson.get(lessonId);

    if (!progress || progress.status === LessonStatus.LOCKED) {
      throw new ForbiddenException('Esta lección todavía está bloqueada.');
    }

    const lesson = await this.persistence.findLessonWithActivities(lessonId);

    if (!lesson) {
      throw new NotFoundException('Lección no encontrada.');
    }

    const selectedActivities = selectLessonActivities(
      lesson.activities,
      lessonSelectionSeed(userId, lesson.id, progress.attempts),
    );
    const activity = selectedActivities.find((item) => item.id === dto.activityId);

    if (!activity) {
      throw new NotFoundException('Actividad no encontrada.');
    }

    this.assertAnswerPayload(activity, dto);
    const grade = gradeActivity(activity, dto);

    return {
      isCorrect: grade.isCorrect,
      explanation: grade.isCorrect ? activity.explanation : null,
    };
  }

  async completeLesson(userId: string, lessonId: string, dto: CompleteLessonDto) {
    const path = await this.persistence.ensurePath(userId);
    const progress = path.progressByLesson.get(lessonId);
    const lesson = await this.persistence.findLessonDetail(lessonId);

    if (!lesson) {
      throw new NotFoundException('Lección no encontrada.');
    }

    if (!progress || progress.status === LessonStatus.LOCKED) {
      throw new ForbiddenException('Esta lección todavía está bloqueada.');
    }

    const selectedActivities = selectLessonActivities(
      lesson.activities,
      lessonSelectionSeed(userId, lessonId, progress.attempts),
    );
    const scorableActivities = selectedActivities.filter((activity) =>
      isScorableFormat(activity.format),
    );
    const evaluation = evaluateLessonSubmission(scorableActivities, dto);
    const attempts = progress.attempts + 1;
    const bestScore = Math.max(progress.bestScore ?? 0, evaluation.score);
    const now = new Date();
    const nextLesson = this.findNextLesson(path.orderedLessons, lessonId);

    await this.persistence.saveLessonCompletion({
      userId,
      lessonId,
      passed: evaluation.passed,
      score: evaluation.score,
      attempts,
      bestScore,
      startedAt: progress.startedAt,
      now,
      nextLessonId: nextLesson?.id ?? null,
      incorrectActivities: evaluation.incorrectActivities,
    });

    await this.streak.recordActivity(userId);

    return {
      lessonId,
      score: evaluation.score,
      bestScore,
      passed: evaluation.passed,
      correctCount: evaluation.correctCount,
      totalCount: evaluation.totalCount,
      attempts,
      feedback: evaluation.feedback,
      nextLesson:
        evaluation.passed && nextLesson
          ? {
              id: nextLesson.id,
              title: nextLesson.title,
              cefrLevel: nextLesson.cefrLevel,
            }
          : null,
    };
  }

  private assertAnswerPayload(
    activity: { format: ActivityFormat },
    dto: CheckAnswerDto,
  ): void {
    if (!isScorableFormat(activity.format)) {
      throw new BadRequestException('Esta actividad no se corrige aquí.');
    }

    if (activity.format === ActivityFormat.WORD_BANK) {
      if (!dto.words?.length) {
        throw new BadRequestException('Falta el orden de las palabras.');
      }
      return;
    }

    if (activity.format === ActivityFormat.MATCH_PAIRS) {
      if (!dto.matches?.length) {
        throw new BadRequestException('Faltan las parejas seleccionadas.');
      }
      return;
    }

    if (!dto.optionId) {
      throw new BadRequestException('Falta la opción seleccionada.');
    }
  }

  private findNextLesson(
    lessons: Array<{
      id: string;
      title: string;
      cefrLevel: CefrLevel;
      slug: string;
      sectionTitle: string;
    }>,
    lessonId: string,
  ) {
    const index = lessons.findIndex((lesson) => lesson.id === lessonId);
    return index >= 0 ? (lessons[index + 1] ?? null) : null;
  }
}
