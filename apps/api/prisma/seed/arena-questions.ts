import {
  ActivityFormat,
  CefrLevel,
  GameQuestionFormat,
  Prisma,
  PrismaClient,
} from '@prisma/client';

type JsonRecord = Record<string, unknown>;

interface QuestionOption {
  id: string;
  text: string;
  image?: string;
}

interface GameQuestionSeed {
  code: string;
  format: GameQuestionFormat;
  cefrLevel: CefrLevel;
  difficulty: number;
  content: Prisma.InputJsonValue;
  correctAnswer: Prisma.InputJsonValue;
  explanation: string;
  sourceActivityId?: string;
}

const LEVEL_BASE: Record<CefrLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
};

const OPTION_IDS = ['a', 'b', 'c', 'd'];

const choiceFormats = new Set<ActivityFormat>([
  ActivityFormat.MULTIPLE_CHOICE,
  ActivityFormat.IMAGE_SELECT,
  ActivityFormat.LISTEN_SELECT,
]);

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asRecord(value: Prisma.JsonValue | null | undefined): JsonRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as JsonRecord;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readOptions(record: JsonRecord | null): QuestionOption[] {
  if (!record || !Array.isArray(record.options)) {
    return [];
  }

  return record.options.flatMap((option) => {
    const value = asRecord(option as Prisma.JsonValue);
    if (!value) {
      return [];
    }

    const id = asString(value.id);
    const text = asString(value.text);
    if (!id || !text) {
      return [];
    }

    const image = asString(value.image);
    return [{ id, text, ...(image ? { image } : {}) }];
  });
}

function readPairs(record: JsonRecord | null): Array<{ id: string; left: string; right: string }> {
  if (!record || !Array.isArray(record.pairs)) {
    return [];
  }

  return record.pairs.flatMap((pair) => {
    const value = asRecord(pair as Prisma.JsonValue);
    if (!value) {
      return [];
    }

    const id = asString(value.id);
    const left = asString(value.left);
    const right = asString(value.right);
    return id && left && right ? [{ id, left, right }] : [];
  });
}

function hash(value: string): number {
  let total = 0;
  for (let index = 0; index < value.length; index += 1) {
    total = (total * 31 + value.charCodeAt(index)) % 1_000_003;
  }
  return total;
}

function normalizeCode(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110);
}

function buildOptions(
  code: string,
  correct: string,
  distractors: string[],
): { options: QuestionOption[]; correctOptionId: string } | null {
  const unique = [...new Set(distractors.filter((item) => item && item !== correct))].slice(0, 3);

  if (unique.length < 3) {
    return null;
  }

  const shuffled = [...unique];
  const insertAt = hash(code) % 4;
  shuffled.splice(insertAt, 0, correct);
  const options = shuffled.map((text, index) => ({ id: OPTION_IDS[index], text }));
  const correctOptionId = options.find((option) => option.text === correct)?.id;

  return correctOptionId ? { options, correctOptionId } : null;
}

function spellingVariants(word: string): string[] {
  const variants = new Set<string>();
  const add = (candidate: string) => {
    if (candidate && candidate.toLowerCase() !== word.toLowerCase()) {
      variants.add(candidate);
    }
  };

  add(word.replace(/ie/i, 'ei'));
  add(word.replace(/ei/i, 'ie'));
  add(word.replace(/ph/i, 'f'));
  add(word.replace(/c/i, 's'));
  add(word.replace(/([bcdfgklmnprstvz])\1/i, '$1'));
  add(word.replace(/e$/i, ''));
  add(word.replace(/y$/i, 'ie'));
  add(word.replace(/tion$/i, 'sion'));
  add(word.replace(/able$/i, 'ible'));
  add(word.replace(/ou/i, 'o'));
  add(word.replace(/([aeiou])/i, '$1$1'));
  add(word.replace(/([bcdfgklmnprstvz])([aeiou])/i, '$1$1$2'));

  for (let index = 1; index < word.length - 1; index += 1) {
    add(`${word.slice(0, index)}${word[index + 1]}${word[index]}${word.slice(index + 2)}`);
  }

  return [...variants].filter((variant) => variant.length > 2).slice(0, 3);
}

function buildQuestionsFromActivity(
  activity: {
    code: string;
    format: ActivityFormat;
    content: Prisma.JsonValue;
    correctAnswer: Prisma.JsonValue;
    explanation: string;
    lesson: { unit: { section: { cefrLevel: CefrLevel } } };
  },
): GameQuestionSeed[] {
  const level = activity.lesson.unit.section.cefrLevel;
  const difficulty = LEVEL_BASE[level];
  const content = asRecord(activity.content);
  const answer = asRecord(activity.correctAnswer);
  const question = asString(content?.question) ?? 'Elige la respuesta correcta.';
  const audioText = asString(content?.audioText);
  const options = readOptions(content);
  const correctOptionId = asString(answer?.optionId);
  const questions: GameQuestionSeed[] = [];

  if (activity.format === ActivityFormat.IMAGE_SELECT && options.length >= 2 && correctOptionId) {
    const promptWord = audioText ?? options.find((option) => option.id === correctOptionId)?.text;
    const imageOptions = options.filter((option) => option.image).map((option) => ({
      id: option.id,
      text: option.text,
      image: option.image,
    }));

    if (promptWord && imageOptions.length >= 2) {
      const correct = imageOptions.find((option) => option.id === correctOptionId);
      if (correct) {
        questions.push({
          code: `gq-${normalizeCode(activity.code)}-img`,
          format: GameQuestionFormat.IMAGE_MCQ,
          cefrLevel: level,
          difficulty,
          content: {
            question: `¿Cuál imagen es "${promptWord}"?`,
            options: json(imageOptions),
          },
          correctAnswer: { optionId: correct.id },
          explanation: activity.explanation,
          sourceActivityId: activity.code,
        });
      }
    }
  }

  if (activity.format === ActivityFormat.LISTEN_SELECT && audioText && options.length >= 2 && correctOptionId) {
    questions.push({
      code: `gq-${normalizeCode(activity.code)}-listen`,
      format: GameQuestionFormat.AUDIO_MCQ,
      cefrLevel: level,
      difficulty,
      content: {
        question: '¿Qué escuchaste?',
        audioText,
        options: json(options.map((option) => ({ id: option.id, text: option.text }))),
      },
      correctAnswer: { optionId: correctOptionId },
      explanation: activity.explanation,
      sourceActivityId: activity.code,
    });

    const phraseWords = audioText
      .replace(/[.!?]+$/, '')
      .split(/\s+/)
      .filter(Boolean);
    const translationMarker = activity.explanation.indexOf(' significa ');
    const translationEs =
      translationMarker > 0
        ? activity.explanation
            .slice(translationMarker + ' significa '.length)
            .replace(/\.+$/, '')
            .trim()
        : null;

    if (
      translationEs &&
      phraseWords.length >= 2 &&
      phraseWords.length <= 10
    ) {
      const words = phraseWords.map((text, index) => ({
        id: `w${index + 1}`,
        text,
      }));

      questions.push({
        code: `gq-${normalizeCode(activity.code)}-listen-order`,
        format: GameQuestionFormat.WORD_ORDER,
        cefrLevel: level,
        difficulty,
        content: {
          question: translationEs,
          words: json(words),
        },
        correctAnswer: { order: words.map((word) => word.id) },
        explanation: `La frase es "${audioText}".`,
        sourceActivityId: activity.code,
      });
    }
  }


  if (
    choiceFormats.has(activity.format) &&
    activity.format !== ActivityFormat.IMAGE_SELECT &&
    activity.format !== ActivityFormat.LISTEN_SELECT &&
    options.length >= 2 &&
    correctOptionId
  ) {
    questions.push({
      code: `gq-${normalizeCode(activity.code)}-text`,
      format: GameQuestionFormat.TEXT_MCQ,
      cefrLevel: level,
      difficulty,
      content: {
        question,
        options: json(options.map((option) => ({ id: option.id, text: option.text }))),
      },
      correctAnswer: { optionId: correctOptionId },
      explanation: activity.explanation,
      sourceActivityId: activity.code,
    });
  }

  if (activity.format === ActivityFormat.MATCH_PAIRS) {
    const pairs = readPairs(content);

    if (pairs.length >= 4) {
      const translations = pairs.map((pair) => pair.right);
      const english = pairs.map((pair) => pair.left);

      for (const pair of pairs) {
        const built = buildOptions(
          `gq-${activity.code}-meaning-${pair.id}`,
          pair.right,
          translations,
        );

        if (built) {
          questions.push({
            code: `gq-${normalizeCode(activity.code)}-meaning-${normalizeCode(pair.id)}`,
            format: GameQuestionFormat.TEXT_MCQ,
            cefrLevel: level,
            difficulty,
            content: {
              question: `¿Qué significa "${pair.left}"?`,
              options: json(built.options),
            },
            correctAnswer: { optionId: built.correctOptionId },
            explanation: `"${pair.left}" significa "${pair.right}".`,
            sourceActivityId: activity.code,
          });
        }
      }

      for (const pair of pairs) {
        const built = buildOptions(
          `gq-${activity.code}-reverse-${pair.id}`,
          pair.left,
          english,
        );

        if (built) {
          questions.push({
            code: `gq-${normalizeCode(activity.code)}-reverse-${normalizeCode(pair.id)}`,
            format: GameQuestionFormat.TEXT_MCQ,
            cefrLevel: level,
            difficulty,
            content: {
              question: `¿Cómo se dice "${pair.right}" en inglés?`,
              options: json(built.options),
            },
            correctAnswer: { optionId: built.correctOptionId },
            explanation: `"${pair.right}" se dice "${pair.left}".`,
            sourceActivityId: activity.code,
          });
        }
      }

      for (const [index, pair] of pairs.slice(0, 4).entries()) {
        const isTrue = (hash(`${activity.code}-${pair.id}`) + index) % 2 === 0;
        const wrong = translations.find((value) => value !== pair.right) ?? null;

        if (isTrue || wrong) {
          questions.push({
            code: `gq-${normalizeCode(activity.code)}-tf-${normalizeCode(pair.id)}`,
            format: GameQuestionFormat.TRUE_FALSE,
            cefrLevel: level,
            difficulty,
            content: {
              statement: `"${pair.left}" significa "${isTrue ? pair.right : wrong}".`,
            },
            correctAnswer: { value: isTrue },
            explanation: `"${pair.left}" significa "${pair.right}".`,
            sourceActivityId: activity.code,
          });
        }
      }

      const spellingCandidates = pairs
        .map((pair) => pair.left)
        .filter((word) => /^[a-zA-Z -]{4,}$/.test(word));

      for (const [index, word] of spellingCandidates.entries()) {
        const variants = spellingVariants(word);

        if (variants.length === 3) {
          const built = buildOptions(
            `gq-${activity.code}-spell-${index}`,
            word,
            variants,
          );

          if (built) {
            questions.push({
              code: `gq-${normalizeCode(activity.code)}-spell-${index + 1}`,
              format: GameQuestionFormat.AUDIO_MCQ,
              cefrLevel: level,
              difficulty,
              content: {
                question: '¿Cuál es la ortografía correcta?',
                audioText: word,
                options: json(built.options),
              },
              correctAnswer: { optionId: built.correctOptionId },
              explanation: `Se escribe "${word}".`,
              sourceActivityId: activity.code,
            });
          }
        }
      }
    }
  }

  if (activity.format === ActivityFormat.WORD_BANK) {
    const words = Array.isArray(content?.words) ? content.words : [];
    const order = Array.isArray(answer?.order) ? answer.order : [];

    if (words.length >= 2 && order.length >= 2) {
      questions.push({
        code: `gq-${normalizeCode(activity.code)}-order`,
        format: GameQuestionFormat.WORD_ORDER,
        cefrLevel: level,
        difficulty,
        content: {
          question,
          words,
        },
        correctAnswer: { order },
        explanation: activity.explanation,
        sourceActivityId: activity.code,
      });
    }
  }

  return questions;
}

function buildQuestionsFromPlacement(item: {
  code: string;
  cefrLevel: CefrLevel;
  difficulty: number;
  content: Prisma.JsonValue;
  correctAnswer: Prisma.JsonValue;
  explanation: string;
}): GameQuestionSeed[] {
  const content = asRecord(item.content);
  const answer = asRecord(item.correctAnswer);
  const question = asString(content?.question);
  const options = readOptions(content);
  const correctOptionId = asString(answer?.optionId);

  if (!question || options.length < 2 || !correctOptionId) {
    return [];
  }

  return [
    {
      code: `gq-${normalizeCode(item.code)}-placement`,
      format: GameQuestionFormat.TEXT_MCQ,
      cefrLevel: item.cefrLevel,
      difficulty: Math.max(1, Math.min(5, item.difficulty)),
      content: {
        question,
        options: json(options.map((option) => ({ id: option.id, text: option.text }))),
      },
      correctAnswer: { optionId: correctOptionId },
      explanation: item.explanation,
      sourceActivityId: item.code,
    },
  ];
}

export async function seedArenaQuestions(prisma: PrismaClient): Promise<number> {
  const activities = await prisma.lessonActivity.findMany({
    select: {
      code: true,
      format: true,
      content: true,
      correctAnswer: true,
      explanation: true,
      lesson: {
        select: {
          unit: {
            select: {
              section: {
                select: { cefrLevel: true },
              },
            },
          },
        },
      },
    },
  });

  const placementItems = await prisma.placementItem.findMany({
    where: { isActive: true },
    select: {
      code: true,
      cefrLevel: true,
      difficulty: true,
      content: true,
      correctAnswer: true,
      explanation: true,
    },
  });

  const questions = [
    ...activities.flatMap((activity) => buildQuestionsFromActivity(activity)),
    ...placementItems.flatMap((item) => buildQuestionsFromPlacement(item)),
  ];

  for (const question of questions) {
    await prisma.gameQuestion.upsert({
      where: { code: question.code },
      update: {
        format: question.format,
        cefrLevel: question.cefrLevel,
        difficulty: question.difficulty,
        content: question.content,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        isActive: true,
        sourceActivityId: question.sourceActivityId ?? null,
      },
      create: {
        code: question.code,
        format: question.format,
        cefrLevel: question.cefrLevel,
        difficulty: question.difficulty,
        content: question.content,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        sourceActivityId: question.sourceActivityId ?? null,
      },
    });
  }

  if (questions.length > 0) {
    const generatedCodes = new Set(questions.map((question) => question.code));
    const existing = await prisma.gameQuestion.findMany({
      where: { code: { startsWith: 'gq-' } },
      select: { code: true },
    });
    const staleCodes = existing
      .map((question) => question.code)
      .filter((code) => !generatedCodes.has(code));

    if (staleCodes.length > 0) {
      await prisma.gameQuestion.updateMany({
        where: { code: { in: staleCodes } },
        data: { isActive: false },
      });
    }
  }

  return questions.length;
}
