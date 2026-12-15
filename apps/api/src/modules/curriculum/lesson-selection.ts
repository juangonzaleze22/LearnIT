import type { Prisma } from '@prisma/client';

export function lessonSelectionSeed(
  userId: string,
  lessonId: string,
  attempts: number,
): string {
  return `${userId}:${lessonId}:${attempts}`;
}

export function readActivitySlot(content: Prisma.JsonValue): string | null {
  if (
    typeof content !== 'object' ||
    content === null ||
    Array.isArray(content)
  ) {
    return null;
  }

  const slot = (content as Record<string, unknown>).slot;
  return typeof slot === 'string' && slot.length > 0 ? slot : null;
}

export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  let hash = 2166136261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  for (let index = result.length - 1; index > 0; index -= 1) {
    hash = (Math.imul(hash, 1664525) + 1013904223) >>> 0;
    const swapIndex = hash % (index + 1);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
}

export function selectLessonActivities<T extends { content: Prisma.JsonValue }>(
  activities: readonly T[],
  seedKey: string,
): T[] {
  const hasSlots = activities.some(
    (activity) => readActivitySlot(activity.content) !== null,
  );

  if (!hasSlots) {
    return [...activities];
  }

  const groups = new Map<string, T[]>();

  activities.forEach((activity, index) => {
    const slot = readActivitySlot(activity.content);
    const key = slot ?? `__single:${index}`;
    const group = groups.get(key);

    if (group) {
      group.push(activity);
    } else {
      groups.set(key, [activity]);
    }
  });

  const selected: T[] = [];

  for (const [key, group] of groups.entries()) {
    if (group.length === 1) {
      selected.push(group[0]);
      continue;
    }

    selected.push(seededShuffle(group, `${seedKey}:${key}`)[0]);
  }

  return selected;
}
