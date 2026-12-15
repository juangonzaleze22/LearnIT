import { Injectable } from '@nestjs/common';
import {
  ActivityFormat,
  LessonStatus,
  type CefrLevel,
  type LessonActivity,
  type Prisma,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { nextLessonsToUnlock } from './curriculum.grading';
import {
  readActivityContent,
  readCorrectOptionId,
  readMatchPairsContent,
} from './lesson-content';

export interface CurriculumPathData {
  estimatedCefr: CefrLevel | null;
  sections: Prisma.CurriculumSectionGetPayload<{
    include: {
      units: {
        include: {
          lessons: { include: { _count: { select: { activities: true } } } };
        };
      };
    };
  }>[];
  orderedLessons: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    position: number;
    estimatedMinutes: number;
    cefrLevel: CefrLevel;
    sectionTitle: string;
  }>;
  progressByLesson: Map<string, Prisma.UserLessonProgressGetPayload<object>>;
}

@Injectable()
export class CurriculumPersistence {
  constructor(private readonly prisma: PrismaService) {}

  async countDueReviews(userId: string): Promise<number> {
    return this.prisma.reviewCard.count({
      where: { userId, dueAt: { lte: new Date() } },
    });
  }

  findLessonWithActivities(lessonId: string) {
    return this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { activities: { orderBy: { position: 'asc' } } },
    });
  }

  findLessonDetail(lessonId: string) {
    return this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        activities: { orderBy: { position: 'asc' } },
        unit: { include: { section: true } },
      },
    });
  }

  markLessonInProgress(userId: string, lessonId: string, startedAt: Date | null) {
    return this.prisma.userLessonProgress.update({
      where: { userId_lessonId: { userId, lessonId } },
      data: {
        status: LessonStatus.IN_PROGRESS,
        startedAt: startedAt ?? new Date(),
      },
    });
  }

  async saveLessonCompletion(input: {
    userId: string;
    lessonId: string;
    passed: boolean;
    score: number;
    attempts: number;
    bestScore: number;
    startedAt: Date | null;
    now: Date;
    nextLessonId: string | null;
    incorrectActivities: LessonActivity[];
  }): Promise<void> {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.userLessonProgress.update({
        where: {
          userId_lessonId: { userId: input.userId, lessonId: input.lessonId },
        },
        data: {
          status: input.passed ? LessonStatus.COMPLETED : LessonStatus.IN_PROGRESS,
          attempts: input.attempts,
          lastScore: input.score,
          bestScore: input.bestScore,
          startedAt: input.startedAt ?? input.now,
          completedAt: input.passed ? input.now : null,
        },
      });

      if (input.passed && input.nextLessonId) {
        await transaction.userLessonProgress.updateMany({
          where: {
            userId: input.userId,
            lessonId: input.nextLessonId,
            status: LessonStatus.LOCKED,
          },
          data: { status: LessonStatus.UNLOCKED },
        });
      }

      for (const activity of input.incorrectActivities) {
        await this.createReviewCard(transaction, input.userId, activity, input.now);
      }
    });
  }

  async ensurePath(userId: string): Promise<CurriculumPathData> {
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
    await this.initializeProgress(userId, orderedLessons, candidateIds);
    const progressByLesson = await this.syncProgress(userId, orderedLessons);

    return {
      estimatedCefr,
      sections,
      orderedLessons,
      progressByLesson,
    };
  }

  private async initializeProgress(
    userId: string,
    orderedLessons: CurriculumPathData['orderedLessons'],
    candidateIds: Set<string>,
  ): Promise<void> {
    if (orderedLessons.length === 0) {
      return;
    }

    await this.prisma.userLessonProgress.createMany({
      data: orderedLessons.map((lesson) => ({
        userId,
        lessonId: lesson.id,
        status: candidateIds.has(lesson.id) ? LessonStatus.UNLOCKED : LessonStatus.LOCKED,
      })),
      skipDuplicates: true,
    });

    if (candidateIds.size === 0) {
      return;
    }

    await this.prisma.userLessonProgress.updateMany({
      where: {
        userId,
        lessonId: { in: [...candidateIds] },
        status: LessonStatus.LOCKED,
      },
      data: { status: LessonStatus.UNLOCKED },
    });
  }

  private async syncProgress(
    userId: string,
    orderedLessons: CurriculumPathData['orderedLessons'],
  ): Promise<CurriculumPathData['progressByLesson']> {
    const lessonIds = orderedLessons.map((lesson) => lesson.id);
    let progress = await this.prisma.userLessonProgress.findMany({
      where: { userId, lessonId: { in: lessonIds } },
    });
    const lessonsToUnlock = new Set(
      nextLessonsToUnlock(
        orderedLessons,
        new Map(progress.map((item) => [item.lessonId, item.status] as const)),
      ),
    );

    if (lessonsToUnlock.size === 0) {
      return new Map(progress.map((item) => [item.lessonId, item]));
    }

    await this.prisma.userLessonProgress.updateMany({
      where: {
        userId,
        lessonId: { in: [...lessonsToUnlock] },
        status: LessonStatus.LOCKED,
      },
      data: { status: LessonStatus.UNLOCKED },
    });
    progress = await this.prisma.userLessonProgress.findMany({
      where: { userId, lessonId: { in: lessonIds } },
    });
    return new Map(progress.map((item) => [item.lessonId, item]));
  }

  private async createReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    activity: LessonActivity,
    now: Date,
  ): Promise<void> {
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

      await this.upsertReviewCard(transaction, userId, activity, now, content);
      return;
    }

    const content = JSON.parse(
      JSON.stringify({
        ...readActivityContent(activity.content),
        correctOptionId: readCorrectOptionId(activity.correctAnswer),
        explanation: activity.explanation,
      }),
    ) as Prisma.InputJsonValue;

    await this.upsertReviewCard(transaction, userId, activity, now, content);
  }

  private async upsertReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    activity: LessonActivity,
    now: Date,
    content: Prisma.InputJsonValue,
  ): Promise<void> {
    await transaction.reviewCard.upsert({
      where: {
        userId_errorKey: { userId, errorKey: activity.id },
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
}
