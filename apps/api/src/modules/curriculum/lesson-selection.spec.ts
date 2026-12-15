import type { Prisma } from '@prisma/client';

import {
  lessonSelectionSeed,
  readActivitySlot,
  seededShuffle,
  selectLessonActivities,
} from './lesson-selection';

function activity(code: string, slot?: string, variant = 0) {
  const content: Prisma.JsonObject = {
    prompt: 'Prompt',
    question: 'Question',
    ...(slot ? { slot } : {}),
    variant,
  };

  return { code, content };
}

describe('lesson-selection', () => {
  it('elige una actividad por slot manteniendo el orden de los slots', () => {
    const activities = [
      activity('image-1', 'image'),
      activity('image-2', 'image'),
      activity('image-3', 'image'),
      activity('listen-1', 'listen'),
      activity('listen-2', 'listen'),
    ];

    const selected = selectLessonActivities(
      activities,
      lessonSelectionSeed('user-1', 'lesson-1', 0),
    );

    expect(selected).toHaveLength(2);
    expect(selected[0].code.startsWith('image-')).toBe(true);
    expect(selected[1].code.startsWith('listen-')).toBe(true);
  });

  it('es determinista para el mismo usuario, lección e intento', () => {
    const activities = Array.from({ length: 10 }, (_, index) =>
      activity(`image-${index}`, 'image', index),
    );
    const seed = lessonSelectionSeed('user-1', 'lesson-1', 2);

    expect(selectLessonActivities(activities, seed)).toEqual(
      selectLessonActivities(activities, seed),
    );
  });

  it('cambia la selección entre usuarios e intentos', () => {
    const activities = Array.from({ length: 12 }, (_, index) =>
      activity(`image-${index}`, 'image', index),
    );
    const pick = (seedKey: string) =>
      selectLessonActivities(activities, seedKey)[0].code;
    const results = new Set([
      pick(lessonSelectionSeed('user-1', 'lesson-1', 0)),
      pick(lessonSelectionSeed('user-2', 'lesson-1', 0)),
      pick(lessonSelectionSeed('user-1', 'lesson-1', 1)),
      pick(lessonSelectionSeed('user-1', 'lesson-1', 2)),
    ]);

    expect(results.size).toBeGreaterThan(1);
  });

  it('devuelve todas las actividades sin slot para lecciones antiguas', () => {
    const activities = [
      activity('legacy-1'),
      activity('legacy-2'),
      activity('legacy-3'),
    ];

    expect(
      selectLessonActivities(
        activities,
        lessonSelectionSeed('user-1', 'lesson-1', 0),
      ),
    ).toEqual(activities);
  });

  it('mezcla de forma determinista y conserva todos los elementos', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8];
    const first = seededShuffle(items, 'seed');
    const second = seededShuffle(items, 'seed');

    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual(items);
  });

  it('lee el slot solo cuando existe y es texto', () => {
    expect(readActivitySlot({ slot: 'image' })).toBe('image');
    expect(readActivitySlot({ slot: '' })).toBeNull();
    expect(readActivitySlot({ slot: 3 })).toBeNull();
    expect(readActivitySlot({})).toBeNull();
  });
});
