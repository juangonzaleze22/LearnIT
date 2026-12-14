import { BadRequestException } from '@nestjs/common';
import { ActivityFormat } from '@prisma/client';
import type { Prisma } from '@prisma/client';

import {
  readActivityContent,
  readCorrectOptionId,
  readMatchPairsContent,
  readWordBankContent,
  readWordBankOrder,
} from '../modules/curriculum/lesson-content';

export interface MatchAnswer {
  leftId: string;
  rightId: string;
}

export interface ExerciseAnswer {
  optionId?: string;
  words?: string[];
  matches?: MatchAnswer[];
}

export interface GradedExercise {
  isCorrect: boolean;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  selectedWords: string[] | null;
  correctWords: string[] | null;
  selectedMatches: MatchAnswer[] | null;
  correctMatches: MatchAnswer[] | null;
}

export interface GradableExercise {
  id: string;
  format: ActivityFormat;
  content: Prisma.JsonValue;
  correctAnswer: Prisma.JsonValue;
}

export function isScorableFormat(format: ActivityFormat): boolean {
  return (
    format === ActivityFormat.MULTIPLE_CHOICE ||
    format === ActivityFormat.LISTEN_SELECT ||
    format === ActivityFormat.IMAGE_SELECT ||
    format === ActivityFormat.WORD_BANK ||
    format === ActivityFormat.MATCH_PAIRS
  );
}

export function isChoiceFormat(format: ActivityFormat): boolean {
  return (
    format === ActivityFormat.MULTIPLE_CHOICE ||
    format === ActivityFormat.LISTEN_SELECT ||
    format === ActivityFormat.IMAGE_SELECT
  );
}

export function gradeExercise(
  exercise: Pick<GradableExercise, 'format' | 'content' | 'correctAnswer'>,
  answer: ExerciseAnswer | undefined,
): GradedExercise {
  if (exercise.format === ActivityFormat.WORD_BANK) {
    const correctWords = readWordBankOrder(exercise.correctAnswer);
    const selectedWords = answer?.words ?? [];

    return {
      isCorrect:
        selectedWords.length === correctWords.length &&
        selectedWords.every((word, index) => word === correctWords[index]),
      selectedOptionId: null,
      correctOptionId: null,
      selectedWords,
      correctWords,
      selectedMatches: null,
      correctMatches: null,
    };
  }

  if (exercise.format === ActivityFormat.MATCH_PAIRS) {
    const { pairs } = readMatchPairsContent(exercise.content);
    const selectedMatches = answer?.matches ?? [];
    const correctMatches = pairs.map((pair) => ({
      leftId: pair.id,
      rightId: pair.id,
    }));
    const isCorrect =
      selectedMatches.length === correctMatches.length &&
      correctMatches.every((expected) =>
        selectedMatches.some(
          (match) =>
            match.leftId === expected.leftId && match.rightId === expected.rightId,
        ),
      );

    return {
      isCorrect,
      selectedOptionId: null,
      correctOptionId: null,
      selectedWords: null,
      correctWords: null,
      selectedMatches,
      correctMatches,
    };
  }

  const correctOptionId = readCorrectOptionId(exercise.correctAnswer);
  const selectedOptionId = answer?.optionId ?? '';

  return {
    isCorrect: selectedOptionId === correctOptionId,
    selectedOptionId,
    correctOptionId,
    selectedWords: null,
    correctWords: null,
    selectedMatches: null,
    correctMatches: null,
  };
}

export function indexAnswers<T extends { id: string }>(
  answers: Array<ExerciseAnswer & { questionId: string }>,
  exercises: T[],
  label: string,
): Map<string, ExerciseAnswer> {
  const validIds = new Set(exercises.map((exercise) => exercise.id));
  const byId = new Map<string, ExerciseAnswer>();

  for (const answer of answers) {
    if (!validIds.has(answer.questionId)) {
      throw new BadRequestException(
        'Hay una respuesta para una actividad que no pertenece a esta sección.',
      );
    }

    if (byId.has(answer.questionId)) {
      throw new BadRequestException('No puedes enviar dos respuestas para la misma actividad.');
    }

    if (!answer.optionId && !answer.words && !answer.matches?.length) {
      throw new BadRequestException(`La respuesta de ${label} está incompleta.`);
    }

    byId.set(answer.questionId, {
      optionId: answer.optionId,
      words: answer.words,
      matches: answer.matches,
    });
  }

  return byId;
}

export function buildChoiceReviewContent(
  exercise: Pick<GradableExercise, 'content' | 'correctAnswer'>,
  explanation: string,
): Prisma.InputJsonValue {
  return JSON.parse(
    JSON.stringify({
      ...readActivityContent(exercise.content),
      correctOptionId: readCorrectOptionId(exercise.correctAnswer),
      explanation,
    }),
  ) as Prisma.InputJsonValue;
}

export function buildWordBankReviewContent(
  exercise: Pick<GradableExercise, 'content' | 'correctAnswer'>,
  selectedWords: string[],
  explanation: string,
): Prisma.InputJsonValue | null {
  const content = readWordBankContent(exercise.content);
  const correctOrder = readWordBankOrder(exercise.correctAnswer);
  const labelOf = (id: string) =>
    content.words.find((word) => word.id === id)?.text ?? id;
  const correctSentence = correctOrder.map(labelOf).join(' ');
  const selectedSentence =
    selectedWords.length > 0 ? selectedWords.map(labelOf).join(' ') : '(sin responder)';

  if (selectedSentence === correctSentence) {
    return null;
  }

  return {
    prompt: 'Elige la frase correcta.',
    question: content.question,
    options: [
      { id: 'a', text: correctSentence },
      { id: 'b', text: selectedSentence },
    ],
    correctOptionId: 'a',
    explanation,
  } satisfies Prisma.InputJsonValue;
}
