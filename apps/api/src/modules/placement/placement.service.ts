import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PlacementStatus } from '@prisma/client';
import type { PlacementItem } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import {
  readActivityContent,
  readCorrectOptionId,
} from '../curriculum/lesson-content';
import {
  chooseRandomClosestItem,
  estimateCefr,
  PLACEMENT_TOTAL_QUESTIONS,
  updateAbility,
} from './adaptive';
import type { AnswerPlacementDto } from './dto/answer-placement.dto';

@Injectable()
export class PlacementService {
  constructor(private readonly prisma: PrismaService) {}

  async start(userId: string) {
    await this.prisma.placementSession.updateMany({
      where: { userId, status: PlacementStatus.IN_PROGRESS },
      data: { status: PlacementStatus.ABANDONED, completedAt: new Date() },
    });

    const item = await this.pickItem([], 2);

    if (!item) {
      throw new ServiceUnavailableException('No hay preguntas diagnósticas disponibles.');
    }

    const session = await this.prisma.placementSession.create({
      data: { userId },
    });

    return {
      id: session.id,
      status: session.status,
      questionNumber: 1,
      totalQuestions: PLACEMENT_TOTAL_QUESTIONS,
      item: this.publicItem(item),
      result: null,
    };
  }

  async answer(userId: string, sessionId: string, dto: AnswerPlacementDto) {
    const session = await this.prisma.placementSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      throw new NotFoundException('Sesión de diagnóstico no encontrada.');
    }

    if (session.status !== PlacementStatus.IN_PROGRESS) {
      throw new ConflictException('Esta sesión de diagnóstico ya terminó.');
    }

    const previousResponse = await this.prisma.placementResponse.findUnique({
      where: {
        sessionId_itemId: {
          sessionId,
          itemId: dto.itemId,
        },
      },
    });

    if (previousResponse) {
      throw new ConflictException('Esta pregunta ya fue respondida.');
    }

    const item = await this.prisma.placementItem.findFirst({
      where: { id: dto.itemId, isActive: true },
    });

    if (!item) {
      throw new NotFoundException('Pregunta diagnóstica no encontrada.');
    }

    const content = readActivityContent(item.content);

    if (!content.options.some((option) => option.id === dto.optionId)) {
      throw new BadRequestException('La respuesta elegida no es válida.');
    }

    const correctOptionId = readCorrectOptionId(item.correctAnswer);
    const isCorrect = correctOptionId === dto.optionId;
    const abilityBefore = session.ability;
    const abilityAfter = updateAbility(abilityBefore, item.difficulty, isCorrect);
    const questionsAnswered = session.questionsAnswered + 1;
    const isComplete = questionsAnswered >= PLACEMENT_TOTAL_QUESTIONS;
    const answeredIds = (
      await this.prisma.placementResponse.findMany({
        where: { sessionId },
        select: { itemId: true },
      })
    ).map((response) => response.itemId);
    answeredIds.push(item.id);
    const nextItem = isComplete ? null : await this.pickItem(answeredIds, abilityAfter);
    const completed = isComplete || !nextItem;
    const estimatedCefr = completed ? estimateCefr(abilityAfter) : null;

    const result = await this.prisma.$transaction(async (transaction) => {
      await transaction.placementResponse.create({
        data: {
          sessionId,
          itemId: item.id,
          selectedOptionId: dto.optionId,
          isCorrect,
          abilityBefore,
          abilityAfter,
        },
      });

      await transaction.placementSession.update({
        where: { id: sessionId },
        data: {
          ability: abilityAfter,
          standardError: Math.max(0.25, 1.2 / Math.sqrt(questionsAnswered)),
          questionsAnswered,
          status: completed ? PlacementStatus.COMPLETED : PlacementStatus.IN_PROGRESS,
          estimatedCefr,
          completedAt: completed ? new Date() : null,
        },
      });

      if (completed && estimatedCefr) {
        await transaction.user.update({
          where: { id: userId },
          data: { estimatedCefr },
        });
      }

      const correctCount = await transaction.placementResponse.count({
        where: { sessionId, isCorrect: true },
      });

      return {
        correctCount,
        totalQuestions: questionsAnswered,
      };
    });

    return {
      isCorrect,
      correctOptionId,
      explanation: item.explanation,
      questionNumber: questionsAnswered,
      totalQuestions: PLACEMENT_TOTAL_QUESTIONS,
      nextItem: nextItem ? this.publicItem(nextItem) : null,
      result: completed
        ? {
            estimatedCefr,
            correctCount: result.correctCount,
            totalQuestions: result.totalQuestions,
          }
        : null,
    };
  }

  private async pickItem(answeredIds: string[], ability: number) {
    const items = await this.prisma.placementItem.findMany({
      where: {
        isActive: true,
        ...(answeredIds.length > 0 ? { id: { notIn: answeredIds } } : {}),
      },
      orderBy: { code: 'asc' },
    });

    return chooseRandomClosestItem(items, ability);
  }

  private publicItem(item: PlacementItem) {
    return {
      id: item.id,
      skill: item.skill,
      cefrLevel: item.cefrLevel,
      content: readActivityContent(item.content),
    };
  }
}
