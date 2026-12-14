import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  ListChecks,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-provider';
import {
  useLibraryCatalog,
  useToggleLibraryFavorite,
} from '@/features/library/library-api';
import { categoryLabel } from '@/features/library/library-categories';
import type { LibraryTopicSummary } from '@/features/library/types';
import { cn } from '@/lib/utils';

function normalizeSearch(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
const LEVEL_LABELS: Record<string, string> = {
  A1: 'Básico',
  A2: 'Elemental',
  B1: 'Intermedio',
  B2: 'Intermedio alto',
  C1: 'Avanzado',
};

function FilterChip({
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

function TopicCard({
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

export function LibraryPage() {
  const catalog = useLibraryCatalog();
  const toggleFavorite = useToggleLibraryFavorite();
  const { user } = useAuth();
  const [level, setLevel] = useState<string>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const topics = useMemo(() => catalog.data?.topics ?? [], [catalog.data?.topics]);
  const availableLevels = useMemo(
    () => LEVEL_ORDER.filter((item) => topics.some((topic) => topic.cefrLevel === item)),
    [topics],
  );
  const filtered = useMemo(() => {
    const query = normalizeSearch(search.trim());

    return topics.filter((topic) => {
      const haystack = normalizeSearch(
        `${topic.title} ${topic.summary} ${categoryLabel(topic.category)} ${topic.cefrLevel}`,
      );

      return (
        (level === 'ALL' || topic.cefrLevel === level) &&
        (category === 'ALL' || topic.category === category) &&
        (!onlyFavorites || topic.favorite) &&
        (!query || haystack.includes(query))
      );
    });
  }, [category, level, onlyFavorites, search, topics]);
  const grouped = useMemo(
    () =>
      LEVEL_ORDER.map((item) => ({
        level: item,
        topics: filtered.filter((topic) => topic.cefrLevel === item),
      })).filter((group) => group.topics.length > 0),
    [filtered],
  );

  if (catalog.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Abriendo la biblioteca
      </div>
    );
  }

  if (catalog.isError) {
    return (
      <ErrorState
        title="No pudimos abrir la biblioteca"
        description="Revisa tu conexión e inténtalo de nuevo."
        action={
          <Button type="button" onClick={() => void catalog.refetch()}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        }
      />
    );
  }

  if (!catalog.data) {
    return null;
  }

  const { summary, categories } = catalog.data;
  const inProgress = topics.find((topic) => topic.status === 'IN_PROGRESS') ?? null;
  const recommended =
    inProgress ??
    topics.find(
      (topic) =>
        topic.status !== 'COMPLETED' && topic.cefrLevel === user?.estimatedCefr,
    ) ??
    topics.find((topic) => topic.status !== 'COMPLETED') ??
    topics[0] ??
    null;
  const recommendedLabel = inProgress
    ? 'Continúa donde ibas'
    : user?.estimatedCefr && recommended?.cefrLevel === user.estimatedCefr
      ? 'Recomendado para tu nivel'
      : 'Recomendado para empezar';
  const favoriteCount = topics.filter((topic) => topic.favorite).length;

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Biblioteca de estudio
          </p>
          <Badge variant="outline">Material de apoyo</Badge>
        </div>
        <h1 className="mt-3 max-w-[18ch] font-display text-4xl leading-[0.96] font-semibold tracking-[-0.045em] text-balance sm:text-6xl">
          Tu guía de inglés, tema por tema.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Explicaciones claras, ejemplos con pronunciación y un cuestionario al final para
          practicar lo que acabas de estudiar.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="pop-card gap-0 py-0">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="module-lavender flex size-11 items-center justify-center rounded-2xl text-foreground">
              <BookOpen className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl leading-none font-semibold">
                {summary.totalTopics}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                temas disponibles
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="pop-card gap-0 py-0">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="module-mint flex size-11 items-center justify-center rounded-2xl text-foreground">
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl leading-none font-semibold">
                {summary.completedTopics}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                temas dominados
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="pop-card gap-0 py-0">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="module-peach flex size-11 items-center justify-center rounded-2xl text-foreground">
              <ListChecks className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl leading-none font-semibold">
                {summary.startedTopics}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                temas empezados
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="pop-card gap-0 py-0">
          <CardContent className="flex items-center gap-3 p-4">
            <span className="module-butter flex size-11 items-center justify-center rounded-2xl text-foreground">
              <Star className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-2xl leading-none font-semibold">
                {summary.favoriteTopics}
              </p>
              <p className="mt-1 text-xs font-semibold text-muted-foreground">
                temas favoritos
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {recommended ? (
        <Card className="pop-card module-lavender overflow-hidden border-0 py-0">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <p className="text-[0.65rem] font-bold tracking-[0.14em] text-foreground/60 uppercase">
                {recommendedLabel}
              </p>
              <p className="mt-1.5 font-display text-2xl leading-tight font-semibold tracking-[-0.02em]">
                {recommended.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground/70">
                {recommended.summary}
              </p>
            </div>
            <Button asChild size="lg" className="shrink-0 self-start sm:self-auto">
              <Link to={`/app/library/${recommended.slug}`}>
                {inProgress ? 'Seguir estudiando' : 'Empezar tema'}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="library-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar tema o categoría..."
              aria-label="Buscar temas"
              className="h-11 w-full rounded-full border border-input bg-background/70 pr-10 pl-10 text-sm font-semibold outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <FilterChip active={onlyFavorites} onClick={() => setOnlyFavorites((value) => !value)}>
            <span className="inline-flex items-center gap-1.5">
              <Star
                className={cn('size-3.5', onlyFavorites && 'fill-current')}
                aria-hidden="true"
              />
              Favoritos{favoriteCount > 0 ? ` (${favoriteCount})` : ''}
            </span>
          </FilterChip>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-bold text-muted-foreground">Dificultad:</span>
          <FilterChip active={level === 'ALL'} onClick={() => setLevel('ALL')}>
            Todos
          </FilterChip>
          {availableLevels.map((item) => (
            <FilterChip key={item} active={level === item} onClick={() => setLevel(item)}>
              {item} · {LEVEL_LABELS[item]}
            </FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-bold text-muted-foreground">Categoría:</span>
          <FilterChip active={category === 'ALL'} onClick={() => setCategory('ALL')}>
            Todas
          </FilterChip>
          {categories.map((item) => (
            <FilterChip
              key={item}
              active={category === item}
              onClick={() => setCategory(item)}
            >
              {categoryLabel(item)}
            </FilterChip>
          ))}
        </div>
      </div>

      {grouped.length === 0 ? (
        <Alert>
          <AlertTitle>No hay temas con esos filtros</AlertTitle>
          <AlertDescription>
            Prueba con otra búsqueda, dificultad o categoría para ver más material.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-8">
          {grouped.map((group) => (
            <section key={group.level} className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary font-display text-lg font-semibold text-secondary-foreground">
                  {group.level}
                </span>
                <div>
                  <h2 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
                    {LEVEL_LABELS[group.level]}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">
                    {group.topics.length} {group.topics.length === 1 ? 'tema' : 'temas'}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {group.topics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    topic={topic}
                    onToggleFavorite={(slug) => toggleFavorite.mutate(slug)}
                    favoritePending={
                      toggleFavorite.isPending &&
                      toggleFavorite.variables === topic.slug
                    }
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
