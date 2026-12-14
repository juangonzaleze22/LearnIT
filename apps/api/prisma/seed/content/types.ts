import { ActivityFormat, ActivityType } from '@prisma/client';

export interface WordSeed {
  en: string;
  es: string;
  image: string;
}

export interface PhraseSeed {
  en: string;
  es: string;
}

export interface ReadingSeed {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClozeSeed {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonSpec {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  words: WordSeed[];
  phrases: PhraseSeed[];
  reading: ReadingSeed;
  cloze?: ClozeSeed;
  distractors?: string[];
}

export interface ActivitySeed {
  code: string;
  type: ActivityType;
  format?: ActivityFormat;
  prompt: string;
  question: string;
  options?: Array<{ id: string; text: string; audioText?: string; image?: string }>;
  words?: Array<{ id: string; text: string }>;
  pairs?: Array<{ id: string; left: string; right: string }>;
  targetPhrase?: string;
  translationEs?: string;
  audioText?: string;
  correctOptionId?: string;
  wordOrder?: string[];
  explanation: string;
  hint?: string;
}

export interface LessonSeed {
  slug: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  activities: ActivitySeed[];
}

export interface UnitSeed {
  slug: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  lessons: LessonSeed[];
}
