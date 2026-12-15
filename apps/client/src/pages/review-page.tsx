import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { useAnswerReview, useDueReviews } from '@/features/learning/learning-api';
import { easeOut, questionVariants } from '@/features/learning/motion';
import type { ReviewAnswer } from '@/features/learning/types';
import {
  prefetchSpeech,
  useSpeechPlayback,
} from '@/features/learning/use-speech-playback';
import { cn } from '@/lib/utils';

export function ReviewPage() {
  const due = useDueReviews();
  const answerReview = useAnswerReview();
  const reducedMotion = useReducedMotion();
  const speech = useSpeechPlayback();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ReviewAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const card = due.data?.cards[0];
  const audioText = card?.audioText ?? null;

  useEffect(() => {
    if (audioText) {
      prefetchSpeech(audioText);
    }
  }, [audioText]);

  async function handleAnswer() {
    if (!card || !selectedOption) {
      return;
    }

    setError(null);

    try {
      const response = await answerReview.mutateAsync({
        cardId: card.id,
        optionId: selectedOption,
      });
      setFeedback(response);
    } catch (answerError) {
      setError(
        answerError instanceof ApiError
          ? answerError.message
          : 'No pudimos guardar este repaso.',
      );
    }
  }

  async function handleNext() {
    speech.stop();
    setSelectedOption(null);
    setFeedback(null);
    setError(null);
    await due.refetch();
  }

  if (due.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Buscando repasos
      </div>
    );
  }

  if (due.isError) {
    return (
      <ErrorState
        title="No pudimos cargar tus repasos"
        description="Revisa tu conexión e inténtalo de nuevo."
        action={
          <Button
            type="button"
            onClick={() => void due.refetch()}
            disabled={due.isFetching}
          >
            <RotateCcw aria-hidden="true" />
            {due.isFetching ? 'Reintentando…' : 'Reintentar'}
          </Button>
        }
      />
    );
  }

  if (!card) {
    return (
      <div className="mx-auto max-w-2xl">
        <MobileBackButton to="/app" label="Volver a tu espacio" />
        <Link
          to="/app"
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a tu espacio
        </Link>

        <Card className="mt-7 py-0">
          <CardContent className="p-7 text-center sm:p-10">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
              <Sparkles className="size-7" aria-hidden="true" />
            </span>
            <h1 className="mt-6 font-display text-4xl leading-none font-semibold tracking-[-0.04em]">
              Repaso al día.
            </h1>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Ahora mismo no tienes errores pendientes. Cuando falles una actividad, volverá
              aquí en el momento adecuado.
            </p>
            <Button asChild size="lg" className="mt-7">
              <Link to="/app/learn">
                Seguir con la ruta
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <MobileBackButton to="/app" label="Volver a tu espacio" />
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/app"
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Tu espacio
        </Link>
        <Badge variant="secondary" className="ml-auto">
          <RotateCcw aria-hidden="true" />
          {due.data.cards.length} pendientes
        </Badge>
      </div>

      <div className="mt-7">
        <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
          Repaso inteligente
        </p>
        <h1 className="mt-2 font-display text-4xl leading-none font-semibold tracking-[-0.04em] sm:text-5xl">
          Una más.
        </h1>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={card.id}
          variants={questionVariants}
          initial={reducedMotion ? false : 'enter'}
          animate="center"
          exit={reducedMotion ? undefined : 'exit'}
          className="mt-6"
        >
          <Card className="py-0">
            <CardContent className="p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[0.65rem] font-bold tracking-[0.13em] text-muted-foreground uppercase">
              {card.skillKey}
            </span>
            <Badge variant="outline">Error anterior</Badge>
          </div>
          <p className="mt-5 text-xs font-semibold text-[var(--chart-1)]">{card.prompt}</p>
          <h2 className="mt-2 text-xl leading-relaxed font-bold">{card.question}</h2>

          {audioText ? (
            <div className="mt-4 flex flex-col items-center gap-2">
              <button
                type="button"
                data-testid="review-audio"
                onClick={() => void speech.speak(audioText)}
                disabled={speech.loadingText === audioText}
                className="flex size-16 items-center justify-center rounded-[1.4rem] bg-primary text-primary-foreground shadow-[0_10px_24px_-12px_var(--primary)] transition-transform hover:scale-[1.03] disabled:opacity-50"
                aria-label="Escuchar el audio"
              >
                {speech.loadingText === audioText ? (
                  <Spinner />
                ) : (
                  <Volume2 className="size-7" aria-hidden="true" />
                )}
              </button>
              <p className="text-xs font-semibold text-muted-foreground">
                {speech.loadingText === audioText
                  ? 'Cargando audio…'
                  : speech.activeText === audioText && speech.isSpeaking
                    ? 'Reproduciendo…'
                    : 'Toca para escuchar'}
              </p>
              {speech.error ? (
                <p className="text-xs font-semibold text-destructive">{speech.error}</p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-5 grid gap-2" role="group" aria-label="Opciones de repaso">
            {card.options.map((option, index) => {
              const isSelected = selectedOption === option.id;
              const isCorrect = feedback?.correctOptionId === option.id;
              const isWrongSelection = Boolean(
                feedback && isSelected && !feedback.isCorrect,
              );

              return (
                <motion.button
                  key={option.id}
                  type="button"
                  data-testid="review-option"
                  onClick={() => setSelectedOption(option.id)}
                  disabled={Boolean(feedback) || answerReview.isPending}
                  aria-pressed={isSelected}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index * 0.04, 0.2),
                    duration: 0.22,
                    ease: easeOut,
                  }}
                  whileTap={
                    !feedback && !answerReview.isPending
                      ? { scale: 0.99 }
                      : undefined
                  }
                  className={cn(
                    'flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all',
                    !feedback && isSelected && 'border-primary bg-secondary/55',
                    !feedback && !isSelected && 'hover:border-primary/25 hover:bg-muted',
                    isCorrect && 'border-emerald-600/30 bg-emerald-600/8 text-emerald-800',
                    isWrongSelection && 'border-destructive/30 bg-destructive/8 text-destructive',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-6 shrink-0 items-center justify-center rounded-full border text-[0.65rem] font-bold uppercase',
                      isCorrect && 'border-emerald-600 bg-emerald-600 text-white',
                      isWrongSelection && 'border-destructive bg-destructive text-white',
                      !feedback && isSelected && 'border-primary bg-primary text-primary-foreground',
                    )}
                    aria-hidden="true"
                  >
                    {isCorrect ? (
                      <Check className="size-4" />
                    ) : isWrongSelection ? (
                      <XCircle className="size-4" />
                    ) : (
                      option.id
                    )}
                  </span>
                  {option.text}
                </motion.button>
              );
            })}
          </div>

          {feedback ? (
            <Alert
              variant={feedback.isCorrect ? 'success' : 'destructive'}
              className="mt-5"
            >
              <AlertTitle className="flex items-center gap-2">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                ) : (
                  <XCircle className="size-4" aria-hidden="true" />
                )}
                {feedback.isCorrect ? 'Bien recuperado' : 'Volverá pronto'}
              </AlertTitle>
              <AlertDescription>{feedback.explanation}</AlertDescription>
            </Alert>
          ) : null}

          {error ? (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>No pudimos guardar la respuesta</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <div className="mt-6">
            {feedback ? (
              <Button type="button" size="lg" className="w-full" onClick={() => void handleNext()}>
                {feedback.remainingDue > 0 ? 'Siguiente repaso' : 'Terminar repaso'}
                <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!selectedOption || answerReview.isPending}
                onClick={() => void handleAnswer()}
              >
                {answerReview.isPending ? <Spinner /> : <Check aria-hidden="true" />}
                Comprobar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
