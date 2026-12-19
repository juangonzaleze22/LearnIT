import { useMemo, useState } from 'react';

import { useMobileHeaderActions } from '@/components/mobile-header-actions';
import { useAuth } from '@/features/auth/auth-provider';
import type { CefrLevel } from '@/features/auth/auth.types';

import { useScenes } from './scene-api';
import {
  availableScenarioCategories,
  filterScenarios,
  groupScenariosByCategory,
} from './scenes-filters';
import type { ScenarioCategory } from './types';

export type ScenesLevelFilter = CefrLevel | 'MINE' | 'ALL';

export function useScenesPage() {
  const scenes = useScenes();
  const { user } = useAuth();
  const headerActionsTarget = useMobileHeaderActions();
  const [category, setCategory] = useState<ScenarioCategory | 'ALL'>('ALL');
  const [levelFilter, setLevelFilter] = useState<ScenesLevelFilter>('MINE');
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const userLevel = user?.estimatedCefr ?? null;
  const effectiveLevel: CefrLevel | 'ALL' =
    levelFilter === 'MINE' ? (userLevel ?? 'ALL') : levelFilter;
  const allScenarios = useMemo(() => scenes.data ?? [], [scenes.data]);
  const filtered = useMemo(
    () =>
      filterScenarios(allScenarios, {
        category,
        level: effectiveLevel,
        search,
      }),
    [allScenarios, category, effectiveLevel, search],
  );
  const grouped = useMemo(
    () => groupScenariosByCategory(filtered),
    [filtered],
  );
  const categories = useMemo(
    () => availableScenarioCategories(allScenarios),
    [allScenarios],
  );
  const activeFilterCount =
    (category !== 'ALL' ? 1 : 0) + (effectiveLevel !== 'ALL' ? 1 : 0);
  const clearFilters = () => {
    setCategory('ALL');
    setLevelFilter('ALL');
  };

  return {
    scenes,
    headerActionsTarget,
    userLevel,
    category,
    setCategory,
    levelFilter,
    setLevelFilter,
    effectiveLevel,
    search,
    setSearch,
    filtersOpen,
    setFiltersOpen,
    searchOpen,
    setSearchOpen,
    allScenarios,
    filtered,
    grouped,
    categories,
    activeFilterCount,
    clearFilters,
  };
}
