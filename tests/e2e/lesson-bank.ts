import { a1CategoryUnits } from '../../apps/api/prisma/seed/content/a1';
import { a1IntroLessons } from '../../apps/api/prisma/seed/content/a1-intro';
import { a2CategoryUnits } from '../../apps/api/prisma/seed/content/a2';
import { a2IntroLessons } from '../../apps/api/prisma/seed/content/a2-manual';
import { b1CategoryUnits } from '../../apps/api/prisma/seed/content/b1';
import { b1AdviceLesson, b1IntroLessons } from '../../apps/api/prisma/seed/content/b1-manual';
import { b2CategoryUnits } from '../../apps/api/prisma/seed/content/b2';
import { b2IntroLessons, b2NegotiationLesson } from '../../apps/api/prisma/seed/content/b2-manual';
import { c1CategoryUnits } from '../../apps/api/prisma/seed/content/c1';

export interface ApiLessonActivity {
  id: string;
  code: string;
  type: string;
  format: string;
  content: {
    prompt: string;
    question?: string;
    options?: Array<{ id: string; text: string; audioText?: string; image?: string }>;
    words?: Array<{ id: string; text: string }>;
    pairs?: Array<{ id: string; left: string; right: string }>;
    targetPhrase?: string;
    translationEs?: string | null;
    audioText?: string | null;
  };
}

export interface ApiLessonDetail {
  id: string;
  slug: string;
  activities: ApiLessonActivity[];
}

interface SeedActivity {
  code: string;
  format?: string;
  options?: Array<{ id: string; text: string }>;
  words?: Array<{ id: string; text: string }>;
  pairs?: Array<{ id: string; left: string; right: string }>;
  correctOptionId?: string;
  wordOrder?: string[];
}

const seedBySlug = new Map<string, Map<string, SeedActivity>>();

const allSeedLessons = [
  ...a1IntroLessons,
  ...a1CategoryUnits.flatMap((unit) => unit.lessons),
  ...a2IntroLessons,
  ...a2CategoryUnits.flatMap((unit) => unit.lessons),
  ...b1IntroLessons,
  b1AdviceLesson,
  ...b1CategoryUnits.flatMap((unit) => unit.lessons),
  ...b2IntroLessons,
  b2NegotiationLesson,
  ...b2CategoryUnits.flatMap((unit) => unit.lessons),
  ...c1CategoryUnits.flatMap((unit) => unit.lessons),
];

for (const lesson of allSeedLessons) {
  seedBySlug.set(
    lesson.slug,
    new Map(
      (lesson.activities as unknown as SeedActivity[]).map((activity) => [
        activity.code,
        activity,
      ]),
    ),
  );
}

export function seedActivity(slug: string, code: string): SeedActivity {
  const activity = seedBySlug.get(slug)?.get(code);

  if (!activity) {
    throw new Error(`No encontramos la actividad ${code} del seed de ${slug}`);
  }

  return activity;
}

function isScorable(activity: ApiLessonActivity) {
  return activity.format !== 'PRONUNCIATION';
}

export function apiAnswerFor(
  slug: string,
  activity: ApiLessonActivity,
): Record<string, unknown> | null {
  if (!isScorable(activity)) {
    return null;
  }

  const seed = seedActivity(slug, activity.code);

  if (activity.format === 'MATCH_PAIRS') {
    const pairs = seed.pairs ?? [];

    return {
      matches: pairs.map((pair) => ({ leftId: pair.id, rightId: pair.id })),
    };
  }

  if (activity.format === 'WORD_BANK') {
    return { words: seed.wordOrder ?? [] };
  }

  return { optionId: seed.correctOptionId };
}

export function correctOptionText(
  slug: string,
  activity: ApiLessonActivity,
): string {
  const seed = seedActivity(slug, activity.code);
  const option = activity.content.options?.find(
    (item) => item.id === seed.correctOptionId,
  );

  if (!option) {
    throw new Error(`No encontramos la opción correcta de ${activity.code}`);
  }

  return option.text;
}

export function wrongOptionText(
  slug: string,
  activity: ApiLessonActivity,
): string {
  const correct = correctOptionText(slug, activity);
  const option = activity.content.options?.find((item) => item.text !== correct);

  if (!option) {
    throw new Error(`No encontramos una opción incorrecta de ${activity.code}`);
  }

  return option.text;
}

export function wordBankTexts(
  slug: string,
  activity: ApiLessonActivity,
): string[] {
  const seed = seedActivity(slug, activity.code);
  const words = activity.content.words ?? [];

  return (seed.wordOrder ?? []).map((id) => {
    const word = words.find((item) => item.id === id);

    if (!word) {
      throw new Error(`No encontramos la palabra ${id} de ${activity.code}`);
    }

    return word.text;
  });
}
