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
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { easeOut, questionVariants } from '@/features/learning/motion';
import type { PlacementItem } from '@/features/learning/types';
import type { PlacementState } from '@/features/placement/use-placement';
import { cn } from '@/lib/utils';

function BackToHome() {
  return (
    <>
      <MobileBackButton to="/app" label="Volver a tu espacio" />
      <Link
        to="/app"
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a tu espacio
      </Link>
    </>
  );
}

export function PlacementIntro({ state }: { state: PlacementState }) {
  return (
    <div className="mx-auto max-w-2xl">
      <BackToHome />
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

          {state.error ? (
            <Alert variant="destructive" className="mt-5">
              <AlertTitle>No pudimos empezar</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          ) : null}

          <Button
            size="lg"
            className="mt-7 w-full sm:w-auto"
            onClick={() => void state.handleStart()}
            disabled={state.stage === 'loading'}
          >
            {state.stage === 'loading' ? <Spinner /> : <Sparkles aria-hidden="true" />}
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

export function PlacementResult({ state }: { state: PlacementState }) {
  if (!state.result) {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <BackToHome />
      <Card className="mt-7 border-primary/15 py-0 text-center">
        <CardContent className="p-7 sm:p-10">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Tu nivel estimado
          </p>
          <p className="mt-2 font-display text-7xl leading-none font-semibold tracking-[-0.06em]">
            {state.result.estimatedCefr}
          </p>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Has acertado {state.result.correctCount} de {state.result.totalQuestions}. Tu
            ruta ya está preparada para empezar en el punto adecuado.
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
              onClick={() => void state.handleStart()}
            >
              Repetir diagnóstico
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function PlacementMissingQuestion({ state }: { state: PlacementState }) {
  return (
    <div className="mx-auto max-w-lg">
      <ErrorState
        title="No pudimos cargar la pregunta"
        description="Revisa tu conexión o vuelve a iniciar el diagnóstico."
        action={
          <Button type="button" onClick={() => void state.handleStart()}>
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

function PlacementProgress({ questionNumber }: { questionNumber: number }) {
  const progress = ((questionNumber - 1) / 8) * 100;

  return (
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
        <span>Pregunta {questionNumber} de 8</span>
        <span>{Math.round(progress)}% completado</span>
      </div>
    </div>
  );
}

function optionButtonTone(input: {
  hasFeedback: boolean;
  selected: boolean;
  isCorrect: boolean;
  isWrong: boolean;
}): string {
  if (input.isCorrect) {
    return 'border-emerald-600/30 bg-emerald-600/8 text-emerald-800';
  }
  if (input.isWrong) {
    return 'border-destructive/30 bg-destructive/8 text-destructive';
  }
  if (!input.hasFeedback && input.selected) {
    return 'border-primary bg-secondary/70 shadow-sm';
  }
  if (!input.hasFeedback) {
    return 'border-border hover:border-primary/30 hover:bg-muted';
  }
  return '';
}

function optionBadgeTone(input: {
  hasFeedback: boolean;
  selected: boolean;
  isCorrect: boolean;
  isWrong: boolean;
}): string {
  if (input.isCorrect) {
    return 'border-emerald-600 bg-emerald-600 text-white';
  }
  if (input.isWrong) {
    return 'border-destructive bg-destructive text-white';
  }
  if (!input.hasFeedback && input.selected) {
    return 'border-primary bg-primary text-primary-foreground';
  }
  return '';
}

function OptionIndicator({
  optionId,
  isCorrect,
  isWrong,
}: {
  optionId: string;
  isCorrect: boolean;
  isWrong: boolean;
}) {
  if (isCorrect) {
    return <Check className="size-4" />;
  }
  if (isWrong) {
    return <XCircle className="size-4" />;
  }
  return optionId;
}

function PlacementOption({
  option,
  index,
  feedback,
  selected,
  submitting,
  onSelect,
}: {
  option: PlacementItem['content']['options'][number];
  index: number;
  feedback: PlacementState['feedback'];
  selected: boolean;
  submitting: boolean;
  onSelect: () => void;
}) {
  const hasFeedback = Boolean(feedback);
  const isCorrect = feedback?.correctOptionId === option.id;
  const isWrong = Boolean(feedback && selected && !feedback.isCorrect);
  const state = { hasFeedback, selected, isCorrect, isWrong };

  return (
    <motion.button
      type="button"
      data-testid="placement-option"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.2), duration: 0.22, ease: easeOut }}
      whileTap={!hasFeedback && !submitting ? { scale: 0.99 } : undefined}
      className={cn(
        'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 bg-background/70 px-4 py-3 text-left text-base font-semibold transition-all sm:text-sm',
        optionButtonTone(state),
      )}
      onClick={onSelect}
      disabled={hasFeedback || submitting}
      aria-pressed={selected}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold uppercase',
          optionBadgeTone(state),
        )}
        aria-hidden="true"
      >
        <OptionIndicator optionId={option.id} isCorrect={isCorrect} isWrong={isWrong} />
      </span>
      {option.text}
    </motion.button>
  );
}

function PlacementOptions({
  item,
  state,
}: {
  item: PlacementItem;
  state: PlacementState;
}) {
  return (
    <div className="mt-4 grid gap-2.5" role="group" aria-label="Opciones de respuesta">
      {item.content.options.map((option, index) => (
        <PlacementOption
          key={option.id}
          option={option}
          index={index}
          feedback={state.feedback}
          selected={state.selectedOption === option.id}
          submitting={state.submitting}
          onSelect={() => state.setSelectedOption(option.id)}
        />
      ))}
    </div>
  );
}

function PlacementFeedback({ state }: { state: PlacementState }) {
  return (
    <>
      {!state.feedback ? (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/10 bg-secondary/60 p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Responde con lo que ya sabes. No hay nota: el diagnóstico se adapta a ti.
          </p>
        </div>
      ) : null}

      {state.error ? (
        <Alert variant="destructive" className="mt-4">
          <AlertTitle>No pudimos guardar tu respuesta</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      {state.feedback ? (
        <Alert variant={state.feedback.isCorrect ? 'success' : 'destructive'} className="mt-4">
          <AlertTitle className="flex items-center gap-2">
            {state.feedback.isCorrect ? (
              <CheckCircle2 className="size-4" aria-hidden="true" />
            ) : (
              <XCircle className="size-4" aria-hidden="true" />
            )}
            {state.feedback.isCorrect ? 'Correcto' : 'Casi'}
          </AlertTitle>
          <AlertDescription>{state.feedback.explanation}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

function QuestionActions({ state }: { state: PlacementState }) {
  return (
    <div className="mt-5">
      {state.feedback ? (
        <Button type="button" size="lg" className="w-full" onClick={state.handleNext}>
          {state.result ? 'Ver mi nivel' : 'Siguiente pregunta'}
          <ArrowRight aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="button"
          size="lg"
          className="w-full"
          onClick={() => void state.handleAnswer()}
          disabled={!state.selectedOption || state.submitting}
        >
          {state.submitting ? <Spinner /> : <Check aria-hidden="true" />}
          Comprobar
        </Button>
      )}
    </div>
  );
}

export function PlacementQuestion({ state }: { state: PlacementState }) {
  const item = state.item;

  if (!item) {
    return null;
  }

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

      <PlacementProgress questionNumber={state.questionNumber} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${item.id}-${state.questionNumber}`}
          variants={questionVariants}
          initial={state.reducedMotion ? false : 'enter'}
          animate="center"
          exit={state.reducedMotion ? undefined : 'exit'}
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

              <PlacementOptions item={item} state={state} />
              <PlacementFeedback state={state} />
              <QuestionActions state={state} />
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
