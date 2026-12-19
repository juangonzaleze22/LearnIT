import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const workScenarios: ScenarioSeed[] = [
  {
    slug: 'talking-about-your-job',
    title: 'Talking About Your Job',
    category: ScenarioCategory.WORK,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Alguien te llama para conocerte un poco más. Hablas de tu trabajo, dónde trabajas, qué te gusta y cómo es tu horario.',
    agentRole: 'Coach de conversación · trabajo',
    openingLine: 'Hi! What do you do for work?',
    learningGoals: [
      'Decir a qué te dedicas',
      'Mencionar dónde y cómo trabajas',
      'Expresar qué te gusta de tu trabajo',
    ],
    terms: [
      {
        term: 'What do you do?',
        translationEs: '¿A qué te dedicas?',
        ipa: '/wʌt duː juː duː/',
        noteEs: 'Pregunta habitual para hablar de trabajo.',
      },
      {
        term: 'I work as a...',
        translationEs: 'Trabajo como…',
        ipa: '/aɪ wɜːrk æz ə/',
        noteEs: 'Después va la profesión sin artículo: “as a teacher”.',
      },
      {
        term: 'I work at a company',
        translationEs: 'Trabajo en una empresa',
        ipa: '/aɪ wɜːrk æt ə ˈkʌmpəni/',
        noteEs: '“At” para lugares de trabajo.',
      },
      {
        term: 'I like my job',
        translationEs: 'Me gusta mi trabajo',
        ipa: '/aɪ laɪk maɪ dʒɑːb/',
        noteEs: '“Job” es el puesto; “work” es la actividad.',
      },
      {
        term: 'I work from home',
        translationEs: 'Trabajo desde casa',
        ipa: '/aɪ wɜːrk frʌm hoʊm/',
        noteEs: '“From home” indica origen o modalidad.',
      },
    ],
  },
  {
    slug: 'asking-for-time-off',
    title: 'Asking for Time Off',
    category: ScenarioCategory.WORK,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Necesitas pedir unos días libres a tu supervisor. Explicas el motivo, propones cómo cubrir tus tareas y confirmas las fechas.',
    agentRole: 'Coach de conversación · permiso laboral',
    openingLine: "Hi! You wanted to talk about your schedule? What's going on?",
    learningGoals: [
      'Pedir días libres con claridad y cortesía',
      'Explicar el motivo brevemente',
      'Proponer un plan para cubrir tus tareas',
    ],
    terms: [
      {
        term: "I'd like to request some time off",
        translationEs: 'Quisiera pedir unos días libres',
        ipa: '/aɪd laɪk tə rɪˈkwest sʌm taɪm ɔːf/',
        noteEs: '“Time off” es tiempo libre del trabajo.',
      },
      {
        term: "I'll be out from Monday to Wednesday",
        translationEs: 'Estaré fuera de lunes a miércoles',
        ipa: '/aɪl biː aʊt frʌm ˈmʌndeɪ tə ˈwenzdeɪ/',
        noteEs: '“Be out” indica ausencia del trabajo.',
      },
      {
        term: 'I can hand over my tasks before I leave',
        translationEs: 'Puedo entregar mis tareas antes de irme',
        ipa: '/aɪ kæn hænd ˈoʊvər maɪ tæsks bɪˈfɔːr aɪ liːv/',
        noteEs: '“Hand over” es delegar o pasar tareas.',
      },
      {
        term: 'Would that work for the team?',
        translationEs: '¿Eso funcionaría para el equipo?',
        ipa: '/wʊd ðæt wɜːrk fər ðə tiːm/',
        noteEs: 'Consulta la opinión del equipo.',
      },
      {
        term: 'Thanks for being flexible',
        translationEs: 'Gracias por tu flexibilidad',
        ipa: '/θæŋks fər biːɪŋ ˈfleksəbəl/',
        noteEs: 'Cierre agradecido y profesional.',
      },
    ],
  },
  {
    slug: 'job-interview-call',
    title: 'A Job Interview Call',
    category: ScenarioCategory.WORK,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Una llamada de entrevista de trabajo: te presentas, cuentas tu experiencia, das un ejemplo concreto y haces una pregunta final.',
    agentRole: 'Coach de conversación · entrevista de trabajo',
    openingLine:
      'Hello! Thanks for taking my call. Could you tell me a little about yourself?',
    learningGoals: [
      'Presentar tu experiencia en dos frases claras',
      'Dar un ejemplo concreto con resultados',
      'Hacer una pregunta al final de la entrevista',
    ],
    terms: [
      {
        term: 'Tell me about yourself',
        translationEs: 'Háblame de ti',
        ipa: '/tel miː əˈbaʊt jɔːrˈself/',
        noteEs: 'Frase clásica de entrevistas.',
      },
      {
        term: 'I have experience in...',
        translationEs: 'Tengo experiencia en…',
        ipa: '/aɪ hæv ɪkˈspɪriəns ɪn/',
        noteEs: 'Después va un sustantivo o gerundio.',
      },
      {
        term: "I'm good at...",
        translationEs: 'Se me da bien…',
        ipa: '/aɪm ɡʊd æt/',
        noteEs: '“Good at” + sustantivo o -ing.',
      },
      {
        term: "I'm particularly proud of...",
        translationEs: 'Estoy especialmente orgulloso/a de…',
        ipa: '/aɪm pərˈtɪkjələrli praʊd əv/',
        noteEs: 'Introduce un logro concreto.',
      },
      {
        term: 'Do you have any questions?',
        translationEs: '¿Tienes alguna pregunta?',
        ipa: '/duː juː hæv ˈeni ˈkwestʃənz/',
        noteEs: 'Aprovecha para preguntar por el equipo o el rol.',
      },
    ],
  },
  {
    slug: 'running-a-team-meeting',
    title: 'Running a Team Meeting',
    category: ScenarioCategory.WORK,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Diriges una reunión de equipo. Abres con el objetivo, gestionas el tiempo, pides opiniones y cierras con acuerdos y responsables.',
    agentRole: 'Coach de conversación · reuniones de equipo',
    openingLine:
      'Hi! Are we all ready to start? Can you walk me through what you want to cover today?',
    learningGoals: [
      'Abrir una reunión con un objetivo claro',
      'Dar y pedir turnos de palabra',
      'Cerrar con decisiones y próximos pasos',
    ],
    terms: [
      {
        term: "The purpose of today's meeting is...",
        translationEs: 'El objetivo de la reunión de hoy es…',
        ipa: '/ðə ˈpɜːrpəs əv təˈdeɪz ˈmiːtɪŋ ɪz/',
        noteEs: 'Apertura clara y profesional.',
      },
      {
        term: "Let's keep an eye on the time",
        translationEs: 'Estemos atentos al tiempo',
        ipa: '/lets kiːp ən aɪ ɑːn ðə taɪm/',
        noteEs: '“Keep an eye on” es vigilar o estar pendiente.',
      },
      {
        term: 'What are your thoughts on this?',
        translationEs: '¿Qué opinan sobre esto?',
        ipa: '/wʌt ɑːr jɔːr θɔːts ɑːn ðɪs/',
        noteEs: 'Invita a participar de forma abierta.',
      },
      {
        term: "Let's park that for now",
        translationEs: 'Dejemos eso para después por ahora',
        ipa: '/lets pɑːrk ðæt fər naʊ/',
        noteEs: '“Park” una idea es posponerla en una reunión.',
      },
      {
        term: "So we're agreed on the next steps",
        translationEs: 'Entonces estamos de acuerdo con los próximos pasos',
        ipa: '/soʊ wɪr əˈɡriːd ɑːn ðə nekst steps/',
        noteEs: 'Confirma los acuerdos antes de cerrar.',
      },
    ],
  },
  {
    slug: 'negotiating-a-raise',
    title: 'Negotiating a Raise',
    category: ScenarioCategory.WORK,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Pides una reunión con tu gerente para negociar un aumento. Presentas resultados, haces tu propuesta y respondes a objeciones.',
    agentRole: 'Coach de conversación · negociación laboral',
    openingLine: 'Hi! Thanks for setting up this meeting. What would you like to discuss?',
    learningGoals: [
      'Presentar resultados que respaldan tu solicitud',
      'Proponer una cifra o condición con seguridad',
      'Responder a objeciones sin ponerte a la defensiva',
    ],
    terms: [
      {
        term: "I'd like to discuss my compensation",
        translationEs: 'Me gustaría hablar de mi compensación',
        ipa: '/aɪd laɪk tə dɪˈskʌs maɪ ˌkɑːmpenˈseɪʃən/',
        noteEs: '“Compensation” abarca salario y beneficios.',
      },
      {
        term: "Over the past year, I've...",
        translationEs: 'Durante el último año, he…',
        ipa: '/ˈoʊvər ðə pæst jɪr aɪv/',
        noteEs: 'Introduce logros con presente perfecto.',
      },
      {
        term: 'Based on my results, I believe...',
        translationEs: 'Según mis resultados, creo que…',
        ipa: '/beɪst ɑːn maɪ rɪˈzʌlts aɪ bɪˈliːv/',
        noteEs: 'Respalda tu propuesta con evidencia.',
      },
      {
        term: 'Is there room for flexibility?',
        translationEs: '¿Hay margen de flexibilidad?',
        ipa: '/ɪz ðer ruːm fər ˌfleksəˈbɪləti/',
        noteEs: 'Abre la puerta a una negociación.',
      },
      {
        term: "I'd like to find a solution that works for both of us",
        translationEs: 'Me gustaría encontrar una solución que funcione para ambos',
        ipa: '/aɪd laɪk tə faɪnd ə səˈluːʃən ðæt wɜːrks fər boʊθ əv ʌs/',
        noteEs: 'Enmarca la negociación como colaboración.',
      },
    ],
  },
];
