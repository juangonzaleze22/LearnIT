import { ActivityFormat, ActivityType } from '@prisma/client';

import type {
  ActivitySeed,
  ChoiceSeed,
  ClozeSeed,
  LessonSeed,
  LessonSpec,
  PhraseSeed,
  ReadingSeed,
  SlotSpec,
  UnitSeed,
  WordSeed,
} from './types';

export const img = (file: string) => `/art/emoji/${file}`;
export const optionId = (index: number) => String.fromCharCode(97 + index);

type ActivityDraft = Omit<ActivitySeed, 'code' | 'slot'>;

const BASE_SLOTS: SlotSpec[] = [
  { key: 'image', kind: 'image' },
  { key: 'listen', kind: 'listen' },
  { key: 'pairs', kind: 'pairs' },
  { key: 'order', kind: 'order' },
  { key: 'speak', kind: 'speak' },
  { key: 'reading', kind: 'reading' },
  { key: 'meaning', kind: 'mixed' },
];

const ADVANCED_SLOTS: SlotSpec[] = [
  { key: 'meaning', kind: 'meaning' },
  { key: 'listen', kind: 'listen' },
  { key: 'pairs', kind: 'pairs' },
  { key: 'order', kind: 'order' },
  { key: 'speak', kind: 'speak' },
  { key: 'reading', kind: 'reading' },
  { key: 'cloze', kind: 'cloze' },
];

function rotate<T>(items: T[], offset: number): T[] {
  if (items.length === 0) {
    return [];
  }

  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

function imageSelectDraft(
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivityDraft {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % (ordered.length + 1), 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
    audioText: word.en,
    image: word.image,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.IMAGE_SELECT,
    prompt: 'Escucha y elige la imagen.',
    question: 'Toca la imagen que corresponde.',
    audioText: target.en,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: `Piensa en ${target.es}.`,
  };
}

function listenSelectDraft(
  target: PhraseSeed,
  phrases: PhraseSeed[],
  offset: number,
): ActivityDraft {
  const distractors = rotate(
    phrases.filter((phrase) => phrase.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % (ordered.length + 1), 0, target);
  const options = ordered.map((phrase, index) => ({
    id: optionId(index),
    text: phrase.en,
  }));
  const correctIndex = ordered.findIndex((phrase) => phrase.en === target.en);

  return {
    type: ActivityType.LISTENING,
    format: ActivityFormat.LISTEN_SELECT,
    prompt: 'Escucha y elige la frase.',
    question: '¿Qué frase escuchaste?',
    audioText: target.en,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: 'Escucha la primera palabra de la frase.',
  };
}

function matchPairsDraft(words: WordSeed[], start: number): ActivityDraft {
  const pairs = rotate(words, start)
    .slice(0, 5)
    .map((word, index) => ({
      id: `p${index + 1}`,
      left: word.en,
      right: word.es,
    }));

  return {
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.MATCH_PAIRS,
    prompt: 'Une cada palabra con su significado.',
    question: 'Empareja las palabras en inglés con su traducción.',
    pairs,
    explanation: 'Relaciona cada palabra con su significado.',
    hint: 'Toca una palabra y luego su significado.',
  };
}

function wordBankDraft(phrase: PhraseSeed, extraWords: string[]): ActivityDraft {
  const parts = phrase.en.replace(/[.!?]+$/, '').split(/\s+/);
  const words = parts.map((text, index) => ({
    id: `w${index + 1}`,
    text,
  }));
  const extras = [...new Set(extraWords)]
    .filter((text) => !parts.includes(text))
    .map((text, index) => ({
      id: `x${index + 1}`,
      text,
    }));

  return {
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.WORD_BANK,
    prompt: 'Ordena la frase.',
    question: phrase.es,
    words: [...words, ...extras],
    wordOrder: words.map((word) => word.id),
    explanation: `La frase es "${phrase.en}".`,
    hint: 'Fíjate en el orden natural del español.',
  };
}

function pronunciationDraft(phrase: PhraseSeed): ActivityDraft {
  return {
    type: ActivityType.LISTENING,
    format: ActivityFormat.PRONUNCIATION,
    prompt: 'Di la frase en voz alta.',
    question: '',
    targetPhrase: phrase.en,
    translationEs: phrase.es,
    audioText: phrase.en,
    explanation: `Frase útil: ${phrase.es}.`,
    hint: 'Escucha y repite con calma.',
  };
}

function readingDraft(spec: ReadingSeed): ActivityDraft {
  return {
    type: ActivityType.READING,
    prompt: 'Lee la situación y responde.',
    question: spec.question,
    options: spec.options.map((text, index) => ({
      id: optionId(index),
      text,
    })),
    correctOptionId: optionId(spec.correctIndex),
    explanation: spec.explanation,
    hint: 'Lee con calma y busca la idea principal.',
  };
}

function meaningChoiceDraft(
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivityDraft {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % (ordered.length + 1), 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    type: ActivityType.VOCABULARY,
    prompt: 'Elige el significado correcto.',
    question: `What does "${target.en}" mean?`,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: `Piensa en ${target.es}.`,
  };
}

function clozeDraft(spec: ClozeSeed, slot?: SlotSpec): ActivityDraft {
  return {
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.MULTIPLE_CHOICE,
    prompt: spec.prompt ?? slot?.prompt ?? 'Elige la opción que complete la frase.',
    question: spec.question,
    options: spec.options.map((text, index) => ({ id: optionId(index), text })),
    correctOptionId: optionId(spec.correctIndex),
    explanation: spec.explanation,
    hint: spec.hint ?? slot?.hint ?? 'Fíjate en la estructura gramatical y el registro formal.',
  };
}

function choiceDraft(spec: ChoiceSeed, slot: SlotSpec): ActivityDraft {
  return {
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.MULTIPLE_CHOICE,
    prompt: spec.prompt ?? slot.prompt ?? 'Elige la opción correcta.',
    question: spec.question,
    options: spec.options.map((text, index) => ({ id: optionId(index), text })),
    correctOptionId: optionId(spec.correctIndex),
    explanation: spec.explanation,
    ...(spec.hint ?? slot.hint ? { hint: spec.hint ?? slot.hint } : {}),
  };
}

function meaningDrafts(spec: LessonSpec, index: number): ActivityDraft[] {
  const count = Math.min(4, spec.words.length);
  const targets = rotate(spec.words, 2 + index).slice(0, count);

  return targets.map((target, variant) =>
    meaningChoiceDraft(target, spec.words, index + variant + 1),
  );
}

function draftsForSlot(spec: LessonSpec, slot: SlotSpec, index: number): ActivityDraft[] {
  const readings = spec.readings ?? (spec.reading ? [spec.reading] : []);
  const clozes = spec.clozes ?? (spec.cloze ? [spec.cloze] : []);

  switch (slot.kind) {
    case 'image': {
      const targets = spec.words.slice(0, Math.min(6, spec.words.length));
      return targets.map((target, variant) =>
        imageSelectDraft(target, spec.words, index + variant),
      );
    }
    case 'listen': {
      const targets = spec.phrases.slice(0, Math.min(6, spec.phrases.length));
      return targets.map((target, variant) =>
        listenSelectDraft(target, spec.phrases, index + variant),
      );
    }
    case 'pairs': {
      const count = Math.min(4, Math.max(1, spec.words.length - 4));
      return Array.from({ length: count }, (_, variant) =>
        matchPairsDraft(
          spec.words,
          Math.floor((variant * spec.words.length) / count),
        ),
      );
    }
    case 'order': {
      const extras = spec.distractors ?? ['not', 'very'];
      const targets = rotate(spec.phrases, 1).slice(
        0,
        Math.min(4, spec.phrases.length),
      );
      return targets.map((phrase, variant) =>
        wordBankDraft(phrase, rotate(extras, variant)),
      );
    }
    case 'speak': {
      const targets = rotate(spec.phrases, 3).slice(
        0,
        Math.min(4, spec.phrases.length),
      );
      return targets.map((phrase) => pronunciationDraft(phrase));
    }
    case 'reading':
      return readings.map((item) => readingDraft(item));
    case 'meaning':
      return meaningDrafts(spec, index);
    case 'mixed':
      return [
        ...meaningDrafts(spec, index),
        ...clozes.map((item) => clozeDraft(item, slot)),
      ];
    case 'cloze':
      if (clozes.length > 0) {
        return clozes.map((item) => clozeDraft(item, slot));
      }
      return meaningDrafts(spec, index + 1);
    case 'choice':
      return (slot.choices ?? []).map((item) => choiceDraft(item, slot));
  }
}

function buildFromSpec(
  spec: LessonSpec,
  index: number,
  defaultSlots: SlotSpec[],
): LessonSeed {
  const slots = spec.slots ?? defaultSlots;
  const seenSlots = new Set<string>();
  const activities: ActivitySeed[] = [];

  slots.forEach((slot, slotIndex) => {
    if (seenSlots.has(slot.key)) {
      throw new Error(`El slot "${slot.key}" está duplicado en ${spec.slug}.`);
    }
    seenSlots.add(slot.key);

    const drafts = draftsForSlot(spec, slot, index);

    drafts.forEach((draft, variant) => {
      activities.push({
        ...draft,
        code:
          variant === 0
            ? `${spec.slug}-a${slotIndex + 1}`
            : `${spec.slug}-a${slotIndex + 1}v${variant + 1}`,
        slot: slot.key,
      });
    });
  });

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    estimatedMinutes: spec.minutes,
    activities,
  };
}

export function buildLesson(spec: LessonSpec, index: number): LessonSeed {
  return buildFromSpec(spec, index, BASE_SLOTS);
}

export function buildUnit(
  slug: string,
  title: string,
  description: string,
  category: string,
  icon: string,
  lessons: LessonSpec[],
): UnitSeed {
  return {
    slug,
    title,
    description,
    category,
    icon,
    lessons: lessons.map((lesson, index) => buildLesson(lesson, index)),
  };
}

export function buildAdvancedLesson(spec: LessonSpec, index: number): LessonSeed {
  return buildFromSpec(spec, index, ADVANCED_SLOTS);
}

export function buildAdvancedUnit(
  slug: string,
  title: string,
  description: string,
  category: string,
  icon: string,
  lessons: LessonSpec[],
): UnitSeed {
  return {
    slug,
    title,
    description,
    category,
    icon,
    lessons: lessons.map((lesson, index) => buildAdvancedLesson(lesson, index)),
  };
}
