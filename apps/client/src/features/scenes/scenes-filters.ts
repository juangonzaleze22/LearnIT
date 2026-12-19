import type { CefrLevel } from '@/features/auth/auth.types';

import {
  isLevelInRange,
  SCENARIO_CATEGORY_LABELS,
  SCENARIO_CATEGORY_ORDER,
} from './scenario-categories';
import type { SceneSummary, ScenarioCategory } from './types';

export interface ScenesFilterValues {
  category: ScenarioCategory | 'ALL';
  level: CefrLevel | 'ALL';
  search: string;
}

export function normalizeScenarioSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function filterScenarios(
  scenarios: SceneSummary[],
  filters: ScenesFilterValues,
): SceneSummary[] {
  const query = normalizeScenarioSearch(filters.search.trim());

  return scenarios.filter((scenario) => {
    const haystack = normalizeScenarioSearch(
      [
        scenario.title,
        scenario.contextEs,
        SCENARIO_CATEGORY_LABELS[scenario.category],
        scenario.cefrMin,
        scenario.cefrMax,
        scenario.agentName,
        scenario.agentRole,
      ].join(' '),
    );

    return (
      (filters.category === 'ALL' || scenario.category === filters.category) &&
      (filters.level === 'ALL' ||
        isLevelInRange(filters.level, scenario.cefrMin, scenario.cefrMax)) &&
      (!query || haystack.includes(query))
    );
  });
}

export function availableScenarioCategories(scenarios: SceneSummary[]) {
  return SCENARIO_CATEGORY_ORDER.filter((category) =>
    scenarios.some((scenario) => scenario.category === category),
  );
}

export function groupScenariosByCategory(scenarios: SceneSummary[]) {
  return SCENARIO_CATEGORY_ORDER.map((category) => ({
    category,
    scenes: scenarios.filter((scenario) => scenario.category === category),
  })).filter((group) => group.scenes.length > 0);
}
