import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const dailyLifeScenarios: ScenarioSeed[] = [
  {
    slug: 'talking-about-your-day',
    title: 'Talking About Your Day',
    category: ScenarioCategory.DAILY_LIFE,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Una llamada al final del día para contar cómo te fue: qué hiciste, cómo te sientes y qué harás después.',
    agentRole: 'Coach de conversación · vida cotidiana',
    openingLine: 'Hi! How was your day today?',
    learningGoals: [
      'Contar lo que hiciste hoy con frases cortas',
      'Expresar cómo te sientes',
      'Hablar de lo que harás después',
    ],
    terms: [
      {
        term: 'How was your day?',
        translationEs: '¿Cómo fue tu día?',
        ipa: '/haʊ wʌz jɔːr deɪ/',
        noteEs: 'Pregunta cotidiana al final del día.',
      },
      {
        term: 'It was good',
        translationEs: 'Fue bueno / estuvo bien',
        ipa: '/ɪt wəz ɡʊd/',
        noteEs: 'Respuesta sencilla en pasado.',
      },
      {
        term: 'I went to...',
        translationEs: 'Fui a…',
        ipa: '/aɪ went tə/',
        noteEs: 'Pasado irregular de “go”.',
      },
      {
        term: "I'm tired",
        translationEs: 'Estoy cansado/a',
        ipa: '/aɪm ˈtaɪərd/',
        noteEs: 'Útil para cerrar una llamada al final del día.',
      },
      {
        term: "I'm going to rest",
        translationEs: 'Voy a descansar',
        ipa: '/aɪm ˈɡoʊɪŋ tə rest/',
        noteEs: '“Be going to” para planes inmediatos.',
      },
    ],
  },
  {
    slug: 'asking-for-directions',
    title: 'Asking for Directions',
    category: ScenarioCategory.DAILY_LIFE,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Estás en una ciudad que no conoces y te pierdes. Preguntas cómo llegar a un lugar, pides que te repitan las indicaciones y confirmas el camino.',
    agentRole: 'Coach de conversación · cómo llegar a un lugar',
    openingLine: 'Hi! You look a little lost. Where are you trying to go?',
    learningGoals: [
      'Preguntar cómo llegar a un lugar con cortesía',
      'Entender y repetir indicaciones',
      'Confirmar distancia y tiempo',
    ],
    terms: [
      {
        term: 'Excuse me, how do I get to...?',
        translationEs: 'Disculpa, ¿cómo llego a…?',
        ipa: '/ɪkˈskjuːz miː haʊ duː aɪ ɡet tə/',
        noteEs: 'Pregunta cortés para pedir indicaciones.',
      },
      {
        term: 'Is it far from here?',
        translationEs: '¿Está lejos de aquí?',
        ipa: '/ɪz ɪt fɑːr frʌm hɪr/',
        noteEs: '“Far from” indica distancia desde un punto.',
      },
      {
        term: 'Go straight and turn left',
        translationEs: 'Sigue recto y gira a la izquierda',
        ipa: '/ɡoʊ streɪt ænd tɜːrn left/',
        noteEs: 'Indicación muy común en la calle.',
      },
      {
        term: 'Could you say that again?',
        translationEs: '¿Podrías repetirlo?',
        ipa: '/kʊd juː seɪ ðæt əˈɡen/',
        noteEs: 'Pide repetición sin perder la cortesía.',
      },
      {
        term: 'Thank you so much for your help',
        translationEs: 'Muchas gracias por tu ayuda',
        ipa: '/θæŋk juː soʊ mʌtʃ fər jɔːr help/',
        noteEs: 'Cierre natural después de recibir indicaciones.',
      },
    ],
  },
  {
    slug: 'weekend-plans',
    title: 'Weekend Plans',
    category: ScenarioCategory.DAILY_LIFE,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Una llamada para organizar el fin de semana: qué te gustaría hacer, con quién y a qué hora.',
    agentRole: 'Coach de conversación · planes y ocio',
    openingLine: 'Hey! Do you have any plans for the weekend?',
    learningGoals: [
      'Hablar de planes con “I’m thinking of…” y “I’d love to”',
      'Proponer y responder a sugerencias',
      'Dar razones y detalles de tus planes',
    ],
    terms: [
      {
        term: 'Do you have any plans?',
        translationEs: '¿Tienes algún plan?',
        ipa: '/duː juː hæv ˈeni plænz/',
        noteEs: 'Pregunta abierta para empezar a organizar.',
      },
      {
        term: "I'm thinking of...",
        translationEs: 'Estoy pensando en…',
        ipa: '/aɪm ˈθɪŋkɪŋ əv/',
        noteEs: 'Después del verbo va un gerundio (-ing).',
      },
      {
        term: "I'd love to",
        translationEs: 'Me encantaría',
        ipa: '/aɪd lʌv tə/',
        noteEs: 'Forma corta de “I would love to”.',
      },
      {
        term: 'I have to stay home',
        translationEs: 'Tengo que quedarme en casa',
        ipa: '/aɪ hæv tə steɪ hoʊm/',
        noteEs: 'Útil para rechazar un plan con motivo.',
      },
      {
        term: 'How about you?',
        translationEs: '¿Y tú?',
        ipa: '/haʊ əˈbaʊt juː/',
        noteEs: 'Devuelve la pregunta de forma natural.',
      },
    ],
  },
  {
    slug: 'sorting-out-a-housing-problem',
    title: 'Sorting Out a Housing Problem',
    category: ScenarioCategory.DAILY_LIFE,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Llamas al casero porque hay una fuga de agua en el departamento. Describes el problema, pides una reparación y llegas a un acuerdo.',
    agentRole: 'Coach de conversación · vivienda',
    openingLine: 'Hello! Thanks for calling. What seems to be the issue with the apartment?',
    learningGoals: [
      'Describir un problema de vivienda con detalle',
      'Pedir una solución y plazos claros',
      'Negociar con tono firme y cortés',
    ],
    terms: [
      {
        term: "There's a leak under the sink",
        translationEs: 'Hay una fuga debajo del fregadero',
        ipa: '/ðerz ə liːk ˈʌndər ðə sɪŋk/',
        noteEs: '“There’s” presenta la existencia del problema.',
      },
      {
        term: 'How soon can you send someone?',
        translationEs: '¿Cuándo puedes enviar a alguien?',
        ipa: '/haʊ suːn kæn juː send ˈsʌmwʌn/',
        noteEs: 'Pide un plazo concreto de forma directa.',
      },
      {
        term: "It's been like this for two days",
        translationEs: 'Ha estado así desde hace dos días',
        ipa: '/ɪts bɪn laɪk ðɪs fər tuː deɪz/',
        noteEs: 'Presente perfecto con “for” para duración.',
      },
      {
        term: "I'd like to get this fixed as soon as possible",
        translationEs: 'Me gustaría que esto se arreglara lo antes posible',
        ipa: '/aɪd laɪk tə ɡet ðɪs fɪkst æz suːn æz ˈpɑːsəbəl/',
        noteEs: '“Get something fixed” es mandar a arreglar algo.',
      },
      {
        term: 'Could we agree on a time?',
        translationEs: '¿Podemos acordar una hora?',
        ipa: '/kʊd wiː əˈɡriː ɑːn ə taɪm/',
        noteEs: 'Cierra la conversación con un compromiso concreto.',
      },
    ],
  },
  {
    slug: 'dealing-with-a-noise-complaint',
    title: 'Dealing with a Noise Complaint',
    category: ScenarioCategory.DAILY_LIFE,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Tus vecinos hacen ruido a medianoche. Intentas resolverlo con calma, explicas cómo te afecta y propones reglas de convivencia.',
    agentRole: 'Coach de conversación · convivencia vecinal',
    openingLine: 'Hi! You wanted to talk about the noise? I hope everything is okay.',
    learningGoals: [
      'Expresar una molestia con asertividad',
      'Escuchar la otra versión y llegar a un acuerdo',
      'Proponer límites de horario claros',
    ],
    terms: [
      {
        term: "I'd appreciate it if you could keep it down",
        translationEs: 'Agradecería que bajaras el volumen',
        ipa: '/aɪd əˈpriːʃieɪt ɪt ɪf juː kʊd kiːp ɪt daʊn/',
        noteEs: 'Petición firme pero educada.',
      },
      {
        term: "It's been keeping me awake",
        translationEs: 'Me ha estado manteniendo despierto/a',
        ipa: '/ɪts bɪn ˈkiːpɪŋ miː əˈweɪk/',
        noteEs: 'Explica el efecto concreto del ruido.',
      },
      {
        term: "I understand it's not always intentional",
        translationEs: 'Entiendo que no siempre es intencional',
        ipa: '/aɪ ˌʌndərˈstænd ɪts nɑːt ˈɔːlweɪz ɪnˈtenʃənəl/',
        noteEs: 'Reconoce la otra postura antes de pedir un cambio.',
      },
      {
        term: 'Could we agree on quiet hours after eleven?',
        translationEs: '¿Podemos acordar horas de silencio después de las once?',
        ipa: '/kʊd wiː əˈɡriː ɑːn ˈkwaɪət ˈaʊərz ˈæftər ɪˈlevən/',
        noteEs: 'Propone una solución concreta y fácil de cumplir.',
      },
      {
        term: 'I just wanted to clear the air',
        translationEs: 'Solo quería aclarar las cosas',
        ipa: '/aɪ dʒʌst ˈwɑːntɪd tə klɪr ði er/',
        noteEs: '“Clear the air” es resolver un malentendido.',
      },
    ],
  },
];
