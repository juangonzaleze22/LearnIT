import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { useCompleteLesson, useLesson } from '@/features/learning/learning-api';
import type { ActivityType, CompleteLessonResult } from '@/features/learning/types';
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
  const completeLesson = useCompleteLesson(lessonId);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState<CompleteLessonResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function scrollTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit() {
    if (!lesson.data) {
      return;
    }

    setError(null);

    try {
      const response = await completeLesson.mutateAsync(
        Object.entries(answers).map(([activityId, optionId]) => ({
          activityId,
          optionId,
        })),
      );
      setResult(response);
      scrollTop();
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : 'No pudimos comprobar la lección.',
      );
    }
  }

  function retryLesson() {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
    setError(null);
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
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <Alert variant="destructive">
          <AlertTitle>No pudimos abrir esta lección</AlertTitle>
          <AlertDescription>
            {lesson.error instanceof ApiError
              ? lesson.error.message
              : 'Puede que todavía esté bloqueada.'}
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline">
          <Link to="/app/learn">
            <ArrowLeft aria-hidden="true" />
            Volver a la ruta
          </Link>
        </Button>
      </div>
    );
  }

  if (!lesson.data) {
    return null;
  }

  const activities = lesson.data.activities;
  const total = activities.length;

  if (total === 0) {
    return (
      <Alert>
        <AlertTitle>Esta lección todavía no tiene preguntas</AlertTitle>
        <AlertDescription>
          Vuelve a la ruta y elige otra lección mientras preparamos el contenido.
        </AlertDescription>
      </Alert>
    );
  }

  const safeIndex = Math.min(currentIndex, Math.max(total - 1, 0));
  const activity = activities[safeIndex];
  const selectedOption = activity ? answers[activity.id] : undefined;
  const isLast = safeIndex === total - 1;
  const answeredCount = Object.keys(answers).length;

  if (result) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Link
          to="/app/learn"
          className="inline-flex items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground"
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
                'mx-auto flex size-16 items-center justify-center rounded-full',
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
                ? `Has acertado ${result.correctCount} de ${result.totalCount}. La siguiente lección ya está disponible.`
                : `Has acertado ${result.correctCount} de ${result.totalCount}. Necesitas un 80%. Tus errores ya están en Repaso.`}
            </p>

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
                onClick={retryLesson}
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
          {activities.map((item) => {
            const feedback = result.feedback.find(
              (entry) => entry.activityId === item.id,
            );

            if (!feedback) {
              return null;
            }

            return (
              <Card key={item.id} className="py-0">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                        feedback.isCorrect
                          ? 'bg-primary/10 text-primary'
                          : 'bg-destructive/10 text-destructive',
                      )}
                    >
                      {feedback.isCorrect ? (
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p className="font-bold">{item.content.question}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {feedback.explanation}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  const progressPercent = total ? (answeredCount / total) * 100 : 0;

  function goTo(index: number) {
    setCurrentIndex(Math.min(Math.max(index, 0), Math.max(total - 1, 0)));
    setError(null);
    scrollTop();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{lesson.data.section.cefrLevel}</Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            {lesson.data.title} · {lesson.data.estimatedMinutes} min
          </span>
        </div>
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link to="/app/learn" aria-label="Salir de la lección">
            <X aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="mt-4">
        <div className="flex gap-1" aria-hidden="true">
          {activities.map((item, index) => (
            <span
              key={item.id}
              className={cn(
                'h-2.5 flex-1 rounded-full transition-colors duration-300',
                index < safeIndex && 'bg-primary',
                index === safeIndex && 'bg-[var(--chart-2)]',
                index > safeIndex && 'bg-secondary',
              )}
            />
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 text-xs font-bold text-muted-foreground">
          <span>
            Pregunta {safeIndex + 1} de {total}
          </span>
          <span>{Math.round(progressPercent)}% respondido</span>
        </div>
      </div>

      <Card className="mt-5 py-0">
        <CardContent className="p-5 sm:p-7">
          <div className="rounded-2xl border border-border bg-background/60 p-5 text-center sm:p-7">
            <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">
              {activityLabels[activity.type]}
            </span>
            <p className="mt-4 text-sm font-semibold text-muted-foreground">
              {activity.content.prompt}
            </p>
            <h1 className="mt-2 font-display text-2xl leading-snug font-bold tracking-[-0.02em] text-balance sm:text-3xl">
              {activity.content.question}
            </h1>
          </div>

          <div
            className="mt-4 grid gap-2.5"
            role="group"
            aria-label={`Opciones para la pregunta ${safeIndex + 1}`}
          >
            {activity.content.options.map((option) => {
              const selected = selectedOption === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  data-testid="lesson-option"
                  onClick={() =>
                    setAnswers((current) => ({
                      ...current,
                      [activity.id]: option.id,
                    }))
                  }
                  aria-pressed={selected}
                  className={cn(
                    'flex min-h-14 items-center rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all',
                    selected
                      ? 'border-primary bg-secondary/70 text-foreground shadow-sm'
                      : 'border-border bg-background/60 hover:border-primary/30 hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'mr-3 flex size-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold uppercase',
                      selected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-muted-foreground',
                    )}
                    aria-hidden="true"
                  >
                    {selected ? <Check className="size-4" /> : option.id}
                  </span>
                  {option.text}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-primary/10 bg-secondary/60 p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-sm">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {isLast
                ? 'Última pregunta. Al comprobar verás tu resultado y las explicaciones.'
                : 'Sin prisa: elige la opción que mejor complete la frase. Puedes cambiarla antes de continuar.'}
            </p>
          </div>

          {error ? (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>No pudimos comprobar la lección</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}

          <Button
            type="button"
            size="lg"
            className="mt-5 w-full"
            disabled={
              !selectedOption ||
              completeLesson.isPending ||
              (isLast && answeredCount === 0)
            }
            onClick={() => (isLast ? void handleSubmit() : goTo(safeIndex + 1))}
          >
            {completeLesson.isPending ? (
              <Spinner />
            ) : isLast ? (
              <Check aria-hidden="true" />
            ) : (
              <ArrowRight aria-hidden="true" />
            )}
            {isLast ? 'Comprobar lección' : 'Siguiente pregunta'}
          </Button>

          <div className="mt-2 flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={safeIndex === 0}
              onClick={() => goTo(safeIndex - 1)}
            >
              <ArrowLeft aria-hidden="true" />
              Anterior
            </Button>
            {!isLast ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => goTo(safeIndex + 1)}
              >
                Saltar por ahora
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Necesitas al menos un 80% para desbloquear la siguiente lección.
      </p>
    </div>
  );
}
