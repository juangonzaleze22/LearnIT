import { ActivityFormat, ActivityType } from '@prisma/client';

import type {
  ActivitySeed,
  ClozeSeed,
  LessonSeed,
  LessonSpec,
  PhraseSeed,
  ReadingSeed,
  UnitSeed,
  WordSeed,
} from './types';

export const img = (file: string) => `/art/emoji/${file}`;
export const optionId = (index: number) => String.fromCharCode(97 + index);

function rotate<T>(items: T[], offset: number): T[] {
  if (items.length === 0) {
    return [];
  }

  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

function imageSelect(
  lessonSlug: string,
  number: number,
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
    audioText: word.en,
    image: word.image,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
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

function listenSelect(
  lessonSlug: string,
  number: number,
  target: PhraseSeed,
  phrases: PhraseSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    phrases.filter((phrase) => phrase.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((phrase, index) => ({
    id: optionId(index),
    text: phrase.en,
  }));
  const correctIndex = ordered.findIndex((phrase) => phrase.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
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

function matchPairs(
  lessonSlug: string,
  number: number,
  words: WordSeed[],
): ActivitySeed {
  const pairs = words.slice(0, 5).map((word, index) => ({
    id: `p${index + 1}`,
    left: word.en,
    right: word.es,
  }));

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.MATCH_PAIRS,
    prompt: 'Une cada palabra con su significado.',
    question: 'Empareja las palabras en inglés con su traducción.',
    pairs,
    explanation: 'Relaciona cada palabra con su significado.',
    hint: 'Toca una palabra y luego su significado.',
  };
}

function wordBank(
  lessonSlug: string,
  number: number,
  phrase: PhraseSeed,
  extraWords: string[],
): ActivitySeed {
  const parts = phrase.en.replace(/[.!?]$/, '').split(/\s+/);
  const words = parts.map((text, index) => ({
    id: `w${index + 1}`,
    text,
  }));
  const extras = extraWords.map((text, index) => ({
    id: `x${index + 1}`,
    text,
  }));

  return {
    code: `${lessonSlug}-a${number}`,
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

function pronunciation(
  lessonSlug: string,
  number: number,
  phrase: PhraseSeed,
): ActivitySeed {
  return {
    code: `${lessonSlug}-a${number}`,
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

function reading(
  lessonSlug: string,
  number: number,
  spec: ReadingSeed,
): ActivitySeed {
  return {
    code: `${lessonSlug}-a${number}`,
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

function meaningChoice(
  lessonSlug: string,
  number: number,
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.VOCABULARY,
    prompt: 'Elige el significado correcto.',
    question: `What does "${target.en}" mean?`,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: `Piensa en ${target.es}.`,
  };
}

export function buildLesson(spec: LessonSpec, index: number): LessonSeed {
  const firstPhrase = spec.phrases[0];
  const secondPhrase = spec.phrases[1];
  const thirdPhrase = spec.phrases[2];

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    estimatedMinutes: spec.minutes,
    activities: [
      imageSelect(spec.slug, 1, spec.words[0], spec.words, index),
      listenSelect(spec.slug, 2, firstPhrase, spec.phrases, index + 1),
      matchPairs(spec.slug, 3, spec.words),
      wordBank(spec.slug, 4, secondPhrase, ['not', 'very']),
      pronunciation(spec.slug, 5, thirdPhrase),
      reading(spec.slug, 6, spec.reading),
      meaningChoice(spec.slug, 7, spec.words[1], spec.words, index + 2),
    ],
  };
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

function clozeChoice(
  lessonSlug: string,
  number: number,
  spec: ClozeSeed,
): ActivitySeed {
  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.MULTIPLE_CHOICE,
    prompt: 'Elige la opción que complete la frase.',
    question: spec.question,
    options: spec.options.map((text, index) => ({ id: optionId(index), text })),
    correctOptionId: optionId(spec.correctIndex),
    explanation: spec.explanation,
    hint: 'Fíjate en la estructura gramatical y el registro formal.',
  };
}

export function buildAdvancedLesson(spec: LessonSpec, index: number): LessonSeed {
  const firstPhrase = spec.phrases[0];
  const secondPhrase = spec.phrases[1];
  const thirdPhrase = spec.phrases[2];

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    estimatedMinutes: spec.minutes,
    activities: [
      meaningChoice(spec.slug, 1, spec.words[0], spec.words, index),
      listenSelect(spec.slug, 2, firstPhrase, spec.phrases, index + 1),
      matchPairs(spec.slug, 3, spec.words),
      wordBank(spec.slug, 4, secondPhrase, spec.distractors ?? ['not', 'very']),
      pronunciation(spec.slug, 5, thirdPhrase),
      reading(spec.slug, 6, spec.reading),
      spec.cloze
        ? clozeChoice(spec.slug, 7, spec.cloze)
        : meaningChoice(spec.slug, 7, spec.words[1], spec.words, index + 2),
    ],
  };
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
