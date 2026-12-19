import type { CefrLevel } from '@/features/auth/auth.types';

import type { ScenarioCategory } from './types';

export const SCENARIO_CATEGORY_ORDER: ScenarioCategory[] = [
  'GREETINGS',
  'DAILY_LIFE',
  'SCHOOL',
  'FOOD',
  'WORK',
  'TECHNOLOGY',
];

export const SCENARIO_CATEGORY_LABELS: Record<ScenarioCategory, string> = {
  GREETINGS: 'Saludos y llamadas',
  DAILY_LIFE: 'Vida cotidiana',
  SCHOOL: 'Escuela',
  FOOD: 'Comida',
  WORK: 'Trabajo',
  TECHNOLOGY: 'Tecnología',
};

export const SCENARIO_CATEGORY_TONES: Record<ScenarioCategory, string> = {
  GREETINGS: 'module-mint',
  DAILY_LIFE: 'module-sky',
  SCHOOL: 'module-lavender',
  FOOD: 'module-peach',
  WORK: 'module-butter',
  TECHNOLOGY: 'module-sky',
};

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function isLevelInRange(
  level: CefrLevel | null | undefined,
  cefrMin: CefrLevel,
  cefrMax: CefrLevel,
): boolean {
  if (!level) {
    return false;
  }

  const position = CEFR_ORDER.indexOf(level);
  return (
    position >= CEFR_ORDER.indexOf(cefrMin) &&
    position <= CEFR_ORDER.indexOf(cefrMax)
  );
}
