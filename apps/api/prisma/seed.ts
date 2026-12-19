import {
  ActivityFormat,
  ActivityType,
  CefrLevel,
  Prisma,
  PrismaClient,
} from '@prisma/client';

import { a1CategoryUnits } from './seed/content/a1';
import { a1IntroLessons } from './seed/content/a1-intro';
import { a2IntroLessons } from './seed/content/a2-manual';
import { b1AdviceLesson, b1IntroLessons } from './seed/content/b1-manual';
import { b2IntroLessons, b2NegotiationLesson } from './seed/content/b2-manual';
import { a2CategoryUnits } from './seed/content/a2';
import { b1CategoryUnits } from './seed/content/b1';
import { b2CategoryUnits } from './seed/content/b2';
import { seedArenaQuestions } from './seed/arena-questions';
import { c1CategoryUnits } from './seed/content/c1';
import { seedLibrary } from './seed/library';
import { seedScenarios } from './seed/scenarios/index';
import { seedSpeakingPrompts } from './seed/speaking-prompts';

const prisma = new PrismaClient();

interface ActivitySeed {
  code: string;
  type: ActivityType;
  format?: ActivityFormat;
  slot?: string;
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

interface LessonSeed {
  slug: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  activities: ActivitySeed[];
}

interface UnitSeed {
  slug: string;
  title: string;
  description: string;
  category?: string;
  icon?: string;
  lessons: LessonSeed[];
}

interface SectionSeed {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  cefrLevel: CefrLevel;
  units: UnitSeed[];
}

const curriculum: SectionSeed[] = [
  {
    slug: 'a1-first-steps',
    title: 'Primeros pasos',
    subtitle: 'Rompe el hielo',
    description: 'Las frases que necesitas para presentarte y empezar una conversaciÃ³n sencilla.',
    cefrLevel: CefrLevel.A1,
    units: [
      {
        slug: 'a1-u1-introductions',
        title: 'Presentarte',
        description: 'Tu nombre, tu origen y las primeras respuestas naturales.',
        category: 'common',
        icon: 'MessageCircle',
        lessons: a1IntroLessons,
      },
    ],
  },
  {
    slug: 'a2-everyday-life',
    title: 'Vida cotidiana',
    subtitle: 'Cuenta tu dÃ­a',
    description: 'Rutinas, planes y situaciones cotidianas con estructuras mÃ¡s naturales.',
    cefrLevel: CefrLevel.A2,
    units: [
      {
        slug: 'a2-u1-routines',
        title: 'Rutinas y planes',
        description: 'Habla de lo que haces normalmente y de lo que viene despuÃ©s.',
        category: 'home',
        icon: 'CalendarClock',
        lessons: a2IntroLessons,
      },
    ],
  },
  {
    slug: 'b1-real-conversations',
    title: 'Conversaciones reales',
    subtitle: 'Cuenta y opina',
    description: 'Conecta ideas, cuenta historias y expresa una opiniÃ³n con mÃ¡s matiz.',
    cefrLevel: CefrLevel.B1,
    units: [
      {
        slug: 'b1-u1-tell-your-story',
        title: 'Tell your story',
        description: 'Narra experiencias y reacciona a lo que ocurre.',
        category: 'conversation',
        icon: 'MessagesSquare',
        lessons: b1IntroLessons,
      },
    ],
  },
  {
    slug: 'b2-nuance-opinion',
    title: 'Matices y opiniÃ³n',
    subtitle: 'Di lo que piensas',
    description: 'Estructuras avanzadas, registro y lectura de intenciÃ³n para conversaciones exigentes.',
    cefrLevel: CefrLevel.B2,
    units: [
      {
        slug: 'b2-u1-take-a-position',
        title: 'Take a position',
        description: 'Argumenta, concede y elige el registro adecuado.',
        category: 'opinion',
        icon: 'Scale',
        lessons: b2IntroLessons,
      },
    ],
  },
  {
    slug: 'c1-mastery',
    title: 'Dominio y matiz',
    subtitle: 'PrecisiÃ³n real',
    description:
      'Registro fino, argumentaciÃ³n y lectura de intenciÃ³n para conversaciones exigentes.',
    cefrLevel: CefrLevel.C1,
    units: [],
  },
];

const a1Section = curriculum.find((section) => section.slug === 'a1-first-steps');

if (a1Section) {
  a1Section.units.push(...(a1CategoryUnits as unknown as UnitSeed[]));
}

const a2Section = curriculum.find((section) => section.slug === 'a2-everyday-life');

if (a2Section) {
  a2Section.units.push(...(a2CategoryUnits as unknown as UnitSeed[]));
}

const b1Section = curriculum.find((section) => section.slug === 'b1-real-conversations');

if (b1Section) {
  b1Section.units.push(...(b1CategoryUnits as unknown as UnitSeed[]));
}

const b2Section = curriculum.find((section) => section.slug === 'b2-nuance-opinion');

if (b2Section) {
  b2Section.units.push(...(b2CategoryUnits as unknown as UnitSeed[]));
}

const c1Section = curriculum.find((section) => section.slug === 'c1-mastery');

if (c1Section) {
  c1Section.units.push(...(c1CategoryUnits as unknown as UnitSeed[]));
}

const extraLessons: Array<{ unitSlug: string; lesson: LessonSeed }> = [
  { unitSlug: 'b1-u1-tell-your-story', lesson: b1AdviceLesson },
  { unitSlug: 'b2-u1-take-a-position', lesson: b2NegotiationLesson },

];

const unitsBySlug = new Map(
  curriculum
    .flatMap((section) => section.units)
    .map((unit) => [unit.slug, unit] as const),
);

for (const { unitSlug, lesson } of extraLessons) {
  unitsBySlug.get(unitSlug)?.lessons.push(lesson);
}

const placementItems = [
  {
    code: 'pv-a1-01',
    skill: 'grammar',
    cefrLevel: CefrLevel.A1,
    difficulty: 1,
    prompt: 'Elige la opciÃ³n correcta.',
    question: 'She ___ my sister.',
    options: [
      { id: 'a', text: 'is' },
      { id: 'b', text: 'are' },
      { id: 'c', text: 'am' },
    ],
    correctOptionId: 'a',
    explanation: 'Con she usamos "is".',
  },
  {
    code: 'pv-a1-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.A1,
    difficulty: 1.15,
    prompt: 'Elige la respuesta natural.',
    question: 'How are you?',
    options: [
      { id: 'a', text: "I'm fine, thanks." },
      { id: 'b', text: "I'm twelve." },
      { id: 'c', text: 'See you tomorrow.' },
    ],
    correctOptionId: 'a',
    explanation: 'Respondemos al estado de Ã¡nimo de forma breve y natural.',
  },
  {
    code: 'pv-a1-03',
    skill: 'reading',
    cefrLevel: CefrLevel.A1,
    difficulty: 1.3,
    prompt: 'Lee y responde.',
    question: 'Tom is from Canada. Where is Tom from?',
    options: [
      { id: 'a', text: 'Canada.' },
      { id: 'b', text: 'Spain.' },
      { id: 'c', text: 'The question does not say.' },
    ],
    correctOptionId: 'a',
    explanation: 'La informaciÃ³n aparece directamente en la frase.',
  },
  {
    code: 'pv-a2-01',
    skill: 'grammar',
    cefrLevel: CefrLevel.A2,
    difficulty: 2,
    prompt: 'Completa la frase.',
    question: 'I ___ to the gym yesterday.',
    options: [
      { id: 'a', text: 'went' },
      { id: 'b', text: 'go' },
      { id: 'c', text: 'gone' },
    ],
    correctOptionId: 'a',
    explanation: '"Yesterday" pide pasado simple: went.',
  },
  {
    code: 'pv-a2-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.A2,
    difficulty: 2.1,
    prompt: 'Elige la colocaciÃ³n correcta.',
    question: 'We need to ___ a decision.',
    options: [
      { id: 'a', text: 'make' },
      { id: 'b', text: 'do' },
      { id: 'c', text: 'take' },
    ],
    correctOptionId: 'a',
    explanation: 'En inglÃ©s se dice "make a decision".',
  },
  {
    code: 'pv-a2-03',
    skill: 'reading',
    cefrLevel: CefrLevel.A2,
    difficulty: 2.25,
    prompt: 'Lee y responde.',
    question:
      'Lisa usually takes the bus, but today she is walking because it is sunny. How is she going today?',
    options: [
      { id: 'a', text: 'She is walking.' },
      { id: 'b', text: 'She is taking the bus.' },
      { id: 'c', text: 'She is driving.' },
    ],
    correctOptionId: 'a',
    explanation: 'Hoy camina porque hace sol.',
  },
  {
    code: 'pv-b1-01',
    skill: 'grammar',
    cefrLevel: CefrLevel.B1,
    difficulty: 3,
    prompt: 'Elige la forma correcta.',
    question: 'If I ___ more time, I would travel more.',
    options: [
      { id: 'a', text: 'had' },
      { id: 'b', text: 'have' },
      { id: 'c', text: 'would have' },
    ],
    correctOptionId: 'a',
    explanation: 'El segundo condicional usa pasado en la condiciÃ³n.',
  },
  {
    code: 'pv-b1-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.B1,
    difficulty: 3.1,
    prompt: 'Elige la palabra precisa.',
    question: 'The meeting was ___ until next week.',
    options: [
      { id: 'a', text: 'postponed' },
      { id: 'b', text: 'prevented' },
      { id: 'c', text: 'replaced' },
    ],
    correctOptionId: 'a',
    explanation: '"Postponed" significa posponer.',
  },
  {
    code: 'pv-b1-03',
    skill: 'reading',
    cefrLevel: CefrLevel.B1,
    difficulty: 3.25,
    prompt: 'Lee y elige la inferencia correcta.',
    question:
      'Although the restaurant was busy, the service remained attentive. What does this suggest?',
    options: [
      { id: 'a', text: 'The service was good despite the crowd.' },
      { id: 'b', text: 'Nobody was working.' },
      { id: 'c', text: 'The restaurant was empty.' },
    ],
    correctOptionId: 'a',
    explanation: '"Remained attentive" indica que el servicio siguiÃ³ siendo bueno.',
  },
  {
    code: 'pv-b2-01',
    skill: 'grammar',
    cefrLevel: CefrLevel.B2,
    difficulty: 4,
    prompt: 'Completa la estructura.',
    question: 'Not only ___ the deadline, but she also improved the process.',
    options: [
      { id: 'a', text: 'did she meet' },
      { id: 'b', text: 'she met' },
      { id: 'c', text: 'she did meet' },
    ],
    correctOptionId: 'a',
    explanation: 'La inversiÃ³n es obligatoria despuÃ©s de "Not only" al inicio.',
  },
  {
    code: 'pv-b2-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.B2,
    difficulty: 4.1,
    prompt: 'Elige la combinaciÃ³n natural.',
    question: 'The proposal was met with ___ skepticism.',
    options: [
      { id: 'a', text: 'widespread' },
      { id: 'b', text: 'broad' },
      { id: 'c', text: 'large' },
    ],
    correctOptionId: 'a',
    explanation: '"Widespread skepticism" es una colocaciÃ³n habitual.',
  },
  {
    code: 'pv-b2-03',
    skill: 'reading',
    cefrLevel: CefrLevel.B2,
    difficulty: 4.25,
    prompt: 'Interpreta el tono del autor.',
    question:
      'The author writes: "While the policy promises efficiency, its implementation has been uneven and its long-term effects remain unclear." What is the tone?',
    options: [
      { id: 'a', text: 'Cautiously critical.' },
      { id: 'b', text: 'Unreservedly positive.' },
      { id: 'c', text: 'Comic and informal.' },
    ],
    correctOptionId: 'a',
    explanation: 'Reconoce la promesa, pero cuestiona la implementaciÃ³n y el impacto.',
  },
];

const extraPlacementItems = [
  {
    code: 'pv-a1-04',
    skill: 'grammar',
    cefrLevel: CefrLevel.A1,
    difficulty: 1.05,
    prompt: 'Completa la pregunta.',
    question: '___ you like coffee?',
    options: [
      { id: 'a', text: 'Do' },
      { id: 'b', text: 'Does' },
      { id: 'c', text: 'Are' },
    ],
    correctOptionId: 'a',
    explanation: 'Con "you" usamos "Do": Do you like coffee?',
  },
  {
    code: 'pv-a1-05',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.A1,
    difficulty: 1.2,
    prompt: 'Elige la forma correcta.',
    question: 'I have two ___.',
    options: [
      { id: 'a', text: 'brother' },
      { id: 'b', text: 'brothers' },
      { id: 'c', text: "brother's" },
    ],
    correctOptionId: 'b',
    explanation: 'El plural de brother es brothers.',
  },
  {
    code: 'pv-a2-04',
    skill: 'grammar',
    cefrLevel: CefrLevel.A2,
    difficulty: 2.05,
    prompt: 'Completa la pregunta.',
    question: 'Where ___ you go last weekend?',
    options: [
      { id: 'a', text: 'did' },
      { id: 'b', text: 'do' },
      { id: 'c', text: 'are' },
    ],
    correctOptionId: 'a',
    explanation: 'Con pasado simple usamos did: Where did you go?',
  },
  {
    code: 'pv-a2-05',
    skill: 'reading',
    cefrLevel: CefrLevel.A2,
    difficulty: 2.2,
    prompt: 'Lee y responde.',
    question: 'The ticket costs $10 and Ana has $7. Can she buy it?',
    options: [
      { id: 'a', text: 'Yes, she can.' },
      { id: 'b', text: 'No, she cannot.' },
      { id: 'c', text: 'The text does not say.' },
    ],
    correctOptionId: 'b',
    explanation: 'Le faltan $3, asÃ­ que no puede comprarlo.',
  },
  {
    code: 'pv-b1-04',
    skill: 'grammar',
    cefrLevel: CefrLevel.B1,
    difficulty: 3.05,
    prompt: 'Completa la frase.',
    question: 'I have lived here ___ 2019.',
    options: [
      { id: 'a', text: 'since' },
      { id: 'b', text: 'for' },
      { id: 'c', text: 'from' },
    ],
    correctOptionId: 'a',
    explanation: 'Con un punto de inicio usamos since: since 2019.',
  },
  {
    code: 'pv-b1-05',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.B1,
    difficulty: 3.2,
    prompt: 'Elige la colocaciÃ³n natural.',
    question: 'We need to ___ a solution before Friday.',
    options: [
      { id: 'a', text: 'come up with' },
      { id: 'b', text: 'come up' },
      { id: 'c', text: 'get up with' },
    ],
    correctOptionId: 'a',
    explanation: '"Come up with a solution" significa proponer una soluciÃ³n.',
  },
  {
    code: 'pv-b2-04',
    skill: 'grammar',
    cefrLevel: CefrLevel.B2,
    difficulty: 4.05,
    prompt: 'Completa la condicional.',
    question: 'Had I known, I ___ differently.',
    options: [
      { id: 'a', text: 'would have acted' },
      { id: 'b', text: 'would act' },
      { id: 'c', text: 'acted' },
    ],
    correctOptionId: 'a',
    explanation: 'La tercera condicional invertida pide would have + participio.',
  },
  {
    code: 'pv-b2-05',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.B2,
    difficulty: 4.2,
    prompt: 'Elige la combinaciÃ³n natural.',
    question: 'The report was ___ criticized for its lack of evidence.',
    options: [
      { id: 'a', text: 'heavily' },
      { id: 'b', text: 'strongly' },
      { id: 'c', text: 'hardly' },
    ],
    correctOptionId: 'a',
    explanation: '"Heavily criticized" es una colocaciÃ³n habitual.',
  },
  {
    code: 'pv-c1-01',
    skill: 'grammar',
    cefrLevel: CefrLevel.C1,
    difficulty: 4.8,
    prompt: 'Elige la forma correcta.',
    question: '___ had the results been published than criticism began.',
    options: [
      { id: 'a', text: 'No sooner' },
      { id: 'b', text: 'Hardly' },
      { id: 'c', text: 'Scarcely' },
    ],
    correctOptionId: 'a',
    explanation: '"No sooner ... than" es la correlaciÃ³n correcta; hardly y scarcely van con when.',
  },
  {
    code: 'pv-c1-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.C1,
    difficulty: 4.9,
    prompt: 'Elige el verbo preciso.',
    question: 'The new evidence ___ long-held assumptions about memory.',
    options: [
      { id: 'a', text: 'undermines' },
      { id: 'b', text: 'underpins' },
      { id: 'c', text: 'undergoes' },
    ],
    correctOptionId: 'a',
    explanation: '"Undermine" significa debilitar; "underpin" es sustentar y "undergo" es experimentar.',
  },
  {
    code: 'pv-c1-03',
    skill: 'reading',
    cefrLevel: CefrLevel.C1,
    difficulty: 5,
    prompt: 'Lee y elige la implicaciÃ³n correcta.',
    question:
      'The report is ostensibly neutral, yet it relies almost entirely on one lobby group. What does the writer imply?',
    options: [
      { id: 'a', text: 'The report may not be truly impartial.' },
      { id: 'b', text: 'The report is too short.' },
      { id: 'c', text: 'The lobby group wrote the report.' },
    ],
    correctOptionId: 'a',
    explanation: '"Ostensibly" seÃ±ala que la neutralidad es aparente, no real.',
  },
  {
    code: 'pv-c1-04',
    skill: 'grammar',
    cefrLevel: CefrLevel.C1,
    difficulty: 5.1,
    prompt: 'Completa la condicional invertida.',
    question: 'Were it not for her timely intervention, the deal ___ through.',
    options: [
      { id: 'a', text: 'would have fallen' },
      { id: 'b', text: 'would fall' },
      { id: 'c', text: 'fell' },
    ],
    correctOptionId: 'a',
    explanation: 'La tercera condicional invertida pide would have + participio.',
  },
  {
    code: 'pv-c1-05',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.C1,
    difficulty: 5.2,
    prompt: 'Elige la expresiÃ³n natural.',
    question: 'After the scandal, the minister was forced to ___ his earlier remarks.',
    options: [
      { id: 'a', text: 'walk back' },
      { id: 'b', text: 'walk out' },
      { id: 'c', text: 'walk off' },
    ],
    correctOptionId: 'a',
    explanation: '"Walk back" significa retractarse o matizar una declaraciÃ³n.',
  },
  {
    code: 'pv-c1-06',
    skill: 'reading',
    cefrLevel: CefrLevel.C1,
    difficulty: 5.3,
    prompt: 'Lee y elige el tono.',
    question:
      'Calling the outage "a minor hiccup" is generous, to say the least. What is the tone?',
    options: [
      { id: 'a', text: 'Sarcastic and critical' },
      { id: 'b', text: 'Warm and grateful' },
      { id: 'c', text: 'Neutral and factual' },
    ],
    correctOptionId: 'a',
    explanation: '"To say the least" y "generous" marcan ironÃ­a y crÃ­tica.',
  },
];

async function seedCurriculum() {
  for (const [sectionIndex, section] of curriculum.entries()) {
    const savedSection = await prisma.curriculumSection.upsert({
      where: { slug: section.slug },
      update: {
        title: section.title,
        subtitle: section.subtitle,
        description: section.description,
        cefrLevel: section.cefrLevel,
        position: sectionIndex + 1,
      },
      create: {
        slug: section.slug,
        title: section.title,
        subtitle: section.subtitle,
        description: section.description,
        cefrLevel: section.cefrLevel,
        position: sectionIndex + 1,
      },
    });

    for (const [unitIndex, unit] of section.units.entries()) {
      const savedUnit = await prisma.curriculumUnit.upsert({
        where: { slug: unit.slug },
        update: {
          sectionId: savedSection.id,
          title: unit.title,
          description: unit.description,
          category: unit.category ?? null,
          icon: unit.icon ?? null,
          position: unitIndex + 1,
        },
        create: {
          sectionId: savedSection.id,
          slug: unit.slug,
          title: unit.title,
          description: unit.description,
          category: unit.category ?? null,
          icon: unit.icon ?? null,
          position: unitIndex + 1,
        },
      });

      for (const [lessonIndex, lesson] of unit.lessons.entries()) {
        const savedLesson = await prisma.lesson.upsert({
          where: { slug: lesson.slug },
          update: {
            unitId: savedUnit.id,
            title: lesson.title,
            description: lesson.description,
            position: lessonIndex + 1,
            estimatedMinutes: lesson.estimatedMinutes,
          },
          create: {
            unitId: savedUnit.id,
            slug: lesson.slug,
            title: lesson.title,
            description: lesson.description,
            position: lessonIndex + 1,
            estimatedMinutes: lesson.estimatedMinutes,
          },
        });

        await prisma.lessonActivity.updateMany({
          where: { lessonId: savedLesson.id },
          data: { position: { increment: 100000 } },
        });

        const seededCodes: string[] = [];

        for (const [activityIndex, activity] of lesson.activities.entries()) {
          seededCodes.push(activity.code);
          const format = activity.format ?? ActivityFormat.MULTIPLE_CHOICE;
          const base = {
            prompt: activity.prompt,
            ...(activity.hint ? { hint: activity.hint } : {}),
            ...(activity.slot ? { slot: activity.slot } : {}),
          };
          let content: Prisma.InputJsonValue;
          let correctAnswer: Prisma.InputJsonValue;

          if (format === ActivityFormat.WORD_BANK) {
            content = {
              ...base,
              question: activity.question,
              words: activity.words ?? [],
            } satisfies Prisma.InputJsonValue;
            correctAnswer = {
              order: activity.wordOrder ?? [],
            } satisfies Prisma.InputJsonValue;
          } else if (format === ActivityFormat.MATCH_PAIRS) {
            content = {
              ...base,
              pairs: activity.pairs ?? [],
            } satisfies Prisma.InputJsonValue;
            correctAnswer = {
              pairs: activity.pairs ?? [],
            } satisfies Prisma.InputJsonValue;
          } else if (format === ActivityFormat.PRONUNCIATION) {
            content = {
              ...base,
              targetPhrase: activity.targetPhrase ?? '',
              translationEs: activity.translationEs ?? null,
              audioText: activity.audioText ?? activity.targetPhrase ?? null,
            } satisfies Prisma.InputJsonValue;
            correctAnswer = {
              targetPhrase: activity.targetPhrase ?? '',
            } satisfies Prisma.InputJsonValue;
          } else {
            content = {
              ...base,
              question: activity.question,
              options: activity.options ?? [],
              ...(activity.audioText ? { audioText: activity.audioText } : {}),
            } satisfies Prisma.InputJsonValue;
            correctAnswer = {
              optionId: activity.correctOptionId ?? '',
            } satisfies Prisma.InputJsonValue;
          }

          await prisma.lessonActivity.upsert({
            where: { code: activity.code },
            update: {
              lessonId: savedLesson.id,
              type: activity.type,
              format,
              position: activityIndex + 1,
              content,
              correctAnswer,
              explanation: activity.explanation,
            },
            create: {
              lessonId: savedLesson.id,
              code: activity.code,
              type: activity.type,
              format,
              position: activityIndex + 1,
              content,
              correctAnswer,
              explanation: activity.explanation,
            },
          });
        }

        await prisma.lessonActivity.deleteMany({
          where: {
            lessonId: savedLesson.id,
            code: { notIn: seededCodes },
          },
        });
      }
    }
  }
}

async function seedPlacementItems() {
  for (const item of [...placementItems, ...extraPlacementItems]) {
    const content = {
      prompt: item.prompt,
      question: item.question,
      options: item.options,
    } satisfies Prisma.InputJsonValue;
    const correctAnswer = {
      optionId: item.correctOptionId,
    } satisfies Prisma.InputJsonValue;

    await prisma.placementItem.upsert({
      where: { code: item.code },
      update: {
        skill: item.skill,
        cefrLevel: item.cefrLevel,
        difficulty: item.difficulty,
        content,
        correctAnswer,
        explanation: item.explanation,
        isActive: true,
      },
      create: {
        code: item.code,
        skill: item.skill,
        cefrLevel: item.cefrLevel,
        difficulty: item.difficulty,
        content,
        correctAnswer,
        explanation: item.explanation,
      },
    });
  }
}
async function main() {
  await seedCurriculum();
  await seedPlacementItems();
  await seedArenaQuestions(prisma);
  await seedLibrary(prisma);
  await seedScenarios(prisma);
  const speakingPrompts = await seedSpeakingPrompts(prisma);

  const sections = await prisma.curriculumSection.count();
  const lessons = await prisma.lesson.count();
  const activities = await prisma.lessonActivity.count();
  const items = await prisma.placementItem.count();
  const scenes = await prisma.seriesScene.count();
  const libraryTopics = await prisma.libraryTopic.count();
  const libraryQuestions = await prisma.libraryQuestion.count();
  const gameQuestions = await prisma.gameQuestion.count();
  const gameByLevel = await prisma.gameQuestion.groupBy({
    by: ['cefrLevel'],
    _count: { _all: true },
    orderBy: { cefrLevel: 'asc' },
  });

  console.log(
    `Seed complete: ${sections} sections, ${lessons} lessons, ${activities} activities, ${items} placement items, ${gameQuestions} game questions, ${scenes} scenarios, ${libraryTopics} library topics, ${libraryQuestions} library questions, ${speakingPrompts} speaking prompts.`,
  );
  console.log(
    `Game questions by level: ${gameByLevel
      .map((row) => `${row.cefrLevel}=${row._count._all}`)
      .join(', ')}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
