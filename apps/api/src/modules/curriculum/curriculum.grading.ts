import { BadRequestException } from '@nestjs/common';
import { ActivityFormat, LessonStatus } from '@prisma/client';
import type { LessonActivity } from '@prisma/client';

import type { CompleteLessonDto, LessonAnswerDto } from './dto/complete-lesson.dto';
import {
  readCorrectOptionId,
  readMatchPairsContent,
  readWordBankOrder,
} from './lesson-content';

export const PASSING_SCORE = 80;

export interface ActivityGrade {
  isCorrect: boolean;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  selectedWords: string[] | null;
  correctWords: string[] | null;
  selectedMatches: Array<{ leftId: string; rightId: string }> | null;
  correctMatches: Array<{ leftId: string; rightId: string }> | null;
}

export interface LessonSubmissionEvaluation {
  feedback: Array<Record<string, unknown>>;
  correctCount: number;
  totalCount: number;
  score: number;
  passed: boolean;
  incorrectActivities: LessonActivity[];
}

export function nextLessonsToUnlock(
  orderedLessons: Array<{ id: string }>,
  statusByLesson: Map<string, LessonStatus>,
): string[] {
  const lessonIds: string[] = [];

  orderedLessons.forEach((lesson, index) => {
    if (statusByLesson.get(lesson.id) !== LessonStatus.COMPLETED) {
      return;
    }

    const nextLesson = orderedLessons[index + 1];

    if (
      nextLesson &&
      statusByLesson.get(nextLesson.id) === LessonStatus.LOCKED
    ) {
      lessonIds.push(nextLesson.id);
    }
  });

  return lessonIds;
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

export function indexAnswers(
  answers: LessonAnswerDto[],
  activities: LessonActivity[],
  label: string,
): Map<string, LessonAnswerDto> {
  const validIds = new Set(activities.map((activity) => activity.id));
  const byActivity = new Map<string, LessonAnswerDto>();

  for (const answer of answers) {
    if (!validIds.has(answer.activityId)) {
      throw new BadRequestException(
        'Hay una respuesta para una actividad que no pertenece a esta lección.',
      );
    }

    if (byActivity.has(answer.activityId)) {
      throw new BadRequestException('No puedes enviar dos respuestas para la misma actividad.');
    }

    if (!answer.optionId && !answer.words && !answer.matches?.length) {
      throw new BadRequestException(`La respuesta de ${label} está incompleta.`);
    }

    byActivity.set(answer.activityId, answer);
  }

  return byActivity;
}

export function gradeActivity(
  activity: LessonActivity,
  answer: Pick<LessonAnswerDto, 'optionId' | 'words' | 'matches'> | undefined,
): ActivityGrade {
  if (activity.format === ActivityFormat.WORD_BANK) {
    const correctWords = readWordBankOrder(activity.correctAnswer);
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

  if (activity.format === ActivityFormat.MATCH_PAIRS) {
    const { pairs } = readMatchPairsContent(activity.content);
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

  const correctOptionId = readCorrectOptionId(activity.correctAnswer);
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

export function evaluateLessonSubmission(
  scorableActivities: LessonActivity[],
  dto: CompleteLessonDto,
): LessonSubmissionEvaluation {
  const finalAnswers = indexAnswers(dto.answers, scorableActivities, 'answers');
  const firstAnswers = indexAnswers(
    dto.firstAnswers ?? dto.answers,
    scorableActivities,
    'firstAnswers',
  );
  const graded = scorableActivities.map((activity) => ({
    activity,
    finalGrade: gradeActivity(activity, finalAnswers.get(activity.id)),
    firstGrade: gradeActivity(activity, firstAnswers.get(activity.id)),
  }));
  const feedback = graded.map(({ activity, finalGrade, firstGrade }) => ({
    activityId: activity.id,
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
    explanation: activity.explanation,
  }));
  const correctCount = graded.filter(({ firstGrade }) => firstGrade.isCorrect).length;
  const totalCount = graded.length;
  const score = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
  const incorrectActivities = graded
    .filter(({ firstGrade }) => !firstGrade.isCorrect)
    .map(({ activity }) => activity)
    .filter(
      (activity) =>
        isChoiceFormat(activity.format) ||
        activity.format === ActivityFormat.MATCH_PAIRS,
    );

  return {
    feedback,
    correctCount,
    totalCount,
    score,
    passed: score >= PASSING_SCORE,
    incorrectActivities,
  };
}
