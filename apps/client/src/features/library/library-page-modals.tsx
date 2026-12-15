import { IonContent, IonModal } from '@ionic/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { categoryLabel } from '@/features/library/library-categories';
import { LEVEL_LABELS } from '@/features/library/library-filters';
import { FilterChip } from '@/features/library/library-page-parts';
import type { useLibraryPage } from '@/features/library/use-library-page';

type Library = ReturnType<typeof useLibraryPage>;

export function LibraryFiltersSheet({ library }: { library: Library }) {
  const categories = library.catalog.data?.categories ?? [];

  return (
    <IonModal
      isOpen={library.filtersOpen}
      onDidDismiss={() => library.setFiltersOpen(false)}
      initialBreakpoint={0.7}
      breakpoints={[0, 0.7, 1]}
      handle
      className="library-sheet"
    >
      <IonContent className="library-sheet-content">
        <div className="flex min-h-full flex-col gap-5 bg-background px-5 pt-1 pb-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
              Filtros
            </h2>
            {library.activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={library.clearFilters}
                className="rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors active:bg-muted"
              >
                Limpiar
              </button>
            ) : null}
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-muted-foreground">Dificultad</p>
            <div className="flex flex-wrap gap-2">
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
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-muted-foreground">Categoría</p>
            <div className="flex flex-wrap gap-2">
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
          </div>

          <Button
            type="button"
            size="lg"
            className="mt-1 w-full"
            onClick={() => library.setFiltersOpen(false)}
          >
            Ver {library.filtered.length} {library.filtered.length === 1 ? 'tema' : 'temas'}
          </Button>
        </div>
      </IonContent>
    </IonModal>
  );
}

function SearchResults({ library }: { library: Library }) {
  const searchQuery = library.search.trim();

  if (!searchQuery) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        Escribe para buscar entre {library.topics.length}{' '}
        {library.topics.length === 1 ? 'tema' : 'temas'}.
      </p>
    );
  }

  if (library.filtered.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        No hay temas con esa búsqueda.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {library.filtered.map((topic) => (
        <li key={topic.id}>
          <Link
            to={`/app/library/${topic.slug}`}
            onClick={() => library.setSearchOpen(false)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors active:bg-secondary/60"
          >
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <Badge variant="secondary">{topic.cefrLevel}</Badge>
                <span className="text-[0.6rem] font-bold tracking-[0.12em] text-[var(--chart-1)] uppercase">
                  {categoryLabel(topic.category)}
                </span>
              </span>
              <span className="mt-1 block truncate font-display text-base font-semibold">
                {topic.title}
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LibrarySearchSheet({ library }: { library: Library }) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <IonModal
      isOpen={library.searchOpen}
      onDidDismiss={() => library.setSearchOpen(false)}
      onDidPresent={() => searchInputRef.current?.focus()}
      initialBreakpoint={0.85}
      breakpoints={[0, 0.85, 1]}
      handle
      className="library-sheet"
    >
      <IonContent className="library-sheet-content">
        <div className="flex min-h-full flex-col gap-4 bg-background px-5 pt-1 pb-8">
          <h2 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
            Buscar temas
          </h2>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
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
          <SearchResults library={library} />
        </div>
      </IonContent>
    </IonModal>
  );
}
