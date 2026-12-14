import type { CefrLevel } from '@prisma/client';

export const PLACEMENT_TOTAL_QUESTIONS = 8;

export function expectedScore(difficulty: number, ability: number): number {
  return 1 / (1 + 10 ** ((difficulty - ability) / 1.4));
}

export function updateAbility(
  ability: number,
  difficulty: number,
  isCorrect: boolean,
): number {
  const expected = expectedScore(difficulty, ability);
  const actual = isCorrect ? 1 : 0;
  const updated = ability + 0.85 * (actual - expected);

  return Math.min(5.2, Math.max(0.6, Number(updated.toFixed(3))));
}

export function estimateCefr(ability: number): CefrLevel {
  if (ability < 1.5) {
    return 'A1';
  }

  if (ability < 2.5) {
    return 'A2';
  }

  if (ability < 3.5) {
    return 'B1';
  }

  if (ability < 4.4) {
    return 'B2';
  }

  return 'C1';
}

export function chooseClosestItem<T extends { difficulty: number }>(
  items: T[],
  ability: number,
): T | null {
  if (items.length === 0) {
    return null;
  }

  return items.reduce((closest, item) =>
    Math.abs(item.difficulty - ability) < Math.abs(closest.difficulty - ability)
      ? item
      : closest,
  );
}

export function chooseRandomClosestItem<T extends { difficulty: number }>(
  items: T[],
  ability: number,
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) {
    return null;
  }

  const ranked = [...items].sort(
    (left, right) =>
      Math.abs(left.difficulty - ability) - Math.abs(right.difficulty - ability),
  );
  const bestDistance = Math.abs(ranked[0].difficulty - ability);
  const pool = ranked.filter(
    (item) => Math.abs(item.difficulty - ability) <= bestDistance + 0.35,
  );
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));

  return pool[index] ?? ranked[0];
}
