import { useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';

import {
  useCheckAnswer,
  useCompleteLesson,
  useLesson,
} from './learning-api';
import {
  createLessonActions,
  initialLessonState,
  type LessonRunnerContext,
} from './lesson-runner-actions';
import { seededShuffle } from './shuffle';
import {
  isChoiceContent,
  isMatchPairsContent,
  isWordBankContent,
} from './types';

export function useLessonRunner(lessonId: string | undefined) {
  const lesson = useLesson(lessonId);
  const checkAnswer = useCheckAnswer(lessonId);
  const completeLesson = useCompleteLesson(lessonId);
  const reducedMotion = useReducedMotion();
  const [state, setState] = useState(initialLessonState);

  const activities = lesson.data?.activities ?? [];
  const currentQueue = state.round === 'first' ? activities : state.retryActivities;
  const safeIndex = Math.min(state.currentIndex, Math.max(currentQueue.length - 1, 0));
  const activity = currentQueue[safeIndex];

  const displayOptions = useMemo(() => {
    if (!activity || !isChoiceContent(activity.content)) {
      return [];
    }

    return state.round === 'retry'
      ? seededShuffle(activity.content.options, `${activity.id}:retry`)
      : activity.content.options;
  }, [activity, state.round]);

  const bankWords = useMemo(() => {
    if (!activity || !isWordBankContent(activity.content)) {
      return [];
    }

    return seededShuffle(activity.content.words, `${activity.id}:${state.round}`);
  }, [activity, state.round]);

  const rightPairs = useMemo(() => {
    if (!activity || !isMatchPairsContent(activity.content)) {
      return [];
    }

    return seededShuffle(activity.content.pairs, `${activity.id}:${state.round}`);
  }, [activity, state.round]);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const context: LessonRunnerContext = {
    lesson,
    checkAnswer,
    completeLesson,
    activities,
    currentQueue,
    activity,
    state,
    setState,
    scrollTop,
  };
  const actions = createLessonActions(context);

  return {
    ...context,
    safeIndex,
    displayOptions,
    bankWords,
    rightPairs,
    reducedMotion,
    ...actions,
  };
}
