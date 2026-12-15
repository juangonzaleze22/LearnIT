import { Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { ChoiceExercise } from './exercises/choice-exercise';
import { MatchPairsExercise } from './exercises/match-pairs-exercise';
import { PronunciationExercise } from './exercises/pronunciation-exercise';
import { WordBankExercise } from './exercises/word-bank-exercise';
import { ExerciseFeedbackSheet } from './exercise-feedback';
import { activityLabels } from './lesson-labels';
import type { LessonFeedbackState } from './lesson-runner-actions';
import { questionVariants, spring } from './motion';
import { PronunciationResult } from './pronunciation-result';
import {
  isChoiceContent,
  isMatchPairsContent,
  isPronunciationContent,
  isWordBankContent,
} from './types';
import type { LessonActivityView } from './types';
import type { useLessonRunner } from './use-lesson-runner';

type Runner = ReturnType<typeof useLessonRunner>;

function LessonTopBar({
  title,
  level,
  estimatedMinutes,
  round,
}: {
  title: string;
  level: string;
  estimatedMinutes: number;
  round: 'first' | 'retry';
}) {
  return (
    <>
      <MobileBackButton to="/app/learn" label="Salir de la lección" />
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{level}</Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            {title} · {estimatedMinutes} min
          </span>
          {round === 'retry' ? <Badge variant="secondary">Repaso</Badge> : null}
        </div>
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="hidden rounded-full sm:inline-flex"
        >
          <Link to="/app/learn" aria-label="Salir de la lección">
            <X aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </>
  );
}

function LessonProgress({
  round,
  safeIndex,
  total,
  progressPercent,
  reducedMotion,
}: {
  round: 'first' | 'retry';
  safeIndex: number;
  total: number;
  progressPercent: number;
  reducedMotion: boolean | null;
}) {
  return (
    <div className="mt-4">
      <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
        <motion.div
          className="h-full rounded-full bg-primary"
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={reducedMotion ? { duration: 0 } : spring}
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs font-bold text-muted-foreground">
        <span>
          {round === 'retry' ? 'Repaso' : 'Pregunta'} {safeIndex + 1} de {total}
        </span>
        <span>{progressPercent}%</span>
      </div>
    </div>
  );
}

function ExercisePrompt({
  activity,
  cardLabel,
}: {
  activity: LessonActivityView;
  cardLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-background/60 p-5 text-center sm:p-7">
      <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">
        {cardLabel}
      </span>
      {!isPronunciationContent(activity.content) ? (
        <p className="mt-4 text-sm font-semibold text-muted-foreground">
          {activity.content.prompt}
        </p>
      ) : null}
      {'question' in activity.content ? (
        <h1 className="mt-2 font-display text-2xl leading-snug font-bold tracking-[-0.02em] text-balance sm:text-3xl">
          {activity.content.question}
        </h1>
      ) : null}
    </div>
  );
}

function LessonExercise({ runner }: { runner: Runner }) {
  const { activity, checkAnswer, displayOptions, bankWords, rightPairs } = runner;
  const { state } = runner;

  if (!activity) {
    return null;
  }

  const disabled = Boolean(state.feedback) || checkAnswer.isPending;

  return (
    <div className="mt-5">
      {isChoiceContent(activity.content) ? (
        <ChoiceExercise
          content={activity.content}
          format={activity.format}
          options={displayOptions}
          selectedOption={state.selectedOption}
          feedback={state.feedback}
          checking={checkAnswer.isPending}
          onSelect={runner.selectOption}
        />
      ) : null}

      {isWordBankContent(activity.content) ? (
        <WordBankExercise
          words={bankWords}
          selectedWords={state.selectedWords}
          disabled={disabled}
          checking={checkAnswer.isPending}
          onToggle={runner.toggleWord}
          onCheck={runner.checkWords}
        />
      ) : null}

      {isMatchPairsContent(activity.content) ? (
        <MatchPairsExercise
          content={activity.content}
          rightPairs={rightPairs}
          selectedMatches={state.selectedMatches}
          disabled={disabled}
          checking={checkAnswer.isPending}
          feedback={state.feedback}
          onMatch={runner.match}
          onUnmatch={runner.unmatch}
          onCheck={runner.checkMatches}
        />
      ) : null}

      {isPronunciationContent(activity.content) ? (
        <PronunciationExercise
          content={activity.content}
          disabled={disabled}
          onResult={runner.pronunciationResult}
          onSkip={runner.skipPronunciation}
        />
      ) : null}

      {!isChoiceContent(activity.content) &&
      !isWordBankContent(activity.content) &&
      !isPronunciationContent(activity.content) &&
      !isMatchPairsContent(activity.content) ? (
        <div className="space-y-3">
          <Alert>
            <AlertTitle>Este ejercicio estará disponible pronto</AlertTitle>
            <AlertDescription>Puedes omitirlo y seguir con la lección.</AlertDescription>
          </Alert>
          <Button type="button" variant="outline" onClick={runner.skipPronunciation}>
            Saltar por ahora
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function feedbackVariant(feedback: LessonFeedbackState) {
  if (feedback.isCorrect) {
    return 'correct';
  }
  return feedback.isPractice ? 'info' : 'incorrect';
}

function feedbackTitle(feedback: LessonFeedbackState) {
  if (feedback.isCorrect) {
    return '¡Bien!';
  }
  return feedback.isPractice ? 'Práctica de voz' : 'Casi';
}

function feedbackDescription(
  feedback: LessonFeedbackState,
  activity: LessonActivityView,
) {
  if (feedback.isCorrect) {
    return feedback.explanation ?? 'Correcto. Sigue con la siguiente.';
  }

  if (feedback.isPractice) {
    return (
      feedback.explanation ??
      'Esta práctica no afecta la nota. Puedes reintentar o continuar.'
    );
  }

  return (
    activity.content.hint ??
    'No te mostramos la respuesta todavía. Al final de la lección la repasamos.'
  );
}

function LessonFeedback({
  feedback,
  activity,
  isLast,
  round,
  onContinue,
  onRetry,
}: {
  feedback: LessonFeedbackState;
  activity: LessonActivityView;
  isLast: boolean;
  round: 'first' | 'retry';
  onContinue: () => void;
  onRetry?: () => void;
}) {
  return (
    <ExerciseFeedbackSheet
      variant={feedbackVariant(feedback)}
      title={feedbackTitle(feedback)}
      description={feedbackDescription(feedback, activity)}
      details={
        feedback.pronunciation ? (
          <PronunciationResult assessment={feedback.pronunciation} />
        ) : undefined
      }
      continueLabel={isLast && round === 'retry' ? 'Ver resumen' : 'Continuar'}
      onContinue={onContinue}
      onRetry={feedback.isPractice && !feedback.isCorrect ? onRetry : undefined}
    />
  );
}

function resolveCardLabel(activity: LessonActivityView): string {
  if (isPronunciationContent(activity.content)) {
    return 'Pronunciación';
  }
  if (isMatchPairsContent(activity.content)) {
    return 'Emparejar';
  }
  return activityLabels[activity.type];
}

function resolveProgress(
  hasFeedback: boolean,
  safeIndex: number,
  total: number,
): { progressPercent: number; isLast: boolean } {
  const answeredCount = safeIndex + (hasFeedback ? 1 : 0);
  const progressPercent = total === 0 ? 0 : Math.round((answeredCount / total) * 100);
  return { progressPercent, isLast: safeIndex === total - 1 };
}

function resolveErrorMessage(stateError: string | null, completeFailed: boolean) {
  if (stateError) {
    return stateError;
  }
  return completeFailed ? 'No pudimos guardar la lección.' : null;
}

export function LessonQuestionView({ runner }: { runner: Runner }) {
  const { lesson, state, activity, safeIndex, currentQueue, completeLesson } = runner;

  if (!lesson.data || !activity) {
    return null;
  }

  const total = currentQueue.length;
  const { progressPercent, isLast } = resolveProgress(
    Boolean(state.feedback),
    safeIndex,
    total,
  );
  const cardLabel = resolveCardLabel(activity);
  const errorMessage = resolveErrorMessage(state.error, completeLesson.isError);

  return (
    <div className="mx-auto max-w-2xl">
      <MobileBackButton to="/app/learn" label="Salir de la lección" />
      <LessonTopBar
        title={lesson.data.title}
        level={lesson.data.section.cefrLevel}
        estimatedMinutes={lesson.data.estimatedMinutes}
        round={state.round}
      />
      <LessonProgress
        round={state.round}
        safeIndex={safeIndex}
        total={total}
        progressPercent={progressPercent}
        reducedMotion={runner.reducedMotion}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${state.round}-${safeIndex}-${activity.id}`}
          variants={questionVariants}
          initial={runner.reducedMotion ? false : 'enter'}
          animate="center"
          exit={runner.reducedMotion ? undefined : 'exit'}
          className="mt-5"
        >
          <Card className="py-0">
            <CardContent className="p-5 sm:p-7">
              <ExercisePrompt activity={activity} cardLabel={cardLabel} />
              <LessonExercise runner={runner} />

              {errorMessage ? (
                <Alert variant="destructive" className="mt-4">
                  <AlertTitle>No pudimos comprobar la respuesta</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}

              {!state.feedback && !isPronunciationContent(activity.content) ? (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/10 bg-secondary/60 p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
                    <Sparkles className="size-4" aria-hidden="true" />
                  </span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {state.round === 'retry'
                      ? 'Las opciones y palabras están barajadas para que no las repitas de memoria.'
                      : 'Responde y te decimos al instante si acertaste, sin revelar la respuesta.'}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {state.feedback ? (
          <LessonFeedback
            feedback={state.feedback}
            activity={activity}
            isLast={isLast}
            round={state.round}
            onContinue={runner.continueLesson}
            onRetry={runner.retryPronunciation}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
