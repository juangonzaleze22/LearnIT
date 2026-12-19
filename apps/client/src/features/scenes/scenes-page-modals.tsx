import { IonContent, IonModal } from '@ionic/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SCENARIO_CATEGORY_LABELS } from '@/features/scenes/scenario-categories';
import { ScenesFilterChoices } from '@/features/scenes/scenes-page-controls';
import type { useScenesPage } from '@/features/scenes/use-scenes-page';

type ScenesPageState = ReturnType<typeof useScenesPage>;

export function ScenesFiltersSheet({ page }: { page: ScenesPageState }) {
  return (
    <IonModal
      isOpen={page.filtersOpen}
      onDidDismiss={() => page.setFiltersOpen(false)}
      initialBreakpoint={0.72}
      breakpoints={[0, 0.72, 1]}
      handle
      className="scenes-sheet"
    >
      <IonContent className="scenes-sheet-content">
        <div className="flex min-h-full flex-col gap-5 bg-background px-5 pt-1 pb-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
              Filtros
            </h2>
            {page.activeFilterCount > 0 ? (
              <button
                type="button"
                onClick={page.clearFilters}
                className="rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors active:bg-muted"
              >
                Limpiar
              </button>
            ) : null}
          </div>

          <ScenesFilterChoices page={page} />

          <Button
            type="button"
            size="lg"
            className="mt-1 w-full"
            onClick={() => page.setFiltersOpen(false)}
          >
            Ver {page.filtered.length}{' '}
            {page.filtered.length === 1 ? 'escenario' : 'escenarios'}
          </Button>
        </div>
      </IonContent>
    </IonModal>
  );
}

function SearchResults({ page }: { page: ScenesPageState }) {
  const query = page.search.trim();

  if (!query) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        Escribe para buscar entre {page.allScenarios.length}{' '}
        {page.allScenarios.length === 1 ? 'escenario' : 'escenarios'}.
      </p>
    );
  }

  if (page.filtered.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        No hay escenarios con esa búsqueda.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {page.filtered.map((scenario) => (
        <li key={scenario.id}>
          <Link
            to={`/app/scenes/${scenario.id}`}
            onClick={() => page.setSearchOpen(false)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors active:bg-secondary/60"
          >
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <Badge variant="secondary">
                  {scenario.cefrMin}–{scenario.cefrMax}
                </Badge>
                <span className="text-[0.6rem] font-bold tracking-[0.12em] text-[var(--chart-1)] uppercase">
                  {SCENARIO_CATEGORY_LABELS[scenario.category]}
                </span>
              </span>
              <span className="mt-1 block truncate font-display text-base font-semibold">
                {scenario.title}
              </span>
              <span className="mt-0.5 block line-clamp-1 text-xs text-muted-foreground">
                {scenario.contextEs}
              </span>
            </span>
            <ArrowRight
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ScenesSearchSheet({ page }: { page: ScenesPageState }) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <IonModal
      isOpen={page.searchOpen}
      onDidDismiss={() => page.setSearchOpen(false)}
      onDidPresent={() => searchInputRef.current?.focus()}
      initialBreakpoint={0.85}
      breakpoints={[0, 0.85, 1]}
      handle
      className="scenes-sheet"
    >
      <IonContent className="scenes-sheet-content">
        <div className="flex min-h-full flex-col gap-4 bg-background px-5 pt-1 pb-8">
          <h2 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
            Buscar escenarios
          </h2>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={page.search}
              onChange={(event) => page.setSearch(event.target.value)}
              placeholder="Buscar situación o categoría..."
              aria-label="Buscar escenarios"
              className="h-11 w-full rounded-full border border-input bg-background/70 pr-10 pl-10 text-sm font-semibold outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
            />
            {page.search ? (
              <button
                type="button"
                onClick={() => page.setSearch('')}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-3 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <SearchResults page={page} />
        </div>
      </IonContent>
    </IonModal>
  );
}
