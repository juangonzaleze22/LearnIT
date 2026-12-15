import type { GameQuestionFormat, Prisma } from '@prisma/client';

import type {
  CorrectAnswer,
  GameFormat,
  PublicQuestionContent,
  QuestionOption,
  QuestionWord,
} from './arena.types';

type JsonRecord = Record<string, unknown>;

export interface QuestionCandidate {
  questionId: string;
  format: GameFormat;
  difficulty: number;
  content: PublicQuestionContent;
  correctAnswer: CorrectAnswer;
  explanation: string;
  audioText: string | null;
  sourceKey: string;
}

export const SUPPORTED_QUESTION_FORMATS = new Set<GameFormat>([
  'TEXT_MCQ',
  'AUDIO_MCQ',
  'IMAGE_MCQ',
  'TRUE_FALSE',
  'WORD_ORDER',
]);

function sourceKeyFor(sourceActivityId: string | null, fallback: string): string {
  if (!sourceActivityId) {
    return fallback;
  }

  if (sourceActivityId.startsWith('pv-')) {
    return sourceActivityId;
  }

  return sourceActivityId.replace(/-a\d+$/, '');
}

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

function candidateBase(row: {
  id: string;
  format: GameFormat;
  difficulty: number;
  explanation: string;
  sourceKey: string;
}) {
  return {
    questionId: row.id,
    format: row.format,
    difficulty: row.difficulty,
    explanation: row.explanation,
    sourceKey: row.sourceKey,
  };
}

function parseTrueFalse(
  row: QuestionRow,
  content: JsonRecord,
  answer: JsonRecord,
  sourceKey: string,
): QuestionCandidate | null {
  const statement = asText(content.statement);

  if (!statement || typeof answer.value !== 'boolean') {
    return null;
  }

  return {
    ...candidateBase({ ...row, format: 'TRUE_FALSE', sourceKey }),
    content: { statement },
    correctAnswer: { value: answer.value },
    audioText: null,
  };
}

function parseWordOrder(
  row: QuestionRow,
  content: JsonRecord,
  answer: JsonRecord,
  sourceKey: string,
): QuestionCandidate | null {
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
    ...candidateBase({ ...row, format: 'WORD_ORDER', sourceKey }),
    content: { question, words },
    correctAnswer: { order },
    audioText: null,
  };
}

export interface QuestionRow {
  id: string;
  format: GameQuestionFormat;
  difficulty: number;
  content: Prisma.JsonValue;
  correctAnswer: Prisma.JsonValue;
  explanation: string;
  sourceActivityId: string | null;
}

function parseChoice(
  row: QuestionRow,
  content: JsonRecord,
  answer: JsonRecord,
  sourceKey: string,
): QuestionCandidate | null {
  const format = row.format as GameFormat;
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
      ...candidateBase({ ...row, format, sourceKey }),
      content: { question, options },
      correctAnswer: { optionId },
      audioText,
    };
  }

  if (format === 'IMAGE_MCQ' && !options.some((option) => option.image)) {
    return null;
  }

  return {
    ...candidateBase({ ...row, format, sourceKey }),
    content: { question, options },
    correctAnswer: { optionId },
    audioText: null,
  };
}

export function parseQuestionCandidate(row: QuestionRow): QuestionCandidate | null {
  const format = row.format as GameFormat;
  const sourceKey = sourceKeyFor(row.sourceActivityId, row.id);

  if (!SUPPORTED_QUESTION_FORMATS.has(format)) {
    return null;
  }

  const content = asRecord(row.content);
  const answer = asRecord(row.correctAnswer);

  if (!content || !answer) {
    return null;
  }

  if (format === 'TRUE_FALSE') {
    return parseTrueFalse(row, content, answer, sourceKey);
  }

  if (format === 'WORD_ORDER') {
    return parseWordOrder(row, content, answer, sourceKey);
  }

  return parseChoice(row, content, answer, sourceKey);
}

export function hashSeed(value: string): number {
  let hash = 7;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 2_147_483_646;
  }
  return hash || 1;
}

export function shuffled<T>(items: T[], seed: number): T[] {
  const output = [...items];
  let state = seed;

  for (let index = output.length - 1; index > 0; index -= 1) {
    state = (state * 16_807) % 2_147_483_647;
    const target = Math.floor((state / 2_147_483_647) * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }

  return output;
}

export function pickClosest(
  pool: QuestionCandidate[],
  target: number,
): QuestionCandidate {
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

export function pickWithFreshSource(
  pool: QuestionCandidate[],
  target: number,
  usedSources: Set<string>,
): QuestionCandidate | null {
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
