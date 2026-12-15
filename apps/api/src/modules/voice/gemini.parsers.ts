import type {
  GeneratedLibraryExplanation,
  GeneratedLibraryQuestion,
} from '../library/library.types';
import type { ConversationFeedback } from './voice.types';

export function normalizeConversationFeedback(value: unknown): ConversationFeedback {
  const feedback =
    value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    overallEs: typeof feedback.overallEs === 'string' ? feedback.overallEs : '',
    naturalVersion:
      typeof feedback.naturalVersion === 'string' ? feedback.naturalVersion : '',
    corrections: Array.isArray(feedback.corrections)
      ? feedback.corrections.flatMap((item) => {
          if (
            !item ||
            typeof item !== 'object' ||
            typeof (item as Record<string, unknown>).original !== 'string' ||
            typeof (item as Record<string, unknown>).better !== 'string' ||
            typeof (item as Record<string, unknown>).explanationEs !== 'string'
          ) {
            return [];
          }

          const correction = item as Record<string, string>;
          return [
            {
              original: correction.original,
              better: correction.better,
              explanationEs: correction.explanationEs,
            },
          ];
        })
      : [],
    pronunciationNotes: Array.isArray(feedback.pronunciationNotes)
      ? feedback.pronunciationNotes.flatMap((item) => {
          if (
            !item ||
            typeof item !== 'object' ||
            typeof (item as Record<string, unknown>).word !== 'string' ||
            typeof (item as Record<string, unknown>).observationEs !== 'string' ||
            typeof (item as Record<string, unknown>).practiceTipEs !== 'string'
          ) {
            return [];
          }

          const note = item as Record<string, string>;
          return [
            {
              word: note.word,
              observationEs: note.observationEs,
              practiceTipEs: note.practiceTipEs,
            },
          ];
        })
      : [],
    wordsToReview: Array.isArray(feedback.wordsToReview)
      ? feedback.wordsToReview.flatMap((item) => {
          if (
            !item ||
            typeof item !== 'object' ||
            typeof (item as Record<string, unknown>).term !== 'string' ||
            typeof (item as Record<string, unknown>).translationEs !== 'string'
          ) {
            return [];
          }

          const word = item as Record<string, string>;
          return [{ term: word.term, translationEs: word.translationEs }];
        })
      : [],
  };
}

export function normalizeLibraryExamples(
  parsed: Record<string, unknown> | null,
): GeneratedLibraryExplanation['examples'] {
  if (!Array.isArray(parsed?.examples)) {
    return [];
  }

  return parsed.examples.flatMap((item) => {
    if (!item || typeof item !== 'object') {
      return [];
    }

    const example = item as Record<string, unknown>;

    if (typeof example.en !== 'string' || typeof example.es !== 'string') {
      return [];
    }

    return [
      {
        en: example.en.trim(),
        es: example.es.trim(),
        ipa: typeof example.ipa === 'string' ? example.ipa.trim() : '',
      },
    ];
  });
}

function normalizeQuestionOptions(value: unknown): Array<{ id: string; text: string }> {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.flatMap((option) => {
    if (!option || typeof option !== 'object') {
      return [];
    }

    const raw = option as Record<string, unknown>;

    if (
      typeof raw.id !== 'string' ||
      typeof raw.text !== 'string' ||
      !raw.id.trim() ||
      !raw.text.trim()
    ) {
      return [];
    }

    return [{ id: raw.id.trim(), text: raw.text.trim() }];
  });
}

function isValidQuestion(
  raw: Record<string, unknown>,
  options: Array<{ id: string; text: string }>,
): boolean {
  if (
    typeof raw.prompt !== 'string' ||
    typeof raw.question !== 'string' ||
    typeof raw.correctOptionId !== 'string' ||
    typeof raw.explanation !== 'string'
  ) {
    return false;
  }

  const optionIds = new Set(options.map((option) => option.id));
  return (
    options.length >= 2 &&
    optionIds.size === options.length &&
    optionIds.has(raw.correctOptionId) &&
    Boolean(raw.prompt.trim()) &&
    Boolean(raw.question.trim())
  );
}

export function normalizeLibraryQuestions(
  parsed: Record<string, unknown> | null,
): GeneratedLibraryQuestion[] {
  const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];

  return rawQuestions.flatMap((item) => {
    if (!item || typeof item !== 'object') {
      return [];
    }

    const raw = item as Record<string, unknown>;
    const options = normalizeQuestionOptions(raw.options);

    if (!isValidQuestion(raw, options)) {
      return [];
    }

    return [
      {
        prompt: (raw.prompt as string).trim(),
        question: (raw.question as string).trim(),
        options,
        correctOptionId: raw.correctOptionId as string,
        explanation:
          (raw.explanation as string).trim() || 'Revisa la explicación del tema.',
      },
    ];
  });
}
