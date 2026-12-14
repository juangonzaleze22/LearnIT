import { ActivityFormat, ActivityType, CefrLevel } from '@prisma/client';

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

export interface ExtraLibraryTopicSeed {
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

export const extraLibraryTopics: ExtraLibraryTopicSeed[] = [
  {
    slug: 'a1-articles',
    title: 'Artículos: a, an, the',
    summary: 'Cuándo usar a, an, the o ningún artículo en inglés.',
    description:
      'Las reglas básicas para hablar de una cosa cualquiera, de algo específico o de conceptos generales.',
    cefrLevel: CefrLevel.A1,
    category: 'grammar',
    estimatedMinutes: 8,
    content: {
      intro:
        'En inglés los artículos funcionan distinto que en español. Aprende cuándo una cosa es "una cualquiera" (a/an), cuándo es "la específica" (the) y cuándo no se usa artículo.',
      blocks: [
        {
          kind: 'table',
          title: 'Usos principales',
          headers: ['Uso', 'Artículo', 'Ejemplo'],
          rows: [
            ['Cosa no específica (singular)', 'a / an', 'I need a pen.'],
            ['Empieza con sonido de vocal', 'an', 'an apple, an hour'],
            ['Algo específico o único', 'the', 'the sun, the book on the table'],
            ['Generalización (plural o incontable)', 'sin artículo', 'Dogs are friendly. Water is important.'],
          ],
        },
        {
          kind: 'rule',
          title: 'a o an',
          formula: 'a + sonido de consonante / an + sonido de vocal',
          detail:
            'Se elige por el sonido, no por la letra: a university (suena /juː/), an hour (la h no suena).',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I need a pen.',
              es: 'Necesito un bolígrafo.',
              ipa: '/aɪ niːd ə pen/',
              note: 'Cosa no específica con sonido de consonante.',
            },
            {
              en: 'She is an engineer.',
              es: 'Ella es ingeniera.',
              ipa: '/ʃi ɪz ən ˌendʒɪˈnɪr/',
              note: 'An porque engineer empieza con sonido de vocal.',
            },
            {
              en: 'The book on the table is mine.',
              es: 'El libro de la mesa es mío.',
              ipa: '/ðə bʊk ɑːn ðə ˈteɪbl ɪz maɪn/',
              note: 'The porque hablamos de un libro específico.',
            },
            {
              en: 'Dogs are friendly.',
              es: 'Los perros son amigables.',
              ipa: '/dɔːɡz ɑːr ˈfrendli/',
              note: 'Plural general: no se usa artículo.',
            },
            {
              en: 'It takes an hour.',
              es: 'Toma una hora.',
              ipa: '/ɪt teɪks ən ˈaʊər/',
              note: 'An hour porque la h es muda.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Los idiomas, las comidas y los deportes en general no llevan artículo: I study English. I love pizza. I play soccer.',
        },
        {
          kind: 'mistake',
          wrong: 'I am engineer.',
          right: 'I am an engineer.',
          note: 'Las profesiones en singular necesitan a o an.',
        },
      ],
    },
    questions: [
      choose('lib-a1-art-q1', 'Elige el artículo correcto.', 'I need ___ pen.', ['a', 'an', 'the'], 0, 'Cosa no específica y singular con sonido de consonante: a pen.'),
      choose('lib-a1-art-q2', 'Elige el artículo correcto.', 'She is ___ engineer.', ['a', 'an', 'the'], 1, 'Engineer empieza con sonido de vocal: an engineer.'),
      choose('lib-a1-art-q3', 'Elige el artículo correcto.', '___ book on the table is mine.', ['A', 'An', 'The'], 2, 'Hablamos de un libro específico (el que está en la mesa): The.'),
      choose('lib-a1-art-q4', 'Elige el artículo correcto.', 'It takes ___ hour.', ['a', 'an', 'the'], 1, 'La h de hour es muda y suena con vocal: an hour.'),
      order('lib-a1-art-q5', 'Ordena la frase.', 'Los perros son amigables.', ['Dogs', 'are', 'friendly', 'The'], [0, 1, 2], 'En generalizaciones en plural no se usa artículo: Dogs are friendly.'),
      match('lib-a1-art-q6', 'Une cada expresión con su significado.', [['a pen', 'un bolígrafo'], ['an apple', 'una manzana'], ['the sun', 'el sol'], ['dogs', 'los perros (en general)']], 'A/an presentan algo no específico; the señala algo conocido o único.'),
    ],
  },
  {
    slug: 'a1-there-is-there-are',
    title: 'There is / There are',
    summary: 'Expresa que algo existe en un lugar con "hay".',
    description:
      'Aprende a decir qué hay en un lugar, hacer preguntas y responder con there is y there are.',
    cefrLevel: CefrLevel.A1,
    category: 'grammar',
    estimatedMinutes: 8,
    content: {
      intro:
        'En inglés no existe una palabra única para "hay". Usamos "there is" con singular o incontable y "there are" con plural.',
      blocks: [
        {
          kind: 'table',
          title: 'Formas de there is / there are',
          headers: ['Forma', 'Ejemplo', 'Nota'],
          rows: [
            ['Afirmativo singular', 'There is a park near my house.', 'there is + singular'],
            ['Afirmativo plural', 'There are two chairs.', 'there are + plural'],
            ['Negativo', "There isn't a bank here. / There aren't any books.", "isn't / aren't"],
            ['Pregunta', 'Is there a bathroom? / Are there any eggs?', 'verbo + there ...?'],
            ['Respuesta corta', "Yes, there is. / No, there aren't.", 'no se repite el objeto'],
          ],
        },
        {
          kind: 'rule',
          title: 'some y any',
          formula: 'some en afirmativas · any en negativas y preguntas',
          detail:
            'There are some chairs. There aren\'t any chairs. Are there any chairs?',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'There is a park near my house.',
              es: 'Hay un parque cerca de mi casa.',
              ipa: '/ðer ɪz ə pɑːrk nɪr maɪ haʊs/',
              note: 'Singular: there is.',
            },
            {
              en: 'There are two chairs in the kitchen.',
              es: 'Hay dos sillas en la cocina.',
              ipa: '/ðer ɑːr tuː tʃerz ɪn ðə ˈkɪtʃɪn/',
              note: 'Plural: there are.',
            },
            {
              en: "There isn't a bank here.",
              es: 'No hay un banco aquí.',
              ipa: '/ðer ˈɪznt ə bæŋk hɪr/',
              note: 'Negativa singular: there isn\'t.',
            },
            {
              en: 'Are there any eggs in the fridge?',
              es: '¿Hay huevos en el refrigerador?',
              ipa: '/ɑːr ðer ˈeni eɡz ɪn ðə frɪdʒ/',
              note: 'Pregunta plural con any.',
            },
            {
              en: 'Is there a bathroom near here?',
              es: '¿Hay un baño cerca de aquí?',
              ipa: '/ɪz ðer ə ˈbæθruːm nɪr hɪr/',
              note: 'Pregunta singular: is there...?',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Con una lista, el verbo concuerda con el primer elemento: There is a table and two chairs. (a table es singular).',
        },
        {
          kind: 'mistake',
          wrong: 'There are a book on the table.',
          right: 'There is a book on the table.',
          note: 'A book es singular, así que usamos there is.',
        },
      ],
    },
    questions: [
      choose('lib-a1-there-q1', 'Completa la frase.', '___ a park near my house.', ['There is', 'There are', 'It has'], 0, 'A park es singular: There is a park.'),
      choose('lib-a1-there-q2', 'Completa la frase.', '___ two chairs in the kitchen.', ['There is', 'There are', 'It is'], 1, 'Two chairs es plural: There are two chairs.'),
      choose('lib-a1-there-q3', 'Completa la pregunta.', '___ there any eggs in the fridge?', ['Is', 'Are', 'Do'], 1, 'Eggs es plural, así que la pregunta empieza con Are there...?'),
      choose('lib-a1-there-q4', 'Elige la palabra correcta.', 'Are there ___ chairs in the room?', ['some', 'any', 'a'], 1, 'En preguntas y negativas usamos any; some va en afirmativas.'),
      order('lib-a1-there-q5', 'Ordena la frase.', 'Hay un parque cerca de mi casa.', ['There', 'is', 'a', 'park', 'near', 'my', 'house', 'are'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: There is a park near my house.'),
      match('lib-a1-there-q6', 'Une cada expresión con su significado.', [['there is', 'hay (singular)'], ['there are', 'hay (plural)'], ['Is there...?', '¿Hay...? (singular)'], ["aren't any", 'no hay (plural)']], 'There is se usa con singular o incontable; there are con plural.'),
    ],
  },
  {
    slug: 'a2-comparatives-superlatives',
    title: 'Comparativos y superlativos',
    summary: 'Compara personas y cosas y expresa el máximo con -er, more, -est y the most.',
    description:
      'Reglas y casos especiales para decir más grande, mejor o el más interesante.',
    cefrLevel: CefrLevel.A2,
    category: 'grammar',
    estimatedMinutes: 9,
    content: {
      intro:
        'Para comparar dos cosas usamos comparativos (taller than, more interesting than). Para destacar una entre todas usamos superlativos (the tallest, the most interesting).',
      blocks: [
        {
          kind: 'table',
          title: 'Formas principales',
          headers: ['Tipo de adjetivo', 'Comparativo', 'Superlativo'],
          rows: [
            ['Corto (1 sílaba)', 'tall → taller than', 'the tallest'],
            ['Corto terminado en -e', 'nice → nicer than', 'the nicest'],
            ['Terminado en consonante + y', 'easy → easier than', 'the easiest'],
            ['Largo (2+ sílabas)', 'more interesting than', 'the most interesting'],
            ['Igualdad', 'as tall as', '—'],
          ],
        },
        {
          kind: 'rule',
          title: 'Irregulares frecuentes',
          formula: 'good → better → the best · bad → worse → the worst',
          detail: 'far → farther / further → the farthest / the furthest.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'My brother is taller than me.',
              es: 'Mi hermano es más alto que yo.',
              ipa: '/maɪ ˈbrʌðər ɪz ˈtɔːlər ðæn miː/',
              note: 'Adjetivo corto + -er + than.',
            },
            {
              en: 'This book is more interesting than that one.',
              es: 'Este libro es más interesante que aquel.',
              ipa: '/ðɪs bʊk ɪz mɔːr ˈɪntrəstɪŋ ðæn ðæt wʌn/',
              note: 'Adjetivo largo: more + adjetivo.',
            },
            {
              en: 'She is the best student in the class.',
              es: 'Ella es la mejor estudiante de la clase.',
              ipa: '/ʃi ɪz ðə best ˈstuːdənt ɪn ðə klæs/',
              note: 'Good → better → the best.',
            },
            {
              en: 'English is easier than I thought.',
              es: 'El inglés es más fácil de lo que pensaba.',
              ipa: '/ˈɪŋɡlɪʃ ɪz ˈiːziər ðæn aɪ θɔːt/',
              note: 'Easy termina en consonante + y: la y se convierte en i.',
            },
            {
              en: 'Today is as hot as yesterday.',
              es: 'Hoy hace tanto calor como ayer.',
              ipa: '/təˈdeɪ ɪz æz hɑːt æz ˈjestərdeɪ/',
              note: 'Igualdad: as + adjetivo + as.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Usa than al comparar dos cosas y the antes del superlativo. Nunca mezcles formas: "more taller" no existe.',
        },
        {
          kind: 'mistake',
          wrong: 'She is more tall than me.',
          right: 'She is taller than me.',
          note: 'Los adjetivos cortos con una sílaba llevan -er, no more.',
        },
      ],
    },
    questions: [
      choose('lib-a2-comp-q1', 'Elige la forma correcta.', 'My brother is ___ than me.', ['taller', 'more tall', 'tallest'], 0, 'Tall es corto: taller than.'),
      choose('lib-a2-comp-q2', 'Elige la forma correcta.', 'This book is ___ interesting than that one.', ['more', 'most', 'much'], 0, 'Interesting es largo: more interesting than.'),
      choose('lib-a2-comp-q3', 'Completa la frase.', 'She is ___ best student in the class.', ['a', 'the', 'than'], 1, 'Los superlativos llevan the: the best student.'),
      choose('lib-a2-comp-q4', 'Elige la forma correcta.', 'English is ___ than I thought.', ['easier', 'more easy', 'easiest'], 0, 'Easy termina en consonante + y: easy → easier.'),
      order('lib-a2-comp-q5', 'Ordena la frase.', 'Este libro es más interesante que aquel.', ['This', 'book', 'is', 'more', 'interesting', 'than', 'that', 'one', 'most'], [0, 1, 2, 3, 4, 5, 6, 7], 'La frase correcta es: This book is more interesting than that one.'),
      match('lib-a2-comp-q6', 'Une cada adjetivo con su comparativo.', [['good', 'better'], ['bad', 'worse'], ['tall', 'taller'], ['interesting', 'more interesting']], 'Good y bad son irregulares; los adjetivos largos usan more.'),
    ],
  },
  {
    slug: 'a2-modals-basics',
    title: 'Modales básicos: can, could, must, should',
    summary: 'Expresa habilidad, permiso, obligación y consejo con verbos modales.',
    description:
      'Aprende la fórmula modal + verbo base y cuándo usar cada modal en la vida diaria.',
    cefrLevel: CefrLevel.A2,
    category: 'grammar',
    estimatedMinutes: 9,
    content: {
      intro:
        'Los verbos modales (can, could, must, should) acompañan al verbo principal para expresar habilidad, permiso, obligación o consejo. Nunca cambian de forma y el verbo que los sigue va en base.',
      blocks: [
        {
          kind: 'table',
          title: 'Modales y sus usos',
          headers: ['Modal', 'Uso', 'Ejemplo'],
          rows: [
            ['can', 'habilidad / permiso informal', 'I can swim.'],
            ['could', 'habilidad pasada / petición cortés', 'Could you help me?'],
            ['must', 'obligación fuerte / deducción', 'You must wear a helmet.'],
            ['should', 'consejo', 'You should sleep more.'],
            ["mustn't", 'prohibición', "You mustn't park here."],
            ["don't have to", 'no es necesario', "You don't have to come."],
          ],
        },
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'Sujeto + modal + verbo en forma base',
          detail:
            'Los modales no llevan to ni -s: she can swim (no she cans swim), he must go (no he musts go).',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I can swim very well.',
              es: 'Sé nadar muy bien.',
              ipa: '/aɪ kæn swɪm ˈveri wel/',
              note: 'Can expresa habilidad.',
            },
            {
              en: 'Could you help me, please?',
              es: '¿Podrías ayudarme, por favor?',
              ipa: '/kʊd ju help miː pliːz/',
              note: 'Could hace la petición más cortés.',
            },
            {
              en: 'You must wear a helmet.',
              es: 'Debes usar casco.',
              ipa: '/ju mʌst wer ə ˈhelmɪt/',
              note: 'Must expresa obligación fuerte.',
            },
            {
              en: 'You should sleep more.',
              es: 'Deberías dormir más.',
              ipa: '/ju ʃʊd sliːp mɔːr/',
              note: 'Should da un consejo.',
            },
            {
              en: "You don't have to come.",
              es: 'No tienes que venir.',
              ipa: '/ju doʊnt hæv tə kʌm/',
              note: 'Don\'t have to = no es obligatorio.',
            },
          ],
        },
        {
          kind: 'tip',
          text: "Mustn't significa prohibido; don't have to significa que no es necesario. No son lo mismo: You mustn't smoke (prohibido) vs You don't have to smoke (no es obligatorio).",
        },
        {
          kind: 'mistake',
          wrong: 'She cans speak English.',
          right: 'She can speak English.',
          note: 'El modal nunca lleva -s y el verbo siguiente va en forma base.',
        },
      ],
    },
    questions: [
      choose('lib-a2-mod-q1', 'Elige la opción correcta.', 'I ___ swim very well.', ['can', 'cans', 'to can'], 0, 'El modal no lleva -s ni to: I can swim.'),
      choose('lib-a2-mod-q2', 'Elige la opción correcta.', '___ you help me, please?', ['Could', 'Must', 'Should'], 0, 'Could you help me? es una petición cortés.'),
      choose('lib-a2-mod-q3', 'Elige el modal adecuado.', "You ___ wear a helmet. It's the law.", ['must', 'should', 'could'], 0, 'Must expresa obligación fuerte, como una ley.'),
      choose('lib-a2-mod-q4', 'Elige el modal adecuado.', 'You ___ sleep more. It is good for you.', ['should', 'must', "mustn't"], 0, 'Should da un consejo; must es obligación fuerte.'),
      choose('lib-a2-mod-q5', 'Elige el modal adecuado.', "You ___ park here. It's forbidden.", ["mustn't", "don't have to", "shouldn't"], 0, 'Mustn\'t expresa prohibición.'),
      order('lib-a2-mod-q6', 'Ordena la frase.', 'No tienes que venir.', ['You', "don't", 'have', 'to', 'come', "mustn't"], [0, 1, 2, 3, 4], 'La frase correcta es: You don\'t have to come.'),
    ],
  },
  {
    slug: 'b1-past-continuous',
    title: 'Pasado continuo',
    summary: 'Describe acciones que estaban en progreso en un momento del pasado.',
    description:
      'Was/were + -ing para ambientar una historia y combinarlo con el pasado simple con when y while.',
    cefrLevel: CefrLevel.B1,
    category: 'tenses',
    estimatedMinutes: 10,
    content: {
      intro:
        'El pasado continuo se forma con was o were + verbo en -ing. Describe una acción que estaba en progreso en un momento concreto del pasado, a menudo interrumpida por otra acción más corta.',
      blocks: [
        {
          kind: 'table',
          title: 'Estructura',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['I / He / She / It', 'was working', "wasn't working", 'Was ... working?'],
            ['You / We / They', 'were working', "weren't working", 'Were ... working?'],
          ],
        },
        {
          kind: 'rule',
          title: 'When y while',
          formula: 'Acción larga (past continuous) + when + acción corta (past simple)',
          detail:
            'I was walking when I saw him. While se usa con la acción larga: While I was cooking, my brother was studying.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I was watching TV at eight last night.',
              es: 'Estaba viendo televisión a las ocho anoche.',
              ipa: '/aɪ wəz ˈwɑːtʃɪŋ ˌtiːˈviː æt eɪt læst naɪt/',
              note: 'Con I usamos was + -ing.',
            },
            {
              en: 'They were playing soccer when it started to rain.',
              es: 'Estaban jugando fútbol cuando empezó a llover.',
              ipa: '/ðeɪ wər ˈpleɪɪŋ ˈsɑːkər wen ɪt ˈstɑːrtɪd tə reɪn/',
              note: 'Acción larga interrumpida por una corta.',
            },
            {
              en: "She wasn't sleeping at midnight.",
              es: 'Ella no estaba durmiendo a medianoche.',
              ipa: '/ʃi ˈwʌznt ˈsliːpɪŋ æt ˈmɪdnaɪt/',
              note: 'Negativa con wasn\'t.',
            },
            {
              en: 'What were you doing at noon?',
              es: '¿Qué estabas haciendo al mediodía?',
              ipa: '/wʌt wər ju ˈduːɪŋ æt nuːn/',
              note: 'Pregunta con were + sujeto + -ing.',
            },
            {
              en: 'While I was cooking, my brother was studying.',
              es: 'Mientras yo estaba cocinando, mi hermano estaba estudiando.',
              ipa: '/waɪl aɪ wəz ˈkʊkɪŋ, maɪ ˈbrʌðər wəz ˈstʌdiɪŋ/',
              note: 'Dos acciones simultáneas con while.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si una acción corta interrumpe una acción larga, la larga va en pasado continuo y la corta en pasado simple: I was walking when I saw him.',
        },
        {
          kind: 'mistake',
          wrong: 'I were watching TV.',
          right: 'I was watching TV.',
          note: 'Con I, he, she e it usamos was; con you, we y they usamos were.',
        },
      ],
    },
    questions: [
      choose('lib-b1-pcont-q1', 'Completa la frase.', 'I ___ watching TV at eight last night.', ['was', 'were', 'am'], 0, 'Con I usamos was + verbo en -ing.'),
      choose('lib-b1-pcont-q2', 'Completa la frase.', 'They ___ playing soccer when it started to rain.', ['was', 'were', 'are'], 1, 'Con they usamos were + verbo en -ing.'),
      choose('lib-b1-pcont-q3', 'Completa la pregunta.', 'What ___ you doing at noon?', ['was', 'were', 'did'], 1, 'Con you usamos were: What were you doing?'),
      choose('lib-b1-pcont-q4', 'Completa la negativa.', 'She ___ sleeping at midnight.', ["wasn't", "weren't", "didn't"], 0, 'Con she la negativa es wasn\'t + -ing.'),
      order('lib-b1-pcont-q5', 'Ordena la frase.', 'Yo estaba cocinando.', ['I', 'was', 'cooking', 'were', 'my'], [0, 1, 2], 'La frase correcta es: I was cooking.'),
      match('lib-b1-pcont-q6', 'Une cada palabra con su uso.', [['when', 'cuando (interrumpe)'], ['while', 'mientras (simultáneo)'], ['was', 'I / he / she / it'], ['were', 'you / we / they']], 'When acompaña la acción corta; while acompaña la acción larga.'),
    ],
  },
  {
    slug: 'b1-first-conditional',
    title: 'Primer condicional',
    summary: 'Habla de situaciones futuras posibles con If + presente, will + verbo.',
    description:
      'El condicional real para planes, advertencias, promesas y consecuencias probables.',
    cefrLevel: CefrLevel.B1,
    category: 'grammar',
    estimatedMinutes: 9,
    content: {
      intro:
        'El primer condicional describe situaciones futuras que son posibles o probables y su consecuencia. Se forma con if + presente simple y will + verbo en la otra parte.',
      blocks: [
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'If + present simple, will + verbo base',
          detail:
            'If it rains, I will stay home. También puedes invertir el orden: I will stay home if it rains.',
        },
        {
          kind: 'table',
          title: 'Ejemplos por partes',
          headers: ['Cláusula con if', 'Cláusula principal'],
          rows: [
            ['If you study every day', 'you will pass the exam'],
            ['If she gets the job', 'she will call you'],
            ["If you don't hurry", 'you will miss the bus'],
            ['If you need help', 'I can help you'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'If it rains, I will stay home.',
              es: 'Si llueve, me quedaré en casa.',
              ipa: '/ɪf ɪt reɪnz, aɪ wɪl steɪ hoʊm/',
              note: 'If + presente, will + verbo.',
            },
            {
              en: 'If you study every day, you will pass the exam.',
              es: 'Si estudias todos los días, aprobarás el examen.',
              ipa: '/ɪf ju ˈstʌdi ˈevri deɪ, ju wɪl pæs ði ɪɡˈzæm/',
              note: 'Situación futura probable.',
            },
            {
              en: 'She will call you if she gets the job.',
              es: 'Ella te llamará si consigue el trabajo.',
              ipa: '/ʃi wɪl kɔːl ju ɪf ʃi ɡets ðə dʒɑːb/',
              note: 'La cláusula con if también puede ir al final.',
            },
            {
              en: "If you don't hurry, you will miss the bus.",
              es: 'Si no te apuras, perderás el autobús.',
              ipa: '/ɪf ju doʊnt ˈhɜːri, ju wɪl mɪs ðə bʌs/',
              note: 'Advertencia con consecuencia futura.',
            },
            {
              en: 'If you need help, I can help you.',
              es: 'Si necesitas ayuda, puedo ayudarte.',
              ipa: '/ɪf ju niːd help, aɪ kæn help ju/',
              note: 'También se pueden usar modales como can en la principal.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'No uses will en la cláusula con if. Lo correcto es "If it rains...", no "If it will rain...".',
        },
        {
          kind: 'mistake',
          wrong: 'If it will rain, I will stay home.',
          right: 'If it rains, I will stay home.',
          note: 'Después de if va presente simple, no will.',
        },
      ],
    },
    questions: [
      choose('lib-b1-cond1-q1', 'Completa la frase.', 'If it ___ , I will stay home.', ['rains', 'will rain', 'rained'], 0, 'Después de if usamos presente simple: if it rains.'),
      choose('lib-b1-cond1-q2', 'Completa la frase.', 'If you study, you ___ pass the exam.', ['will', 'would', 'are'], 0, 'La cláusula principal usa will + verbo base.'),
      choose('lib-b1-cond1-q3', 'Completa la frase.', 'She will call you if she ___ the job.', ['gets', 'will get', 'got'], 0, 'Después de if va presente simple: if she gets.'),
      choose('lib-b1-cond1-q4', 'Completa la frase.', "If you don't hurry, you ___ the bus.", ['will miss', 'missed', 'would miss'], 0, 'Consecuencia futura con will + verbo base.'),
      order('lib-b1-cond1-q5', 'Ordena la frase.', 'Si llueve, me quedaré en casa.', ['If', 'it', 'rains', 'I', 'will', 'stay', 'home', 'would'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: If it rains, I will stay home.'),
      match('lib-b1-cond1-q6', 'Une cada condición con su consecuencia.', [['If you study', 'you will pass'], ['If it rains', 'I will stay home'], ["If she doesn't hurry", 'she will miss the bus'], ['If you need help', 'I can help you']], 'El primer condicional combina presente e if con will o un modal.'),
    ],
  },
  {
    slug: 'b1-phrasal-verbs-work-study',
    title: 'Phrasal verbs: trabajo y estudios',
    summary: 'Amplía tu vocabulario con phrasal verbs para trabajo, estudios y proyectos.',
    description:
      'Hand in, put off, carry on, find out, take on y más verbos frasales para el día a día académico y laboral.',
    cefrLevel: CefrLevel.B1,
    category: 'phrasal-verbs',
    estimatedMinutes: 10,
    content: {
      intro:
        'Estos phrasal verbs aparecen constantemente en clases, oficinas y proyectos. Muchos son separables: el pronombre (it, them) se coloca entre el verbo y la partícula.',
      blocks: [
        {
          kind: 'table',
          title: 'Phrasal verbs de trabajo y estudio',
          headers: ['Phrasal verb', 'Significado', 'Ejemplo'],
          rows: [
            ['hand in', 'entregar (un trabajo)', 'You must hand in your essay on Friday.'],
            ['put off', 'aplazar / posponer', "Don't put off your homework."],
            ['carry on', 'continuar', 'Carry on with your work.'],
            ['find out', 'averiguar', 'I need to find out the schedule.'],
            ['take on', 'asumir / contratar', 'She took on a new project.'],
            ['look up', 'buscar información', 'Look up the word in a dictionary.'],
          ],
        },
        {
          kind: 'rule',
          title: 'Verbos separables con pronombre',
          formula: 'hand in your essay → hand your essay in → hand it in',
          detail:
            'Con pronombres como it o them, la partícula va después del pronombre: hand it in (no hand in it).',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'You must hand in your essay on Friday.',
              es: 'Debes entregar tu ensayo el viernes.',
              ipa: '/ju mʌst hænd ɪn jʊr ˈeseɪ ɑːn ˈfraɪdeɪ/',
              note: 'Hand in = entregar un trabajo.',
            },
            {
              en: "Don't put off your homework.",
              es: 'No pospongas tu tarea.',
              ipa: '/doʊnt pʊt ɔːf jʊr ˈhoʊmwɜːrk/',
              note: 'Put off = aplazar.',
            },
            {
              en: 'She took on a new project.',
              es: 'Ella asumió un nuevo proyecto.',
              ipa: '/ʃi tʊk ɑːn ə nuː ˈprɑːdʒekt/',
              note: 'Take on = asumir una responsabilidad.',
            },
            {
              en: 'I need to find out the schedule.',
              es: 'Necesito averiguar el horario.',
              ipa: '/aɪ niːd tə faɪnd aʊt ðə ˈskedʒuːl/',
              note: 'Find out = averiguar.',
            },
            {
              en: 'Carry on with your work.',
              es: 'Continúa con tu trabajo.',
              ipa: '/ˈkæri ɑːn wɪð jʊr wɜːrk/',
              note: 'Carry on = continuar.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Aprende cada phrasal verb con su objeto habitual: hand in an essay, put off a meeting, look up a word.',
        },
        {
          kind: 'mistake',
          wrong: 'Please hand in it.',
          right: 'Please hand it in.',
          note: 'Con it, them, etc. la partícula va después del pronombre.',
        },
      ],
    },
    questions: [
      choose('lib-b1-pv2-q1', 'Completa el phrasal verb.', 'You must hand ___ your essay on Friday.', ['in', 'off', 'up'], 0, 'Hand in significa entregar un trabajo o documento.'),
      choose('lib-b1-pv2-q2', 'Completa el phrasal verb.', "Don't put ___ your homework.", ['off', 'on', 'in'], 0, 'Put off significa posponer o aplazar.'),
      choose('lib-b1-pv2-q3', 'Completa el phrasal verb.', 'She took ___ a new project.', ['on', 'off', 'up'], 0, 'Take on significa asumir una tarea o responsabilidad.'),
      choose('lib-b1-pv2-q4', 'Elige la forma correcta con pronombre.', 'Please hand it ___.', ['in', 'on', 'to'], 0, 'Con pronombres, la partícula va después: hand it in.'),
      order('lib-b1-pv2-q5', 'Ordena la frase.', 'Necesito averiguar el horario.', ['I', 'need', 'to', 'find', 'out', 'the', 'schedule', 'look'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: I need to find out the schedule.'),
      listen('lib-b1-pv2-q6', 'Carry on with your work.', ['Carry on with your work.', 'Carry on your work with.', 'Carry out with your work.'], 0, 'Carry on with your work: continúa con tu trabajo.'),
    ],
  },
  {
    slug: 'b2-passive-voice',
    title: 'Voz pasiva',
    summary: 'Enfoca la acción o el resultado con be + participio pasado.',
    description:
      'Aprende a cambiar el foco de quién hace la acción a qué se hace, en presente, pasado, futuro y con modales.',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 10,
    content: {
      intro:
        'La voz pasiva pone el foco en la acción o en quien la recibe, no en quien la realiza. Se forma con el verbo be conjugado + participio pasado (+ by + agente si hace falta).',
      blocks: [
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'Objeto + be (conjugado) + participio pasado (+ by + agente)',
          detail:
            'English is spoken here. The bridge was built in 1990. The office will be cleaned tomorrow.',
        },
        {
          kind: 'table',
          title: 'Activa y pasiva por tiempo',
          headers: ['Tiempo', 'Activa', 'Pasiva'],
          rows: [
            ['Presente', 'They clean the office every day.', 'The office is cleaned every day.'],
            ['Pasado', 'They built the bridge in 1990.', 'The bridge was built in 1990.'],
            ['Futuro', 'They will announce the winner tomorrow.', 'The winner will be announced tomorrow.'],
            ['Modal', 'You must pay the bill.', 'The bill must be paid.'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'English is spoken in many countries.',
              es: 'El inglés se habla en muchos países.',
              ipa: '/ˈɪŋɡlɪʃ ɪz ˈspoʊkən ɪn ˈmeni ˈkʌntriz/',
              note: 'Pasiva en presente: is + spoken.',
            },
            {
              en: 'The bridge was built in 1990.',
              es: 'El puente fue construido en 1990.',
              ipa: '/ðə brɪdʒ wəz bɪlt ɪn ˈnaɪntiːn ˈnaɪnti/',
              note: 'Pasiva en pasado: was + built.',
            },
            {
              en: 'The winner will be announced tomorrow.',
              es: 'El ganador será anunciado mañana.',
              ipa: '/ðə ˈwɪnər wɪl bi əˈnaʊnst təˈmɑːroʊ/',
              note: 'Pasiva en futuro: will be + participio.',
            },
            {
              en: 'The bill must be paid today.',
              es: 'La factura debe pagarse hoy.',
              ipa: '/ðə bɪl mʌst bi peɪd təˈdeɪ/',
              note: 'Modal + be + participio.',
            },
            {
              en: 'This song was written by a famous singer.',
              es: 'Esta canción fue escrita por un cantante famoso.',
              ipa: '/ðɪs sɔːŋ wəz ˈrɪtn baɪ ə ˈfeɪməs ˈsɪŋər/',
              note: 'El agente se introduce con by.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'La voz pasiva es útil cuando no sabes o no importa quién hace la acción. Si mencionas al agente, usa by: written by a famous singer.',
        },
        {
          kind: 'mistake',
          wrong: 'The bridge was build in 1990.',
          right: 'The bridge was built in 1990.',
          note: 'La pasiva usa el participio pasado, no el infinitivo.',
        },
      ],
    },
    questions: [
      choose('lib-b2-pass-q1', 'Completa la pasiva.', 'English ___ spoken in many countries.', ['is', 'was', 'be'], 0, 'Presente general: is + participio (spoken).'),
      choose('lib-b2-pass-q2', 'Elige el participio correcto.', 'The bridge was ___ in 1990.', ['built', 'build', 'building'], 0, 'Build es irregular: build → built → built.'),
      choose('lib-b2-pass-q3', 'Completa la pasiva.', 'The winner will be ___ tomorrow.', ['announced', 'announce', 'announcing'], 0, 'Después de will be usamos el participio pasado.'),
      choose('lib-b2-pass-q4', 'Completa la pasiva.', 'The bill must be ___ today.', ['paid', 'pay', 'paying'], 0, 'Pay es irregular: pay → paid → paid.'),
      order('lib-b2-pass-q5', 'Ordena la frase.', 'El puente fue construido en 1990.', ['The', 'bridge', 'was', 'built', 'in', '1990', 'is'], [0, 1, 2, 3, 4, 5], 'La frase correcta es: The bridge was built in 1990.'),
      match('lib-b2-pass-q6', 'Une cada pasiva con su significado o tiempo.', [['is cleaned', 'se limpia (presente)'], ['was built', 'fue construido'], ['will be announced', 'será anunciado'], ['must be paid', 'debe pagarse']], 'La pasiva usa be en el tiempo correspondiente + participio pasado.'),
    ],
  },
  {
    slug: 'b2-third-conditional',
    title: 'Tercer condicional',
    summary: 'Imagina un pasado diferente con If + past perfect y would have + participio.',
    description:
      'Lamentos, disculpas y consecuencias hipotéticas de acciones que ya no se pueden cambiar.',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 10,
    content: {
      intro:
        'El tercer condicional habla de situaciones pasadas que no ocurrieron y de sus resultados imaginarios. La causa va en past perfect y el resultado en would have + participio.',
      blocks: [
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'If + past perfect, would have + participio',
          detail:
            'If I had studied, I would have passed the exam. También: I would have passed if I had studied.',
        },
        {
          kind: 'table',
          title: 'Ejemplos por partes',
          headers: ['Cláusula con if', 'Resultado'],
          rows: [
            ['If I had known', 'I would have called you'],
            ['If she had left earlier', 'she would have caught the bus'],
            ["If we hadn't missed the flight", 'we would have arrived on time'],
            ['If he had taken the job', 'he would have moved to London'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'If I had studied, I would have passed the exam.',
              es: 'Si hubiera estudiado, habría aprobado el examen.',
              ipa: '/ɪf aɪ hæd ˈstʌdid, aɪ wʊd həv pæst ði ɪɡˈzæm/',
              note: 'Causa pasada y resultado pasado.',
            },
            {
              en: 'She would have called you if she had known.',
              es: 'Ella te habría llamado si hubiera sabido.',
              ipa: '/ʃi wʊd həv kɔːld ju ɪf ʃi hæd noʊn/',
              note: 'Could/Would have + participio.',
            },
            {
              en: "If we hadn't missed the flight, we would have arrived on time.",
              es: 'Si no hubiéramos perdido el vuelo, habríamos llegado a tiempo.',
              ipa: '/ɪf wi ˈhædnt mɪst ðə flaɪt, wi wʊd həv əˈraɪvd ɑːn taɪm/',
              note: 'Negativa con hadn\'t.',
            },
            {
              en: "I wouldn't have said that if I had been there.",
              es: 'No habría dicho eso si hubiera estado allí.',
              ipa: '/aɪ ˈwʊdnt həv sed ðæt ɪf aɪ hæd bɪn ðer/',
              note: 'Wouldn\'t have + participio.',
            },
            {
              en: 'If he had taken the job, he would have moved to London.',
              es: 'Si él hubiera aceptado el trabajo, se habría mudado a Londres.',
              ipa: '/ɪf hi hæd ˈteɪkən ðə dʒɑːb, hi wʊd həv muːvd tə ˈlʌndən/',
              note: 'Take → took → taken.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'En la cláusula con if va had + participio; en el resultado, would have + participio. Nunca uses would have después de if.',
        },
        {
          kind: 'mistake',
          wrong: 'If I would have known, I would have called.',
          right: 'If I had known, I would have called.',
          note: 'Después de if usamos past perfect, no would have.',
        },
      ],
    },
    questions: [
      choose('lib-b2-cond3-q1', 'Completa la frase.', 'If I ___ studied, I would have passed.', ['had', 'have', 'would have'], 0, 'La cláusula con if usa past perfect: had studied.'),
      choose('lib-b2-cond3-q2', 'Completa la frase.', 'She would have called if she ___ known.', ['had', 'has', 'would have'], 0, 'Después de if va past perfect: had known.'),
      choose('lib-b2-cond3-q3', 'Completa la frase.', "If we hadn't missed the flight, we ___ arrived on time.", ['would have', 'will have', 'would'], 0, 'Resultado pasado hipotético: would have + participio.'),
      choose('lib-b2-cond3-q4', 'Completa la frase.', "I wouldn't have said that if I ___ there.", ['had been', 'was', 'would be'], 0, 'Cláusula con if en past perfect: had been.'),
      order('lib-b2-cond3-q5', 'Ordena la frase.', 'Si ella hubiera sabido, yo habría llamado.', ['If', 'she', 'had', 'known', 'I', 'would', 'have', 'called', 'has'], [0, 1, 2, 3, 4, 5, 6, 7], 'La frase correcta es: If she had known, I would have called.'),
      match('lib-b2-cond3-q6', 'Une cada parte con su significado.', [['If I had known', 'Si hubiera sabido'], ['I would have called', 'Habría llamado'], ['If she had left', 'Si ella hubiera salido'], ["wouldn't have missed", 'no habría perdido']], 'Tercer condicional: past perfect en la condición y would have + participio en el resultado.'),
    ],
  },
  {
    slug: 'c1-mixed-conditionals',
    title: 'Condicionales mixtos',
    summary: 'Combina pasado y presente en una misma hipótesis.',
    description:
      'Cuándo mezclar If + past perfect con would + verbo, o If + pasado con would have + participio.',
    cefrLevel: CefrLevel.C1,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'Los condicionales mixtos mezclan tiempos porque una parte de la frase habla del pasado y la otra del presente. Los dos casos más comunes son: causa pasada → resultado presente, y situación presente irreal → resultado pasado.',
      blocks: [
        {
          kind: 'table',
          title: 'Dos mezclas frecuentes',
          headers: ['Tipo', 'Estructura', 'Ejemplo'],
          rows: [
            ['Pasado → presente', 'If + past perfect, would + verbo', 'If I had saved money, I would have a car now.'],
            ['Presente → pasado', 'If + past simple, would have + participio', 'If I knew him, I would have invited him.'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'If I had studied medicine, I would be a doctor now.',
              es: 'Si hubiera estudiado medicina, ahora sería doctor.',
              ipa: '/ɪf aɪ hæd ˈstʌdid ˈmedɪsɪn, aɪ wʊd bi ə ˈdɑːktər naʊ/',
              note: 'Causa pasada, resultado presente (now).',
            },
            {
              en: 'If she had taken the job, she would be living in London.',
              es: 'Si hubiera aceptado el trabajo, estaría viviendo en Londres.',
              ipa: '/ɪf ʃi hæd ˈteɪkən ðə dʒɑːb, ʃi wʊd bi ˈlɪvɪŋ ɪn ˈlʌndən/',
              note: 'Resultado presente continuo hipotético.',
            },
            {
              en: 'If I were braver, I would have spoken up.',
              es: 'Si fuera más valiente, habría hablado.',
              ipa: '/ɪf aɪ wər ˈbreɪvər, aɪ wʊd həv ˈspoʊkən ʌp/',
              note: 'Situación presente irreal, resultado pasado.',
            },
            {
              en: 'If I knew him, I would have invited him.',
              es: 'Si lo conociera, lo habría invitado.',
              ipa: '/ɪf aɪ nuː hɪm, aɪ wʊd həv ɪnˈvaɪtɪd hɪm/',
              note: 'Presente irreal → consecuencia pasada.',
            },
            {
              en: "We wouldn't be late if we had left earlier.",
              es: 'No llegaríamos tarde si hubiéramos salido antes.',
              ipa: '/wi ˈwʊdnt bi leɪt ɪf wi hæd left ˈɜːrliər/',
              note: 'Resultado presente con would + verbo.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Pregúntate qué momento describe cada parte: si el resultado es ahora, usa would + verbo; si el resultado es pasado, usa would have + participio.',
        },
        {
          kind: 'mistake',
          wrong: 'If I would have studied medicine, I would be a doctor now.',
          right: 'If I had studied medicine, I would be a doctor now.',
          note: 'La causa pasada en la cláusula con if va en past perfect.',
        },
      ],
    },
    questions: [
      choose('lib-c1-mix-q1', 'Completa la frase.', 'If I had studied medicine, I ___ a doctor now.', ['would be', 'would have been', 'will be'], 0, 'El resultado es presente (now), así que usamos would + verbo.'),
      choose('lib-c1-mix-q2', 'Completa la frase.', 'If she had taken the job, she ___ in London now.', ['would be living', 'will live', 'lives'], 0, 'Resultado presente hipotético: would be living.'),
      choose('lib-c1-mix-q3', 'Completa la frase.', 'If I were braver, I ___ spoken up.', ['would have', 'will have', 'had'], 0, 'Situación presente irreal con resultado en el pasado: would have + participio.'),
      choose('lib-c1-mix-q4', 'Completa la frase.', 'If I ___ him, I would have invited him.', ['knew', 'had known', 'know'], 0, 'Causa presente irreal (si lo conociera) con resultado pasado.'),
      order('lib-c1-mix-q5', 'Ordena la frase.', 'Si ella hubiera salido antes, no llegaríamos tarde.', ['If', 'she', 'had', 'left', 'earlier', 'we', "wouldn't", 'be', 'late', 'will'], [0, 1, 2, 3, 4, 5, 6, 7, 8], 'La frase correcta es: If she had left earlier, we wouldn\'t be late.'),
      match('lib-c1-mix-q6', 'Une cada estructura con lo que expresa.', [['causa pasada → resultado presente', 'If I had studied..., I would be...'], ['causa presente → resultado pasado', 'If I knew him..., I would have invited...'], ['would be', 'resultado ahora'], ['would have been', 'resultado en el pasado']], 'En los condicionales mixtos cada parte puede referirse a un momento distinto.'),
    ],
  },
  {
    slug: 'c1-inversion',
    title: 'Inversión para énfasis',
    summary: 'Da énfasis a tu inglés con estructuras como Never have I seen...',
    description:
      'La inversión del auxiliar y el sujeto después de expresiones negativas o restrictivas.',
    cefrLevel: CefrLevel.C1,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'En inglés formal o enfático, cuando una expresión negativa o restrictiva va al inicio de la frase, el auxiliar se coloca antes del sujeto, como en una pregunta: Never have I seen such a place.',
      blocks: [
        {
          kind: 'rule',
          title: 'Fórmula',
          formula: 'Expresión negativa/restrictiva + auxiliar + sujeto + verbo',
          detail:
            'Never have I seen... / Not only did she sing... / Hardly had I arrived when... / Only then did I understand...',
        },
        {
          kind: 'table',
          title: 'Estructuras frecuentes',
          headers: ['Expresión', 'Estructura', 'Ejemplo'],
          rows: [
            ['Never', 'Never + have/has + sujeto + participio', 'Never have I tasted anything like this.'],
            ['Not only... but also', 'Not only + did + sujeto + verbo...', 'Not only did he apologize, but he also paid.'],
            ['Hardly... when', 'Hardly had + sujeto + participio when...', 'Hardly had I arrived when the phone rang.'],
            ['Only then', 'Only then + did + sujeto + verbo', 'Only then did I understand the problem.'],
            ['No sooner... than', 'No sooner had + sujeto + participio than...', 'No sooner had she left than it started to rain.'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'Never have I seen such a beautiful sunset.',
              es: 'Nunca he visto una puesta de sol tan hermosa.',
              ipa: '/ˈnevər hæv aɪ siːn sʌtʃ ə ˈbjuːtɪfl ˈsʌnset/',
              note: 'Never al inicio exige inversión: have I.',
            },
            {
              en: 'Not only did she sing, but she also danced.',
              es: 'No solo cantó, sino que también bailó.',
              ipa: '/nɑːt ˈoʊnli dɪd ʃi sɪŋ, bʌt ʃi ˈɔːlsoʊ dænst/',
              note: 'Not only + did + sujeto.',
            },
            {
              en: 'Hardly had I arrived when the phone rang.',
              es: 'Apenas había llegado cuando sonó el teléfono.',
              ipa: '/ˈhɑːrdli hæd aɪ əˈraɪvd wen ðə foʊn ræŋ/',
              note: 'Hardly... when con past perfect.',
            },
            {
              en: 'Only then did I understand the problem.',
              es: 'Solo entonces entendí el problema.',
              ipa: '/ˈoʊnli ðen dɪd aɪ ˌʌndərˈstænd ðə ˈprɑːbləm/',
              note: 'Only then + did + sujeto.',
            },
            {
              en: 'No sooner had she left than it started to rain.',
              es: 'Apenas se había ido cuando empezó a llover.',
              ipa: '/noʊ ˈsuːnər hæd ʃi left ðæn ɪt ˈstɑːrtɪd tə reɪn/',
              note: 'No sooner... than.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'La inversión copia la estructura de una pregunta: auxiliar + sujeto + verbo. Si no hay auxiliar en la oración original, añade do/does/did según el tiempo.',
        },
        {
          kind: 'mistake',
          wrong: 'Never I have seen such a place.',
          right: 'Never have I seen such a place.',
          note: 'Tras una expresión negativa al inicio, el auxiliar va antes del sujeto.',
        },
      ],
    },
    questions: [
      choose('lib-c1-inv-q1', 'Completa la frase.', 'Never ___ I seen such a beautiful sunset.', ['have', 'has', 'did'], 0, 'Never al inicio pide auxiliar + sujeto: have I seen.'),
      choose('lib-c1-inv-q2', 'Completa la frase.', 'Not only ___ she sing, but she also danced.', ['did', 'does', 'was'], 0, 'Not only con pasado simple usa did + sujeto + verbo base.'),
      choose('lib-c1-inv-q3', 'Completa la frase.', 'Hardly ___ I arrived when the phone rang.', ['had', 'have', 'did'], 0, 'Hardly... when usa past perfect: had I arrived.'),
      choose('lib-c1-inv-q4', 'Completa la frase.', 'Only then ___ I understand the problem.', ['did', 'do', 'was'], 0, 'Only then es restrictiva e invierte con did.'),
      order('lib-c1-inv-q5', 'Ordena la frase.', 'Nunca he visto algo así.', ['Never', 'have', 'I', 'seen', 'anything', 'like', 'this', 'did'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: Never have I seen anything like this.'),
      match('lib-c1-inv-q6', 'Une cada expresión con su significado.', [['Never have I...', 'Nunca he...'], ['Not only did she...', 'No solo ella...'], ['Hardly had I... when', 'Apenas había... cuando'], ['Only then did I...', 'Solo entonces...']], 'Estas expresiones al inicio de la oración provocan la inversión del auxiliar y el sujeto.'),
    ],
  },
  {
    slug: 'c1-phrasal-verbs-advanced',
    title: 'Phrasal verbs avanzados: opiniones y negocios',
    summary: 'Matiza opiniones y situaciones laborales con phrasal verbs de nivel avanzado.',
    description:
      'Phrasal verbs de tres partes y expresiones para reuniones, negocios y discusiones.',
    cefrLevel: CefrLevel.C1,
    category: 'phrasal-verbs',
    estimatedMinutes: 11,
    content: {
      intro:
        'En reuniones, negociaciones y opiniones aparecen phrasal verbs de tres partes (verbo + partícula + preposición) y expresiones muy frecuentes en el inglés profesional.',
      blocks: [
        {
          kind: 'table',
          title: 'Phrasal verbs avanzados',
          headers: ['Phrasal verb', 'Significado', 'Ejemplo'],
          rows: [
            ['come up with', 'idear / proponer', 'She came up with a brilliant solution.'],
            ['put up with', 'tolerar / soportar', "I can't put up with the noise anymore."],
            ['look into', 'investigar', 'The company is looking into the complaint.'],
            ['bring up', 'mencionar / sacar un tema', 'He brought up a good point in the meeting.'],
            ['carry out', 'llevar a cabo', 'We carried out the plan successfully.'],
            ['run out of', 'quedarse sin', 'We ran out of time.'],
            ['get away with', 'salirse con la suya', 'He got away with lying.'],
          ],
        },
        {
          kind: 'rule',
          title: 'Phrasal verbs de tres partes',
          formula: 'verbo + partícula + preposición',
          detail:
            'El objeto va después de la preposición y no se separa: I came up with an idea. No se dice "I came up an idea with".',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'She came up with a brilliant solution.',
              es: 'Se le ocurrió una solución brillante.',
              ipa: '/ʃi keɪm ʌp wɪð ə ˈbrɪljənt səˈluːʃn/',
              note: 'Come up with = idear una propuesta.',
            },
            {
              en: "I can't put up with the noise anymore.",
              es: 'Ya no soporto el ruido.',
              ipa: '/aɪ kænt pʊt ʌp wɪð ðə nɔɪz ˌeniˈmɔːr/',
              note: 'Put up with = tolerar algo molesto.',
            },
            {
              en: 'The company is looking into the complaint.',
              es: 'La empresa está investigando la queja.',
              ipa: '/ðə ˈkʌmpəni ɪz ˈlʊkɪŋ ˈɪntuː ðə kəmˈpleɪnt/',
              note: 'Look into = investigar un asunto.',
            },
            {
              en: 'He brought up a good point in the meeting.',
              es: 'Él mencionó un buen punto en la reunión.',
              ipa: '/hi brɔːt ʌp ə ɡʊd pɔɪnt ɪn ðə ˈmiːtɪŋ/',
              note: 'Bring up = sacar un tema en una conversación.',
            },
            {
              en: 'We ran out of time.',
              es: 'Nos quedamos sin tiempo.',
              ipa: '/wi ræn aʊt əv taɪm/',
              note: 'Run out of = agotar algo.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Con phrasal verbs de tres partes el objeto nunca se separa: look into the complaint, no "look the complaint into".',
        },
        {
          kind: 'mistake',
          wrong: "I can't put up the noise with.",
          right: "I can't put up with the noise.",
          note: 'La preposición with forma parte del phrasal verb y va antes del objeto.',
        },
      ],
    },
    questions: [
      choose('lib-c1-pv3-q1', 'Completa el phrasal verb.', 'She came ___ with a brilliant solution.', ['up', 'on', 'off'], 0, 'Come up with significa idear o proponer una idea.'),
      choose('lib-c1-pv3-q2', 'Completa el phrasal verb.', "I can't put up ___ the noise anymore.", ['with', 'for', 'to'], 0, 'Put up with significa tolerar o soportar.'),
      choose('lib-c1-pv3-q3', 'Completa el phrasal verb.', 'The company is looking ___ the complaint.', ['into', 'for', 'after'], 0, 'Look into significa investigar. Look for es buscar y look after es cuidar.'),
      choose('lib-c1-pv3-q4', 'Completa el phrasal verb.', 'He brought ___ a good point in the meeting.', ['up', 'out', 'off'], 0, 'Bring up significa mencionar o sacar un tema.'),
      order('lib-c1-pv3-q5', 'Ordena la frase.', 'Nos quedamos sin tiempo.', ['We', 'ran', 'out', 'of', 'time', 'up'], [0, 1, 2, 3, 4], 'La frase correcta es: We ran out of time.'),
      listen('lib-c1-pv3-q6', "I can't put up with the noise anymore.", ["I can't put up with the noise anymore.", "I can't put up the noise anymore.", "I can't put on with the noise anymore."], 0, 'Put up with = tolerar; la preposición with no se puede mover.'),
    ],
  },
];
