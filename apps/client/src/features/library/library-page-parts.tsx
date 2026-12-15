import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  ListChecks,
  RotateCcw,
  Star,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { categoryLabel } from '@/features/library/library-categories';
import type { LibraryTopicSummary } from '@/features/library/types';
import { cn } from '@/lib/utils';

export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors',
        active
          ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
          : 'border-border bg-background/70 text-muted-foreground hover:border-primary/25 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

export function TopicCard({
  topic,
  onToggleFavorite,
  favoritePending,
}: {
  topic: LibraryTopicSummary;
  onToggleFavorite: (slug: string) => void;
  favoritePending: boolean;
}) {
  const completed = topic.status === 'COMPLETED';

  return (
    <div className="relative">
      <Link
        to={`/app/library/${topic.slug}`}
        className="pop-card group flex h-full flex-col justify-between gap-4 rounded-[1.5rem] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 pr-10">
            <Badge variant="secondary">{topic.cefrLevel}</Badge>
            <span className="text-[0.65rem] font-bold tracking-[0.12em] text-[var(--chart-1)] uppercase">
              {categoryLabel(topic.category)}
            </span>
            {completed ? (
              <span className="ml-auto inline-flex items-center gap-1 text-[0.68rem] font-bold text-emerald-700">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                {topic.bestScore ?? 100}%
              </span>
            ) : topic.status === 'IN_PROGRESS' ? (
              <span className="ml-auto text-[0.68rem] font-bold text-muted-foreground">
                En curso
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 font-display text-2xl leading-tight font-semibold tracking-[-0.02em]">
            {topic.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {topic.summary}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3.5" aria-hidden="true" />
              {topic.estimatedMinutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              <ListChecks className="size-3.5" aria-hidden="true" />
              {topic.questionCount} preguntas
            </span>
          </span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </Link>
      <button
        type="button"
        onClick={() => onToggleFavorite(topic.slug)}
        disabled={favoritePending}
        aria-pressed={topic.favorite}
        aria-label={
          topic.favorite
            ? `Quitar de favoritos: ${topic.title}`
            : `Agregar a favoritos: ${topic.title}`
        }
        className="absolute top-4 right-4 z-10 flex size-9 items-center justify-center rounded-full border border-border bg-background/85 text-muted-foreground backdrop-blur transition-colors hover:text-primary disabled:opacity-50"
      >
        <Star
          className={cn(
            'size-4',
            topic.favorite && 'fill-[var(--chart-4)] text-[var(--chart-4)]',
          )}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

export function LibraryLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
      <Spinner />
      Abriendo la biblioteca
    </div>
  );
}

export function LibraryError({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorState
      title="No pudimos abrir la biblioteca"
      description="Revisa tu conexión e inténtalo de nuevo."
      action={
        <Button type="button" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Reintentar
        </Button>
      }
    />
  );
}

export function LibraryStats({
  summary,
}: {
  summary: {
    totalTopics: number;
    completedTopics: number;
    startedTopics: number;
    favoriteTopics: number;
  };
}) {
  const stats = [
    {
      label: 'Disponibles',
      desktopLabel: 'temas disponibles',
      value: summary.totalTopics,
      icon: BookOpen,
      tone: 'module-lavender',
    },
    {
      label: 'Dominados',
      desktopLabel: 'temas dominados',
      value: summary.completedTopics,
      icon: CheckCircle2,
      tone: 'module-mint',
    },
    {
      label: 'Empezados',
      desktopLabel: 'temas empezados',
      value: summary.startedTopics,
      icon: ListChecks,
      tone: 'module-peach',
    },
    {
      label: 'Favoritos',
      desktopLabel: 'temas favoritos',
      value: summary.favoriteTopics,
      icon: Star,
      tone: 'module-butter',
    },
  ];

  return (
    <>
      <Card className="pop-card order-2 gap-0 py-0 sm:hidden">
        <CardContent className="grid grid-cols-4 divide-x divide-border px-2 py-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center gap-1 px-1 text-center"
            >
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-lg text-foreground',
                  stat.tone,
                )}
              >
                <stat.icon className="size-3.5" aria-hidden="true" />
              </span>
              <p className="font-display text-lg leading-none font-semibold">
                {stat.value}
              </p>
              <p className="text-[0.6rem] leading-tight font-semibold text-muted-foreground">
                {stat.label}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="order-2 hidden gap-3 sm:order-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="pop-card gap-0 py-0">
            <CardContent className="flex items-center gap-3 p-4">
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-2xl text-foreground',
                  stat.tone,
                )}
              >
                <stat.icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-2xl leading-none font-semibold">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {stat.desktopLabel}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

export function RecommendedCard({
  label,
  topic,
  inProgress,
}: {
  label: string;
  topic: LibraryTopicSummary;
  inProgress: boolean;
}) {
  return (
    <Card className="pop-card module-lavender order-3 overflow-hidden border-0 py-0 sm:order-2">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <p className="text-[0.65rem] font-bold tracking-[0.14em] text-foreground/60 uppercase">
            {label}
          </p>
          <p className="mt-1.5 font-display text-2xl leading-tight font-semibold tracking-[-0.02em]">
            {topic.title}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/70">
            {topic.summary}
          </p>
        </div>
        <Button asChild size="lg" className="shrink-0 self-start sm:self-auto">
          <Link to={`/app/library/${topic.slug}`}>
            {inProgress ? 'Seguir estudiando' : 'Empezar tema'}
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
