import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

import { MobileBackButton } from '@/components/mobile-back-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { activityLabels } from './lesson-labels';
import { findMissedAnswers, type MissedAnswer } from './lesson-summary';
import { isPronunciationContent } from './types';
import type { CompleteLessonResult, LessonActivityView } from './types';

function SummaryResultCard({
  result,
  activities,
  onRetry,
}: {
  result: CompleteLessonResult;
  activities: LessonActivityView[];
  onRetry: () => void;
}) {
  return (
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
  );
}

function MissedAnswerCard({ missed }: { missed: MissedAnswer }) {
  const { item, feedback, selected, correct } = missed;

  return (
    <Card className="py-0">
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
            <p className="mt-1 font-semibold">{correct ?? feedback.correctOptionId ?? '—'}</p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {feedback.explanation}
        </p>
      </CardContent>
    </Card>
  );
}

export function LessonSummary({
  result,
  activities,
  onRetry,
}: {
  result: CompleteLessonResult;
  activities: LessonActivityView[];
  onRetry: () => void;
}) {
  const missed = findMissedAnswers(result, activities);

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

      <SummaryResultCard result={result} activities={activities} onRetry={onRetry} />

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
          missed.map((entry) => <MissedAnswerCard key={entry.item.id} missed={entry} />)
        )}
      </div>
    </div>
  );
}
