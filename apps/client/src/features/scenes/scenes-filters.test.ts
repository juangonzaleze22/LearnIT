import { describe, expect, it } from 'vitest';

import {
  availableScenarioCategories,
  filterScenarios,
  groupScenariosByCategory,
} from './scenes-filters';
import type { SceneSummary } from './types';

function scenario(overrides: Partial<SceneSummary>): SceneSummary {
  return {
    id: overrides.slug ?? 'id',
    slug: 'first-phone-call',
    title: 'First Phone Call',
    category: 'GREETINGS',
    cefrMin: 'A1',
    cefrMax: 'A2',
    contextEs: 'Una primera llamada para conocerse.',
    focusWordCount: 5,
    agentName: 'Maya',
    agentRole: 'Coach de conversación',
    ...overrides,
  };
}

const scenarios = [
  scenario({ slug: 'first-phone-call', id: 'a' }),
  scenario({
    slug: 'asking-for-directions',
    id: 'b',
    title: 'Asking for Directions',
    category: 'DAILY_LIFE',
    cefrMin: 'A2',
    cefrMax: 'B1',
    contextEs: 'Te pierdes en una ciudad y pides indicaciones.',
  }),
  scenario({
    slug: 'negotiating-a-raise',
    id: 'c',
    title: 'Negotiating a Raise',
    category: 'WORK',
    cefrMin: 'C1',
    cefrMax: 'C1',
    contextEs: 'Negocias un aumento con tu gerente.',
  }),
];

describe('scenes filters', () => {
  it('filtra por nivel usando el rango del escenario', () => {
    const a2 = filterScenarios(scenarios, {
      category: 'ALL',
      level: 'A2',
      search: '',
    });
    const c1 = filterScenarios(scenarios, {
      category: 'ALL',
      level: 'C1',
      search: '',
    });

    expect(a2.map((item) => item.slug)).toEqual([
      'first-phone-call',
      'asking-for-directions',
    ]);
    expect(c1.map((item) => item.slug)).toEqual(['negotiating-a-raise']);
  });

  it('busca sin distinguir acentos ni mayúsculas', () => {
    const result = filterScenarios(scenarios, {
      category: 'ALL',
      level: 'ALL',
      search: 'INDICACIONES',
    });

    expect(result.map((item) => item.slug)).toEqual(['asking-for-directions']);
  });

  it('combina categoría y búsqueda', () => {
    const result = filterScenarios(scenarios, {
      category: 'WORK',
      level: 'ALL',
      search: 'gerente',
    });

    expect(result.map((item) => item.slug)).toEqual(['negotiating-a-raise']);
  });

  it('agrupa por orden de categorías y omite las vacías', () => {
    const groups = groupScenariosByCategory(scenarios);

    expect(groups.map((group) => group.category)).toEqual([
      'GREETINGS',
      'DAILY_LIFE',
      'WORK',
    ]);
    expect(availableScenarioCategories(scenarios)).toHaveLength(3);
  });
});
