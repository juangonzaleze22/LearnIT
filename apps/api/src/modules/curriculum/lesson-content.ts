import { InternalServerErrorException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export interface ChoiceOption {
  id: string;
  text: string;
}

export interface ActivityContent {
  prompt: string;
  question: string;
  options: ChoiceOption[];
}

export interface CorrectAnswer {
  optionId: string;
}

export function readActivityContent(value: Prisma.JsonValue): ActivityContent {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    typeof value.prompt !== 'string' ||
    typeof value.question !== 'string' ||
    !Array.isArray(value.options)
  ) {
    throw new InternalServerErrorException('El contenido de la actividad no es válido.');
  }

  const options = value.options
    .filter(
      (option): option is { id: string; text: string } =>
        typeof option === 'object' &&
        option !== null &&
        !Array.isArray(option) &&
        typeof option.id === 'string' &&
        typeof option.text === 'string',
    )
    .map((option) => ({ id: option.id, text: option.text }));

  if (options.length < 2) {
    throw new InternalServerErrorException('La actividad no tiene opciones suficientes.');
  }

  return {
    prompt: value.prompt,
    question: value.question,
    options,
  };
}

export function readCorrectOptionId(value: Prisma.JsonValue): string {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    typeof value.optionId !== 'string'
  ) {
    throw new InternalServerErrorException('La respuesta correcta no es válida.');
  }

  return value.optionId;
}
