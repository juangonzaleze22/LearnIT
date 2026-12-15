import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ActivityFormat, LessonStatus } from '@prisma/client';
import type { CefrLevel, LessonActivity, Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { StreakService } from '../progress/streak.service';
import type { CheckAnswerDto } from './dto/check-answer.dto';
import type { CompleteLessonDto, LessonAnswerDto } from './dto/complete-lesson.dto';
import {
  readActivityContent,
  readCorrectOptionId,
  readExerciseContent,
  readMatchPairsContent,
  readWordBankOrder,
} from './lesson-content';
import { lessonSelectionSeed, selectLessonActivities } from './lesson-selection';

const PASSING_SCORE = 80;

export function nextLessonsToUnlock(
  orderedLessons: Array<{ id: string }>,
  statusByLesson: Map<string, LessonStatus>,
): string[] {
  const lessonIds: string[] = [];

  orderedLessons.forEach((lesson, index) => {
    if (statusByLesson.get(lesson.id) !== LessonStatus.COMPLETED) {
      return;
    }

    const nextLesson = orderedLessons[index + 1];

    if (
      nextLesson &&
      statusByLesson.get(nextLesson.id) === LessonStatus.LOCKED
    ) {
      lessonIds.push(nextLesson.id);
    }
  });

  return lessonIds;
}

@Injectable()
export class CurriculumService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streak: StreakService,
  ) {}

  async getSummary(userId: string) {
    const path = await this.ensurePath(userId);
    const completedLessons = path.orderedLessons.filter(
      (lesson) => path.progressByLesson.get(lesson.id)?.status === LessonStatus.COMPLETED,
    ).length;
    const [dueReviews, streak] = await Promise.all([
      this.prisma.reviewCard.count({
        where: {
          userId,
          dueAt: { lte: new Date() },
        },
      }),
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
    const path = await this.ensurePath(userId);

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
    const path = await this.ensurePath(userId);
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        activities: { orderBy: { position: 'asc' } },
        unit: { include: { section: true } },
      },
    });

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
      progress = await this.prisma.userLessonProgress.update({
        where: { userId_lessonId: { userId, lessonId } },
        data: {
          status: LessonStatus.IN_PROGRESS,
          startedAt: progress.startedAt ?? new Date(),
        },
      });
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
    const path = await this.ensurePath(userId);
    const progress = path.progressByLesson.get(lessonId);

    if (!progress || progress.status === LessonStatus.LOCKED) {
      throw new ForbiddenException('Esta lección todavía está bloqueada.');
    }

    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { activities: { orderBy: { position: 'asc' } } },
    });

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

    if (!this.isScorableFormat(activity.format)) {
      throw new BadRequestException('Esta actividad no se corrige aquí.');
    }

    if (activity.format === ActivityFormat.WORD_BANK) {
      if (!dto.words?.length) {
        throw new BadRequestException('Falta el orden de las palabras.');
      }
    } else if (activity.format === ActivityFormat.MATCH_PAIRS) {
      if (!dto.matches?.length) {
        throw new BadRequestException('Faltan las parejas seleccionadas.');
      }
    } else if (!dto.optionId) {
      throw new BadRequestException('Falta la opción seleccionada.');
    }

    const grade = this.gradeActivity(activity, dto);

    return {
      isCorrect: grade.isCorrect,
      explanation: grade.isCorrect ? activity.explanation : null,
    };
  }

  async completeLesson(userId: string, lessonId: string, dto: CompleteLessonDto) {
    const path = await this.ensurePath(userId);
    const progress = path.progressByLesson.get(lessonId);
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        activities: { orderBy: { position: 'asc' } },
        unit: { include: { section: true } },
      },
    });

    if (!lesson) {
      throw new NotFoundException('Lección no encontrada.');
    }

    if (!progress || progress.status === LessonStatus.LOCKED) {
      throw new ForbiddenException('Esta lección todavía está bloqueada.');
    }

    const selectedActivities = selectLessonActivities(
      lesson.activities,
      lessonSelectionSeed(userId, lesson.id, progress.attempts),
    );
    const scorableActivities = selectedActivities.filter((activity) =>
      this.isScorableFormat(activity.format),
    );
    const finalAnswers = this.indexAnswers(dto.answers, scorableActivities, 'answers');
    const firstAnswers = this.indexAnswers(
      dto.firstAnswers ?? dto.answers,
      scorableActivities,
      'firstAnswers',
    );
    const graded = scorableActivities.map((activity) => ({
      activity,
      finalGrade: this.gradeActivity(activity, finalAnswers.get(activity.id)),
      firstGrade: this.gradeActivity(activity, firstAnswers.get(activity.id)),
    }));
    const feedback = graded.map(({ activity, finalGrade, firstGrade }) => ({
      activityId: activity.id,
      isCorrect: finalGrade.isCorrect,
      firstIsCorrect: firstGrade.isCorrect,
      selectedOptionId: finalGrade.selectedOptionId,
      correctOptionId: finalGrade.correctOptionId,
      selectedWords: finalGrade.selectedWords,
      correctWords: finalGrade.correctWords,
      selectedMatches: finalGrade.selectedMatches,
      correctMatches: finalGrade.correctMatches,
      firstSelectedOptionId: firstGrade.selectedOptionId,
      firstSelectedWords: firstGrade.selectedWords,
      firstSelectedMatches: firstGrade.selectedMatches,
      explanation: activity.explanation,
    }));
    const correctCount = graded.filter(({ firstGrade }) => firstGrade.isCorrect).length;
    const totalCount = graded.length;
    const score = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
    const passed = score >= PASSING_SCORE;
    const attempts = progress.attempts + 1;
    const bestScore = Math.max(progress.bestScore ?? 0, score);
    const now = new Date();
    const nextLesson = this.findNextLesson(path.orderedLessons, lessonId);
    const incorrectActivities = graded
      .filter(({ firstGrade }) => !firstGrade.isCorrect)
      .map(({ activity }) => activity)
      .filter(
        (activity) =>
          this.isChoiceFormat(activity.format) ||
          activity.format === ActivityFormat.MATCH_PAIRS,
      );

    await this.prisma.$transaction(async (transaction) => {
      await transaction.userLessonProgress.update({
        where: { userId_lessonId: { userId, lessonId } },
        data: {
          status: passed ? LessonStatus.COMPLETED : LessonStatus.IN_PROGRESS,
          attempts,
          lastScore: score,
          bestScore,
          startedAt: progress.startedAt ?? now,
          completedAt: passed ? now : null,
        },
      });

      if (passed && nextLesson) {
        await transaction.userLessonProgress.updateMany({
          where: {
            userId,
            lessonId: nextLesson.id,
            status: LessonStatus.LOCKED,
          },
          data: { status: LessonStatus.UNLOCKED },
        });
      }

      for (const activity of incorrectActivities) {
        await this.createReviewCard(transaction, userId, activity, now);
      }
    });

    await this.streak.recordActivity(userId);

    return {
      lessonId,
      score,
      bestScore,
      passed,
      correctCount,
      totalCount,
      attempts,
      feedback,
      nextLesson: passed && nextLesson
        ? {
            id: nextLesson.id,
            title: nextLesson.title,
            cefrLevel: nextLesson.cefrLevel,
          }
        : null,
    };
  }

  private indexAnswers(
    answers: LessonAnswerDto[],
    activities: LessonActivity[],
    label: string,
  ) {
    const validIds = new Set(activities.map((activity) => activity.id));
    const byActivity = new Map<string, LessonAnswerDto>();

    for (const answer of answers) {
      if (!validIds.has(answer.activityId)) {
        throw new BadRequestException(
          'Hay una respuesta para una actividad que no pertenece a esta lección.',
        );
      }

      if (byActivity.has(answer.activityId)) {
        throw new BadRequestException('No puedes enviar dos respuestas para la misma actividad.');
      }

      if (!answer.optionId && !answer.words && !answer.matches?.length) {
        throw new BadRequestException(`La respuesta de ${label} está incompleta.`);
      }

      byActivity.set(answer.activityId, answer);
    }

    return byActivity;
  }

  private gradeActivity(
    activity: LessonActivity,
    answer: Pick<LessonAnswerDto, 'optionId' | 'words' | 'matches'> | undefined,
  ) {
    if (activity.format === ActivityFormat.WORD_BANK) {
      const correctWords = readWordBankOrder(activity.correctAnswer);
      const selectedWords = answer?.words ?? [];

      return {
        isCorrect:
          selectedWords.length === correctWords.length &&
          selectedWords.every((word, index) => word === correctWords[index]),
        selectedOptionId: null,
        correctOptionId: null,
        selectedWords,
        correctWords,
        selectedMatches: null,
        correctMatches: null,
      };
    }

    if (activity.format === ActivityFormat.MATCH_PAIRS) {
      const { pairs } = readMatchPairsContent(activity.content);
      const selectedMatches = answer?.matches ?? [];
      const correctMatches = pairs.map((pair) => ({
        leftId: pair.id,
        rightId: pair.id,
      }));
      const isCorrect =
        selectedMatches.length === correctMatches.length &&
        correctMatches.every((expected) =>
          selectedMatches.some(
            (match) =>
              match.leftId === expected.leftId && match.rightId === expected.rightId,
          ),
        );

      return {
        isCorrect,
        selectedOptionId: null,
        correctOptionId: null,
        selectedWords: null,
        correctWords: null,
        selectedMatches,
        correctMatches,
      };
    }

    const correctOptionId = readCorrectOptionId(activity.correctAnswer);
    const selectedOptionId = answer?.optionId ?? '';

    return {
      isCorrect: selectedOptionId === correctOptionId,
      selectedOptionId,
      correctOptionId,
      selectedWords: null,
      correctWords: null,
      selectedMatches: null,
      correctMatches: null,
    };
  }

  private isScorableFormat(format: ActivityFormat) {
    return (
      format === ActivityFormat.MULTIPLE_CHOICE ||
      format === ActivityFormat.LISTEN_SELECT ||
      format === ActivityFormat.IMAGE_SELECT ||
      format === ActivityFormat.WORD_BANK ||
      format === ActivityFormat.MATCH_PAIRS
    );
  }

  private isChoiceFormat(format: ActivityFormat) {
    return (
      format === ActivityFormat.MULTIPLE_CHOICE ||
      format === ActivityFormat.LISTEN_SELECT ||
      format === ActivityFormat.IMAGE_SELECT
    );
  }

  private async createReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    activity: LessonActivity,
    now: Date,
  ) {
    if (activity.format === ActivityFormat.MATCH_PAIRS) {
      const { pairs } = readMatchPairsContent(activity.content);
      const target = pairs[0];

      if (!target) {
        return;
      }

      const content = {
        prompt: 'Elige el significado correcto.',
        question: `What does "${target.left}" mean?`,
        options: pairs.map((pair, index) => ({
          id: String.fromCharCode(97 + index),
          text: pair.right,
        })),
        correctOptionId: 'a',
        explanation: `${target.left} significa ${target.right}.`,
      } satisfies Prisma.InputJsonValue;

      await transaction.reviewCard.upsert({
        where: {
          userId_errorKey: {
            userId,
            errorKey: activity.id,
          },
        },
        update: {
          content,
          skillKey: activity.type,
          sourceActivityId: activity.id,
          dueAt: now,
          intervalDays: 0,
          repetitions: 0,
          easeFactor: 2.5,
          lapses: { increment: 1 },
        },
        create: {
          userId,
          sourceActivityId: activity.id,
          skillKey: activity.type,
          errorKey: activity.id,
          content,
          dueAt: now,
        },
      });

      return;
    }

    const content = JSON.parse(
      JSON.stringify({
        ...readActivityContent(activity.content),
        correctOptionId: readCorrectOptionId(activity.correctAnswer),
        explanation: activity.explanation,
      }),
    ) as Prisma.InputJsonValue;

    await transaction.reviewCard.upsert({
      where: {
        userId_errorKey: {
          userId,
          errorKey: activity.id,
        },
      },
      update: {
        content,
        skillKey: activity.type,
        sourceActivityId: activity.id,
        dueAt: now,
        intervalDays: 0,
        repetitions: 0,
        easeFactor: 2.5,
        lapses: { increment: 1 },
      },
      create: {
        userId,
        sourceActivityId: activity.id,
        skillKey: activity.type,
        errorKey: activity.id,
        content,
        dueAt: now,
      },
    });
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

  private async ensurePath(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { estimatedCefr: true },
    });
    const sections = await this.prisma.curriculumSection.findMany({
      orderBy: { position: 'asc' },
      include: {
        units: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
              include: { _count: { select: { activities: true } } },
            },
          },
        },
      },
    });
    const estimatedCefr = user?.estimatedCefr ?? null;
    const orderedLessons = sections.flatMap((section) =>
      section.units.flatMap((unit) =>
        unit.lessons.map((lesson) => ({
          id: lesson.id,
          slug: lesson.slug,
          title: lesson.title,
          description: lesson.description,
          position: lesson.position,
          estimatedMinutes: lesson.estimatedMinutes,
          cefrLevel: section.cefrLevel,
          sectionTitle: section.title,
        })),
      ),
    );
    const firstLevel = sections[0]?.cefrLevel ?? null;
    const startLevel =
      estimatedCefr && sections.some((section) => section.cefrLevel === estimatedCefr)
        ? estimatedCefr
        : firstLevel;
    const startLessons = sections
      .filter((section) => section.cefrLevel === startLevel)
      .map((section) => section.units[0]?.lessons[0])
      .filter((lesson): lesson is NonNullable<typeof lesson> => Boolean(lesson));
    const candidateIds = new Set(startLessons.map((lesson) => lesson.id));

    if (orderedLessons.length > 0) {
      await this.prisma.userLessonProgress.createMany({
        data: orderedLessons.map((lesson) => ({
          userId,
          lessonId: lesson.id,
          status: candidateIds.has(lesson.id) ? LessonStatus.UNLOCKED : LessonStatus.LOCKED,
        })),
        skipDuplicates: true,
      });

      if (candidateIds.size > 0) {
        await this.prisma.userLessonProgress.updateMany({
          where: {
            userId,
            lessonId: { in: [...candidateIds] },
            status: LessonStatus.LOCKED,
          },
          data: { status: LessonStatus.UNLOCKED },
        });
      }
    }

    let progress = await this.prisma.userLessonProgress.findMany({
      where: { userId, lessonId: { in: orderedLessons.map((lesson) => lesson.id) } },
    });
    let progressByLesson = new Map(progress.map((item) => [item.lessonId, item]));

    const lessonsToUnlock = new Set(
      nextLessonsToUnlock(
        orderedLessons,
        new Map(
          progress.map((item) => [item.lessonId, item.status] as const),
        ),
      ),
    );

    if (lessonsToUnlock.size > 0) {
      await this.prisma.userLessonProgress.updateMany({
        where: {
          userId,
          lessonId: { in: [...lessonsToUnlock] },
          status: LessonStatus.LOCKED,
        },
        data: { status: LessonStatus.UNLOCKED },
      });

      progress = await this.prisma.userLessonProgress.findMany({
        where: { userId, lessonId: { in: orderedLessons.map((lesson) => lesson.id) } },
      });
      progressByLesson = new Map(progress.map((item) => [item.lessonId, item]));
    }

    return {
      estimatedCefr,
      sections,
      orderedLessons,
      progressByLesson,
    };
  }
}
