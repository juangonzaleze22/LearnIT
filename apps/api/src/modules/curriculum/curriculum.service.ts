import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LessonStatus } from '@prisma/client';
import type { CefrLevel, LessonActivity, Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { CompleteLessonDto } from './dto/complete-lesson.dto';
import { readActivityContent, readCorrectOptionId } from './lesson-content';

const PASSING_SCORE = 80;

@Injectable()
export class CurriculumService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string) {
    const path = await this.ensurePath(userId);
    const completedLessons = path.orderedLessons.filter(
      (lesson) => path.progressByLesson.get(lesson.id)?.status === LessonStatus.COMPLETED,
    ).length;
    const dueReviews = await this.prisma.reviewCard.count({
      where: {
        userId,
        dueAt: { lte: new Date() },
      },
    });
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
      activities: lesson.activities.map((activity) => ({
        id: activity.id,
        code: activity.code,
        type: activity.type,
        position: activity.position,
        content: readActivityContent(activity.content),
      })),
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

    const answerIds = dto.answers.map((answer) => answer.activityId);

    if (new Set(answerIds).size !== answerIds.length) {
      throw new BadRequestException('No puedes enviar dos respuestas para la misma actividad.');
    }

    const answerByActivity = new Map(
      dto.answers.map((answer) => [answer.activityId, answer.optionId]),
    );
    const feedback = lesson.activities.map((activity) => {
      const correctOptionId = readCorrectOptionId(activity.correctAnswer);
      const selectedOptionId = answerByActivity.get(activity.id) ?? '';

      return {
        activityId: activity.id,
        isCorrect: selectedOptionId === correctOptionId,
        selectedOptionId,
        correctOptionId,
        explanation: activity.explanation,
      };
    });
    const correctCount = feedback.filter((item) => item.isCorrect).length;
    const totalCount = feedback.length;
    const score = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
    const passed = score >= PASSING_SCORE;
    const attempts = progress.attempts + 1;
    const bestScore = Math.max(progress.bestScore ?? 0, score);
    const now = new Date();
    const nextLesson = this.findNextLesson(path.orderedLessons, lessonId);
    const incorrectActivities = lesson.activities.filter(
      (activity) => !feedback.find((item) => item.activityId === activity.id)?.isCorrect,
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

  private async createReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    activity: LessonActivity,
    now: Date,
  ) {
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
    const firstLesson = orderedLessons[0];
    const levelStartLessons = sections
      .filter((section) => section.cefrLevel === estimatedCefr)
      .map((section) => section.units[0]?.lessons[0])
      .filter((lesson): lesson is NonNullable<typeof lesson> => Boolean(lesson));
    const candidateIds = new Set(
      [firstLesson?.id, ...levelStartLessons.map((lesson) => lesson.id)].filter(
        (id): id is string => Boolean(id),
      ),
    );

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

    const progress = await this.prisma.userLessonProgress.findMany({
      where: { userId, lessonId: { in: orderedLessons.map((lesson) => lesson.id) } },
    });
    const progressByLesson = new Map(progress.map((item) => [item.lessonId, item]));

    return {
      estimatedCefr,
      sections,
      orderedLessons,
      progressByLesson,
    };
  }
}
