import { Injectable, Logger } from '@nestjs/common';
import type { CefrLevel } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import {
  FALLBACK_ORDER,
  FORMAT_CONFIG,
  ROUND_PATTERN,
  targetDifficulty,
} from './arena.engine';
import { ArenaException, type GameFormat, type RoundDefinition } from './arena.types';
import {
  hashSeed,
  parseQuestionCandidate,
  pickClosest,
  pickWithFreshSource,
  shuffled,
  SUPPORTED_QUESTION_FORMATS,
  type QuestionCandidate,
  type QuestionRow,
} from './question-bank.parser';

const QUESTION_SELECT = {
  id: true,
  format: true,
  difficulty: true,
  content: true,
  correctAnswer: true,
  explanation: true,
  sourceActivityId: true,
} as const;

@Injectable()
export class QuestionBankService {
  private readonly logger = new Logger(QuestionBankService.name);

  constructor(private readonly prisma: PrismaService) {}

  async buildPlan(input: {
    level: CefrLevel;
    roundCount: number;
    matchKey: string;
    excludeQuestionIds?: string[];
  }): Promise<RoundDefinition[]> {
    let candidates = await this.loadCandidates(input.level, input.roundCount);
    candidates = this.applyExclusions(
      candidates,
      input.excludeQuestionIds ?? [],
      input.roundCount,
    );

    if (candidates.length < input.roundCount) {
      this.logger.warn(
        `Not enough questions for ${input.level}: ${candidates.length} available, ${input.roundCount} requested`,
      );
      throw new ArenaException(
        'QUESTIONS_UNAVAILABLE',
        'No hay suficientes preguntas para este nivel. Prueba con otro nivel.',
      );
    }

    const pools = this.buildPools(candidates, input.matchKey);
    const plan: RoundDefinition[] = [];
    const usedSources = new Set<string>();

    for (let index = 0; index < input.roundCount; index += 1) {
      const candidate = this.pickCandidate(
        pools,
        ROUND_PATTERN[index % ROUND_PATTERN.length],
        targetDifficulty(index, input.roundCount),
        usedSources,
      );

      if (!candidate) {
        throw new ArenaException(
          'QUESTIONS_UNAVAILABLE',
          'No hay suficientes preguntas para completar la partida.',
        );
      }

      usedSources.add(candidate.sourceKey);
      plan.push(this.toRoundDefinition(candidate, index, input.matchKey));
    }

    return plan;
  }

  private async queryRows(where: {
    isActive: true;
    format: { not: 'MATCH_PAIRS' };
    cefrLevel: CefrLevel | { not: CefrLevel };
  }): Promise<QuestionRow[]> {
    return this.prisma.gameQuestion.findMany({ where, select: QUESTION_SELECT });
  }

  private toCandidates(rows: QuestionRow[]): QuestionCandidate[] {
    return rows.flatMap((row) => {
      const candidate = parseQuestionCandidate(row);
      return candidate ? [candidate] : [];
    });
  }

  private async loadCandidates(
    level: CefrLevel,
    roundCount: number,
  ): Promise<QuestionCandidate[]> {
    let candidates = this.toCandidates(
      await this.queryRows({
        isActive: true,
        format: { not: 'MATCH_PAIRS' },
        cefrLevel: level,
      }),
    );

    if (candidates.length >= roundCount * 2) {
      return candidates;
    }

    const extraRows = await this.queryRows({
      isActive: true,
      format: { not: 'MATCH_PAIRS' },
      cefrLevel: { not: level },
    });
    const seen = new Set(candidates.map((candidate) => candidate.questionId));
    candidates = [
      ...candidates,
      ...this.toCandidates(extraRows).filter(
        (candidate) => !seen.has(candidate.questionId),
      ),
    ];
    return candidates;
  }

  private applyExclusions(
    candidates: QuestionCandidate[],
    excludeQuestionIds: string[],
    roundCount: number,
  ): QuestionCandidate[] {
    const excluded = new Set(excludeQuestionIds);

    if (excluded.size === 0) {
      return candidates;
    }

    const fresh = candidates.filter(
      (candidate) => !excluded.has(candidate.questionId),
    );
    return fresh.length >= roundCount ? fresh : candidates;
  }

  private buildPools(
    candidates: QuestionCandidate[],
    matchKey: string,
  ): Map<GameFormat, QuestionCandidate[]> {
    const pools = new Map<GameFormat, QuestionCandidate[]>();

    for (const format of SUPPORTED_QUESTION_FORMATS) {
      const group = candidates.filter((candidate) => candidate.format === format);
      if (group.length > 0) {
        pools.set(format, shuffled(group, hashSeed(`${matchKey}-${format}`)));
      }
    }

    return pools;
  }

  private pickCandidate(
    pools: Map<GameFormat, QuestionCandidate[]>,
    desired: GameFormat,
    target: number,
    usedSources: Set<string>,
  ): QuestionCandidate | null {
    const desiredPool = pools.get(desired);

    if (desiredPool && desiredPool.length > 0) {
      const candidate = pickWithFreshSource(desiredPool, target, usedSources);
      if (candidate) {
        return candidate;
      }
    }

    for (const format of FALLBACK_ORDER) {
      const fallback = pools.get(format);
      if (!fallback || fallback.length === 0) {
        continue;
      }

      const candidate = pickWithFreshSource(fallback, target, usedSources);
      if (candidate) {
        return candidate;
      }
    }

    const pool =
      desiredPool && desiredPool.length > 0
        ? desiredPool
        : [...pools.values()].find((item) => item.length > 0);

    return pool && pool.length > 0 ? pickClosest(pool, target) : null;
  }

  private toRoundDefinition(
    candidate: QuestionCandidate,
    index: number,
    matchKey: string,
  ): RoundDefinition {
    const config = FORMAT_CONFIG[candidate.format];
    const content =
      candidate.format === 'WORD_ORDER' && candidate.content.words
        ? {
            ...candidate.content,
            words: shuffled(
              candidate.content.words,
              hashSeed(`${matchKey}-${candidate.questionId}-words`),
            ),
          }
        : candidate.content;

    return {
      id: `${matchKey}-r${index + 1}`,
      index: index + 1,
      questionId: candidate.questionId,
      format: candidate.format,
      difficulty: candidate.difficulty,
      content,
      correctAnswer: candidate.correctAnswer,
      explanation: candidate.explanation,
      audioText: candidate.audioText,
      durationMs: config.durationMs,
      basePoints: config.basePoints,
    };
  }
}
