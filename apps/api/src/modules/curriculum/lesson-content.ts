import { InternalServerErrorException } from '@nestjs/common';
import type { ActivityFormat, Prisma } from '@prisma/client';

export interface ChoiceOption {
  id: string;
  text: string;
  audioText?: string;
  image?: string;
}

export interface ActivityContent {
  prompt: string;
  question: string;
  options: ChoiceOption[];
  audioText?: string;
  hint?: string;
}

export interface WordBankContent {
  prompt: string;
  question: string;
  words: ChoiceOption[];
}

export interface PronunciationContent {
  prompt: string;
  targetPhrase: string;
  translationEs: string | null;
  audioText: string | null;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface MatchPairsContent {
  prompt: string;
  pairs: MatchPair[];
  hint?: string;
}

export type ExerciseContent =
  | ActivityContent
  | WordBankContent
  | PronunciationContent
  | MatchPairsContent;

export function readExerciseContent(
  format: ActivityFormat,
  value: Prisma.JsonValue,
): ExerciseContent {
  switch (format) {
    case 'WORD_BANK':
      return readWordBankContent(value);
    case 'PRONUNCIATION':
      return readPronunciationContent(value);
    case 'MATCH_PAIRS':
      return readMatchPairsContent(value);
    default:
      return readActivityContent(value);
  }
}

export function readActivityContent(value: Prisma.JsonValue): ActivityContent {
  const content = asRecord(value);

  if (
    !content ||
    typeof content.prompt !== 'string' ||
    typeof content.question !== 'string'
  ) {
    throw new InternalServerErrorException('El contenido de la actividad no es válido.');
  }

  const options = readChoiceOptions(content.options);

  if (options.length < 2) {
    throw new InternalServerErrorException('La actividad no tiene opciones suficientes.');
  }

  return {
    prompt: content.prompt,
    question: content.question,
    options,
    ...(typeof content.audioText === 'string' ? { audioText: content.audioText } : {}),
    ...(typeof content.hint === 'string' ? { hint: content.hint } : {}),
  };
}

export function readWordBankContent(value: Prisma.JsonValue): WordBankContent {
  const content = asRecord(value);

  if (
    !content ||
    typeof content.prompt !== 'string' ||
    typeof content.question !== 'string'
  ) {
    throw new InternalServerErrorException('El contenido de la actividad no es válido.');
  }

  const words = readChoiceOptions(content.words);

  if (words.length < 2) {
    throw new InternalServerErrorException('La actividad no tiene palabras suficientes.');
  }

  return {
    prompt: content.prompt,
    question: content.question,
    words,
  };
}

export function readPronunciationContent(value: Prisma.JsonValue): PronunciationContent {
  const content = asRecord(value);

  if (
    !content ||
    typeof content.prompt !== 'string' ||
    typeof content.targetPhrase !== 'string'
  ) {
    throw new InternalServerErrorException('El contenido de la actividad no es válido.');
  }

  return {
    prompt: content.prompt,
    targetPhrase: content.targetPhrase,
    translationEs: typeof content.translationEs === 'string' ? content.translationEs : null,
    audioText: typeof content.audioText === 'string' ? content.audioText : null,
  };
}

export function readMatchPairsContent(value: Prisma.JsonValue): MatchPairsContent {
  const content = asRecord(value);

  if (!content || typeof content.prompt !== 'string' || !Array.isArray(content.pairs)) {
    throw new InternalServerErrorException('El contenido de la actividad no es válido.');
  }

  const pairs = content.pairs.flatMap((pair) => {
    const item = asRecord(pair);

    if (
      !item ||
      typeof item.id !== 'string' ||
      typeof item.left !== 'string' ||
      typeof item.right !== 'string'
    ) {
      return [];
    }

    return [{ id: item.id, left: item.left, right: item.right }];
  });

  if (pairs.length < 2) {
    throw new InternalServerErrorException('La actividad no tiene pares suficientes.');
  }

  return {
    prompt: content.prompt,
    pairs,
    ...(typeof content.hint === 'string' ? { hint: content.hint } : {}),
  };
}

export function readCorrectOptionId(value: Prisma.JsonValue): string {
  const answer = asRecord(value);

  if (!answer || typeof answer.optionId !== 'string') {
    throw new InternalServerErrorException('La respuesta correcta no es válida.');
  }

  return answer.optionId;
}

export function readWordBankOrder(value: Prisma.JsonValue): string[] {
  const answer = asRecord(value);

  if (
    !answer ||
    !Array.isArray(answer.order) ||
    answer.order.length < 1 ||
    !answer.order.every((item) => typeof item === 'string')
  ) {
    throw new InternalServerErrorException('La respuesta correcta no es válida.');
  }

  return answer.order;
}

function readChoiceOptions(value: unknown): ChoiceOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((option) => {
    const item = asRecord(option);

    if (!item || typeof item.id !== 'string' || typeof item.text !== 'string') {
      return [];
    }

    return [
      {
        id: item.id,
        text: item.text,
        ...(typeof item.audioText === 'string' ? { audioText: item.audioText } : {}),
        ...(typeof item.image === 'string' ? { image: item.image } : {}),
      },
    ];
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}
