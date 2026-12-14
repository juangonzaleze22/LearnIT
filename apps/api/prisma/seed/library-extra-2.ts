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

export interface SecondLibraryTopicSeed {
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

export const secondLibraryTopics: SecondLibraryTopicSeed[] = [
  {
    slug: 'a2-irregular-verbs',
    title: 'Verbos irregulares esenciales',
    summary: 'Memoriza los verbos irregulares más usados con su pasado, participio y pronunciación.',
    description:
      'Los verbos que no llevan -ed, agrupados por patrones para que te sea más fácil recordarlos.',
    cefrLevel: CefrLevel.A2,
    category: 'verbs',
    estimatedMinutes: 10,
    content: {
      intro:
        'En inglés los verbos regulares forman el pasado con -ed, pero los más comunes son irregulares y tienen tres formas: base, pasado y participio. No hay atajo: se aprenden usándolos.',
      blocks: [
        {
          kind: 'table',
          title: 'Los 12 imprescindibles',
          headers: ['Base', 'Pasado', 'Participio', 'Significado'],
          rows: [
            ['go', 'went', 'gone', 'ir'],
            ['see', 'saw', 'seen', 'ver'],
            ['eat', 'ate', 'eaten', 'comer'],
            ['have', 'had', 'had', 'tener'],
            ['do', 'did', 'done', 'hacer'],
            ['make', 'made', 'made', 'hacer / fabricar'],
            ['take', 'took', 'taken', 'tomar / llevar'],
            ['come', 'came', 'come', 'venir'],
            ['buy', 'bought', 'bought', 'comprar'],
            ['say', 'said', 'said', 'decir'],
            ['get', 'got', 'gotten / got', 'conseguir'],
            ['write', 'wrote', 'written', 'escribir'],
          ],
        },
        {
          kind: 'rule',
          title: 'Patrones que ayudan',
          formula: 'go → went → gone · see → saw → seen · take → took → taken · make → made → made',
          detail:
            'Muchos comparten la vocal del pasado y del participio; otros repiten pasado y participio (make → made → made, buy → bought → bought).',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I went to the market yesterday.',
              es: 'Fui al mercado ayer.',
              ipa: '/aɪ went tə ðə ˈmɑːrkɪt ˈjestərdeɪ/',
              note: 'Go → went en pasado simple.',
            },
            {
              en: 'She has eaten sushi before.',
              es: 'Ella ha comido sushi antes.',
              ipa: '/ʃi həz ˈiːtn ˈsuːʃi bɪˈfɔːr/',
              note: 'Eat → eaten después de has.',
            },
            {
              en: 'We bought a new car last month.',
              es: 'Compramos un carro nuevo el mes pasado.',
              ipa: '/wi bɔːt ə nuː kɑːr læst mʌnθ/',
              note: 'Buy → bought.',
            },
            {
              en: 'He has written three books.',
              es: 'Él ha escrito tres libros.',
              ipa: '/hi həz ˈrɪtn θriː bʊks/',
              note: 'Write → written como participio.',
            },
            {
              en: 'They came home late.',
              es: 'Ellos llegaron a casa tarde.',
              ipa: '/ðeɪ keɪm hoʊm leɪt/',
              note: 'Come → came; el participio vuelve a ser come.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Aprende los verbos en tríos: go-went-gone, see-saw-seen, eat-ate-eaten. Repetirlos en voz alta con ritmo ayuda a fijarlos.',
        },
        {
          kind: 'mistake',
          wrong: 'I goed to the store.',
          right: 'I went to the store.',
          note: 'Go es irregular: su pasado es went, no goed.',
        },
      ],
    },
    questions: [
      choose('lib-a2-irr-q1', 'Elige el pasado correcto.', 'I ___ to the market yesterday.', ['went', 'go', 'goed'], 0, 'Go es irregular: su pasado es went.'),
      choose('lib-a2-irr-q2', 'Elige el participio correcto.', 'She has ___ sushi before.', ['eaten', 'ate', 'eat'], 0, 'Después de has usamos el participio: eaten.'),
      choose('lib-a2-irr-q3', 'Elige el pasado correcto.', 'We ___ a new car last month.', ['bought', 'buy', 'buyed'], 0, 'Buy es irregular: comprar en pasado es bought.'),
      choose('lib-a2-irr-q4', 'Elige el participio correcto.', 'He has ___ three books.', ['written', 'wrote', 'writed'], 0, 'Después de has usamos el participio: written.'),
      order('lib-a2-irr-q5', 'Ordena la frase.', 'Ellos llegaron a casa tarde.', ['They', 'came', 'home', 'late', 'come'], [0, 1, 2, 3], 'La frase correcta es: They came home late.'),
      match('lib-a2-irr-q6', 'Une cada verbo con su pasado.', [['go', 'went'], ['see', 'saw'], ['take', 'took'], ['make', 'made']], 'Estos verbos no llevan -ed en el pasado.'),
    ],
  },
  {
    slug: 'a2-pronunciation-sounds',
    title: 'Sonidos difíciles del inglés',
    summary: 'Entrena los sonidos que más cuestan a los hispanohablantes: /θ/, /ð/, /ɪ/, /æ/ y más.',
    description:
      'Cómo colocar la boca y la lengua para pronunciar mejor desde ya.',
    cefrLevel: CefrLevel.A2,
    category: 'pronunciation',
    estimatedMinutes: 10,
    content: {
      intro:
        'Algunos sonidos del inglés no existen en español. No pasa nada si al principio suenan raros: la clave es la posición de la lengua y los labios, y escuchar mucho.',
      blocks: [
        {
          kind: 'table',
          title: 'Sonido, técnica y ejemplos',
          headers: ['Sonido', 'Cómo producirlo', 'Ejemplos'],
          rows: [
            ['/θ/ (th sorda)', 'Lengua entre los dientes, sin voz', 'think, three, thanks'],
            ['/ð/ (th sonora)', 'Lengua entre los dientes, con voz', 'this, mother, they'],
            ['/ɪ/ (i corta)', 'Sonido relajado entre i y e', 'sit, live, big'],
            ['/iː/ (i larga)', 'Sonrisa y sonido largo', 'see, eat, sleep'],
            ['/æ/', 'Boca bien abierta, entre a y e', 'cat, man, apple'],
            ['/v/ vs /b/', 'Labio inferior toca los dientes superiores', 'very vs berry'],
            ['/h/', 'Soplo suave de aire', 'hello, house, happy'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'Think before you speak.',
              es: 'Piensa antes de hablar.',
              ipa: '/θɪŋk bɪˈfɔːr ju spiːk/',
              note: '/θ/: lengua entre los dientes, sin voz.',
            },
            {
              en: 'This is my mother.',
              es: 'Esta es mi madre.',
              ipa: '/ðɪs ɪz maɪ ˈmʌðər/',
              note: '/ð/: lengua entre los dientes, con voz.',
            },
            {
              en: 'I sit on this seat.',
              es: 'Me siento en este asiento.',
              ipa: '/aɪ sɪt ɑːn ðɪs siːt/',
              note: 'Compara /ɪ/ corta en sit con /iː/ larga en seat.',
            },
            {
              en: 'The cat is in the bag.',
              es: 'El gato está en la bolsa.',
              ipa: '/ðə kæt ɪz ɪn ðə bæɡ/',
              note: '/æ/: abre bien la boca.',
            },
            {
              en: 'She has a very big van.',
              es: 'Ella tiene una camioneta muy grande.',
              ipa: '/ʃi hæz ə ˈveri bɪɡ væn/',
              note: 'Practica /v/ con el labio inferior tocando los dientes.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Grábate diciendo think, this, sit y seat. Escucha la diferencia entre sonidos cortos y largos: ship /ʃɪp/ no es lo mismo que sheep /ʃiːp/.',
        },
        {
          kind: 'mistake',
          wrong: 'I sink this is a tree.',
          right: 'I think this is a tree.',
          note: 'En español no hay /θ/ y sustituimos think por sink. Pon la lengua entre los dientes.',
        },
      ],
    },
    questions: [
      choose('lib-a2-pron-q1', '¿Cuál palabra empieza con el sonido /θ/ (th sorda)?', 'Elige la palabra correcta.', ['think', 'this', 'they'], 0, 'Think empieza con /θ/, sin vibración de las cuerdas vocales.'),
      choose('lib-a2-pron-q2', '¿Cuál palabra tiene el sonido /ð/ (th sonora)?', 'Elige la palabra correcta.', ['mother', 'three', 'thanks'], 0, 'Mother tiene /ð/, con voz; three y thanks tienen /θ/.'),
      choose('lib-a2-pron-q3', '¿Qué palabra tiene el sonido /iː/ largo?', 'Elige la palabra correcta.', ['sheep', 'ship', 'sit'], 0, 'Sheep tiene /iː/ largo; ship y sit tienen /ɪ/ corto.'),
      choose('lib-a2-pron-q4', '¿Qué palabra tiene el sonido /æ/ como en cat?', 'Elige la palabra correcta.', ['man', 'men', 'main'], 0, 'Man tiene /æ/; men tiene /e/ y main tiene /eɪ/.'),
      listen('lib-a2-pron-q5', 'I think this is a tree.', ['I think this is a tree.', 'I sink this is a tree.', 'I thing this is a tree.'], 0, 'Think se pronuncia con el sonido /θ/: lengua entre los dientes.'),
      match('lib-a2-pron-q6', 'Une cada sonido con su palabra ejemplo.', [['/θ/', 'think'], ['/ð/', 'mother'], ['/ɪ/', 'sit'], ['/iː/', 'seat']], 'Escucha y repite cada par de sonidos.'),
    ],
  },
  {
    slug: 'b1-false-friends',
    title: 'False friends: parecidos pero distintos',
    summary: 'Evita traducciones automáticas con estas palabras que parecen español pero no lo son.',
    description:
      'Actually no es «actualmente», library no es «librería» y embarrassed no es «embarazada».',
    cefrLevel: CefrLevel.B1,
    category: 'vocabulary',
    estimatedMinutes: 9,
    content: {
      intro:
        'Los false friends son palabras parecidas al español pero con otro significado. Usarlas mal cambia por completo lo que quieres decir, así que conviene aprenderlas con su traducción real.',
      blocks: [
        {
          kind: 'table',
          title: 'False friends más comunes',
          headers: ['Palabra en inglés', 'Significado real', '¡No confundir con!'],
          rows: [
            ['actually', 'en realidad, de hecho', 'actualmente = currently'],
            ['eventually', 'finalmente, con el tiempo', 'eventualmente = possibly'],
            ['embarrassed', 'avergonzado', 'embarazada = pregnant'],
            ['library', 'biblioteca', 'librería = bookstore'],
            ['sensitive', 'sensible, delicado', 'sensato = sensible'],
            ['realize', 'darse cuenta', 'realizar = carry out'],
            ['advice', 'consejo', 'aviso = notice / warning'],
            ['attend', 'asistir a', 'atender = pay attention / serve'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'Actually, I think you are right.',
              es: 'En realidad, creo que tienes razón.',
              ipa: '/ˈæktʃuəli, aɪ θɪŋk ju ɑːr raɪt/',
              note: 'Actually = en realidad, no «actualmente».',
            },
            {
              en: 'She is embarrassed because she forgot my name.',
              es: 'Ella está avergonzada porque olvidó mi nombre.',
              ipa: '/ʃi ɪz ɪmˈbærəst bɪˈkɔːz ʃi fərˈɡɑːt maɪ neɪm/',
              note: 'Embarrassed = avergonzada; embarazada = pregnant.',
            },
            {
              en: 'I borrowed a book from the library.',
              es: 'Pedí prestado un libro de la biblioteca.',
              ipa: '/aɪ ˈbɑːroʊd ə bʊk frəm ðə ˈlaɪbreri/',
              note: 'Library = biblioteca; librería = bookstore.',
            },
            {
              en: 'He is very sensitive to criticism.',
              es: 'Él es muy sensible a las críticas.',
              ipa: '/hi ɪz ˈveri ˈsensətɪv tə ˈkrɪtɪsɪzəm/',
              note: 'Sensitive = sensible / delicado; sensato = sensible.',
            },
            {
              en: "I didn't realize it was so late.",
              es: 'No me di cuenta de que era tan tarde.',
              ipa: '/aɪ ˈdɪdnt ˈriːəlaɪz ɪt wəz soʊ leɪt/',
              note: 'Realize = darse cuenta.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Cuando dudes, piensa en la palabra española equivalente: ¿quieres decir biblioteca? Entonces es library. Si quieres decir librería, es bookstore.',
        },
        {
          kind: 'mistake',
          wrong: 'I am embarrassed because I am going to have a baby.',
          right: 'I am pregnant because I am going to have a baby.',
          note: 'Embarrassed = avergonzada; embarazada = pregnant.',
        },
      ],
    },
    questions: [
      choose('lib-b1-ff-q1', '¿Qué significa "actually"?', 'Elige la traducción correcta.', ['en realidad', 'actualmente', 'rápidamente'], 0, 'Actually significa en realidad o de hecho; actualmente es currently.'),
      choose('lib-b1-ff-q2', '¿Dónde puedes pedir prestados libros?', 'Elige la opción correcta.', ['a library', 'a bookstore', 'a librarian'], 0, 'Library es biblioteca; bookstore es librería.'),
      choose('lib-b1-ff-q3', 'Completa la frase.', 'She is ___ because she forgot my name.', ['embarrassed', 'pregnant', 'boring'], 0, 'Embarrassed significa avergonzada.'),
      choose('lib-b1-ff-q4', 'Completa la frase.', "I didn't ___ it was so late.", ['realize', 'attend', 'advice'], 0, 'Realize significa darse cuenta.'),
      order('lib-b1-ff-q5', 'Ordena la frase.', 'En realidad, creo que tienes razón.', ['Actually', 'I', 'think', 'you', 'are', 'right', 'library'], [0, 1, 2, 3, 4, 5], 'La frase correcta es: Actually, I think you are right.'),
      match('lib-b1-ff-q6', 'Une cada palabra con su significado real.', [['library', 'biblioteca'], ['bookstore', 'librería'], ['advice', 'consejo'], ['attend', 'asistir a']], 'Cuidado con estos falsos amigos del español.'),
    ],
  },
  {
    slug: 'b1-collocations-make-do',
    title: 'Collocations: make, do, take, have',
    summary: 'Aprende qué verbo acompaña a cada palabra: make a decision, do homework, take a shower…',
    description:
      'Las combinaciones que suenan naturales en inglés y que no se pueden traducir palabra por palabra.',
    cefrLevel: CefrLevel.B1,
    category: 'vocabulary',
    estimatedMinutes: 10,
    content: {
      intro:
        'Una collocation es una combinación de palabras que se usan juntas de forma natural. En español decimos «tomar una decisión» o «hacer la tarea», pero en inglés el verbo cambia según la expresión.',
      blocks: [
        {
          kind: 'table',
          title: 'Verbos y sus combinaciones',
          headers: ['Verbo', 'Expresiones frecuentes'],
          rows: [
            ['make', 'make a decision, make a mistake, make money, make a plan, make an effort, make a phone call'],
            ['do', 'do homework, do housework, do exercise, do business, do your best, do someone a favor'],
            ['take', 'take a shower, take a break, take a photo, take an exam, take care, take time'],
            ['have', 'have breakfast/lunch/dinner, have a good time, have a headache, have fun, have a look'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I need to make a decision.',
              es: 'Necesito tomar una decisión.',
              ipa: '/aɪ niːd tə meɪk ə dɪˈsɪʒn/',
              note: 'Make a decision, no do a decision.',
            },
            {
              en: 'She does her homework after school.',
              es: 'Ella hace su tarea después de clases.',
              ipa: '/ʃi dʌz hɜːr ˈhoʊmwɜːrk ˈæftər skuːl/',
              note: 'Do homework.',
            },
            {
              en: "Let's take a break.",
              es: 'Tomemos un descanso.',
              ipa: '/lets teɪk ə breɪk/',
              note: 'Take a break.',
            },
            {
              en: 'We had a good time at the party.',
              es: 'La pasamos bien en la fiesta.',
              ipa: '/wi hæd ə ɡʊd taɪm æt ðə ˈpɑːrti/',
              note: 'Have a good time = pasarla bien.',
            },
            {
              en: "I always make mistakes when I'm nervous.",
              es: 'Siempre cometo errores cuando estoy nervioso.',
              ipa: '/aɪ ˈɔːlweɪz meɪk mɪˈsteɪks wen aɪm ˈnɜːrvəs/',
              note: 'Make a mistake = cometer un error.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'No hay una regla perfecta: agrupa las expresiones por verbo y repítelas en frases completas. Make suele implicar crear o producir algo; do suele implicar una actividad o tarea.',
        },
        {
          kind: 'mistake',
          wrong: 'I need to do a decision.',
          right: 'I need to make a decision.',
          note: 'Con decision usamos make: make a decision.',
        },
      ],
    },
    questions: [
      choose('lib-b1-col-q1', 'Completa la collocation.', 'I need to ___ a decision.', ['make', 'do', 'take'], 0, 'La collocation es make a decision.'),
      choose('lib-b1-col-q2', 'Completa la collocation.', 'She ___ her homework every day.', ['does', 'makes', 'takes'], 0, 'Do homework: ella hace su tarea.'),
      choose('lib-b1-col-q3', 'Completa la collocation.', "Let's ___ a break.", ['take', 'make', 'do'], 0, 'Take a break = tomar un descanso.'),
      choose('lib-b1-col-q4', 'Completa la collocation.', 'We ___ a good time at the party.', ['had', 'made', 'took'], 0, 'Have a good time = pasarla bien.'),
      choose('lib-b1-col-q5', 'Completa la collocation.', "I always ___ mistakes when I'm nervous.", ['make', 'do', 'take'], 0, 'Make a mistake = cometer un error.'),
      order('lib-b1-col-q6', 'Ordena la frase.', 'Necesito tomar una decisión.', ['I', 'need', 'to', 'make', 'a', 'decision', 'do'], [0, 1, 2, 3, 4, 5], 'La frase correcta es: I need to make a decision.'),
    ],
  },
  {
    slug: 'b1-listening-connected-speech',
    title: 'Listening: cómo suenan las frases',
    summary: 'Entiende por qué los ingleses parecen hablar tan rápido: enlaces y reducciones.',
    description:
      'Gonna, wanna, did you, enlaces entre palabras y otras claves para entender audio real.',
    cefrLevel: CefrLevel.B1,
    category: 'listening',
    estimatedMinutes: 10,
    content: {
      intro:
        'En inglés hablado las palabras se enlazan y algunas se reducen. No es que hablen más rápido: es que pronuncian grupos de palabras como una unidad.',
      blocks: [
        {
          kind: 'table',
          title: 'Cómo suena el inglés real',
          headers: ['Escrito', 'Suena como', 'Ejemplo'],
          rows: [
            ['going to', 'gonna (informal)', "I'm gonna call you."],
            ['want to', 'wanna (informal)', 'Do you wanna go?'],
            ['got to', 'gotta (informal)', 'I gotta go.'],
            ['did you', 'didja', 'Did you see it?'],
            ['what are you', 'whatcha (muy informal)', 'Whatcha doing?'],
            ['consonante + vocal', 'se enlazan', 'an apple → /əˈnæpəl/'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: "I'm going to call you tonight.",
              es: 'Te voy a llamar esta noche.',
              ipa: '/aɪm ˈɡoʊɪŋ tə kɔːl ju təˈnaɪt/',
              note: 'En habla rápida suena "I\'m gonna call you".',
            },
            {
              en: 'Do you want to go?',
              es: '¿Quieres ir?',
              ipa: '/du ju wɑːnt tə ɡoʊ/',
              note: '"Do you wanna go?" es muy común al escuchar.',
            },
            {
              en: 'Did you see it?',
              es: '¿Lo viste?',
              ipa: '/dɪd ju siː ɪt/',
              note: 'Suena como "didja see it?".',
            },
            {
              en: 'I have to go now.',
              es: 'Tengo que irme ahora.',
              ipa: '/aɪ hæv tə ɡoʊ naʊ/',
              note: 'La v de have casi desaparece: "I gotta go".',
            },
            {
              en: "It's an apple.",
              es: 'Es una manzana.',
              ipa: '/ɪts ən ˈæpəl/',
              note: 'La n se enlaza con apple: /əˈnæpəl/.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Escucha y repite el grupo completo, no palabra por palabra. Ya conoces la gramática; ahora el oído necesita reconocer esas formas reducidas.',
        },
        {
          kind: 'mistake',
          wrong: 'Escribir gonna en un texto formal.',
          right: 'En escritura formal escribe going to; gonna es solo para escuchar y hablar informal.',
          note: 'Gonna y wanna son formas orales informales; no las uses en exámenes escritos formales.',
        },
      ],
    },
    questions: [
      choose('lib-b1-listen-q1', 'Si escuchas "I\'m gonna call you", ¿qué expresión se redujo?', 'Elige la opción correcta.', ['going to', 'get to', 'want to'], 0, 'Gonna es la forma oral informal de going to.'),
      choose('lib-b1-listen-q2', '¿Qué significa "wanna" en habla informal?', 'Elige la opción correcta.', ['want to', 'went to', 'need to'], 0, 'Wanna es la reducción de want to.'),
      choose('lib-b1-listen-q3', "¿Cómo suena normalmente 'Did you see it?' en conversación?", 'Elige la opción correcta.', ['Didja see it?', 'Didd you see it?', 'Did youuu see it?'], 0, 'Did you suele sonar como didja /ˈdɪdʒə/.'),
      choose('lib-b1-listen-q4', "En 'It's an apple', ¿qué palabras se enlazan?", 'Elige la opción correcta.', ['an + apple', "It's + an", 'no se enlaza nada'], 0, 'La consonante final de an se enlaza con la vocal de apple.'),
      listen('lib-b1-listen-q5', 'Do you want to go?', ['Do you want to go?', 'Do you want to stay?', 'Did you want to go?'], 0, 'Do you want to go? = ¿Quieres ir?'),
      order('lib-b1-listen-q6', 'Ordena la frase.', 'Tengo que irme ahora.', ['I', 'have', 'to', 'go', 'now', 'gonna'], [0, 1, 2, 3, 4], 'La frase correcta es: I have to go now.'),
    ],
  },
  {
    slug: 'b2-reported-speech',
    title: 'Estilo indirecto (Reported speech)',
    summary: 'Cuenta lo que otra persona dijo con said, told y los cambios de tiempo correctos.',
    description:
      'De «I am tired» a «She said she was tired»: cómo pasar preguntas, órdenes y afirmaciones a estilo indirecto.',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'Para contar lo que alguien dijo usamos reported speech. Por lo general el tiempo verbal retrocede un paso (backshift), y cambian los pronombres y las expresiones de tiempo y lugar.',
      blocks: [
        {
          kind: 'table',
          title: 'Cambios de tiempo verbal',
          headers: ['Estilo directo', 'Estilo indirecto'],
          rows: [
            ['"I am tired."', 'He said (that) he was tired.'],
            ['"I live here."', 'She said she lived there.'],
            ['"I saw him yesterday."', 'He said he had seen him the day before.'],
            ['"I will call you."', 'She said she would call me.'],
            ['"Can you help me?"', 'He asked if I could help him.'],
            ['"Where do you live?"', 'She asked where I lived.'],
          ],
        },
        {
          kind: 'rule',
          title: 'Say vs tell',
          formula: 'say (+ to someone) · tell someone',
          detail:
            'He said that... / He said to me that... / He told me that... Nunca "He told that..." ni "He said me...".',
        },
        {
          kind: 'rule',
          title: 'Preguntas y órdenes',
          formula: 'asked if/wh- + tiempo retrocedido · told/asked + someone + to + infinitivo',
          detail:
            'He asked if I was ready. She asked where I worked. He told me to wait. She asked me not to go.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'He said he was tired.',
              es: 'Él dijo que estaba cansado.',
              ipa: '/hi sed hi wəz ˈtaɪərd/',
              note: 'I am → he was.',
            },
            {
              en: 'She told me she had seen him the day before.',
              es: 'Ella me dijo que lo había visto el día anterior.',
              ipa: '/ʃi toʊld mi ʃi hæd siːn hɪm ðə deɪ bɪˈfɔːr/',
              note: 'I saw → she had seen; yesterday → the day before.',
            },
            {
              en: 'She said she would call me.',
              es: 'Ella dijo que me llamaría.',
              ipa: '/ʃi sed ʃi wʊd kɔːl mi/',
              note: 'Will → would.',
            },
            {
              en: 'He asked if I could help him.',
              es: 'Él preguntó si podía ayudarlo.',
              ipa: '/hi æskt ɪf aɪ kʊd help hɪm/',
              note: 'Can → could; pregunta de sí/no → if.',
            },
            {
              en: 'She asked where I lived.',
              es: 'Ella preguntó dónde vivía.',
              ipa: '/ʃi æskt wer aɪ lɪvd/',
              note: 'Where do you live? → where I lived.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si lo que se dijo sigue siendo verdad, a veces no hace falta retroceder el tiempo en inglés hablado, pero en exámenes y escritura formal aplica el backshift.',
        },
        {
          kind: 'mistake',
          wrong: 'He said me that he was tired.',
          right: 'He told me that he was tired. / He said that he was tired.',
          note: 'Say no lleva objeto directo de persona; tell sí: tell me, tell him.',
        },
      ],
    },
    questions: [
      choose('lib-b2-rep-q1', 'Completa la frase.', 'He ___ that he was tired.', ['said', 'told', 'spoke'], 0, 'Con said no hace falta objeto de persona: He said that...'),
      choose('lib-b2-rep-q2', 'Completa el estilo indirecto.', 'She told me she ___ him the day before.', ['had seen', 'saw', 'has seen'], 0, 'I saw retrocede a past perfect: had seen.'),
      choose('lib-b2-rep-q3', 'Completa el estilo indirecto.', 'She said she ___ call me.', ['would', 'will', 'can'], 0, 'Will retrocede a would en estilo indirecto.'),
      choose('lib-b2-rep-q4', 'Completa la pregunta indirecta.', 'He asked ___ I could help him.', ['if', 'that', 'told'], 0, 'Las preguntas de sí/no pasan a if.'),
      choose('lib-b2-rep-q5', 'Completa la pregunta indirecta.', 'She asked where I ___.', ['lived', 'live', 'do live'], 0, 'La pregunta directa Where do you live? pasa a where I lived.'),
      order('lib-b2-rep-q6', 'Ordena la frase.', 'Tom dijo que estaba cansado.', ['Tom', 'said', 'he', 'was', 'tired', 'is'], [0, 1, 2, 3, 4], 'La frase correcta es: Tom said he was tired.'),
    ],
  },
  {
    slug: 'b2-present-perfect-continuous',
    title: 'Present perfect continuous',
    summary: 'Enfatiza la duración de una acción con have/has been + -ing.',
    description:
      'Diferencia entre I have read y I have been reading, y cuándo usar for y since.',
    cefrLevel: CefrLevel.B2,
    category: 'tenses',
    estimatedMinutes: 11,
    content: {
      intro:
        'El present perfect continuous se forma con have/has been + verbo en -ing. Destaca cuánto tiempo lleva algo o que una acción ha estado ocurriendo recientemente, a menudo con un resultado visible.',
      blocks: [
        {
          kind: 'table',
          title: 'Estructura',
          headers: ['Sujeto', 'Afirmativo', 'Negativo', 'Pregunta'],
          rows: [
            ['I / You / We / They', 'have been working', "haven't been working", 'Have ... been working?'],
            ['He / She / It', 'has been working', "hasn't been working", 'Has ... been working?'],
          ],
        },
        {
          kind: 'rule',
          title: 'Contraste con present perfect simple',
          formula: 'I have been reading (duración) vs I have read (resultado)',
          detail:
            'I have been reading for two hours. I have read three chapters.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I have been studying English for three years.',
              es: 'He estado estudiando inglés durante tres años.',
              ipa: '/aɪ hæv bɪn ˈstʌdiɪŋ ˈɪŋɡlɪʃ fɔːr θriː jɪrz/',
              note: 'Enfatiza la duración con for.',
            },
            {
              en: 'She has been working here since 2020.',
              es: 'Ella ha estado trabajando aquí desde 2020.',
              ipa: '/ʃi həz bɪn ˈwɜːrkɪŋ hɪr sɪns ˈtwenti ˈtwenti/',
              note: 'Since marca el punto de inicio.',
            },
            {
              en: 'It has been raining all morning.',
              es: 'Ha estado lloviendo toda la mañana.',
              ipa: '/ɪt həz bɪn ˈreɪnɪŋ ɔːl ˈmɔːrnɪŋ/',
              note: 'Resultado visible: el suelo está mojado.',
            },
            {
              en: 'How long have you been waiting?',
              es: '¿Cuánto tiempo llevas esperando?',
              ipa: '/haʊ lɔːŋ hæv ju bɪn ˈweɪtɪŋ/',
              note: 'Pregunta de duración.',
            },
            {
              en: 'I have read three books this month.',
              es: 'He leído tres libros este mes.',
              ipa: '/aɪ hæv red θriː bʊks ðɪs mʌnθ/',
              note: 'Resultado / cantidad: present perfect simple.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Usa present perfect continuous cuando te importa la duración o la actividad en curso; usa present perfect simple cuando te importa cuántas veces o cuánto has completado.',
        },
        {
          kind: 'mistake',
          wrong: 'I have been knowing him for years.',
          right: 'I have known him for years.',
          note: 'Verbos de estado como know, like o have (tener) no suelen ir en continuo.',
        },
      ],
    },
    questions: [
      choose('lib-b2-ppc-q1', 'Completa la frase.', 'I ___ been studying English for three years.', ['have', 'has', 'am'], 0, 'Con I usamos have been + -ing.'),
      choose('lib-b2-ppc-q2', 'Completa la frase.', 'She ___ been working here since 2020.', ['has', 'have', 'is'], 0, 'Con she usamos has been + -ing.'),
      choose('lib-b2-ppc-q3', 'Completa la pregunta.', 'How long ___ you been waiting?', ['have', 'has', 'do'], 0, 'Con you usamos have: How long have you been waiting?'),
      choose('lib-b2-ppc-q4', 'Elige la forma correcta.', 'It has been ___ all morning.', ['raining', 'rain', 'rained'], 0, 'Después de has been el verbo va en -ing.'),
      choose('lib-b2-ppc-q5', 'Elige la forma correcta.', 'I have ___ three books this month.', ['read', 'reading', 'been reading'], 0, 'Para cantidad/resultado usamos present perfect simple: have read.'),
      order('lib-b2-ppc-q6', 'Ordena la frase.', 'He estado esperando por dos horas.', ['I', 'have', 'been', 'waiting', 'for', 'two', 'hours', 'has'], [0, 1, 2, 3, 4, 5, 6], 'La frase correcta es: I have been waiting for two hours.'),
    ],
  },
  {
    slug: 'b2-modals-deduction',
    title: 'Modales de deducción',
    summary: 'Deduce qué pasó o qué está pasando con must, might, could y can\'t.',
    description:
      'No es lo mismo «must be tired» (seguro) que «might be tired» (quizás) o «can\'t be tired» (imposible).',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'Usamos modales de deducción para expresar cuán seguros estamos de algo que deducimos. Para el presente usamos must, might/could y can\'t + verbo base; para el pasado, must have, might have y can\'t have + participio.',
      blocks: [
        {
          kind: 'table',
          title: 'Grados de certeza',
          headers: ['Certeza', 'Presente', 'Pasado'],
          rows: [
            ['Seguro (positivo)', 'must be: He must be tired.', 'must have + participio: He must have forgotten.'],
            ['Posible', 'might/may/could be: She might be at home.', 'might have + participio: She might have missed the bus.'],
            ['Imposible', "can't be: It can't be true.", "can't have + participio: He can't have finished already."],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'He must be tired after that long trip.',
              es: 'Él debe estar cansado después de ese largo viaje.',
              ipa: '/hi mʌst bi ˈtaɪərd ˈæftər ðæt lɔːŋ trɪp/',
              note: 'Certeza alta en presente: must be.',
            },
            {
              en: 'She might be at home.',
              es: 'Puede que ella esté en casa.',
              ipa: '/ʃi maɪt bi æt hoʊm/',
              note: 'Posibilidad: might be.',
            },
            {
              en: "It can't be true.",
              es: 'No puede ser verdad.',
              ipa: '/ɪt kænt bi truː/',
              note: 'Imposibilidad: can\'t be.',
            },
            {
              en: 'He must have forgotten our meeting.',
              es: 'Debe haberse olvidado de nuestra reunión.',
              ipa: '/hi mʌst həv fərˈɡɑːtən ˈaʊər ˈmiːtɪŋ/',
              note: 'Deducción sobre el pasado: must have + participio.',
            },
            {
              en: "She can't have missed the bus.",
              es: 'No puede haberse perdido el autobús.',
              ipa: '/ʃi kænt həv mɪst ðə bʌs/',
              note: 'Imposibilidad en el pasado: can\'t have + participio.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Must de deducción significa «seguro que sí»; no lo confundas con must de obligación. Can\'t de deducción significa «es imposible», no «no debe».',
        },
        {
          kind: 'mistake',
          wrong: 'He musts be at work.',
          right: 'He must be at work.',
          note: 'El modal no lleva -s y el verbo siguiente va en forma base.',
        },
      ],
    },
    questions: [
      choose('lib-b2-ded-q1', 'Elige el modal adecuado.', 'He has been driving for ten hours. He ___ be very tired.', ['must', 'might', "can't"], 0, 'Must expresa certeza alta: seguro que está cansado.'),
      choose('lib-b2-ded-q2', 'Elige el modal adecuado.', "I don't know where she is. She ___ be at home.", ['might', 'must', "can't"], 0, 'Might expresa posibilidad: puede que esté en casa.'),
      choose('lib-b2-ded-q3', 'Elige el modal adecuado.', "That ___ be true. It's impossible.", ["can't", 'must', 'might'], 0, 'Can\'t expresa imposibilidad: no puede ser verdad.'),
      choose('lib-b2-ded-q4', 'Completa la deducción pasada.', 'He missed the meeting. He must ___ forgotten about it.', ['have', 'has', 'had'], 0, 'La deducción sobre el pasado es must have + participio.'),
      choose('lib-b2-ded-q5', 'Completa la deducción pasada.', "She can't have ___ the bus. I saw her get on it.", ['missed', 'miss', 'missing'], 0, 'Can\'t have + participio: no puede haber perdido el autobús.'),
      match('lib-b2-ded-q6', 'Une cada expresión con su grado de certeza.', [['must be', 'seguro que es'], ['might be', 'puede que sea'], ["can't be", 'es imposible que sea'], ['must have', 'seguro que fue / hizo']], 'Must = certeza, might = posibilidad, can\'t = imposibilidad.'),
    ],
  },
  {
    slug: 'b2-gerunds-infinitives',
    title: 'Gerundios e infinitivos',
    summary: 'Cuándo usar -ing y cuándo to + verbo: enjoy doing, want to do, stop doing vs stop to do.',
    description:
      'Verbos que piden gerundio, infinitivo o ambos con distinto significado.',
    cefrLevel: CefrLevel.B2,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'Algunos verbos van seguidos de gerundio (-ing), otros de infinitivo (to + verbo), y otros admiten los dos con significados diferentes.',
      blocks: [
        {
          kind: 'table',
          title: 'Patrones frecuentes',
          headers: ['Patrón', 'Verbos frecuentes', 'Ejemplo'],
          rows: [
            ['verbo + -ing', 'enjoy, finish, mind, avoid, keep, practice, suggest', 'I enjoy reading.'],
            ['verbo + to + infinitivo', 'want, need, decide, hope, plan, promise, learn, would like', 'She wants to learn.'],
            ['ambos sin cambio', 'begin, start, like, love, hate, continue', 'I love swimming / to swim.'],
            ['ambos, distinto significado', 'stop, remember, forget, try', 'I stopped smoking. / I stopped to smoke.'],
          ],
        },
        {
          kind: 'rule',
          title: 'Preposiciones y adjetivos',
          formula: 'preposición / adjetivo + -ing',
          detail:
            'I am good at cooking. I am interested in learning. He is afraid of flying. I look forward to seeing you.',
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'I enjoy reading mystery novels.',
              es: 'Disfruto leer novelas de misterio.',
              ipa: '/aɪ ɪnˈdʒɔɪ ˈriːdɪŋ ˈmɪstəri ˈnɑːvlz/',
              note: 'Enjoy siempre va con -ing.',
            },
            {
              en: 'She wants to learn Japanese.',
              es: 'Ella quiere aprender japonés.',
              ipa: '/ʃi wɑːnts tə lɜːrn ˌdʒæpəˈniːz/',
              note: 'Want va con to + infinitivo.',
            },
            {
              en: 'I stopped smoking last year.',
              es: 'Dejé de fumar el año pasado.',
              ipa: '/aɪ stɑːpt ˈsmoʊkɪŋ læst jɪr/',
              note: 'Stop + -ing = dejar de hacer algo.',
            },
            {
              en: 'We stopped to buy some water.',
              es: 'Paramos para comprar agua.',
              ipa: '/wi stɑːpt tə baɪ sʌm ˈwɔːtər/',
              note: 'Stop + to infinitivo = parar con el fin de hacer algo.',
            },
            {
              en: 'She is good at cooking.',
              es: 'Ella es buena cocinando.',
              ipa: '/ʃi ɪz ɡʊd æt ˈkʊkɪŋ/',
              note: 'Después de preposición va -ing.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Cuando un verbo va después de una preposición (at, in, of, about, without...), siempre va en -ing: interested in learning, good at cooking.',
        },
        {
          kind: 'mistake',
          wrong: 'I enjoy to read books.',
          right: 'I enjoy reading books.',
          note: 'Enjoy va seguido siempre de gerundio (-ing).',
        },
      ],
    },
    questions: [
      choose('lib-b2-ger-q1', 'Elige la forma correcta.', 'I enjoy ___ mystery novels.', ['reading', 'to read', 'read'], 0, 'Enjoy siempre va seguido de -ing: enjoy reading.'),
      choose('lib-b2-ger-q2', 'Elige la forma correcta.', 'She wants ___ Japanese.', ['to learn', 'learning', 'learn'], 0, 'Want va seguido de to + infinitivo: wants to learn.'),
      choose('lib-b2-ger-q3', 'Elige la forma correcta.', "I stopped ___ last year. Now I don't smoke.", ['smoking', 'to smoke', 'smoke'], 0, 'Stop + -ing significa dejar de hacer algo: dejé de fumar.'),
      choose('lib-b2-ger-q4', 'Elige la forma correcta.', 'We stopped ___ some water on the way.', ['to buy', 'buying', 'buy'], 0, 'Stop + to infinitivo significa parar para hacer otra cosa: paramos para comprar agua.'),
      choose('lib-b2-ger-q5', 'Elige la forma correcta.', 'She is good at ___.', ['cooking', 'to cook', 'cook'], 0, 'Después de una preposición (at) el verbo va en -ing.'),
      order('lib-b2-ger-q6', 'Ordena la frase.', 'Ella quiere aprender japonés.', ['She', 'wants', 'to', 'learn', 'Japanese', 'want'], [0, 1, 2, 3, 4], 'La frase correcta es: She wants to learn Japanese.'),
    ],
  },
  {
    slug: 'c1-advanced-passive-reporting',
    title: 'Pasiva avanzada y de reporte',
    summary: 'Usa It is said that..., He is believed to... y estructuras impersonales de nivel C1.',
    description:
      'Cómo reportar rumores, opiniones y hechos de forma objetiva y formal.',
    cefrLevel: CefrLevel.C1,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'En inglés formal y periodístico se usa la pasiva impersonal con say, think, believe, know, report y expect. Hay dos patrones frecuentes: It is said that... y He is said to...',
      blocks: [
        {
          kind: 'table',
          title: 'Patrones de pasiva de reporte',
          headers: ['Patrón', 'Ejemplo', 'Uso'],
          rows: [
            ['It is + participio + that + cláusula', "It is said that money can't buy happiness.", 'Se dice que... (formal)'],
            ['Sujeto + is + participio + to + infinitivo', 'He is believed to be abroad.', 'Se cree que él está en el extranjero.'],
            ['Sujeto + is + participio + to have + participio', 'She is said to have left the country.', 'Se dice que ella se fue (pasado).'],
            ['Having + participio', 'Having finished the report, she went home.', 'Habiendo terminado...'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: "It is said that money can't buy happiness.",
              es: 'Se dice que el dinero no puede comprar la felicidad.',
              ipa: '/ɪt ɪz sed ðæt ˈmʌni kænt baɪ ˈhæpinəs/',
              note: 'Patrón impersonal: it is said that...',
            },
            {
              en: 'He is believed to be abroad.',
              es: 'Se cree que él está en el extranjero.',
              ipa: '/hi ɪz bɪˈliːvd tə bi əˈbrɔːd/',
              note: 'Sujeto + is believed + to + infinitivo.',
            },
            {
              en: 'She is said to have left the country.',
              es: 'Se dice que ella se fue del país.',
              ipa: '/ʃi ɪz sed tə həv left ðə ˈkʌntri/',
              note: 'Acción pasada: to have + participio.',
            },
            {
              en: 'The company is expected to announce the results soon.',
              es: 'Se espera que la empresa anuncie los resultados pronto.',
              ipa: '/ðə ˈkʌmpəni ɪz ɪkˈspektɪd tu əˈnaʊns ðə rɪˈzʌlts suːn/',
              note: 'Pasiva de reporte en presente.',
            },
            {
              en: 'Having finished the report, she went home.',
              es: 'Habiendo terminado el informe, se fue a casa.',
              ipa: '/ˈhævɪŋ ˈfɪnɪʃt ðə rɪˈpɔːrt, ʃi went hoʊm/',
              note: 'Participio perfecto para una acción anterior.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Si la acción reportada es anterior, usa to have + participio: is said to have done. Si es simultánea o futura, usa to + infinitivo: is said to be / to leave.',
        },
        {
          kind: 'mistake',
          wrong: 'He is said that he lives abroad.',
          right: 'He is said to live abroad.',
          note: 'Con sujeto personal usa to + infinitivo; con impersonal usa It is said that + cláusula.',
        },
      ],
    },
    questions: [
      choose('lib-c1-pass-q1', 'Completa la frase.', '___ is said that money can\'t buy happiness.', ['It', 'He', 'There'], 0, 'El patrón impersonal es It is said that...'),
      choose('lib-c1-pass-q2', 'Completa la frase.', 'He is believed ___ abroad.', ['to be', 'be', 'that he is'], 0, 'Con sujeto personal usamos is believed + to + infinitivo.'),
      choose('lib-c1-pass-q3', 'Completa la frase.', 'She is said ___ the country last year.', ['to have left', 'to leave', 'leaving'], 0, 'La acción es anterior, así que usamos to have + participio.'),
      choose('lib-c1-pass-q4', 'Completa la frase.', 'The company is expected ___ the results soon.', ['to announce', 'announcing', 'announce'], 0, 'Pasiva de reporte con sujeto personal: is expected to announce.'),
      choose('lib-c1-pass-q5', 'Completa la frase.', '___ finished the report, she went home.', ['Having', 'Have', 'To having'], 0, 'Having + participio expresa una acción terminada antes de la siguiente.'),
      match('lib-c1-pass-q6', 'Une cada estructura con su significado.', [['It is said that...', 'Se dice que...'], ['He is believed to...', 'Se cree que él...'], ['to have left', 'que se fue (pasado)'], ['Having finished', 'habiendo terminado']], 'La pasiva de reporte permite presentar información de forma objetiva.'),
    ],
  },
  {
    slug: 'c1-idioms',
    title: 'Idioms para sonar natural',
    summary: 'Expresiones idiomáticas muy usadas que no se traducen literalmente.',
    description:
      'Break the ice, hit the books, piece of cake, under the weather y más idioms con ejemplos y pronunciación.',
    cefrLevel: CefrLevel.C1,
    category: 'vocabulary',
    estimatedMinutes: 11,
    content: {
      intro:
        'Un idiom es una expresión cuyo significado no se deduce palabra por palabra. Son muy comunes en conversaciones informales, series y películas.',
      blocks: [
        {
          kind: 'table',
          title: 'Idioms frecuentes',
          headers: ['Idiom', 'Significado', 'Ejemplo'],
          rows: [
            ['break the ice', 'romper el hielo (iniciar conversación)', 'He told a joke to break the ice.'],
            ['hit the books', 'ponerse a estudiar con ganas', 'I have to hit the books this weekend.'],
            ['a piece of cake', 'pan comido / muy fácil', 'The test was a piece of cake.'],
            ['under the weather', 'sentirse mal / no estar al 100%', "I'm feeling under the weather today."],
            ['once in a blue moon', 'muy rara vez', 'We eat out once in a blue moon.'],
            ['cost an arm and a leg', 'costar un ojo de la cara', 'That car costs an arm and a leg.'],
            ['on the same page', 'estar de acuerdo / alineados', "Let's make sure we are on the same page."],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'He told a joke to break the ice.',
              es: 'Contó un chiste para romper el hielo.',
              ipa: '/hi toʊld ə dʒoʊk tə breɪk ði aɪs/',
              note: 'Break the ice = iniciar una conversación.',
            },
            {
              en: 'I have to hit the books this weekend.',
              es: 'Tengo que ponerme a estudiar este fin de semana.',
              ipa: '/aɪ hæv tə hɪt ðə bʊks ðɪs ˈwiːkend/',
              note: 'Hit the books = estudiar con intensidad.',
            },
            {
              en: 'The test was a piece of cake.',
              es: 'El examen fue pan comido.',
              ipa: '/ðə test wəz ə piːs əv keɪk/',
              note: 'Piece of cake = muy fácil.',
            },
            {
              en: "I'm feeling under the weather today.",
              es: 'Hoy me siento mal.',
              ipa: '/aɪm ˈfiːlɪŋ ˈʌndər ðə ˈweðər təˈdeɪ/',
              note: 'Under the weather = sentirse enfermo o cansado.',
            },
            {
              en: 'That car costs an arm and a leg.',
              es: 'Ese carro cuesta un ojo de la cara.',
              ipa: '/ðæt kɑːr kɑːsts ən ɑːrm ənd ə leɡ/',
              note: 'Cost an arm and a leg = ser muy caro.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'No traduzcas los idioms palabra por palabra. Aprende cada uno como un bloque con una situación donde lo usarías.',
        },
        {
          kind: 'mistake',
          wrong: 'The exam was a piece of bread.',
          right: 'The exam was a piece of cake.',
          note: 'En inglés se dice piece of cake, no piece of bread, para algo muy fácil.',
        },
      ],
    },
    questions: [
      choose('lib-c1-idiom-q1', 'Completa el idiom.', 'The exam was a piece of ___. It was so easy.', ['cake', 'bread', 'pie'], 0, 'A piece of cake significa algo muy fácil.'),
      choose('lib-c1-idiom-q2', 'Completa el idiom.', 'I have to ___ the books this weekend. I have an exam.', ['hit', 'break', 'cost'], 0, 'Hit the books significa ponerse a estudiar con ganas.'),
      choose('lib-c1-idiom-q3', 'Completa el idiom.', "I'm feeling under the ___. I think I have a cold.", ['weather', 'cloud', 'water'], 0, 'Under the weather significa sentirse mal o enfermo.'),
      choose('lib-c1-idiom-q4', 'Completa el idiom.', 'That car costs an arm and a ___.', ['leg', 'foot', 'hand'], 0, 'Cost an arm and a leg significa ser muy caro.'),
      choose('lib-c1-idiom-q5', 'Completa el idiom.', 'He told a joke to break the ___.', ['ice', 'glass', 'snow'], 0, 'Break the ice significa romper el hielo e iniciar una conversación.'),
      order('lib-c1-idiom-q6', 'Ordena la frase.', 'Comemos fuera muy rara vez.', ['We', 'eat', 'out', 'once', 'in', 'a', 'blue', 'moon', 'rarely'], [0, 1, 2, 3, 4, 5, 6, 7], 'La frase correcta es: We eat out once in a blue moon.'),
    ],
  },
  {
    slug: 'c1-cleft-sentences',
    title: 'Estructuras de énfasis (Cleft sentences)',
    summary: 'Destaca una parte de la frase con What I need is... o It was... that...',
    description:
      'Reformula oraciones para enfocar lo importante, muy útil en escritura y presentaciones.',
    cefrLevel: CefrLevel.C1,
    category: 'grammar',
    estimatedMinutes: 11,
    content: {
      intro:
        'Las cleft sentences dividen una oración en dos partes para enfatizar un elemento. Son frecuentes en inglés formal y en presentaciones.',
      blocks: [
        {
          kind: 'rule',
          title: 'What-cleft',
          formula: 'What + sujeto + verbo + is/was + elemento enfatizado',
          detail: 'What I need is a break. What she said was true.',
        },
        {
          kind: 'rule',
          title: 'It-cleft',
          formula: 'It is/was + elemento enfatizado + that/who + resto',
          detail: 'It was Maria who called you. It is money that they need.',
        },
        {
          kind: 'table',
          title: 'Tipos de cleft',
          headers: ['Tipo', 'Estructura', 'Ejemplo'],
          rows: [
            ['What-cleft', 'What + cláusula + is/was + foco', 'What I want is to learn English.'],
            ['It-cleft', 'It is/was + foco + that/who + cláusula', 'It was John who broke the window.'],
            ['All-cleft', 'All + sujeto + verbo + is/was + foco', 'All I need is a little time.'],
          ],
        },
        {
          kind: 'examples',
          title: 'Ejemplos prácticos',
          items: [
            {
              en: 'What I need is a break.',
              es: 'Lo que necesito es un descanso.',
              ipa: '/wʌt aɪ niːd ɪz ə breɪk/',
              note: 'What-cleft: enfatiza la necesidad.',
            },
            {
              en: 'What she said was true.',
              es: 'Lo que ella dijo era verdad.',
              ipa: '/wʌt ʃi sed wəz truː/',
              note: 'What + sujeto + verbo + was.',
            },
            {
              en: 'It was Maria who called you.',
              es: 'Fue María quien te llamó.',
              ipa: '/ɪt wəz məˈriːə huː kɔːld ju/',
              note: 'It-cleft: enfatiza a la persona.',
            },
            {
              en: 'It is money that they need.',
              es: 'Es dinero lo que ellos necesitan.',
              ipa: '/ɪt ɪz ˈmʌni ðæt ðeɪ niːd/',
              note: 'It-cleft: enfatiza la cosa.',
            },
            {
              en: 'All I need is a little time.',
              es: 'Todo lo que necesito es un poco de tiempo.',
              ipa: '/ɔːl aɪ niːd ɪz ə ˈlɪtl taɪm/',
              note: 'All-cleft.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Usa it-cleft para enfatizar una persona, cosa o lugar concreto; usa what-cleft para enfatizar una acción, idea o necesidad.',
        },
        {
          kind: 'mistake',
          wrong: 'What I need it is a break.',
          right: 'What I need is a break.',
          note: 'En la estructura what-cleft, la cláusula what ya es el sujeto: no se repite con it.',
        },
      ],
    },
    questions: [
      choose('lib-c1-cleft-q1', 'Completa la frase.', '___ I need is a break.', ['What', 'It', 'That'], 0, 'La estructura what-cleft empieza con What.'),
      choose('lib-c1-cleft-q2', 'Completa la frase.', 'It was Maria ___ called you.', ['who', 'what', 'which'], 0, 'Para personas usamos It was Maria who...'),
      choose('lib-c1-cleft-q3', 'Completa la frase.', 'It is money ___ they need.', ['that', 'who', 'what'], 0, 'Para cosas usamos It is money that...'),
      choose('lib-c1-cleft-q4', 'Completa la frase.', 'All I ___ is a little time.', ['need', 'needs', 'needing'], 0, 'La estructura es All + sujeto + verbo: All I need.'),
      choose('lib-c1-cleft-q5', 'Completa la frase.', 'What she said ___ true.', ['was', 'were', 'did'], 0, 'La cláusula what es singular y concuerda con was.'),
      order('lib-c1-cleft-q6', 'Ordena la frase.', 'Lo que necesito es un descanso.', ['What', 'I', 'need', 'is', 'a', 'break', 'it'], [0, 1, 2, 3, 4, 5], 'La frase correcta es: What I need is a break.'),
    ],
  },
];
