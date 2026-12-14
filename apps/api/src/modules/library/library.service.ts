import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityFormat, LibraryProgressStatus } from '@prisma/client';
import type { LibraryQuestion, LibraryTopic, Prisma } from '@prisma/client';

import {
  buildChoiceReviewContent,
  buildWordBankReviewContent,
  gradeExercise,
  indexAnswers,
  isChoiceFormat,
  isScorableFormat,
} from '../../common/exercise-grading';
import { PrismaService } from '../../prisma/prisma.service';
import { readExerciseContent, readMatchPairsContent } from '../curriculum/lesson-content';
import { StreakService } from '../progress/streak.service';
import type { CheckLibraryAnswerDto, CompleteLibraryDto } from './dto/library.dto';
import { readLibraryContent } from './library-content';

const PASSING_SCORE = 80;

@Injectable()
export class LibraryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streak: StreakService,
  ) {}

  async listTopics(userId: string) {
    const [topics, progress, favorites] = await Promise.all([
      this.prisma.libraryTopic.findMany({
        orderBy: [{ cefrLevel: 'asc' }, { position: 'asc' }],
        include: { _count: { select: { questions: true } } },
      }),
      this.prisma.libraryProgress.findMany({ where: { userId } }),
      this.prisma.libraryFavorite.findMany({
        where: { userId },
        select: { topicId: true },
      }),
    ]);
    const progressByTopic = new Map(progress.map((item) => [item.topicId, item]));
    const favoriteTopicIds = new Set(favorites.map((item) => item.topicId));
    const categories: string[] = [];

    topics.forEach((topic) => {
      if (!categories.includes(topic.category)) {
        categories.push(topic.category);
      }
    });

    const completedTopics = progress.filter(
      (item) => item.status === LibraryProgressStatus.COMPLETED,
    ).length;

    return {
      summary: {
        totalTopics: topics.length,
        completedTopics,
        startedTopics: progress.length,
        favoriteTopics: favorites.length,
      },
      categories,
      topics: topics.map((topic) => {
        const item = progressByTopic.get(topic.id);

        return {
          id: topic.id,
          slug: topic.slug,
          title: topic.title,
          summary: topic.summary,
          cefrLevel: topic.cefrLevel,
          category: topic.category,
          icon: topic.icon,
          estimatedMinutes: topic.estimatedMinutes,
          questionCount: topic._count.questions,
          status: item?.status ?? null,
          bestScore: item?.bestScore ?? null,
          favorite: favoriteTopicIds.has(topic.id),
        };
      }),
    };
  }

  async getTopic(userId: string, slug: string) {
    const topic = await this.prisma.libraryTopic.findUnique({
      where: { slug },
      include: { questions: { orderBy: { position: 'asc' } } },
    });

    if (!topic) {
      throw new NotFoundException('Tema no encontrado.');
    }

    const [progress, favorite] = await Promise.all([
      this.prisma.libraryProgress.upsert({
        where: { userId_topicId: { userId, topicId: topic.id } },
        update: {},
        create: {
          userId,
          topicId: topic.id,
          status: LibraryProgressStatus.IN_PROGRESS,
          startedAt: new Date(),
        },
      }),
      this.prisma.libraryFavorite.findUnique({
        where: { userId_topicId: { userId, topicId: topic.id } },
      }),
    ]);

    return {
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      summary: topic.summary,
      description: topic.description,
      cefrLevel: topic.cefrLevel,
      category: topic.category,
      icon: topic.icon,
      estimatedMinutes: topic.estimatedMinutes,
      favorite: Boolean(favorite),
      content: readLibraryContent(topic.content),
      questions: topic.questions.map((question) => ({
        id: question.id,
        code: question.code,
        type: question.type,
        format: question.format,
        position: question.position,
        content: readExerciseContent(question.format, question.content),
      })),
      progress: {
        status: progress?.status ?? null,
        bestScore: progress?.bestScore ?? null,
        lastScore: progress?.lastScore ?? null,
        attempts: progress?.attempts ?? 0,
      },
    };
  }

  async toggleFavorite(userId: string, slug: string) {
    const topic = await this.prisma.libraryTopic.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!topic) {
      throw new NotFoundException('Tema no encontrado.');
    }

    const existing = await this.prisma.libraryFavorite.findUnique({
      where: { userId_topicId: { userId, topicId: topic.id } },
    });

    if (existing) {
      await this.prisma.libraryFavorite.delete({ where: { id: existing.id } });
      return { topicId: topic.id, favorite: false };
    }

    await this.prisma.libraryFavorite.create({
      data: { userId, topicId: topic.id },
    });

    return { topicId: topic.id, favorite: true };
  }

  async checkAnswer(userId: string, slug: string, dto: CheckLibraryAnswerDto) {
    const topic = await this.prisma.libraryTopic.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!topic) {
      throw new NotFoundException('Tema no encontrado.');
    }

    const question = await this.prisma.libraryQuestion.findFirst({
      where: { id: dto.questionId, topicId: topic.id },
    });

    if (!question) {
      throw new NotFoundException('Pregunta no encontrada.');
    }

    if (!isScorableFormat(question.format)) {
      throw new BadRequestException('Esta pregunta no se corrige aquí.');
    }

    const grade = gradeExercise(question, dto);

    return {
      isCorrect: grade.isCorrect,
      explanation: grade.isCorrect ? question.explanation : null,
    };
  }

  async completeTopic(userId: string, slug: string, dto: CompleteLibraryDto) {
    const topic = await this.prisma.libraryTopic.findUnique({
      where: { slug },
      include: { questions: { orderBy: { position: 'asc' } } },
    });

    if (!topic) {
      throw new NotFoundException('Tema no encontrado.');
    }

    const scorableQuestions = topic.questions.filter((question) =>
      isScorableFormat(question.format),
    );
    const finalAnswers = indexAnswers(dto.answers, scorableQuestions, 'answers');
    const firstAnswers = indexAnswers(
      dto.firstAnswers ?? dto.answers,
      scorableQuestions,
      'firstAnswers',
    );
    const graded = scorableQuestions.map((question) => ({
      question,
      finalGrade: gradeExercise(question, finalAnswers.get(question.id)),
      firstGrade: gradeExercise(question, firstAnswers.get(question.id)),
    }));
    const feedback = graded.map(({ question, finalGrade, firstGrade }) => ({
      questionId: question.id,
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
      explanation: question.explanation,
    }));
    const correctCount = graded.filter(({ firstGrade }) => firstGrade.isCorrect).length;
    const totalCount = graded.length;
    const score = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
    const passed = score >= PASSING_SCORE;
    const existing = await this.prisma.libraryProgress.findUnique({
      where: { userId_topicId: { userId, topicId: topic.id } },
    });
    const attempts = (existing?.attempts ?? 0) + 1;
    const bestScore = Math.max(existing?.bestScore ?? 0, score);
    const now = new Date();
    const status =
      passed || existing?.status === LibraryProgressStatus.COMPLETED
        ? LibraryProgressStatus.COMPLETED
        : LibraryProgressStatus.IN_PROGRESS;
    const completedAt = passed ? (existing?.completedAt ?? now) : (existing?.completedAt ?? null);
    const incorrect = graded.filter(({ firstGrade }) => !firstGrade.isCorrect);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.libraryProgress.upsert({
        where: { userId_topicId: { userId, topicId: topic.id } },
        update: {
          status,
          attempts,
          lastScore: score,
          bestScore,
          startedAt: existing?.startedAt ?? now,
          completedAt,
        },
        create: {
          userId,
          topicId: topic.id,
          status,
          attempts,
          lastScore: score,
          bestScore,
          startedAt: now,
          completedAt,
        },
      });

      for (const { question, firstGrade } of incorrect) {
        await this.createReviewCard(
          transaction,
          userId,
          question,
          firstGrade.selectedWords ?? [],
          now,
        );
      }
    });

    await this.streak.recordActivity(userId);

    const nextTopic = await this.findNextTopic(topic);

    return {
      topicId: topic.id,
      slug: topic.slug,
      score,
      bestScore,
      passed,
      correctCount,
      totalCount,
      attempts,
      feedback,
      nextTopic,
    };
  }

  private async findNextTopic(topic: LibraryTopic) {
    const ordered = await this.prisma.libraryTopic.findMany({
      orderBy: [{ cefrLevel: 'asc' }, { position: 'asc' }],
      select: { id: true, slug: true, title: true, cefrLevel: true },
    });
    const index = ordered.findIndex((item) => item.id === topic.id);

    return index >= 0 ? (ordered[index + 1] ?? null) : null;
  }

  private async createReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    question: LibraryQuestion,
    selectedWords: string[],
    now: Date,
  ) {
    if (question.format === ActivityFormat.WORD_BANK) {
      const content = buildWordBankReviewContent(question, selectedWords, question.explanation);

      if (!content) {
        return;
      }

      await this.upsertReviewCard(transaction, userId, question, content, now);
      return;
    }

    if (question.format === ActivityFormat.MATCH_PAIRS) {
      const { pairs } = readMatchPairsContent(question.content);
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

      await this.upsertReviewCard(transaction, userId, question, content, now);
      return;
    }

    if (!isChoiceFormat(question.format)) {
      return;
    }

    const content = buildChoiceReviewContent(question, question.explanation);
    await this.upsertReviewCard(transaction, userId, question, content, now);
  }

  private errorKey(question: LibraryQuestion) {
    return `library:${question.id}`;
  }

  private async upsertReviewCard(
    transaction: Prisma.TransactionClient,
    userId: string,
    question: LibraryQuestion,
    content: Prisma.InputJsonValue,
    now: Date,
  ) {
    const errorKey = this.errorKey(question);

    await transaction.reviewCard.upsert({
      where: { userId_errorKey: { userId, errorKey } },
      update: {
        content,
        skillKey: question.type,
        sourceLibraryQuestionId: question.id,
        dueAt: now,
        intervalDays: 0,
        repetitions: 0,
        easeFactor: 2.5,
        lapses: { increment: 1 },
      },
      create: {
        userId,
        sourceLibraryQuestionId: question.id,
        skillKey: question.type,
        errorKey,
        content,
        dueAt: now,
      },
    });
  }
}
