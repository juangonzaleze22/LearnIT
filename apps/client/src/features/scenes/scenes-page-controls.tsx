import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import {
  CEFR_ORDER,
  SCENARIO_CATEGORY_LABELS,
} from '@/features/scenes/scenario-categories';
import type { useScenesPage } from '@/features/scenes/use-scenes-page';
import { cn } from '@/lib/utils';

type ScenesPageState = ReturnType<typeof useScenesPage>;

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
        'rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
        active
          ? 'border-primary bg-primary text-primary-foreground'
          : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

export function ScenesFilterChoices({ page }: { page: ScenesPageState }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold text-muted-foreground">
          Dificultad:
        </span>
        {page.userLevel ? (
          <FilterChip
            active={page.levelFilter === 'MINE'}
            onClick={() => page.setLevelFilter('MINE')}
          >
            Tu nivel ({page.userLevel})
          </FilterChip>
        ) : null}
        <FilterChip
          active={page.effectiveLevel === 'ALL'}
          onClick={() => page.setLevelFilter('ALL')}
        >
          Todos
        </FilterChip>
        {CEFR_ORDER.map((level) => (
          <FilterChip
            key={level}
            active={page.levelFilter === level}
            onClick={() => page.setLevelFilter(level)}
          >
            {level}
          </FilterChip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold text-muted-foreground">
          Categoría:
        </span>
        <FilterChip
          active={page.category === 'ALL'}
          onClick={() => page.setCategory('ALL')}
        >
          Todas
        </FilterChip>
        {page.categories.map((category) => (
          <FilterChip
            key={category}
            active={page.category === category}
            onClick={() => page.setCategory(category)}
          >
            {SCENARIO_CATEGORY_LABELS[category]}
          </FilterChip>
        ))}
      </div>
    </>
  );
}

export function ScenesDesktopFilters({ page }: { page: ScenesPageState }) {
  return (
    <div className="order-4 hidden space-y-3 sm:block">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="scenes-search"
            type="search"
            value={page.search}
            onChange={(event) => page.setSearch(event.target.value)}
            placeholder="Buscar escenario o situación..."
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
        {page.activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={page.clearFilters}
            className="self-start rounded-full px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:self-auto"
          >
            Limpiar filtros
          </button>
        ) : null}
      </div>
      <ScenesFilterChoices page={page} />
    </div>
  );
}

export function ScenesMobileFilterBar({ page }: { page: ScenesPageState }) {
  return (
    <div className="order-4 flex items-center gap-2 sm:hidden">
      <button
        type="button"
        onClick={() => page.setFiltersOpen(true)}
        className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-background/70 px-4 text-sm font-bold text-foreground transition-colors active:bg-secondary/70"
      >
        <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
        Filtros
        {page.activeFilterCount > 0 ? (
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground">
            {page.activeFilterCount}
          </span>
        ) : null}
      </button>
      {page.activeFilterCount > 0 ? (
        <button
          type="button"
          onClick={page.clearFilters}
          className="h-10 shrink-0 rounded-full px-3 text-xs font-bold text-muted-foreground transition-colors active:bg-muted"
        >
          Limpiar
        </button>
      ) : null}
    </div>
  );
}

export function ScenesHeaderActions({ page }: { page: ScenesPageState }) {
  if (!page.headerActionsTarget) {
    return null;
  }

  return createPortal(
    <>
      <button
        type="button"
        onClick={() => page.setSearchOpen(true)}
        aria-label="Buscar escenarios"
        className="relative flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Search className="size-[1.15rem]" aria-hidden="true" />
        {page.search.trim() ? (
          <span
            className="absolute top-2 right-2 size-1.5 rounded-full bg-primary"
            aria-hidden="true"
          />
        ) : null}
      </button>
      <button
        type="button"
        onClick={() => page.setFiltersOpen(true)}
        aria-label={
          page.activeFilterCount > 0
            ? `Filtrar escenarios (${page.activeFilterCount} activos)`
            : 'Filtrar escenarios'
        }
        className={cn(
          'relative flex size-9 items-center justify-center rounded-full transition-colors',
          page.activeFilterCount > 0
            ? 'bg-secondary text-secondary-foreground'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <SlidersHorizontal className="size-[1.15rem]" aria-hidden="true" />
        {page.activeFilterCount > 0 ? (
          <span
            className="absolute top-0.5 right-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[0.55rem] font-extrabold text-primary-foreground"
            aria-hidden="true"
          >
            {page.activeFilterCount}
          </span>
        ) : null}
      </button>
    </>,
    page.headerActionsTarget,
  );
}
