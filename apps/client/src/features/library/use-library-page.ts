import { useMemo, useState } from 'react';

import { useMobileHeaderActions } from '@/components/mobile-header-actions';
import { useAuth } from '@/features/auth/auth-provider';
import {
  useLibraryCatalog,
  useToggleLibraryFavorite,
} from '@/features/library/library-api';
import {
  availableLibraryLevels,
  filterLibraryTopics,
  groupLibraryTopics,
  pickLibraryRecommendation,
} from '@/features/library/library-filters';

export function useLibraryPage() {
  const catalog = useLibraryCatalog();
  const toggleFavorite = useToggleLibraryFavorite();
  const { user } = useAuth();
  const [level, setLevel] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const headerActionsTarget = useMobileHeaderActions();

  const topics = useMemo(() => catalog.data?.topics ?? [], [catalog.data?.topics]);
  const availableLevels = useMemo(() => availableLibraryLevels(topics), [topics]);
  const filtered = useMemo(
    () => filterLibraryTopics(topics, { level, category, onlyFavorites, search }),
    [category, level, onlyFavorites, search, topics],
  );
  const grouped = useMemo(() => groupLibraryTopics(filtered), [filtered]);
  const { recommended, inProgress, label: recommendedLabel } = useMemo(
    () => pickLibraryRecommendation(topics, user?.estimatedCefr),
    [topics, user?.estimatedCefr],
  );
  const favoriteCount = topics.filter((topic) => topic.favorite).length;
  const activeFilterCount =
    (level !== 'ALL' ? 1 : 0) + (category !== 'ALL' ? 1 : 0);
  const clearFilters = () => {
    setLevel('ALL');
    setCategory('ALL');
  };

  return {
    catalog,
    toggleFavorite,
    user,
    level,
    setLevel,
    category,
    setCategory,
    search,
    setSearch,
    onlyFavorites,
    setOnlyFavorites,
    filtersOpen,
    setFiltersOpen,
    searchOpen,
    setSearchOpen,
    headerActionsTarget,
    topics,
    availableLevels,
    filtered,
    grouped,
    recommended,
    inProgress,
    recommendedLabel,
    favoriteCount,
    activeFilterCount,
    clearFilters,
  };
}
