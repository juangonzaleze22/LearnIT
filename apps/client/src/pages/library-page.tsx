import {
  LibraryDesktopFilters,
  LibraryHeaderActions,
  LibraryHero,
  LibraryMobileFilterBar,
  LibraryTopicGroups,
} from '@/features/library/library-page-controls';
import {
  LibraryFiltersSheet,
  LibrarySearchSheet,
} from '@/features/library/library-page-modals';
import {
  LibraryError,
  LibraryLoading,
  LibraryStats,
  RecommendedCard,
} from '@/features/library/library-page-parts';
import { useLibraryPage } from '@/features/library/use-library-page';

export function LibraryPage() {
  const library = useLibraryPage();

  if (library.catalog.isPending) {
    return <LibraryLoading />;
  }

  if (library.catalog.isError) {
    return <LibraryError onRetry={() => void library.catalog.refetch()} />;
  }

  if (!library.catalog.data) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <LibraryHero />
      <LibraryStats summary={library.catalog.data.summary} />
      {library.recommended ? (
        <RecommendedCard
          label={library.recommendedLabel}
          topic={library.recommended}
          inProgress={Boolean(library.inProgress)}
        />
      ) : null}
      <LibraryMobileFilterBar library={library} />
      <LibraryDesktopFilters library={library} />
      <LibraryTopicGroups library={library} />
      <LibraryHeaderActions library={library} />
      <LibraryFiltersSheet library={library} />
      <LibrarySearchSheet library={library} />
    </div>
  );
}
