import type {
  AnswerPayload,
  CorrectAnswer,
  GameFormat,
} from './arena.types';

export interface FormatConfig {
  durationMs: number;
  basePoints: number;
}

export const FORMAT_CONFIG: Record<GameFormat, FormatConfig> = {
  TEXT_MCQ: { durationMs: 15_000, basePoints: 100 },
  AUDIO_MCQ: { durationMs: 18_000, basePoints: 110 },
  IMAGE_MCQ: { durationMs: 15_000, basePoints: 100 },
  TRUE_FALSE: { durationMs: 10_000, basePoints: 60 },
  WORD_ORDER: { durationMs: 25_000, basePoints: 120 },
  MATCH_PAIRS: { durationMs: 25_000, basePoints: 120 },
};

export const ROUND_PATTERN: GameFormat[] = [
  'TEXT_MCQ',
  'AUDIO_MCQ',
  'TRUE_FALSE',
  'IMAGE_MCQ',
  'WORD_ORDER',
  'TEXT_MCQ',
  'AUDIO_MCQ',
  'TRUE_FALSE',
  'IMAGE_MCQ',
  'WORD_ORDER',
];

export const FALLBACK_ORDER: GameFormat[] = [
  'TEXT_MCQ',
  'AUDIO_MCQ',
  'IMAGE_MCQ',
  'TRUE_FALSE',
  'WORD_ORDER',
];

export const PLACEMENT_POINTS = [50, 35, 25, 15, 10, 10, 10, 10];

const MAX_WORD_ORDER_LENGTH = 20;

export function targetDifficulty(index: number, totalRounds: number): number {
  if (totalRounds <= 1) {
    return 2;
  }

  return 1 + (index / (totalRounds - 1)) * 4;
}

export function normalizeAnswer(
  format: GameFormat,
  value: unknown,
): AnswerPayload | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;

  if (format === 'TRUE_FALSE') {
    return typeof record.value === 'boolean' ? { value: record.value } : null;
  }

  if (format === 'WORD_ORDER') {
    if (!Array.isArray(record.order)) {
      return null;
    }

    const order = record.order.filter(
      (item): item is string => typeof item === 'string',
    );

    if (order.length !== record.order.length || order.length > MAX_WORD_ORDER_LENGTH) {
      return null;
    }

    return { order };
  }

  if (typeof record.optionId === 'string' && record.optionId.length <= 8) {
    return { optionId: record.optionId };
  }

  return null;
}

export function isCorrectAnswer(
  format: GameFormat,
  answer: AnswerPayload,
  correctAnswer: CorrectAnswer,
): boolean {
  if (format === 'TRUE_FALSE') {
    return (
      'value' in answer &&
      'value' in correctAnswer &&
      answer.value === correctAnswer.value
    );
  }

  if (format === 'WORD_ORDER') {
    if (!('order' in answer) || !('order' in correctAnswer)) {
      return false;
    }

    if (answer.order.length !== correctAnswer.order.length) {
      return false;
    }

    return answer.order.every((item, index) => item === correctAnswer.order[index]);
  }

  if (!('optionId' in answer) || !('optionId' in correctAnswer)) {
    return false;
  }

  return answer.optionId === correctAnswer.optionId;
}

export interface ScoreInput {
  format: GameFormat;
  correct: boolean;
  remainingMs: number;
  durationMs: number;
  streakBefore: number;
}

export interface ScoreResult {
  points: number;
  speedBonus: number;
  streakBonus: number;
  streakAfter: number;
}

export function scoreRound(input: ScoreInput): ScoreResult {
  if (!input.correct) {
    return { points: 0, speedBonus: 0, streakBonus: 0, streakAfter: 0 };
  }

  const base = FORMAT_CONFIG[input.format].basePoints;
  const ratio = Math.max(
    0,
    Math.min(1, input.durationMs > 0 ? input.remainingMs / input.durationMs : 0),
  );
  const speedBonus = Math.round(base * 0.5 * ratio);
  const streakBonus = Math.min(60, Math.max(0, input.streakBefore) * 20);

  return {
    points: base + speedBonus + streakBonus,
    speedBonus,
    streakBonus,
    streakAfter: input.streakBefore + 1,
  };
}

export function placementPoints(placement: number): number {
  return PLACEMENT_POINTS[placement - 1] ?? PLACEMENT_POINTS[PLACEMENT_POINTS.length - 1];
}

export function leaguePointsFor(placement: number, correctAnswers: number): number {
  return placementPoints(placement) + Math.max(0, correctAnswers) * 2;
}

export function weekStart(date = new Date()): Date {
  const start = new Date(date);
  const day = start.getUTCDay();
  const diff = (day + 6) % 7;
  start.setUTCDate(start.getUTCDate() - diff);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}
