import type { Dispatch, SetStateAction } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import { playCelebrate, playCorrect, playIncorrect } from '@/lib/audio/sfx';

import type {
  useCheckAnswer,
  useCompleteLesson,
  useLesson,
} from './learning-api';
import type { PronunciationAssessment } from './pronunciation';
import type {
  CompleteLessonResult,
  LessonActivityView,
  LessonAnswerPayload,
  MatchPairAnswer,
} from './types';

export type LessonRound = 'first' | 'retry';
export type LessonPhase = 'question' | 'retry-intro' | 'summary';

export interface LessonFeedbackState {
  isCorrect: boolean;
  explanation: string | null;
  isPractice?: boolean;
  pronunciation?: PronunciationAssessment;
}

export interface LessonRunnerState {
  answers: Record<string, LessonAnswerPayload>;
  firstAnswers: Record<string, LessonAnswerPayload>;
  firstCorrect: Record<string, boolean>;
  round: LessonRound;
  retryActivities: LessonActivityView[];
  currentIndex: number;
  selectedOption: string | null;
  selectedWords: string[];
  selectedMatches: MatchPairAnswer[];
  feedback: LessonFeedbackState | null;
  phase: LessonPhase;
  result: CompleteLessonResult | null;
  error: string | null;
}

export const initialLessonState: LessonRunnerState = {
  answers: {},
  firstAnswers: {},
  firstCorrect: {},
  round: 'first',
  retryActivities: [],
  currentIndex: 0,
  selectedOption: null,
  selectedWords: [],
  selectedMatches: [],
  feedback: null,
  phase: 'question',
  result: null,
  error: null,
};

export interface LessonRunnerContext {
  lesson: ReturnType<typeof useLesson>;
  checkAnswer: ReturnType<typeof useCheckAnswer>;
  completeLesson: ReturnType<typeof useCompleteLesson>;
  activities: LessonActivityView[];
  currentQueue: LessonActivityView[];
  activity: LessonActivityView | undefined;
  state: LessonRunnerState;
  setState: Dispatch<SetStateAction<LessonRunnerState>>;
  scrollTop: () => void;
}

async function submitLessonAnswer(
  ctx: LessonRunnerContext,
  answer: { optionId?: string; words?: string[]; matches?: MatchPairAnswer[] },
): Promise<void> {
  const activity = ctx.activity;

  if (!activity || ctx.state.feedback || ctx.checkAnswer.isPending) {
    return;
  }

  ctx.setState((state) => ({ ...state, error: null }));

  try {
    const response = await ctx.checkAnswer.mutateAsync({
      activityId: activity.id,
      ...answer,
    });
    const payload: LessonAnswerPayload = { activityId: activity.id, ...answer };

    ctx.setState((state) => {
      const next: Partial<LessonRunnerState> = {
        answers: { ...state.answers, [activity.id]: payload },
        feedback: {
          isCorrect: response.isCorrect,
          explanation: response.explanation,
        },
      };

      if (ctx.state.round === 'first') {
        next.firstAnswers = state.firstAnswers[activity.id]
          ? state.firstAnswers
          : { ...state.firstAnswers, [activity.id]: payload };
        next.firstCorrect = {
          ...state.firstCorrect,
          [activity.id]: response.isCorrect,
        };
      }

      return { ...state, ...next };
    });

    if (response.isCorrect) {
      playCorrect();
    } else {
      playIncorrect();
    }
  } catch (selectionError) {
    ctx.setState((state) => ({
      ...state,
      selectedOption: null,
      error:
        selectionError instanceof ApiError
          ? selectionError.message
          : 'No pudimos comprobar la respuesta.',
    }));
  }
}

async function finishLesson(ctx: LessonRunnerContext): Promise<void> {
  ctx.setState((state) => ({ ...state, error: null }));

  try {
    const response = await ctx.completeLesson.mutateAsync({
      answers: Object.values(ctx.state.answers),
      firstAnswers: Object.values(ctx.state.firstAnswers),
    });

    ctx.setState((state) => ({ ...state, result: response, phase: 'summary' }));
    playCelebrate();
    ctx.scrollTop();
  } catch (submitError) {
    ctx.setState((state) => ({
      ...state,
      error:
        submitError instanceof ApiError
          ? submitError.message
          : 'No pudimos comprobar la lección.',
    }));
  }
}

function advanceLesson(ctx: LessonRunnerContext): void {
  const nextIndex = ctx.state.currentIndex + 1;
  ctx.setState((state) => ({
    ...state,
    feedback: null,
    selectedOption: null,
    selectedWords: [],
    selectedMatches: [],
    error: null,
  }));

  if (nextIndex < ctx.currentQueue.length) {
    ctx.setState((state) => ({ ...state, currentIndex: nextIndex }));
    ctx.scrollTop();
    return;
  }

  if (ctx.state.round === 'first') {
    const missed = ctx.activities.filter(
      (item) => ctx.state.firstCorrect[item.id] === false,
    );

    if (missed.length > 0) {
      ctx.setState((state) => ({
        ...state,
        retryActivities: missed,
        phase: 'retry-intro',
      }));
      ctx.scrollTop();
      return;
    }
  }

  void finishLesson(ctx);
}

function startRetry(ctx: LessonRunnerContext): void {
  ctx.setState((state) => ({
    ...state,
    round: 'retry',
    currentIndex: 0,
    selectedOption: null,
    selectedWords: [],
    selectedMatches: [],
    feedback: null,
    error: null,
    phase: 'question',
  }));
  ctx.scrollTop();
}

function resetLessonRun(ctx: LessonRunnerContext): void {
  ctx.setState({ ...initialLessonState });
  ctx.checkAnswer.reset();
  ctx.completeLesson.reset();
  ctx.scrollTop();
}

export function createLessonActions(ctx: LessonRunnerContext) {
  return {
    submitAnswer: (answer: {
      optionId?: string;
      words?: string[];
      matches?: MatchPairAnswer[];
    }) => submitLessonAnswer(ctx, answer),
    selectOption: (optionId: string) => {
      ctx.setState((state) => ({ ...state, selectedOption: optionId }));
      void submitLessonAnswer(ctx, { optionId });
    },
    toggleWord: (wordId: string) => {
      if (ctx.state.feedback || ctx.checkAnswer.isPending) {
        return;
      }

      ctx.setState((state) => ({
        ...state,
        selectedWords: state.selectedWords.includes(wordId)
          ? state.selectedWords.filter((id) => id !== wordId)
          : [...state.selectedWords, wordId],
      }));
    },
    checkWords: () => {
      void submitLessonAnswer(ctx, { words: ctx.state.selectedWords });
    },
    match: (leftId: string, rightId: string) => {
      ctx.setState((state) => ({
        ...state,
        selectedMatches: [
          ...state.selectedMatches.filter(
            (match) => match.leftId !== leftId && match.rightId !== rightId,
          ),
          { leftId, rightId },
        ],
      }));
    },
    unmatch: (leftId: string) => {
      ctx.setState((state) => ({
        ...state,
        selectedMatches: state.selectedMatches.filter((match) => match.leftId !== leftId),
      }));
    },
    checkMatches: () => {
      void submitLessonAnswer(ctx, { matches: ctx.state.selectedMatches });
    },
    pronunciationResult: (result: PronunciationAssessment) => {
      ctx.setState((state) => ({
        ...state,
        feedback: {
          isCorrect: result.isCorrect,
          isPractice: true,
          explanation: `${result.tip} La práctica de voz no cuenta para la nota.`,
          pronunciation: result,
        },
      }));

      if (result.isCorrect) {
        playCorrect();
      }
    },
    retryPronunciation: () => {
      ctx.setState((state) => ({ ...state, feedback: null, error: null }));
    },
    continueLesson: () => {
      if (!ctx.state.feedback) {
        return;
      }
      advanceLesson(ctx);
    },
    skipPronunciation: () => advanceLesson(ctx),
    advanceQuestion: () => advanceLesson(ctx),
    startRetry: () => startRetry(ctx),
    resetLesson: () => resetLessonRun(ctx),
  };
}
