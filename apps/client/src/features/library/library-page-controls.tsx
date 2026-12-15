import {
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { createPortal } from 'react-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { categoryLabel } from '@/features/library/library-categories';
import { LEVEL_LABELS } from '@/features/library/library-filters';
import { FilterChip, TopicCard } from '@/features/library/library-page-parts';
import type { useLibraryPage } from '@/features/library/use-library-page';
import { cn } from '@/lib/utils';

type Library = ReturnType<typeof useLibraryPage>;

function FilterChoices({
  library,
}: {
  library: Pick<
    Library,
    | 'level'
    | 'setLevel'
    | 'availableLevels'
    | 'category'
    | 'setCategory'
    | 'catalog'
  >;
}) {
  const categories = library.catalog.data?.categories ?? [];

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold text-muted-foreground">Dificultad:</span>
        <FilterChip active={library.level === 'ALL'} onClick={() => library.setLevel('ALL')}>
          Todos
        </FilterChip>
        {library.availableLevels.map((item) => (
          <FilterChip
            key={item}
            active={library.level === item}
            onClick={() => library.setLevel(item)}
          >
            {item} · {LEVEL_LABELS[item]}
          </FilterChip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold text-muted-foreground">Categoría:</span>
        <FilterChip
          active={library.category === 'ALL'}
          onClick={() => library.setCategory('ALL')}
        >
          Todas
        </FilterChip>
        {categories.map((item) => (
          <FilterChip
            key={item}
            active={library.category === item}
            onClick={() => library.setCategory(item)}
          >
            {categoryLabel(item)}
          </FilterChip>
        ))}
      </div>
    </>
  );
}

export function LibraryDesktopFilters({ library }: { library: Library }) {
  return (
    <div className="order-4 hidden space-y-3 sm:block">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="library-search"
            type="search"
            value={library.search}
            onChange={(event) => library.setSearch(event.target.value)}
            placeholder="Buscar tema o categoría..."
            aria-label="Buscar temas"
            className="h-11 w-full rounded-full border border-input bg-background/70 pr-10 pl-10 text-sm font-semibold outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
          />
          {library.search ? (
            <button
              type="button"
              onClick={() => library.setSearch('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <FilterChip
          active={library.onlyFavorites}
          onClick={() => library.setOnlyFavorites((value) => !value)}
        >
          <span className="inline-flex items-center gap-1.5">
            <Star
              className={cn('size-3.5', library.onlyFavorites && 'fill-current')}
              aria-hidden="true"
            />
            Favoritos
            {library.favoriteCount > 0 ? ` (${library.favoriteCount})` : ''}
          </span>
        </FilterChip>
      </div>
      <FilterChoices library={library} />
    </div>
  );
}

export function LibraryMobileFilterBar({ library }: { library: Library }) {
  return (
    <div className="order-4 flex items-center gap-2 sm:hidden">
      <button
        type="button"
        onClick={() => library.setFiltersOpen(true)}
        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-background/70 px-4 text-sm font-bold text-foreground transition-colors active:bg-secondary/70"
      >
        <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
        Filtros
        {library.activeFilterCount > 0 ? (
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
            {library.activeFilterCount}
          </span>
        ) : null}
      </button>
      {library.activeFilterCount > 0 ? (
        <button
          type="button"
          onClick={library.clearFilters}
          className="h-10 shrink-0 rounded-full px-3 text-xs font-bold text-muted-foreground transition-colors active:bg-muted"
        >
          Limpiar
        </button>
      ) : null}
    </div>
  );
}

export function LibraryHeaderActions({ library }: { library: Library }) {
  if (!library.headerActionsTarget) {
    return null;
  }

  const searchQuery = library.search.trim();

  return createPortal(
    <>
      <button
        type="button"
        onClick={() => library.setSearchOpen(true)}
        aria-label="Buscar temas"
        className="relative flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Search className="size-[1.15rem]" aria-hidden="true" />
        {searchQuery ? (
          <span
            className="absolute top-2 right-2 size-1.5 rounded-full bg-primary"
            aria-hidden="true"
          />
        ) : null}
      </button>
      <button
        type="button"
        onClick={() => library.setOnlyFavorites((value) => !value)}
        aria-pressed={library.onlyFavorites}
        aria-label={
          library.onlyFavorites ? 'Quitar filtro de favoritos' : 'Ver solo favoritos'
        }
        className={cn(
          'flex size-9 items-center justify-center rounded-full transition-colors',
          library.onlyFavorites
            ? 'bg-secondary text-secondary-foreground'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <Star
          className={cn('size-[1.15rem]', library.onlyFavorites && 'fill-current')}
          aria-hidden="true"
        />
      </button>
    </>,
    library.headerActionsTarget,
  );
}

export function LibraryTopicGroups({ library }: { library: Library }) {
  if (library.grouped.length === 0) {
    return (
      <Alert className="order-5">
        <AlertTitle>No hay temas con esos filtros</AlertTitle>
        <AlertDescription>
          Prueba con otra búsqueda, dificultad o categoría para ver más material.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="order-5 space-y-8">
      {library.grouped.map((group) => (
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
                onToggleFavorite={(slug) => library.toggleFavorite.mutate(slug)}
                favoritePending={
                  library.toggleFavorite.isPending &&
                  library.toggleFavorite.variables === topic.slug
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function LibraryHero() {
  return (
    <div className="order-1">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
          Biblioteca de estudio
        </p>
        <Badge variant="outline">Material de apoyo</Badge>
      </div>
      <h1 className="mt-2.5 max-w-[18ch] font-display text-[2rem] leading-[0.98] font-semibold tracking-[-0.045em] text-balance sm:mt-3 sm:text-6xl">
        Tu guía de inglés, tema por tema.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
        Explicaciones claras, ejemplos con pronunciación y un cuestionario al final para
        practicar lo que acabas de estudiar.
      </p>
    </div>
  );
}

export { FilterChoices };
