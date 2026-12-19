import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const schoolScenarios: ScenarioSeed[] = [
  {
    slug: 'first-day-of-english-class',
    title: 'First Day of English Class',
    category: ScenarioCategory.SCHOOL,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Es tu primer día de clase de inglés. Te presentas, hablas de tus estudios y dices cómo te sientes.',
    agentRole: 'Coach de conversación · escuela',
    openingLine: "Hi! Is this your first English class? What's your name?",
    learningGoals: [
      'Presentarte a un compañero o profesor',
      'Decir qué estudias y cómo te sientes',
      'Responder con frases sencillas y claras',
    ],
    terms: [
      {
        term: 'Is this your first class?',
        translationEs: '¿Es tu primera clase?',
        ipa: '/ɪz ðɪs jɔːr fɜːrst klæs/',
        noteEs: 'Pregunta típica del primer día.',
      },
      {
        term: 'My name is...',
        translationEs: 'Mi nombre es…',
        ipa: '/maɪ neɪm ɪz/',
        noteEs: 'Alternativa formal a “I’m…”.',
      },
      {
        term: "I'm a student",
        translationEs: 'Soy estudiante',
        ipa: '/aɪm ə ˈstuːdənt/',
        noteEs: 'Fíjate en el artículo “a”.',
      },
      {
        term: "I'm a little nervous",
        translationEs: 'Estoy un poco nervioso/a',
        ipa: '/aɪm ə ˈlɪtəl ˈnɜːrvəs/',
        noteEs: '“A little” suaviza el adjetivo.',
      },
      {
        term: 'Nice to meet you too',
        translationEs: 'Mucho gusto también',
        ipa: '/naɪs tə miːt juː tuː/',
        noteEs: 'Añade “too” cuando te lo dicen primero.',
      },
    ],
  },
  {
    slug: 'joining-a-study-group',
    title: 'Joining a Study Group',
    category: ScenarioCategory.SCHOOL,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Buscas un grupo de estudio para preparar un examen. Preguntas cuándo se reúnen, qué temas cubren y si puedes unirte.',
    agentRole: 'Coach de conversación · grupo de estudio',
    openingLine: 'Hi! Are you interested in joining our study group? We meet twice a week.',
    learningGoals: [
      'Preguntar por horarios y dinámica de un grupo',
      'Explicar qué necesitas repasar',
      'Comprometerte con una próxima reunión',
    ],
    terms: [
      {
        term: 'Could I join your study group?',
        translationEs: '¿Podría unirme a tu grupo de estudio?',
        ipa: '/kʊd aɪ dʒɔɪn jɔːr ˈstʌdi ɡruːp/',
        noteEs: '“Could I…?” suena más cortés que “Can I…?”.',
      },
      {
        term: 'When do you usually meet?',
        translationEs: '¿Cuándo se reúnen normalmente?',
        ipa: '/wen duː juː ˈjuːʒuəli miːt/',
        noteEs: '“Usually” va antes del verbo principal.',
      },
      {
        term: "I'm struggling with...",
        translationEs: 'Me cuesta…',
        ipa: '/aɪm ˈstrʌɡəlɪŋ wɪð/',
        noteEs: 'Expresión natural para decir qué te cuesta.',
      },
      {
        term: 'That sounds like a good fit',
        translationEs: 'Suena como una buena opción para mí',
        ipa: '/ðæt saʊndz laɪk ə ɡʊd fɪt/',
        noteEs: '“A good fit” es algo que encaja contigo.',
      },
      {
        term: 'I can make it on Tuesdays',
        translationEs: 'Puedo los martes',
        ipa: '/aɪ kæn meɪk ɪt ɑːn ˈtuːzdeɪz/',
        noteEs: '“Make it” significa poder asistir.',
      },
    ],
  },
  {
    slug: 'asking-a-teacher-for-help',
    title: 'Asking a Teacher for Help',
    category: ScenarioCategory.SCHOOL,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Estás en clase y algo no te queda claro. Pides ayuda al profesor, explicas tu duda y confirmas que entendiste.',
    agentRole: 'Coach de conversación · escuela',
    openingLine: 'Hi! You look a bit stuck. What are you working on?',
    learningGoals: [
      'Pedir ayuda con cortesía',
      'Explicar qué parte no entiendes',
      'Pedir una aclaración o un ejemplo',
    ],
    terms: [
      {
        term: 'Could you help me with...?',
        translationEs: '¿Podrías ayudarme con…?',
        ipa: '/kʊd juː help miː wɪð/',
        noteEs: 'Más cortés que “Can you help me”.',
      },
      {
        term: "I don't understand this part",
        translationEs: 'No entiendo esta parte',
        ipa: '/aɪ doʊnt ˌʌndərˈstænd ðɪs pɑːrt/',
        noteEs: 'Especificar la parte ayuda a recibir mejor respuesta.',
      },
      {
        term: 'Can you explain it again?',
        translationEs: '¿Puedes explicarlo otra vez?',
        ipa: '/kæn juː ɪkˈspleɪn ɪt əˈɡen/',
        noteEs: 'Acento en la segunda sílaba de “explain”.',
      },
      {
        term: 'What does this word mean?',
        translationEs: '¿Qué significa esta palabra?',
        ipa: '/wʌt dʌz ðɪs wɜːrd miːn/',
        noteEs: 'Pregunta clave para ampliar vocabulario.',
      },
      {
        term: 'I think I get it now',
        translationEs: 'Creo que ya lo entiendo',
        ipa: '/aɪ θɪŋk aɪ ɡet ɪt naʊ/',
        noteEs: '“Get it” es entender algo.',
      },
    ],
  },
  {
    slug: 'discussing-a-presentation',
    title: 'Discussing a Presentation',
    category: ScenarioCategory.SCHOOL,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Tienes que presentar un proyecto en clase. Hablas con tu profesor sobre la estructura, el tiempo y cómo responder preguntas difíciles.',
    agentRole: 'Coach de conversación · presentaciones académicas',
    openingLine: 'Hi! You wanted to talk about your presentation. How can I help?',
    learningGoals: [
      'Explicar la idea central de una presentación',
      'Pedir feedback sobre estructura y tiempo',
      'Preparar respuestas a preguntas difíciles',
    ],
    terms: [
      {
        term: 'My main point is...',
        translationEs: 'Mi punto principal es…',
        ipa: '/maɪ meɪn pɔɪnt ɪz/',
        noteEs: 'Frase clave para enfocar una presentación.',
      },
      {
        term: "I'm planning to cover three sections",
        translationEs: 'Planeo cubrir tres secciones',
        ipa: '/aɪm ˈplænɪŋ tə ˈkʌvər θriː ˈsekʃənz/',
        noteEs: '“Cover” significa abarcar un tema.',
      },
      {
        term: 'Does that structure make sense?',
        translationEs: '¿Esa estructura tiene sentido?',
        ipa: '/dʌz ðæt ˈstrʌktʃər meɪk sens/',
        noteEs: 'Pide confirmación sobre tu organización.',
      },
      {
        term: "I'm worried about running out of time",
        translationEs: 'Me preocupa quedarme sin tiempo',
        ipa: '/aɪm ˈwɜːrid əˈbaʊt ˈrʌnɪŋ aʊt əv taɪm/',
        noteEs: '“Run out of” es quedarse sin algo.',
      },
      {
        term: 'How should I handle tough questions?',
        translationEs: '¿Cómo debería manejar preguntas difíciles?',
        ipa: '/haʊ ʃʊd aɪ ˈhændəl tʌf ˈkwestʃənz/',
        noteEs: '“Handle” es manejar una situación.',
      },
    ],
  },
  {
    slug: 'debating-an-essay-topic',
    title: 'Debating an Essay Topic',
    category: ScenarioCategory.SCHOOL,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Discutes un tema de ensayo con un compañero. Defiendes tu postura con argumentos, matizas y respondes a una objeción.',
    agentRole: 'Coach de conversación · debate académico',
    openingLine:
      "Hi! I read your essay draft. I'm not sure I agree with your main argument. Can we talk it through?",
    learningGoals: [
      'Defender una postura con argumentos claros',
      'Reconocer y matizar una objeción',
      'Usar conectores de nivel avanzado',
    ],
    terms: [
      {
        term: 'I see your point, but...',
        translationEs: 'Entiendo tu punto, pero…',
        ipa: '/aɪ siː jɔːr pɔɪnt bʌt/',
        noteEs: 'Reconoce la idea del otro antes de discrepar.',
      },
      {
        term: 'One could argue that...',
        translationEs: 'Se podría argumentar que…',
        ipa: '/wʌn kʊd ˈɑːrɡjuː ðæt/',
        noteEs: 'Introduce una postura general con distancia.',
      },
      {
        term: 'That depends on how you define...',
        translationEs: 'Eso depende de cómo definas…',
        ipa: '/ðæt dɪˈpendz ɑːn haʊ juː dɪˈfaɪn/',
        noteEs: 'Matiza un término antes de responder.',
      },
      {
        term: 'The evidence suggests otherwise',
        translationEs: 'La evidencia sugiere lo contrario',
        ipa: '/ði ˈevɪdəns səˈdʒests ˈʌðərwaɪz/',
        noteEs: '“Otherwise” indica lo opuesto a lo dicho.',
      },
      {
        term: 'To put it more precisely...',
        translationEs: 'Para decirlo con más precisión…',
        ipa: '/tə pʊt ɪt mɔːr prɪˈsaɪsli/',
        noteEs: 'Reformula una idea para ser más exacto.',
      },
      {
        term: "I'd push back on that assumption",
        translationEs: 'Yo cuestionaría esa suposición',
        ipa: '/aɪd pʊʃ bæk ɑːn ðæt əˈsʌmpʃən/',
        noteEs: '“Push back on” es discrepar de forma argumentada.',
      },
    ],
  },
];
