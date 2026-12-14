import { Injectable, Logger } from '@nestjs/common';
import type { CefrLevel, GameQuestionFormat, Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import {
  FALLBACK_ORDER,
  FORMAT_CONFIG,
  ROUND_PATTERN,
  targetDifficulty,
} from './arena.engine';
import {
  ArenaException,
  type CorrectAnswer,
  type GameFormat,
  type PublicQuestionContent,
  type QuestionOption,
  type QuestionWord,
  type RoundDefinition,
} from './arena.types';

type JsonRecord = Record<string, unknown>;

interface Candidate {
  questionId: string;
  format: GameFormat;
  difficulty: number;
  content: PublicQuestionContent;
  correctAnswer: CorrectAnswer;
  explanation: string;
  audioText: string | null;
  sourceKey: string;
}

function sourceKeyFor(sourceActivityId: string | null, fallback: string): string {
  if (!sourceActivityId) {
    return fallback;
  }

  if (sourceActivityId.startsWith('pv-')) {
    return sourceActivityId;
  }

  return sourceActivityId.replace(/-a\d+$/, '');
}

const SUPPORTED_FORMATS = new Set<GameFormat>([
  'TEXT_MCQ',
  'AUDIO_MCQ',
  'IMAGE_MCQ',
  'TRUE_FALSE',
  'WORD_ORDER',
]);

function asRecord(value: Prisma.JsonValue): JsonRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as JsonRecord;
}

function asText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readOptions(value: unknown): QuestionOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    const record = asRecord(item as Prisma.JsonValue);
    if (!record) {
      return [];
    }

    const id = asText(record.id);
    const text = asText(record.text);
    if (!id || !text) {
      return [];
    }

    const image = asText(record.image);
    return [{ id, text, ...(image ? { image } : {}) }];
  });
}

function readWords(value: unknown): QuestionWord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((item) => {
    const record = asRecord(item as Prisma.JsonValue);
    if (!record) {
      return [];
    }

    const id = asText(record.id);
    const text = asText(record.text);
    return id && text ? [{ id, text }] : [];
  });
}

function parseCandidate(row: {
  id: string;
  format: GameQuestionFormat;
  difficulty: number;
  content: Prisma.JsonValue;
  correctAnswer: Prisma.JsonValue;
  explanation: string;
  sourceActivityId: string | null;
}): Candidate | null {
  const format = row.format as GameFormat;
  const sourceKey = sourceKeyFor(row.sourceActivityId, row.id);

  if (!SUPPORTED_FORMATS.has(format)) {
    return null;
  }

  const content = asRecord(row.content);
  const answer = asRecord(row.correctAnswer);

  if (!content || !answer) {
    return null;
  }

  if (format === 'TRUE_FALSE') {
    const statement = asText(content.statement);

    if (!statement || typeof answer.value !== 'boolean') {
      return null;
    }

    return {
      questionId: row.id,
      format,
      difficulty: row.difficulty,
      content: { statement },
      correctAnswer: { value: answer.value },
      explanation: row.explanation,
      audioText: null,
      sourceKey,
    };
  }

  if (format === 'WORD_ORDER') {
    const question = asText(content.question);
    const words = readWords(content.words);
    const order = Array.isArray(answer.order)
      ? answer.order.filter((item): item is string => typeof item === 'string')
      : [];

    if (!question || words.length < 2 || order.length < 2) {
      return null;
    }

    const ids = new Set(words.map((word) => word.id));
    if (!order.every((id) => ids.has(id))) {
      return null;
    }

    return {
      questionId: row.id,
      format,
      difficulty: row.difficulty,
      content: { question, words },
      correctAnswer: { order },
      explanation: row.explanation,
      audioText: null,
      sourceKey,
    };
  }

  const question = asText(content.question);
  const options = readOptions(content.options);
  const optionId = asText(answer.optionId);

  if (!question || options.length < 2 || !optionId) {
    return null;
  }

  if (!options.some((option) => option.id === optionId)) {
    return null;
  }

  if (format === 'AUDIO_MCQ') {
    const audioText = asText(content.audioText);

    if (!audioText) {
      return null;
    }

    return {
      questionId: row.id,
      format,
      difficulty: row.difficulty,
      content: { question, options },
      correctAnswer: { optionId },
      explanation: row.explanation,
      audioText,
      sourceKey,
    };
  }

  if (format === 'IMAGE_MCQ' && !options.some((option) => option.image)) {
    return null;
  }

  return {
    questionId: row.id,
    format,
    difficulty: row.difficulty,
    content: { question, options },
    correctAnswer: { optionId },
    explanation: row.explanation,
    audioText: null,
    sourceKey,
  };
}

function hashSeed(value: string): number {
  let hash = 7;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 2_147_483_646;
  }
  return hash || 1;
}

function shuffled<T>(items: T[], seed: number): T[] {
  const output = [...items];
  let state = seed;

  for (let index = output.length - 1; index > 0; index -= 1) {
    state = (state * 16_807) % 2_147_483_647;
    const target = Math.floor((state / 2_147_483_647) * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }

  return output;
}

function pickClosest(pool: Candidate[], target: number): Candidate {
  let bestIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const [index, candidate] of pool.entries()) {
    const distance = Math.abs(candidate.difficulty - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }

  return pool.splice(bestIndex, 1)[0];
}

function pickWithFreshSource(
  pool: Candidate[],
  target: number,
  usedSources: Set<string>,
): Candidate | null {
  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const [index, candidate] of pool.entries()) {
    if (usedSources.has(candidate.sourceKey)) {
      continue;
    }

    const distance = Math.abs(candidate.difficulty - target);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = index;
    }
  }

  return bestIndex >= 0 ? pool.splice(bestIndex, 1)[0] : null;
}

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
    const rows = await this.prisma.gameQuestion.findMany({
      where: {
        isActive: true,
        cefrLevel: input.level,
        format: { not: 'MATCH_PAIRS' },
      },
      select: {
        id: true,
        format: true,
        difficulty: true,
        content: true,
        correctAnswer: true,
        explanation: true,
        sourceActivityId: true,
      },
    });

    let candidates = this.toCandidates(rows);

    if (candidates.length < input.roundCount * 2) {
      const extraRows = await this.prisma.gameQuestion.findMany({
        where: {
          isActive: true,
          format: { not: 'MATCH_PAIRS' },
          cefrLevel: { not: input.level },
        },
        select: {
          id: true,
          format: true,
          difficulty: true,
          content: true,
          correctAnswer: true,
          explanation: true,
          sourceActivityId: true,
        },
      });

      const seen = new Set(candidates.map((candidate) => candidate.questionId));
      candidates = [
        ...candidates,
        ...this.toCandidates(extraRows).filter(
          (candidate) => !seen.has(candidate.questionId),
        ),
      ];
    }

    const excluded = new Set(input.excludeQuestionIds ?? []);

    if (excluded.size > 0) {
      const fresh = candidates.filter(
        (candidate) => !excluded.has(candidate.questionId),
      );

      if (fresh.length >= input.roundCount) {
        candidates = fresh;
      }
    }

    if (candidates.length < input.roundCount) {
      this.logger.warn(
        `Not enough questions for ${input.level}: ${candidates.length} available, ${input.roundCount} requested`,
      );
      throw new ArenaException(
        'QUESTIONS_UNAVAILABLE',
        'No hay suficientes preguntas para este nivel. Prueba con otro nivel.',
      );
    }

    const pools = new Map<GameFormat, Candidate[]>();
    for (const format of SUPPORTED_FORMATS) {
      const group = candidates.filter((candidate) => candidate.format === format);
      if (group.length > 0) {
        pools.set(format, shuffled(group, hashSeed(`${input.matchKey}-${format}`)));
      }
    }

    const plan: RoundDefinition[] = [];
    const usedSources = new Set<string>();

    for (let index = 0; index < input.roundCount; index += 1) {
      const desired = ROUND_PATTERN[index % ROUND_PATTERN.length];
      const target = targetDifficulty(index, input.roundCount);
      let candidate: Candidate | null = null;
      const desiredPool = pools.get(desired);

      if (desiredPool && desiredPool.length > 0) {
        candidate = pickWithFreshSource(desiredPool, target, usedSources);
      }

      if (!candidate) {
        for (const format of FALLBACK_ORDER) {
          const fallback = pools.get(format);
          if (!fallback || fallback.length === 0) {
            continue;
          }

          candidate = pickWithFreshSource(fallback, target, usedSources);
          if (candidate) {
            break;
          }
        }
      }

      if (!candidate) {
        const pool =
          desiredPool && desiredPool.length > 0
            ? desiredPool
            : [...pools.values()].find((item) => item.length > 0);

        if (pool && pool.length > 0) {
          candidate = pickClosest(pool, target);
        }
      }

      if (!candidate) {
        throw new ArenaException(
          'QUESTIONS_UNAVAILABLE',
          'No hay suficientes preguntas para completar la partida.',
        );
      }

      usedSources.add(candidate.sourceKey);
      const config = FORMAT_CONFIG[candidate.format];
      const content =
        candidate.format === 'WORD_ORDER' && candidate.content.words
          ? {
              ...candidate.content,
              words: shuffled(
                candidate.content.words,
                hashSeed(`${input.matchKey}-${candidate.questionId}-words`),
              ),
            }
          : candidate.content;

      plan.push({
        id: `${input.matchKey}-r${index + 1}`,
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
      });
    }

    return plan;
  }

  private toCandidates(
    rows: Array<{
      id: string;
      format: GameQuestionFormat;
      difficulty: number;
      content: Prisma.JsonValue;
      correctAnswer: Prisma.JsonValue;
      explanation: string;
      sourceActivityId: string | null;
    }>,
  ): Candidate[] {
    return rows.flatMap((row) => {
      const candidate = parseCandidate(row);
      return candidate ? [candidate] : [];
    });
  }
}
