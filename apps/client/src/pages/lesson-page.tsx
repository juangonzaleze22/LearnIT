import {
  ArrowLeft,
  ArrowRight,
  Check,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { ChoiceExercise } from '@/features/learning/exercises/choice-exercise';
import { MatchPairsExercise } from '@/features/learning/exercises/match-pairs-exercise';
import { PronunciationExercise } from '@/features/learning/exercises/pronunciation-exercise';
import { WordBankExercise } from '@/features/learning/exercises/word-bank-exercise';
import { ExerciseFeedbackSheet } from '@/features/learning/exercise-feedback';
import {
  useCheckAnswer,
  useCompleteLesson,
  useLesson,
} from '@/features/learning/learning-api';
import type { PronunciationAssessment } from '@/features/learning/pronunciation';
import { PronunciationResult } from '@/features/learning/pronunciation-result';
import { seededShuffle } from '@/features/learning/shuffle';
import { questionVariants, spring } from '@/features/learning/motion';
import {
  isChoiceContent,
  isMatchPairsContent,
  isPronunciationContent,
  isWordBankContent,
} from '@/features/learning/types';
import type {
  ActivityType,
  CompleteLessonResult,
  LessonActivityView,
  LessonAnswerPayload,
  MatchPairAnswer,
} from '@/features/learning/types';
import { playCelebrate, playCorrect, playIncorrect } from '@/lib/audio/sfx';
import { cn } from '@/lib/utils';

const activityLabels: Record<ActivityType, string> = {
  VOCABULARY: 'Vocabulario',
  GRAMMAR: 'Gramática',
  LISTENING: 'Listening',
  READING: 'Comprensión',
};

export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  return <LessonContent key={lessonId ?? 'missing'} lessonId={lessonId} />;
}

function LessonContent({ lessonId }: { lessonId: string | undefined }) {
  const lesson = useLesson(lessonId);
  const checkAnswer = useCheckAnswer(lessonId);
  const completeLesson = useCompleteLesson(lessonId);
  const reducedMotion = useReducedMotion();
  const [answers, setAnswers] = useState<Record<string, LessonAnswerPayload>>({});
  const [firstAnswers, setFirstAnswers] = useState<Record<string, LessonAnswerPayload>>({});
  const [firstCorrect, setFirstCorrect] = useState<Record<string, boolean>>({});
  const [round, setRound] = useState<'first' | 'retry'>('first');
  const [retryActivities, setRetryActivities] = useState<LessonActivityView[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [selectedMatches, setSelectedMatches] = useState<MatchPairAnswer[]>([]);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    explanation: string | null;
    isPractice?: boolean;
    pronunciation?: PronunciationAssessment;
  } | null>(null);
  const [phase, setPhase] = useState<'question' | 'retry-intro' | 'summary'>('question');
  const [result, setResult] = useState<CompleteLessonResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activities = lesson.data?.activities ?? [];
  const currentQueue = round === 'first' ? activities : retryActivities;
  const safeIndex = Math.min(currentIndex, Math.max(currentQueue.length - 1, 0));
  const activity = currentQueue[safeIndex];

  const displayOptions = useMemo(() => {
    if (!activity || !isChoiceContent(activity.content)) {
      return [];
    }

    return round === 'retry'
      ? seededShuffle(activity.content.options, `${activity.id}:retry`)
      : activity.content.options;
  }, [activity, round]);

  const bankWords = useMemo(() => {
    if (!activity || !isWordBankContent(activity.content)) {
      return [];
    }

    return seededShuffle(activity.content.words, `${activity.id}:${round}`);
  }, [activity, round]);

  const rightPairs = useMemo(() => {
    if (!activity || !isMatchPairsContent(activity.content)) {
      return [];
    }

    return seededShuffle(activity.content.pairs, `${activity.id}:${round}`);
  }, [activity, round]);

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitAnswer(answer: {
    optionId?: string;
    words?: string[];
    matches?: MatchPairAnswer[];
  }) {
    if (!activity || feedback || checkAnswer.isPending) {
      return;
    }

    setError(null);

    try {
      const response = await checkAnswer.mutateAsync({
        activityId: activity.id,
        ...answer,
      });
      const payload: LessonAnswerPayload = { activityId: activity.id, ...answer };

      setAnswers((current) => ({ ...current, [activity.id]: payload }));

      if (round === 'first') {
        setFirstAnswers((current) =>
          current[activity.id] ? current : { ...current, [activity.id]: payload },
        );
        setFirstCorrect((current) => ({
          ...current,
          [activity.id]: response.isCorrect,
        }));
      }

      setFeedback({
        isCorrect: response.isCorrect,
        explanation: response.explanation,
      });

      if (response.isCorrect) {
        playCorrect();
      } else {
        playIncorrect();
      }
    } catch (selectionError) {
      setSelectedOption(null);
      setError(
        selectionError instanceof ApiError
          ? selectionError.message
          : 'No pudimos comprobar la respuesta.',
      );
    }
  }

  function handleSelectOption(optionId: string) {
    setSelectedOption(optionId);
    void submitAnswer({ optionId });
  }

  function handleToggleWord(wordId: string) {
    if (feedback || checkAnswer.isPending) {
      return;
    }

    setSelectedWords((current) =>
      current.includes(wordId)
        ? current.filter((id) => id !== wordId)
        : [...current, wordId],
    );
  }

  function handleCheckWords() {
    void submitAnswer({ words: selectedWords });
  }

  function handleMatch(leftId: string, rightId: string) {
    setSelectedMatches((current) => [
      ...current.filter(
        (match) => match.leftId !== leftId && match.rightId !== rightId,
      ),
      { leftId, rightId },
    ]);
  }

  function handleUnmatch(leftId: string) {
    setSelectedMatches((current) =>
      current.filter((match) => match.leftId !== leftId),
    );
  }

  function handleCheckMatches() {
    void submitAnswer({ matches: selectedMatches });
  }

  function handlePronunciationResult(result: PronunciationAssessment) {
    setFeedback({
      isCorrect: result.isCorrect,
      isPractice: true,
      explanation: `${result.tip} La práctica de voz no cuenta para la nota.`,
      pronunciation: result,
    });

    if (result.isCorrect) {
      playCorrect();
    }
  }

  function handlePronunciationRetry() {
    setFeedback(null);
    setError(null);
  }

  async function finish() {
    setError(null);

    try {
      const response = await completeLesson.mutateAsync({
        answers: Object.values(answers),
        firstAnswers: Object.values(firstAnswers),
      });

      setResult(response);
      setPhase('summary');
      playCelebrate();
      scrollTop();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'No pudimos comprobar la lección.',
      );
    }
  }

  function advanceQuestion() {
    const nextIndex = currentIndex + 1;
    setFeedback(null);
    setSelectedOption(null);
    setSelectedWords([]);
    setSelectedMatches([]);
    setError(null);

    if (nextIndex < currentQueue.length) {
      setCurrentIndex(nextIndex);
      scrollTop();
      return;
    }

    if (round === 'first') {
      const missed = activities.filter((item) => firstCorrect[item.id] === false);

      if (missed.length > 0) {
        setRetryActivities(missed);
        setPhase('retry-intro');
        scrollTop();
        return;
      }
    }

    void finish();
  }

  function handleContinue() {
    if (!feedback) {
      return;
    }

    advanceQuestion();
  }

  function handlePronunciationSkip() {
    advanceQuestion();
  }

  function startRetry() {
    setRound('retry');
    setCurrentIndex(0);
    setSelectedOption(null);
    setSelectedWords([]);
    setSelectedMatches([]);
    setFeedback(null);
    setError(null);
    setPhase('question');
    scrollTop();
  }

  function resetLesson() {
    setAnswers({});
    setFirstAnswers({});
    setFirstCorrect({});
    setRound('first');
    setRetryActivities([]);
    setCurrentIndex(0);
    setSelectedOption(null);
    setSelectedWords([]);
    setSelectedMatches([]);
    setFeedback(null);
    setError(null);
    setResult(null);
    setPhase('question');
    checkAnswer.reset();
    completeLesson.reset();
    scrollTop();
  }

  if (lesson.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Abriendo la lección
      </div>
    );
  }

  if (lesson.isError) {
    const isLocked = lesson.error instanceof ApiError && lesson.error.status === 403;

    return (
      <ErrorState
        tone={isLocked ? 'neutral' : 'danger'}
        art={isLocked ? '/art/emoji/no_entry_3d.png' : undefined}
        title={isLocked ? 'Esta lección está bloqueada' : 'No pudimos abrir esta lección'}
        description={
          isLocked
            ? 'Completa la lección anterior o vuelve a tu ruta para continuar.'
            : 'Revisa tu conexión e inténtalo de nuevo. Si el problema continúa, vuelve a la ruta.'
        }
        action={
          <Button asChild>
            <Link to="/app/learn">
              <ArrowLeft aria-hidden="true" />
              Volver a la ruta
            </Link>
          </Button>
        }
        secondaryAction={
          !isLocked ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => void lesson.refetch()}
            >
              <RotateCcw aria-hidden="true" />
              Reintentar
            </Button>
          ) : undefined
        }
      />
    );
  }

  if (!lesson.data) {
    return null;
  }

  if (activities.length === 0) {
    return (
      <Alert>
        <AlertTitle>Esta lección todavía no tiene preguntas</AlertTitle>
        <AlertDescription>
          Vuelve a la ruta y elige otra lección mientras preparamos el contenido.
        </AlertDescription>
      </Alert>
    );
  }

  if (phase === 'summary' && result) {
    return (
      <LessonSummary
        result={result}
        activities={activities}
        onRetry={resetLesson}
      />
    );
  }

  if (phase === 'retry-intro') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <MobileBackButton to="/app/learn" label="Volver a la ruta" />
        <Link
          to="/app/learn"
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a la ruta
        </Link>

        <Card className="pop-card overflow-hidden py-0">
          <CardContent className="p-6 text-center sm:p-9">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <RotateCcw className="size-7" aria-hidden="true" />
            </span>
            <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
              Repaso rápido
            </p>
            <h1 className="mt-2 font-display text-4xl leading-none font-semibold tracking-[-0.04em]">
              Corrijamos {retryActivities.length}.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Vuelven las preguntas que fallaste, con las opciones en otro orden. Lo
              que siga mal al final quedará en Repaso.
            </p>
            <Button type="button" size="lg" className="mt-7" onClick={startRetry}>
              Repasar ahora
              <ArrowRight aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!activity) {
    return null;
  }

  const total = currentQueue.length;
  const answeredCount = safeIndex + (feedback ? 1 : 0);
  const progressPercent = total ? Math.round((answeredCount / total) * 100) : 0;
  const isLast = safeIndex === total - 1;
  const cardLabel = isPronunciationContent(activity.content)
    ? 'Pronunciación'
    : isMatchPairsContent(activity.content)
      ? 'Emparejar'
      : activityLabels[activity.type];
  const errorMessage = error ?? (completeLesson.isError ? 'No pudimos guardar la lección.' : null);

  return (
    <div className="mx-auto max-w-2xl">
      <MobileBackButton to="/app/learn" label="Salir de la lección" />
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{lesson.data.section.cefrLevel}</Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            {lesson.data.title} · {lesson.data.estimatedMinutes} min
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

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${round}-${safeIndex}-${activity.id}`}
          variants={questionVariants}
          initial={reducedMotion ? false : 'enter'}
          animate="center"
          exit={reducedMotion ? undefined : 'exit'}
          className="mt-5"
        >
          <Card className="py-0">
            <CardContent className="p-5 sm:p-7">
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

          <div className="mt-5">
            {isChoiceContent(activity.content) ? (
              <ChoiceExercise
                content={activity.content}
                format={activity.format}
                options={displayOptions}
                selectedOption={selectedOption}
                feedback={feedback}
                checking={checkAnswer.isPending}
                onSelect={handleSelectOption}
              />
            ) : null}

            {isWordBankContent(activity.content) ? (
              <WordBankExercise
                words={bankWords}
                selectedWords={selectedWords}
                disabled={Boolean(feedback) || checkAnswer.isPending}
                checking={checkAnswer.isPending}
                onToggle={handleToggleWord}
                onCheck={handleCheckWords}
              />
            ) : null}

            {isMatchPairsContent(activity.content) ? (
              <MatchPairsExercise
                content={activity.content}
                rightPairs={rightPairs}
                selectedMatches={selectedMatches}
                disabled={Boolean(feedback) || checkAnswer.isPending}
                checking={checkAnswer.isPending}
                feedback={feedback}
                onMatch={handleMatch}
                onUnmatch={handleUnmatch}
                onCheck={handleCheckMatches}
              />
            ) : null}

            {isPronunciationContent(activity.content) ? (
              <PronunciationExercise
                content={activity.content}
                disabled={Boolean(feedback) || checkAnswer.isPending}
                onResult={handlePronunciationResult}
                onSkip={handlePronunciationSkip}
              />
            ) : null}

            {!isChoiceContent(activity.content) &&
            !isWordBankContent(activity.content) &&
            !isPronunciationContent(activity.content) &&
            !isMatchPairsContent(activity.content) ? (
              <div className="space-y-3">
                <Alert>
                  <AlertTitle>Este ejercicio estará disponible pronto</AlertTitle>
                  <AlertDescription>
                    Puedes omitirlo y seguir con la lección.
                  </AlertDescription>
                </Alert>
                <Button type="button" variant="outline" onClick={handlePronunciationSkip}>
                  Saltar por ahora
                </Button>
              </div>
            ) : null}
          </div>

          {errorMessage ? (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>No pudimos comprobar la respuesta</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {!feedback && !isPronunciationContent(activity.content) ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/10 bg-secondary/60 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {round === 'retry'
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
        {feedback ? (
          <ExerciseFeedbackSheet
          variant={
            feedback.isCorrect
              ? 'correct'
              : feedback.isPractice
                ? 'info'
                : 'incorrect'
          }
          title={
            feedback.isCorrect
              ? '¡Bien!'
              : feedback.isPractice
                ? 'Práctica de voz'
                : 'Casi'
          }
          description={
            feedback.isCorrect
              ? (feedback.explanation ?? 'Correcto. Sigue con la siguiente.')
              : feedback.isPractice
                ? (feedback.explanation ??
                  'Esta práctica no afecta la nota. Puedes reintentar o continuar.')
                : (activity.content.hint ??
                  'No te mostramos la respuesta todavía. Al final de la lección la repasamos.')
          }
          details={
            feedback.pronunciation ? (
              <PronunciationResult assessment={feedback.pronunciation} />
            ) : undefined
          }
          continueLabel={isLast ? (round === 'retry' ? 'Ver resumen' : 'Continuar') : 'Continuar'}
          onContinue={handleContinue}
          onRetry={
            feedback.isPractice && !feedback.isCorrect
              ? handlePronunciationRetry
              : undefined
          }
        />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function LessonSummary({
  result,
  activities,
  onRetry,
}: {
  result: CompleteLessonResult;
  activities: LessonActivityView[];
  onRetry: () => void;
}) {
  const feedbackByActivity = new Map(
    result.feedback.map((item) => [item.activityId, item]),
  );
  const missed = activities.flatMap((item) => {
    const feedback = feedbackByActivity.get(item.id);

    if (!feedback || feedback.firstIsCorrect !== false) {
      return [];
    }

    const content = item.content;
    let selected: string | null = null;
    let correct: string | null = null;

    if (isWordBankContent(content)) {
      selected =
        feedback.firstSelectedWords
          ?.map((id) => content.words.find((word) => word.id === id)?.text ?? id)
          .join(' ') || null;
      correct =
        feedback.correctWords
          ?.map((id) => content.words.find((word) => word.id === id)?.text ?? id)
          .join(' ') || null;
    } else if (isMatchPairsContent(content)) {
      const describe = (match: MatchPairAnswer) => {
        const left = content.pairs.find((pair) => pair.id === match.leftId)?.left;
        const right = content.pairs.find((pair) => pair.id === match.rightId)?.right;
        return `${left ?? match.leftId} → ${right ?? match.rightId}`;
      };

      selected =
        feedback.firstSelectedMatches?.map(describe).join(' · ') || null;
      correct = feedback.correctMatches?.map(describe).join(' · ') || null;
    } else if (isChoiceContent(content)) {
      selected = feedback.firstSelectedOptionId
        ? (content.options.find(
            (option) => option.id === feedback.firstSelectedOptionId,
          )?.text ?? feedback.firstSelectedOptionId)
        : null;
      correct = feedback.correctOptionId
        ? (content.options.find((option) => option.id === feedback.correctOptionId)
            ?.text ?? feedback.correctOptionId)
        : null;
    }

    return [{ item, feedback, selected, correct }];
  });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <MobileBackButton to="/app/learn" label="Volver a la ruta" />
      <Link
        to="/app/learn"
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a la ruta
      </Link>

      <Card
        className={cn(
          'overflow-hidden py-0',
          result.passed ? 'border-primary/20' : 'border-destructive/15',
        )}
      >
        <CardContent className="p-6 text-center sm:p-9">
          <span
            className={cn(
              'animate-pop mx-auto flex size-16 items-center justify-center rounded-full',
              result.passed
                ? 'bg-primary text-primary-foreground'
                : 'bg-destructive/10 text-destructive',
            )}
          >
            {result.passed ? (
              <Check className="size-7" aria-hidden="true" />
            ) : (
              <RotateCcw className="size-7" aria-hidden="true" />
            )}
          </span>
          <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-2)] uppercase">
            {result.passed ? 'Lección completada' : 'Sigue practicando'}
          </p>
          <h1 className="mt-2 font-display text-5xl font-bold tracking-[-0.04em]">
            {result.score}%
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {result.passed
              ? `Has acertado ${result.correctCount} de ${result.totalCount} en la primera pasada. La siguiente lección ya está disponible.`
              : `Has acertado ${result.correctCount} de ${result.totalCount} en la primera pasada. Necesitas un 80%. Vuelve a repasar la lección.`}
          </p>
          {activities.some((item) => isPronunciationContent(item.content)) ? (
            <p className="mx-auto mt-2 max-w-md text-[0.7rem] font-semibold text-muted-foreground">
              La práctica de voz es opcional y no cuenta para la nota.
            </p>
          ) : null}

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {result.passed && result.nextLesson ? (
              <Button asChild size="lg">
                <Link to={`/app/lessons/${result.nextLesson.id}`}>
                  Siguiente lección
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              size="lg"
              variant={result.passed ? 'outline' : 'default'}
              onClick={onRetry}
            >
              <RotateCcw aria-hidden="true" />
              Repetir lección
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/app/learn">Ver la ruta</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
            Repasa lo que falló
          </h2>
          <Badge variant="outline">
            {missed.length} {missed.length === 1 ? 'pregunta' : 'preguntas'}
          </Badge>
        </div>

        {missed.length === 0 ? (
          <Card className="py-0">
            <CardContent className="p-5 text-sm leading-relaxed text-muted-foreground">
              Sin errores en la primera pasada. Sigue así: la constancia es lo que
              convierte la práctica en memoria.
            </CardContent>
          </Card>
        ) : (
          missed.map(({ item, feedback, selected, correct }) => (
            <Card key={item.id} className="py-0">
              <CardContent className="p-5">
                <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  {activityLabels[item.type]}
                </p>
                <p className="mt-1 font-bold">
                  {'question' in item.content ? item.content.question : item.content.prompt}
                </p>
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-destructive/8 p-3">
                    <p className="text-[0.62rem] font-bold tracking-wide text-destructive/70 uppercase">
                      Tu respuesta
                    </p>
                    <p className="mt-1 font-semibold">{selected ?? 'Sin responder'}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-600/8 p-3">
                    <p className="text-[0.62rem] font-bold tracking-wide text-emerald-700/80 uppercase">
                      Correcta
                    </p>
                    <p className="mt-1 font-semibold">
                      {correct ?? feedback.correctOptionId ?? '—'}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {feedback.explanation}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
