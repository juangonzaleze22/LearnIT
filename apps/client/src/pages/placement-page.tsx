import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { easeOut, questionVariants } from '@/features/learning/motion';
import type {
  PlacementAnswer,
  PlacementItem,
} from '@/features/learning/types';
import { answerPlacement, startPlacement } from '@/features/placement/placement-api';
import { cn } from '@/lib/utils';

type Stage = 'intro' | 'loading' | 'question' | 'result';

export function PlacementPage() {
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<Stage>('intro');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [item, setItem] = useState<PlacementItem | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<PlacementAnswer | null>(null);
  const [result, setResult] = useState<PlacementAnswer['result']>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleStart() {
    setStage('loading');
    setError(null);
    setFeedback(null);
    setSelectedOption(null);
    setResult(null);

    try {
      const session = await startPlacement();

      if (!session.item) {
        throw new Error('No hay preguntas disponibles.');
      }

      setSessionId(session.id);
      setItem(session.item);
      setQuestionNumber(session.questionNumber);
      setStage('question');
    } catch (startError) {
      setError(
        startError instanceof ApiError
          ? startError.message
          : 'No pudimos iniciar el diagnóstico.',
      );
      setStage('intro');
    }
  }

  async function handleAnswer() {
    if (!sessionId || !item || !selectedOption) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await answerPlacement(sessionId, item.id, selectedOption);
      setFeedback(response);

      if (response.result) {
        setResult(response.result);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['learning'] }),
          queryClient.invalidateQueries({ queryKey: ['reviews'] }),
        ]);
      }
    } catch (answerError) {
      setError(
        answerError instanceof ApiError
          ? answerError.message
          : 'No pudimos comprobar tu respuesta.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (result) {
      setStage('result');
      return;
    }

    if (feedback?.nextItem) {
      setItem(feedback.nextItem);
      setQuestionNumber((current) => current + 1);
      setSelectedOption(null);
      setFeedback(null);
    }
  }

  if (stage === 'intro' || stage === 'loading') {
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

        <Card className="mt-7 overflow-hidden border-primary/15 py-0">
          <CardContent className="p-6 sm:p-9">
            <Badge variant="secondary">
              <Target aria-hidden="true" />
              Diagnóstico adaptativo
            </Badge>
            <h1 className="mt-5 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-6xl">
              Descubre desde dónde hablar.
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Ocho preguntas que se ajustan a tus respuestas. Mediremos gramática,
              vocabulario y comprensión para estimar un nivel entre A1 y C1.
            </p>

            <div className="mt-7 grid gap-3 text-sm sm:grid-cols-3">
              <div className="module-lavender rounded-2xl p-4">
                <p className="font-display text-2xl font-semibold">8</p>
                <p className="mt-1 text-xs text-muted-foreground">preguntas adaptativas</p>
              </div>
              <div className="module-peach rounded-2xl p-4">
                <p className="font-display text-2xl font-semibold">~5 min</p>
                <p className="mt-1 text-xs text-muted-foreground">sin preparación</p>
              </div>
              <div className="module-mint rounded-2xl p-4">
                <p className="font-display text-2xl font-semibold">A1–C1</p>
                <p className="mt-1 text-xs text-muted-foreground">nivel estimado</p>
              </div>
            </div>

            {error ? (
              <Alert variant="destructive" className="mt-5">
                <AlertTitle>No pudimos empezar</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              size="lg"
              className="mt-7 w-full sm:w-auto"
              onClick={() => void handleStart()}
              disabled={stage === 'loading'}
            >
              {stage === 'loading' ? <Spinner /> : <Sparkles aria-hidden="true" />}
              Comenzar diagnóstico
            </Button>

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Es una estimación pedagógica, no una certificación oficial. Podrás repetirlo
              cuando quieras.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (stage === 'result' && result) {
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

        <Card className="mt-7 border-primary/15 py-0 text-center">
          <CardContent className="p-7 sm:p-10">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="size-7" aria-hidden="true" />
            </span>
            <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
              Tu nivel estimado
            </p>
            <p className="mt-2 font-display text-7xl leading-none font-semibold tracking-[-0.06em]">
              {result.estimatedCefr}
            </p>
            <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
              Has acertado {result.correctCount} de {result.totalQuestions}. Tu ruta ya está
              preparada para empezar en el punto adecuado.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to="/app/learn">
                  Ver mi ruta
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => void handleStart()}
              >
                Repetir diagnóstico
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="mx-auto max-w-lg">
        <ErrorState
          title="No pudimos cargar la pregunta"
          description="Revisa tu conexión o vuelve a iniciar el diagnóstico."
          action={
            <Button type="button" onClick={() => void handleStart()}>
              <RotateCcw aria-hidden="true" />
              Repetir diagnóstico
            </Button>
          }
          secondaryAction={
            <Button asChild variant="outline">
              <Link to="/app">Volver a mi espacio</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const progress = ((questionNumber - 1) / 8) * 100;

  return (
    <div className="mx-auto max-w-2xl">
      <MobileBackButton to="/app" label="Salir del diagnóstico" />
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            <Target aria-hidden="true" />
            Diagnóstico
          </Badge>
          <span className="text-xs font-semibold text-muted-foreground">{item.skill}</span>
        </div>
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="hidden rounded-full sm:inline-flex"
        >
          <Link to="/app" aria-label="Salir del diagnóstico">
            <X aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="mt-4">
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-2.5 flex-1 rounded-full transition-colors duration-300',
                index < questionNumber - 1 && 'bg-primary',
                index === questionNumber - 1 && 'bg-[var(--chart-2)]',
                index > questionNumber - 1 && 'bg-secondary',
              )}
            />
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs font-bold text-muted-foreground">
          <span>
            Pregunta {questionNumber} de 8
          </span>
          <span>{Math.round(progress)}% completado</span>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${item.id}-${questionNumber}`}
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
              {item.content.prompt}
            </span>
            <h1 className="mt-4 font-display text-2xl leading-snug font-bold tracking-[-0.02em] text-balance sm:text-3xl">
              {item.content.question}
            </h1>
          </div>

          <div
            className="mt-4 grid gap-2.5"
            role="group"
            aria-label="Opciones de respuesta"
          >
            {item.content.options.map((option, index) => {
              const isSelected = selectedOption === option.id;
              const isCorrect = feedback?.correctOptionId === option.id;
              const isWrongSelection = Boolean(
                feedback && isSelected && !feedback.isCorrect,
              );

              return (
                <motion.button
                  key={option.id}
                  type="button"
                  data-testid="placement-option"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: Math.min(index * 0.04, 0.2),
                    duration: 0.22,
                    ease: easeOut,
                  }}
                  whileTap={!feedback && !submitting ? { scale: 0.99 } : undefined}
                  className={cn(
                    'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 bg-background/70 px-4 py-3 text-left text-base font-semibold transition-all sm:text-sm',
                    !feedback && isSelected && 'border-primary bg-secondary/70 shadow-sm',
                    !feedback && !isSelected && 'border-border hover:border-primary/30 hover:bg-muted',
                    isCorrect && 'border-emerald-600/30 bg-emerald-600/8 text-emerald-800',
                    isWrongSelection && 'border-destructive/30 bg-destructive/8 text-destructive',
                  )}
                  onClick={() => setSelectedOption(option.id)}
                  disabled={Boolean(feedback) || submitting}
                  aria-pressed={isSelected}
                >
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold uppercase',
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

          {!feedback ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/10 bg-secondary/60 p-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
                <Sparkles className="size-4" aria-hidden="true" />
              </span>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Responde con lo que ya sabes. No hay nota: el diagnóstico se adapta a ti.
              </p>
            </div>
          ) : null}

          {error ? (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>No pudimos guardar tu respuesta</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          {feedback ? (
            <Alert
              variant={feedback.isCorrect ? 'success' : 'destructive'}
              className="mt-4"
            >
              <AlertTitle className="flex items-center gap-2">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                ) : (
                  <XCircle className="size-4" aria-hidden="true" />
                )}
                {feedback.isCorrect ? 'Correcto' : 'Casi'}
              </AlertTitle>
              <AlertDescription>{feedback.explanation}</AlertDescription>
            </Alert>
          ) : null}

          <div className="mt-5">
            {feedback ? (
              <Button type="button" size="lg" className="w-full" onClick={handleNext}>
                {result ? 'Ver mi nivel' : 'Siguiente pregunta'}
                <ArrowRight aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => void handleAnswer()}
                disabled={!selectedOption || submitting}
              >
                {submitting ? <Spinner /> : <Check aria-hidden="true" />}
                Comprobar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 text-center">
        <Link
          to="/app"
          className="text-xs font-semibold text-muted-foreground underline-offset-4 hover:underline"
        >
          Salir del diagnóstico
        </Link>
      </div>
    </div>
  );
}
