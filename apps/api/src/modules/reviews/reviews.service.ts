import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, ReviewCard } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { readActivityContent } from '../curriculum/lesson-content';
import { StreakService } from '../progress/streak.service';
import type { AnswerReviewDto } from './dto/answer-review.dto';

interface ReviewContent {
  correctOptionId: string;
  explanation: string;
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streak: StreakService,
  ) {}

  async getSummary(userId: string) {
    const due = await this.prisma.reviewCard.count({
      where: { userId, dueAt: { lte: new Date() } },
    });

    return { due };
  }

  async getDue(userId: string) {
    const now = new Date();
    const cards = await this.prisma.reviewCard.findMany({
      where: { userId, dueAt: { lte: now } },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
      take: 20,
    });

    return {
      due: cards.length,
      cards: cards.map((card) => this.publicCard(card)),
    };
  }

  async answer(userId: string, cardId: string, dto: AnswerReviewDto) {
    const card = await this.prisma.reviewCard.findFirst({
      where: { id: cardId, userId },
    });

    if (!card) {
      throw new NotFoundException('Tarjeta de repaso no encontrada.');
    }

    const content = readActivityContent(card.content);
    const reviewContent = this.reviewContent(card);

    if (!content.options.some((option) => option.id === dto.optionId)) {
      throw new BadRequestException('La respuesta elegida no es válida.');
    }

    const isCorrect = reviewContent.correctOptionId === dto.optionId;
    const now = new Date();
    const schedule = this.nextSchedule(card, isCorrect, now);

    await this.prisma.reviewCard.update({
      where: { id: card.id },
      data: schedule,
    });

    await this.streak.recordActivity(userId);

    const remainingDue = await this.prisma.reviewCard.count({
      where: { userId, dueAt: { lte: new Date() } },
    });

    return {
      isCorrect,
      correctOptionId: reviewContent.correctOptionId,
      explanation: reviewContent.explanation,
      nextDueAt: schedule.dueAt.toISOString(),
      remainingDue,
    };
  }

  private publicCard(card: ReviewCard) {
    const content = readActivityContent(card.content);
    const reviewContent = this.reviewContent(card);

    return {
      id: card.id,
      skillKey: card.skillKey,
      dueAt: card.dueAt.toISOString(),
      prompt: content.prompt,
      question: content.question,
      options: content.options,
      audioText: content.audioText ?? null,
      explanation: reviewContent.explanation,
    };
  }

  private reviewContent(card: ReviewCard): ReviewContent {
    const value = card.content;

    if (
      typeof value !== 'object' ||
      value === null ||
      Array.isArray(value) ||
      typeof value.correctOptionId !== 'string' ||
      typeof value.explanation !== 'string'
    ) {
      throw new Error('Review card content is invalid');
    }

    return {
      correctOptionId: value.correctOptionId,
      explanation: value.explanation,
    };
  }

  private nextSchedule(card: ReviewCard, isCorrect: boolean, now: Date) {
    if (!isCorrect) {
      return {
        intervalDays: 0,
        repetitions: 0,
        easeFactor: Math.max(1.3, Number((card.easeFactor - 0.2).toFixed(2))),
        lapses: { increment: 1 },
        lastReviewedAt: now,
        dueAt: new Date(now.getTime() + 10 * 60 * 1000),
      } satisfies Prisma.ReviewCardUpdateInput;
    }

    const repetitions = card.repetitions + 1;
    const intervalDays =
      repetitions === 1
        ? 1
        : repetitions === 2
          ? 3
          : Math.max(1, Math.round(card.intervalDays * card.easeFactor));
    const easeFactor = Math.min(3, Number((card.easeFactor + 0.1).toFixed(2)));

    return {
      intervalDays,
      repetitions,
      easeFactor,
      lastReviewedAt: now,
      dueAt: new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000),
    } satisfies Prisma.ReviewCardUpdateInput;
  }
}
