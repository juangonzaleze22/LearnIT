import { categoryLabel } from './library-categories';
import type { LibraryTopicSummary } from './types';

export const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;
export const LEVEL_LABELS: Record<string, string> = {
  A1: 'Básico',
  A2: 'Elemental',
  B1: 'Intermedio',
  B2: 'Intermedio alto',
  C1: 'Avanzado',
};

export interface LibraryFilterValues {
  level: string;
  category: string;
  onlyFavorites: boolean;
  search: string;
}

export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function filterLibraryTopics(
  topics: LibraryTopicSummary[],
  filters: LibraryFilterValues,
): LibraryTopicSummary[] {
  const query = normalizeSearch(filters.search.trim());

  return topics.filter((topic) => {
    const haystack = normalizeSearch(
      `${topic.title} ${topic.summary} ${categoryLabel(topic.category)} ${topic.cefrLevel}`,
    );

    return (
      (filters.level === 'ALL' || topic.cefrLevel === filters.level) &&
      (filters.category === 'ALL' || topic.category === filters.category) &&
      (!filters.onlyFavorites || topic.favorite) &&
      (!query || haystack.includes(query))
    );
  });
}

export function groupLibraryTopics(filtered: LibraryTopicSummary[]) {
  return LEVEL_ORDER.map((item) => ({
    level: item,
    topics: filtered.filter((topic) => topic.cefrLevel === item),
  })).filter((group) => group.topics.length > 0);
}

export function availableLibraryLevels(topics: LibraryTopicSummary[]) {
  return LEVEL_ORDER.filter((item) => topics.some((topic) => topic.cefrLevel === item));
}

export function pickLibraryRecommendation(
  topics: LibraryTopicSummary[],
  estimatedCefr: string | null | undefined,
) {
  const inProgress = topics.find((topic) => topic.status === 'IN_PROGRESS') ?? null;
  const recommended =
    inProgress ??
    topics.find(
      (topic) => topic.status !== 'COMPLETED' && topic.cefrLevel === estimatedCefr,
    ) ??
    topics.find((topic) => topic.status !== 'COMPLETED') ??
    topics[0] ??
    null;
  const label = inProgress
    ? 'Continúa donde ibas'
    : estimatedCefr && recommended?.cefrLevel === estimatedCefr
      ? 'Recomendado para tu nivel'
      : 'Recomendado para empezar';

  return { recommended, inProgress, label };
}
