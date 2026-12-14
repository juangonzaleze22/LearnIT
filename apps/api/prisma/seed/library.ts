import {
  ActivityFormat,
  ActivityType,
  CefrLevel,
  Prisma,
  PrismaClient,
} from '@prisma/client';

import { extraLibraryTopics } from './library-extra';
import { secondLibraryTopics } from './library-extra-2';

interface WordSeed {
  id: string;
  text: string;
}

interface PairSeed {
  id: string;
  left: string;
  right: string;
}

interface OptionSeed {
  id: string;
  text: string;
}

interface QuestionSeed {
  code: string;
  type: ActivityType;
  format?: ActivityFormat;
  prompt: string;
  question: string;
  options?: OptionSeed[];
  words?: WordSeed[];
  pairs?: PairSeed[];
  audioText?: string;
  correctOptionId?: string;
  wordOrder?: string[];
  explanation: string;
  hint?: string;
}

export interface LibraryTopicSeed {
  slug: string;
  title: string;
  summary: string;
  description: string;
  cefrLevel: CefrLevel;
  category: string;
  icon?: string;
  estimatedMinutes: number;
  content: {
    intro: string;
    blocks: Array<Record<string, unknown>>;
  };
  questions: QuestionSeed[];
}

const LETTERS = ['a', 'b', 'c', 'd'];
const optionList = (texts: string[]): OptionSeed[] =>
  texts.map((text, index) => ({ id: LETTERS[index] ?? String(index), text }));
const wordList = (texts: string[]): WordSeed[] =>
  texts.map((text, index) => ({ id: `w${index + 1}`, text }));
const pairList = (pairs: Array<[string, string]>): PairSeed[] =>
  pairs.map(([left, right], index) => ({ id: `p${index + 1}`, left, right }));

function choose(
  code: string,
  prompt: string,
  question: string,
  choices: string[],
  correctIndex: number,
  explanation: string,
  extra: {
    format?: ActivityFormat;
    type?: ActivityType;
    audioText?: string;
    hint?: string;
  } = {},
): QuestionSeed {
  return {
    code,
    type: extra.type ?? ActivityType.GRAMMAR,
    ...(extra.format ? { format: extra.format } : {}),
    prompt,
    ...(extra.hint ? { hint: extra.hint } : {}),
    question,
    options: optionList(choices),
    ...(extra.audioText ? { audioText: extra.audioText } : {}),
    correctOptionId: LETTERS[correctIndex] ?? 'a',
    explanation,
  };
}

function listen(
  code: string,
  audioText: string,
  choices: string[],
  correctIndex: number,
  explanation: string,
): QuestionSeed {
  return choose(
    code,
    'Escucha y elige la frase.',
    '¿Qué frase escuchaste?',
    choices,
    correctIndex,
    explanation,
    { format: ActivityFormat.LISTEN_SELECT, type: ActivityType.LISTENING, audioText },
  );
}

function order(
  code: string,
  prompt: string,
  question: string,
  words: string[],
  orderIndices: number[],
  explanation: string,
): QuestionSeed {
  return {
    code,
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.WORD_BANK,
    prompt,
    question,
    words: wordList(words),
    wordOrder: orderIndices.map((index) => `w${index + 1}`),
    explanation,
  };
}

function match(
  code: string,
  prompt: string,
  pairs: Array<[string, string]>,
  explanation: string,
): QuestionSeed {
  return {
    code,
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.MATCH_PAIRS,
    prompt,
    question: '',
    pairs: pairList(pairs),
    explanation,
  };
}

const baseLibraryTopics: LibraryTopicSeed[] = [
  {
    slug: 'a1-verb-to-be',
    title: 'Verbo to be: am, is, are',
    summary: 'Aprende a usar am, is y are para presentarte, describir y hacer preguntas básicas.',
    description:
      'La base de casi todo en inglés: quién eres, cómo estás, de dónde eres y cómo describir personas y cosas.',
    cefrLevel: CefrLevel.A1,
    category: 'grammar',
    estimatedMinutes: 8,
    content: {
      intro:
        'El verbo "to be" equivale a "ser" o "estar" en español. En presente tiene tres formas: am, is y are. Se elige según el sujeto, no según si es ser o estar.',
      blocks: [
        {
          kind: 'concept',
          title: '¿Cuándo se usa?',
          text: 'Usamos to be para decir quién es alguien, cómo es o cómo está, de dónde es, la edad, la profesión y el estado de las cosas.',
        },
        {
          kind: 'table',
          title: 'Formas del verbo to be en presente',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Contracción'],
          rows: [
            ['I', 'am', 'am not', "I'm"],
            ['You / We / They', 'are', 'are not', "you're / we're / they're"],
            ['He / She / It', 'is', 'is not', "he's / she's / it's"],
          ],
        },
        {
          kind: 'rule',
          title: 'Preguntas y respuestas cortas',
          formula: 'Am / Is / Are + sujeto + complemento?',
          detail:
            'Afirmativo: Yes, I am. / Yes, she is. Negativo: No, I am not. / No, they aren\'t.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I am a student.',
              es: 'Soy estudiante.',
              ipa: '/aɪ æm ə ˈstuːdənt/',
              note: 'Con I siempre usamos am.',
            },
            {
              en: 'She is my sister.',
              es: 'Ella es mi hermana.',
              ipa: '/ʃi ɪz maɪ ˈsɪstər/',
              note: 'He, she e it usan is.',
            },
            {
              en: 'They are from Venezuela.',
              es: 'Ellos son de Venezuela.',
              ipa: '/ðeɪ ɑːr frəm ˌvenəˈzweɪlə/',
              note: 'You, we y they usan are.',
            },
            {
              en: 'We are not tired.',
              es: 'No estamos cansados.',
              ipa: '/wi ɑːr nɑːt ˈtaɪərd/',
              note: 'La forma negativa añade not después del verbo.',
            },
            {
              en: 'Is he your teacher?',
              es: '¿Él es tu profesor?',
              ipa: '/ɪz hi jʊr ˈtiːtʃər/',
              note: 'En preguntas, el verbo va antes del sujeto.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'En inglés hablado casi nadie dice "I am fine" con las dos palabras muy marcadas: suena natural la contracción "I\'m fine".',
        },
        {
          kind: 'mistake',
          wrong: 'I are a student.',
          right: 'I am a student.',
          note: 'Con I la única forma correcta es am.',
        },
        {
          kind: 'list',
          title: 'Respuestas cortas útiles',
          items: [
            'Yes, I am. / No, I\'m not.',
            'Yes, she is. / No, she isn\'t.',
            'Yes, they are. / No, they aren\'t.',
          ],
        },
      ],
    },
    questions: [
      choose('lib-a1-be-q1', 'Elige la forma correcta del verbo.', 'I ___ from Mexico.', ['am', 'is', 'are'], 0, 'Con "I" usamos am: I am from Mexico.'),
      choose('lib-a1-be-q2', 'Elige la forma correcta del verbo.', 'She ___ my sister.', ['am', 'is', 'are'], 1, 'Con "she" usamos is: She is my sister.'),
      choose('lib-a1-be-q3', 'Elige la opción correcta para la negación.', 'We ___ not tired.', ['are', 'is', 'am'], 0, 'Con "we" usamos are: We are not tired.'),
      order('lib-a1-be-q4', 'Ordena la frase.', 'Ella es mi profesora.', ['She', 'is', 'my', 'teacher', 'are'], [0, 1, 2, 3], 'La frase correcta es: She is my teacher.'),
      match('lib-a1-be-q5', 'Une cada frase con su traducción.', [['I am', 'Yo soy'], ['She is', 'Ella es'], ['They are', 'Ellos son'], ['It is', 'Eso es']], 'El verbo cambia según el sujeto: am, is o are.'),
      listen('lib-a1-be-q6', 'They are from Venezuela.', ['She is from Venezuela.', 'They are from Venezuela.', 'We are from Venezuela.'], 1, 'They are from Venezuela: usamos are con they.'),
    ],
  },
  {
    slug: 'a1-present-simple',
    title: 'Presente simple',
    summary: 'Habla de rutinas, hábitos y hechos generales con la forma correcta del verbo.',
    description:
      'El tiempo que más vas a usar para contar tu día a día, gustos y verdades generales.',
    cefrLevel: CefrLevel.A1,
    category: 'tenses',
    estimatedMinutes: 9,
    content: {
      intro:
        'El presente simple describe rutinas, hábitos, gustos y hechos que son verdad en general. El verbo cambia cuando el sujeto es he, she o it.',
      blocks: [
        {
          kind: 'table',
          title: 'Sujeto y forma verbal',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['I / You / We / They', 'work', "don't work", 'Do ... work?'],
            ['He / She / It', 'works', "doesn't work", 'Does ... work?'],
          ],
        },
        {
          kind: 'rule',
          title: 'Tercera persona (he, she, it)',
          formula: 'Verbo + s / es',
          detail:
            'Normalmente se añade -s: works, plays. Con terminaciones especiales: watch → watches, go → goes, study → studies, have → has.',
        },
        {
          kind: 'rule',
          title: 'Preguntas y negativas',
          formula: 'Do / Does + sujeto + verbo en forma base?',
          detail:
            'En negativa usamos don\'t / doesn\'t + verbo base. La -s desaparece: She doesn\'t work. Does she work?',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I play soccer every Saturday.',
              es: 'Juego fútbol todos los sábados.',
              ipa: '/aɪ pleɪ ˈsɑːkər ˈevri ˈsætərdeɪ/',
              note: 'Rutina con I: verbo sin cambios.',
            },
            {
              en: 'She works in a hospital.',
              es: 'Ella trabaja en un hospital.',
              ipa: '/ʃi wɜːrks ɪn ə ˈhɑːspɪtl/',
              note: 'Con she el verbo lleva -s.',
            },
            {
              en: "We don't watch TV in the morning.",
              es: 'No vemos televisión por la mañana.',
              ipa: '/wi doʊnt wɑːtʃ ˌtiːˈviː ɪn ðə ˈmɔːrnɪŋ/',
              note: 'Negativa con don\'t + verbo base.',
            },
            {
              en: 'Does your brother speak English?',
              es: '¿Tu hermano habla inglés?',
              ipa: '/dʌz jʊr ˈbrʌðər spiːk ˈɪŋɡlɪʃ/',
              note: 'Con does el verbo va en forma base.',
            },
            {
              en: 'The store opens at nine.',
              es: 'La tienda abre a las nueve.',
              ipa: '/ðə stɔːr ˈoʊpənz æt naɪn/',
              note: 'Hecho general con sujeto it.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Los adverbios de frecuencia (always, usually, often, sometimes, never) van antes del verbo principal: I always drink coffee. Pero después de to be: I am always happy.',
        },
        {
          kind: 'mistake',
          wrong: 'She work in a hospital.',
          right: 'She works in a hospital.',
          note: 'Con he, she e it el verbo en afirmativo lleva -s.',
        },
      ],
    },
    questions: [
      choose('lib-a1-ps-q1', 'Elige la forma correcta del verbo.', 'She ___ in a hospital.', ['work', 'works', 'working'], 1, 'Con "she" en afirmativo el verbo lleva -s: works.'),
      choose('lib-a1-ps-q2', 'Completa la pregunta.', '___ you speak English?', ['Do', 'Does', 'Are'], 0, 'Con "you" usamos Do: Do you speak English?'),
      choose('lib-a1-ps-q3', 'Completa la negativa.', 'He ___ not like coffee.', ['do', 'does', 'is'], 1, 'Con "he" en negativa usamos does not (doesn\'t): He doesn\'t like coffee.'),
      order('lib-a1-ps-q4', 'Ordena la frase.', 'Juego fútbol todos los sábados.', ['I', 'play', 'soccer', 'every', 'Saturday', 'plays'], [0, 1, 2, 3, 4], 'La frase correcta es: I play soccer every Saturday.'),
      match('lib-a1-ps-q5', 'Une cada frase con su significado.', [['I play', 'Yo juego'], ['She works', 'Ella trabaja'], ['Do you like...?', '¿Te gusta...?'], ["He doesn't watch", 'Él no ve']], 'Recuerda que do/does se usa en preguntas y negativas.'),
      listen('lib-a1-ps-q6', 'The store opens at nine.', ['The store opens at nine.', 'The store opened at nine.', 'The store is opening at nine.'], 0, 'The store opens at nine: hecho general en presente simple.'),
    ],
  },
  {
    slug: 'a2-past-simple',
    title: 'Pasado simple',
    summary: 'Cuenta acciones terminadas del pasado con verbos regulares e irregulares.',
    description:
      'Aprende a narrar lo que pasó ayer, la semana pasada o hace tiempo con did, was y were.',
    cefrLevel: CefrLevel.A2,
    category: 'tenses',
    estimatedMinutes: 10,
    content: {
      intro:
        'El pasado simple se usa para acciones que empezaron y terminaron en el pasado. Con verbos regulares se añade -ed; muchos verbos comunes son irregulares y hay que memorizarlos.',
      blocks: [
        {
          kind: 'rule',
          title: 'Verbos regulares',
          formula: 'Verbo + -ed',
          detail:
            'work → worked, visit → visited, play → played. Ojo con la ortografía: study → studied, stop → stopped.',
        },
        {
          kind: 'table',
          title: 'Verbos irregulares frecuentes',
          headers: ['Base', 'Pasado', 'Significado'],
          rows: [
            ['go', 'went', 'ir'],
            ['see', 'saw', 'ver'],
            ['buy', 'bought', 'comprar'],
            ['have', 'had', 'tener'],
            ['eat', 'ate', 'comer'],
            ['spend', 'spent', 'gastar / pasar tiempo'],
          ],
        },
        {
          kind: 'rule',
          title: 'Negativas y preguntas',
          formula: "didn't / Did + sujeto + verbo base",
          detail:
            'En negativa y pregunta el verbo vuelve a su forma base: I didn\'t go. Did you go? No se dice "didn\'t went".',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I visited my grandmother yesterday.',
              es: 'Visité a mi abuela ayer.',
              ipa: '/aɪ ˈvɪzɪtɪd maɪ ˈɡrænmʌðər ˈjestərdeɪ/',
              note: 'Verbo regular con -ed.',
            },
            {
              en: 'She went to the market.',
              es: 'Ella fue al mercado.',
              ipa: '/ʃi went tə ðə ˈmɑːrkɪt/',
              note: 'Go es irregular: went.',
            },
            {
              en: "We didn't see the movie.",
              es: 'No vimos la película.',
              ipa: '/wi ˈdɪdnt siː ðə ˈmuːvi/',
              note: 'Con didn\'t el verbo queda en base: see.',
            },
            {
              en: 'Did you finish your homework?',
              es: '¿Terminaste tu tarea?',
              ipa: '/dɪd ju ˈfɪnɪʃ jʊr ˈhoʊmwɜːrk/',
              note: 'Pregunta con Did + verbo base.',
            },
            {
              en: 'They bought a new car.',
              es: 'Ellos compraron un carro nuevo.',
              ipa: '/ðeɪ bɔːt ə nuː kɑːr/',
              note: 'Buy es irregular: bought.',
            },
          ],
        },
        {
          kind: 'list',
          title: 'Expresiones de tiempo útiles',
          items: ['yesterday', 'last night', 'last week', 'two days ago', 'in 2020'],
        },
        {
          kind: 'mistake',
          wrong: "I didn't went to school.",
          right: "I didn't go to school.",
          note: 'Después de didn\'t el verbo siempre va en forma base.',
        },
      ],
    },
    questions: [
      choose('lib-a2-past-q1', 'Elige el pasado correcto.', 'She ___ to the market yesterday.', ['goes', 'went', 'go'], 1, 'Go es irregular: su pasado es went.'),
      choose('lib-a2-past-q2', 'Completa la pregunta.', 'Did you ___ your homework?', ['finish', 'finished', 'finishing'], 0, 'Después de Did el verbo va en forma base: finish.'),
      choose('lib-a2-past-q3', 'Completa la negativa.', 'We ___ see the movie.', ["didn't", "don't", "doesn't"], 0, 'En pasado, la negativa es didn\'t + verbo base.'),
      order('lib-a2-past-q4', 'Ordena la frase.', 'Visité a mi abuela ayer.', ['I', 'visited', 'visit', 'my', 'grandmother', 'yesterday'], [0, 1, 3, 4, 5], 'La frase correcta es: I visited my grandmother yesterday.'),
      match('lib-a2-past-q5', 'Une cada verbo con su pasado.', [['go', 'went'], ['see', 'saw'], ['buy', 'bought'], ['eat', 'ate']], 'Estos verbos son irregulares y no llevan -ed.'),
      listen('lib-a2-past-q6', 'Did you finish your homework?', ['Do you finish your homework?', 'Did you finish your homework?', 'Did you finished your homework?'], 1, 'La pregunta correcta es Did you finish...? con el verbo en forma base.'),
    ],
  },
  {
    slug: 'a2-future-will-going-to',
    title: 'Futuro: will y going to',
    summary: 'Diferencia decisiones espontáneas, predicciones y planes con will y going to.',
    description:
      'Dos formas de hablar del futuro que no significan lo mismo: aprende cuándo usar cada una.',
    cefrLevel: CefrLevel.A2,
    category: 'tenses',
    estimatedMinutes: 9,
    content: {
      intro:
        'Usamos "will" para decisiones tomadas en el momento, ofertas, promesas y predicciones generales. Usamos "be going to" para planes e intenciones ya decididos y para predicciones con evidencia visible.',
      blocks: [
        {
          kind: 'table',
          title: 'Estructura',
          headers: ['Tiempo', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['Will', 'I will call', "I won't call", 'Will you call...?'],
            ['Going to', 'She is going to study', "She isn't going to study", 'Is she going to study?'],
          ],
        },
        {
          kind: 'rule',
          title: 'Después de will',
          formula: 'will + verbo en forma base',
          detail: 'Nunca se añade "to" ni "-s": I will go. She will help. It will rain.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I will call you tonight.',
              es: 'Te llamo esta noche.',
              ipa: '/aɪ wɪl kɔːl ju təˈnaɪt/',
              note: 'Decisión u oferta en el momento.',
            },
            {
              en: 'She is going to study medicine.',
              es: 'Ella va a estudiar medicina.',
              ipa: '/ʃi ɪz ˈɡoʊɪŋ tə ˈstʌdi ˈmedɪsɪn/',
              note: 'Plan o intención ya decidida.',
            },
            {
              en: "We won't be late.",
              es: 'No llegaremos tarde.',
              ipa: '/wi woʊnt bi leɪt/',
              note: 'Negativa de will: won\'t.',
            },
            {
              en: 'Are they going to travel?',
              es: '¿Ellos van a viajar?',
              ipa: '/ɑːr ðeɪ ˈɡoʊɪŋ tə ˈtrævl/',
              note: 'Pregunta con be going to.',
            },
            {
              en: 'Look at those clouds! It is going to rain.',
              es: '¡Mira esas nubes! Va a llover.',
              ipa: '/lʊk æt ðoʊz klaʊdz! ɪt ɪz ˈɡoʊɪŋ tə reɪn/',
              note: 'Predicción con evidencia visible.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'En inglés informal "going to" suena como "gonna": I\'m gonna study. Puedes reconocerlo al escuchar, pero escribe siempre "going to".',
        },
        {
          kind: 'mistake',
          wrong: 'I will to call you.',
          right: 'I will call you.',
          note: 'Después de will no se usa "to": will + verbo base.',
        },
      ],
    },
    questions: [
      choose('lib-a2-fut-q1', 'Elige la opción correcta.', 'I ___ call you tonight.', ['will', 'am going', 'do'], 0, 'Para una oferta o decisión del momento usamos will + verbo base.'),
      choose('lib-a2-fut-q2', 'Elige la forma correcta del verbo.', 'She is going to ___ medicine.', ['study', 'studies', 'studying'], 0, 'Después de going to el verbo va en forma base: study.'),
      choose('lib-a2-fut-q3', 'Elige la opción correcta.', 'Look at those clouds! It ___ rain.', ['is going to', 'will', 'goes to'], 0, 'Usamos going to para predicciones con evidencia visible.'),
      order('lib-a2-fut-q4', 'Ordena la frase.', 'Vamos a viajar la próxima semana.', ['We', 'are', 'going', 'to', 'travel', 'next', 'week', 'will'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: We are going to travel next week.'),
      match('lib-a2-fut-q5', 'Une cada expresión con su uso.', [['I will call', 'Decido en el momento'], ["I'm going to call", 'Tengo un plan'], ["Won't", 'Negativa de will'], ['Are you going to...?', 'Pregunta por un plan']], 'Will y going to expresan futuro, pero con matices distintos.'),
      listen('lib-a2-fut-q6', "We won't be late.", ["We will be late.", "We won't be late.", "We aren't late."], 1, 'Won\'t es la contracción de will not.'),
    ],
  },
  {
    slug: 'a2-present-continuous',
    title: 'Presente continuo',
    summary: 'Describe acciones en progreso y planes cercanos con am/is/are + verbo -ing.',
    description:
      'El tiempo para lo que está pasando ahora mismo o alrededor de este momento.',
    cefrLevel: CefrLevel.A2,
    category: 'tenses',
    estimatedMinutes: 9,
    content: {
      intro:
        'El presente continuo se forma con am, is o are + verbo terminado en -ing. Se usa para acciones en progreso ahora, situaciones temporales y planes ya organizados para el futuro cercano.',
      blocks: [
        {
          kind: 'table',
          title: 'Estructura',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['I', 'I am reading', 'I am not reading', 'Am I reading?'],
            ['He / She / It', 'She is reading', 'She is not reading', 'Is she reading?'],
            ['You / We / They', 'They are reading', 'They are not reading', 'Are they reading?'],
          ],
        },
        {
          kind: 'rule',
          title: 'Ortografía de -ing',
          formula: 'Verbo + -ing',
          detail:
            'Normal: read → reading, play → playing. Si termina en -e: make → making. Una consonante tras vocal corta se dobla: run → running, sit → sitting.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I am reading a book right now.',
              es: 'Estoy leyendo un libro ahora mismo.',
              ipa: '/aɪ æm ˈriːdɪŋ ə bʊk raɪt naʊ/',
              note: 'Acción en progreso ahora.',
            },
            {
              en: 'She is cooking dinner.',
              es: 'Ella está cocinando la cena.',
              ipa: '/ʃi ɪz ˈkʊkɪŋ ˈdɪnər/',
              note: 'Con she usamos is + -ing.',
            },
            {
              en: "They aren't listening to me.",
              es: 'Ellos no me están escuchando.',
              ipa: '/ðeɪ ɑːrnt ˈlɪsənɪŋ tə miː/',
              note: 'Negativa: aren\'t + -ing.',
            },
            {
              en: 'What are you doing?',
              es: '¿Qué estás haciendo?',
              ipa: '/wʌt ɑːr ju ˈduːɪŋ/',
              note: 'Pregunta con be + sujeto + -ing.',
            },
            {
              en: 'We are meeting tomorrow at noon.',
              es: 'Nos reunimos mañana al mediodía.',
              ipa: '/wi ɑːr ˈmiːtɪŋ təˈmɑːroʊ æt nuːn/',
              note: 'Plan futuro ya organizado.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Los verbos de estado como like, know, want, need y believe casi nunca van en -ing. Se dice "I know the answer", no "I am knowing the answer".',
        },
        {
          kind: 'mistake',
          wrong: 'She is cook dinner.',
          right: 'She is cooking dinner.',
          note: 'Después de am / is / are el verbo principal va en -ing.',
        },
      ],
    },
    questions: [
      choose('lib-a2-pc-q1', 'Completa la frase.', 'I ___ reading a book right now.', ['am', 'is', 'are'], 0, 'Con "I" usamos am + verbo en -ing.'),
      choose('lib-a2-pc-q2', 'Elige la forma correcta del verbo.', 'She is ___ dinner.', ['cook', 'cooks', 'cooking'], 2, 'Después de is el verbo va en -ing: cooking.'),
      choose('lib-a2-pc-q3', 'Completa la pregunta.', 'What ___ you doing?', ['are', 'do', 'is'], 0, 'Con "you" usamos are: What are you doing?'),
      order('lib-a2-pc-q4', 'Ordena la frase.', 'Ellos están escuchando música.', ['They', 'are', 'listening', 'to', 'music', 'is'], [0, 1, 2, 3, 4], 'La frase correcta es: They are listening to music.'),
      match('lib-a2-pc-q5', 'Une cada frase con su traducción.', [['I am working', 'Estoy trabajando'], ['She is cooking', 'Ella está cocinando'], ["They aren't listening", 'Ellos no están escuchando'], ['Are you studying?', '¿Estás estudiando?']], 'El presente continuo usa be + verbo -ing.'),
      listen('lib-a2-pc-q6', 'We are meeting tomorrow at noon.', ['We are meeting tomorrow at noon.', 'We meet tomorrow at noon.', 'We met tomorrow at noon.'], 0, 'We are meeting tomorrow at noon: plan futuro con presente continuo.'),
    ],
  },
  {
    slug: 'b1-present-perfect',
    title: 'Present perfect',
    summary: 'Conecta el pasado con el presente para hablar de experiencias y resultados.',
    description:
      'Aprende have/has + participio, las diferencias con el pasado simple y el uso de for, since, just, already y yet.',
    cefrLevel: CefrLevel.B1,
    category: 'tenses',
    estimatedMinutes: 11,
    content: {
      intro:
        'El present perfect (have/has + participio pasado) conecta pasado y presente. Se usa para experiencias de vida, acciones recientes con resultado presente y situaciones que empezaron en el pasado y continúan.',
      blocks: [
        {
          kind: 'table',
          title: 'Estructura',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['I / You / We / They', 'have lived', "haven't lived", 'Have ... lived?'],
            ['He / She / It', 'has lived', "hasn't lived", 'Has ... lived?'],
          ],
        },
        {
          kind: 'table',
          title: 'Participios irregulares frecuentes',
          headers: ['Base', 'Pasado', 'Participio'],
          rows: [
            ['go', 'went', 'gone'],
            ['see', 'saw', 'seen'],
            ['eat', 'ate', 'eaten'],
            ['do', 'did', 'done'],
            ['be', 'was / were', 'been'],
          ],
        },
        {
          kind: 'list',
          title: 'Palabras clave',
          items: [
            'for: durante un periodo (for five years)',
            'since: desde un punto en el tiempo (since 2020)',
            'just: acabar de (has just finished)',
            'already: ya (en afirmativas)',
            'yet: todavía / aún (en negativas y preguntas)',
            'ever / never: alguna vez / nunca en experiencias',
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I have lived here for five years.',
              es: 'He vivido aquí durante cinco años.',
              ipa: '/aɪ hæv lɪvd hɪr fɔːr faɪv jɪrz/',
              note: 'Situación que continúa hasta hoy.',
            },
            {
              en: 'She has just finished her work.',
              es: 'Ella acaba de terminar su trabajo.',
              ipa: '/ʃi hæz dʒʌst ˈfɪnɪʃt hɜːr wɜːrk/',
              note: 'Resultado reciente.',
            },
            {
              en: 'We have already eaten.',
              es: 'Ya hemos comido.',
              ipa: '/wi hæv ɔːlˈredi ˈiːtn/',
              note: 'Already va entre have y el participio.',
            },
            {
              en: 'Have you ever been to London?',
              es: '¿Alguna vez has estado en Londres?',
              ipa: '/hæv ju ˈevər bɪn tə ˈlʌndən/',
              note: 'Experiencia de vida.',
            },
            {
              en: "He hasn't seen that film yet.",
              es: 'Él todavía no ha visto esa película.',
              ipa: '/hi ˈhæznt siːn ðæt fɪlm jet/',
              note: 'Yet va al final en negativas.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si dices cuándo pasó algo con un tiempo terminado (yesterday, last week, in 2020), usa pasado simple: I saw him yesterday. Si no importa cuándo o es experiencia, usa present perfect: I have seen him.',
        },
        {
          kind: 'mistake',
          wrong: 'I have seen him yesterday.',
          right: 'I saw him yesterday.',
          note: 'Con un tiempo pasado terminado usamos pasado simple, no present perfect.',
        },
      ],
    },
    questions: [
      choose('lib-b1-pp-q1', 'Elige la forma correcta del verbo.', 'I have ___ here for five years.', ['lived', 'live', 'living'], 0, 'Después de have usamos el participio pasado: lived.'),
      choose('lib-b1-pp-q2', 'Elige la palabra correcta.', 'She has ___ finished her work.', ['just', 'yet', 'since'], 0, 'Just significa "acabar de" y va entre has y el participio.'),
      choose('lib-b1-pp-q3', 'Elige el participio correcto.', 'Have you ever ___ to London?', ['been', 'gone', 'go'], 0, 'Been indica que fuiste y volviste; gone indica que sigues allí.'),
      choose('lib-b1-pp-q4', 'Completa la frase.', "He hasn't seen that film ___.", ['yet', 'already', 'just'], 0, 'Yet se usa al final de negativas y preguntas.'),
      order('lib-b1-pp-q5', 'Ordena la frase.', 'Ya hemos comido.', ['We', 'have', 'already', 'eaten', 'has'], [0, 1, 2, 3], 'La frase correcta es: We have already eaten.'),
      match('lib-b1-pp-q6', 'Une cada palabra con su significado.', [['for', 'durante (periodo)'], ['since', 'desde (punto en el tiempo)'], ['just', 'acabar de'], ['yet', 'todavía']], 'Estas palabras acompañan al present perfect.'),
    ],
  },
  {
    slug: 'b1-phrasal-verbs',
    title: 'Verbos frasales esenciales',
    summary: 'Domina los phrasal verbs más usados del día a día con ejemplos y pronunciación.',
    description:
      'Verbo + partícula que cambia de significado: wake up, look for, turn off, give up y más.',
    cefrLevel: CefrLevel.B1,
    category: 'phrasal-verbs',
    estimatedMinutes: 10,
    content: {
      intro:
        'Un phrasal verb es un verbo combinado con una partícula (up, off, for, on...). El resultado tiene un significado nuevo que a veces no se deduce del verbo original.',
      blocks: [
        {
          kind: 'table',
          title: 'Phrasal verbs frecuentes',
          headers: ['Phrasal verb', 'Significado', 'Ejemplo'],
          rows: [
            ['wake up', 'despertarse', 'I wake up at six.'],
            ['get up', 'levantarse de la cama', 'She gets up early.'],
            ['turn off / on', 'apagar / encender', 'Turn off the lights.'],
            ['look for', 'buscar', "I'm looking for my keys."],
            ['give up', 'rendirse / dejar algo', "Don't give up."],
            ['find out', 'averiguar / descubrir', 'We found out the truth.'],
          ],
        },
        {
          kind: 'rule',
          title: 'Con objeto (objetos separables)',
          formula: 'turn off the lights → turn the lights off → turn them off',
          detail:
            'Con pronombres (it, them, him, her) la partícula va después del pronombre: turn it off. No se dice "turn off it".',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I wake up at six every day.',
              es: 'Me despierto a las seis todos los días.',
              ipa: '/aɪ weɪk ʌp æt sɪks ˈevri deɪ/',
              note: 'Wake up = despertarse.',
            },
            {
              en: 'Please turn off the lights.',
              es: 'Por favor, apaga las luces.',
              ipa: '/pliːz tɜːrn ɔːf ðə laɪts/',
              note: 'Turn off = apagar.',
            },
            {
              en: 'She is looking for her keys.',
              es: 'Ella está buscando sus llaves.',
              ipa: '/ʃi ɪz ˈlʊkɪŋ fɔːr hɜːr kiːz/',
              note: 'Look for = buscar.',
            },
            {
              en: 'We need to get up early.',
              es: 'Necesitamos levantarnos temprano.',
              ipa: '/wi niːd tə ɡet ʌp ˈɜːrli/',
              note: 'Get up = levantarse.',
            },
            {
              en: "Don't give up so easily.",
              es: 'No te rindas tan fácilmente.',
              ipa: '/doʊnt ɡɪv ʌp soʊ ˈiːzəli/',
              note: 'Give up = rendirse.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Aprende cada phrasal verb dentro de una frase corta que puedas pronunciar. Así recuerdas el verbo, la partícula y el contexto al mismo tiempo.',
        },
        {
          kind: 'mistake',
          wrong: 'I am looking my keys.',
          right: 'I am looking for my keys.',
          note: 'Para "buscar" el phrasal verb completo es look for; sin for cambia el significado.',
        },
      ],
    },
    questions: [
      choose('lib-b1-pv-q1', 'Completa el phrasal verb.', 'Please turn ___ the lights when you leave.', ['off', 'up', 'for'], 0, 'Turn off significa apagar.'),
      choose('lib-b1-pv-q2', 'Completa el phrasal verb.', 'She is looking ___ her keys.', ['for', 'after', 'up'], 0, 'Look for significa buscar. Look after es cuidar.'),
      choose('lib-b1-pv-q3', 'Elige el verbo correcto.', 'I ___ up at six every day.', ['wake', 'look', 'give'], 0, 'Wake up significa despertarse.'),
      order('lib-b1-pv-q4', 'Ordena la frase.', 'No te rindas tan fácilmente.', ["Don't", 'give', 'up', 'so', 'easily', 'down'], [0, 1, 2, 3, 4], 'La frase correcta es: Don\'t give up so easily.'),
      match('lib-b1-pv-q5', 'Une cada phrasal verb con su significado.', [['wake up', 'despertarse'], ['look for', 'buscar'], ['turn off', 'apagar'], ['give up', 'rendirse']], 'Los phrasal verbs combinan verbo y partícula para crear un nuevo significado.'),
      listen('lib-b1-pv-q6', 'I need to find out the truth.', ['I need to find out the truth.', 'I need to find the truth out.', 'I need to give up the truth.'], 0, 'Find out significa averiguar o descubrir.'),
    ],
  },
  {
    slug: 'b2-second-conditional',
    title: 'Segundo condicional',
    summary: 'Habla de situaciones hipotéticas o improbables con If + pasado y would + verbo.',
    description:
      'El condicional para imaginar qué harías en situaciones que no son reales ahora o que son poco probables.',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 10,
    content: {
      intro:
        'El segundo condicional describe situaciones hipotéticas del presente o del futuro: cosas que no son reales ahora o que sería poco probable que pasaran. Se forma con "If" + pasado simple y "would" + verbo base.',
      blocks: [
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'If + past simple, would + verbo base',
          detail:
            'If I had more time, I would travel. El orden puede invertirse: I would travel if I had more time.',
        },
        {
          kind: 'table',
          title: 'Detalles importantes',
          headers: ['Forma', 'Regla', 'Ejemplo'],
          rows: [
            ['Verbo to be', 'Con I/he/she/it se prefiere were', 'If I were you, I would call her.'],
            ['Posibilidad', 'También se puede usar could', 'If it did not rain, we could walk.'],
            ['Negativa', "wouldn't + verbo base", "He wouldn't say that."],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'If I had more time, I would travel.',
              es: 'Si tuviera más tiempo, viajaría.',
              ipa: '/ɪf aɪ hæd mɔːr taɪm, aɪ wʊd ˈtrævl/',
              note: 'Situación irreal en el presente.',
            },
            {
              en: 'She would buy a house if she won the lottery.',
              es: 'Ella compraría una casa si ganara la lotería.',
              ipa: '/ʃi wʊd baɪ ə haʊs ɪf ʃi wʌn ðə ˈlɑːtəri/',
              note: 'Hipótesis poco probable.',
            },
            {
              en: "If it didn't rain, we could walk.",
              es: 'Si no lloviera, podríamos caminar.',
              ipa: '/ɪf ɪt ˈdɪdnt reɪn, wi kʊd wɔːk/',
              note: 'Could expresa posibilidad.',
            },
            {
              en: 'What would you do if you saw a ghost?',
              es: '¿Qué harías si vieras un fantasma?',
              ipa: '/wʌt wʊd ju duː ɪf ju sɔː ə ɡoʊst/',
              note: 'Pregunta hipotética.',
            },
            {
              en: "He wouldn't say that if he knew the truth.",
              es: 'Él no diría eso si supiera la verdad.',
              ipa: '/hi ˈwʊdnt seɪ ðæt ɪf hi nuː ðə truːθ/',
              note: 'La negativa de would es wouldn\'t.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Nunca uses "would" dentro de la cláusula con if. Lo correcto es "If I had...", no "If I would have...".',
        },
        {
          kind: 'mistake',
          wrong: 'If I would have more time, I would travel.',
          right: 'If I had more time, I would travel.',
          note: 'Después de if usamos pasado simple, no would.',
        },
      ],
    },
    questions: [
      choose('lib-b2-sc-q1', 'Completa la frase.', 'If I ___ more time, I would travel.', ['had', 'have', 'would have'], 0, 'Después de if usamos pasado simple: if I had more time.'),
      choose('lib-b2-sc-q2', 'Completa la frase.', 'She would buy a house if she ___ the lottery.', ['won', 'wins', 'would win'], 0, 'Después de if usamos pasado simple: if she won.'),
      choose('lib-b2-sc-q3', 'Completa la pregunta.', 'What ___ you do if you saw a ghost?', ['would', 'will', 'do'], 0, 'En la cláusula principal usamos would + verbo base.'),
      choose('lib-b2-sc-q4', 'Completa la frase.', "If it didn't rain, we ___ walk.", ['could', 'can', 'will'], 0, 'Could expresa posibilidad en el segundo condicional.'),
      order('lib-b2-sc-q5', 'Ordena la frase.', 'Si ella supiera, yo ayudaría.', ['If', 'she', 'knew', 'I', 'would', 'help', 'will'], [0, 1, 2, 3, 4, 5], 'La frase correcta es: If she knew, I would help.'),
      match('lib-b2-sc-q6', 'Une cada parte con su significado.', [['If I had money', 'Si tuviera dinero'], ['I would travel', 'Yo viajaría'], ['If she knew', 'Si ella supiera'], ['Would you help me?', '¿Me ayudarías?']], 'El segundo condicional combina pasado e hipótesis con would.'),
    ],
  },
];

export const libraryTopics: LibraryTopicSeed[] = [
  ...baseLibraryTopics,
  ...extraLibraryTopics,
  ...secondLibraryTopics,
];

export async function seedLibrary(prisma: PrismaClient) {
  const positionByLevel = new Map<CefrLevel, number>();

  for (const topic of libraryTopics) {
    const position = (positionByLevel.get(topic.cefrLevel) ?? 0) + 1;
    positionByLevel.set(topic.cefrLevel, position);

    const savedTopic = await prisma.libraryTopic.upsert({
      where: { slug: topic.slug },
      update: {
        title: topic.title,
        summary: topic.summary,
        description: topic.description,
        cefrLevel: topic.cefrLevel,
        category: topic.category,
        icon: topic.icon ?? null,
        position,
        estimatedMinutes: topic.estimatedMinutes,
        content: topic.content as unknown as Prisma.InputJsonValue,
      },
      create: {
        slug: topic.slug,
        title: topic.title,
        summary: topic.summary,
        description: topic.description,
        cefrLevel: topic.cefrLevel,
        category: topic.category,
        icon: topic.icon ?? null,
        position,
        estimatedMinutes: topic.estimatedMinutes,
        content: topic.content as unknown as Prisma.InputJsonValue,
      },
    });

    for (const [questionIndex, question] of topic.questions.entries()) {
      const format = question.format ?? ActivityFormat.MULTIPLE_CHOICE;
      const base = {
        prompt: question.prompt,
        ...(question.hint ? { hint: question.hint } : {}),
      };
      let content: Prisma.InputJsonValue;
      let correctAnswer: Prisma.InputJsonValue;

      if (format === ActivityFormat.WORD_BANK) {
        content = {
          ...base,
          question: question.question,
          words: question.words ?? [],
        } as unknown as Prisma.InputJsonValue;
        correctAnswer = {
          order: question.wordOrder ?? [],
        } as unknown as Prisma.InputJsonValue;
      } else if (format === ActivityFormat.MATCH_PAIRS) {
        content = {
          ...base,
          pairs: question.pairs ?? [],
        } as unknown as Prisma.InputJsonValue;
        correctAnswer = {
          pairs: question.pairs ?? [],
        } as unknown as Prisma.InputJsonValue;
      } else {
        content = {
          ...base,
          question: question.question,
          options: question.options ?? [],
          ...(question.audioText ? { audioText: question.audioText } : {}),
        } as unknown as Prisma.InputJsonValue;
        correctAnswer = {
          optionId: question.correctOptionId ?? '',
        } as unknown as Prisma.InputJsonValue;
      }

      await prisma.libraryQuestion.upsert({
        where: { code: question.code },
        update: {
          topicId: savedTopic.id,
          type: question.type,
          format,
          position: questionIndex + 1,
          content,
          correctAnswer,
          explanation: question.explanation,
        },
        create: {
          topicId: savedTopic.id,
          code: question.code,
          type: question.type,
          format,
          position: questionIndex + 1,
          content,
          correctAnswer,
          explanation: question.explanation,
        },
      });
    }
  }
}
