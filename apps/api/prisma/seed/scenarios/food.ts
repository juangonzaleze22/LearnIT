import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const foodScenarios: ScenarioSeed[] = [
  {
    slug: 'ordering-at-a-cafe',
    title: 'Ordering at a Café',
    category: ScenarioCategory.FOOD,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Entras a una cafetería y haces tu pedido: eliges bebida o comida, preguntas el precio y aclaras si es para llevar.',
    agentRole: 'Coach de conversación · comida y bebida',
    openingLine: 'Hi! Welcome! What can I get for you today?',
    learningGoals: [
      'Pedir comida o bebida con cortesía',
      'Preguntar el precio y si es para llevar',
      'Cerrar el pedido con frases naturales',
    ],
    terms: [
      {
        term: 'What can I get for you?',
        translationEs: '¿Qué te sirvo?',
        ipa: '/wʌt kæn aɪ ɡet fər juː/',
        noteEs: 'Fórmula típica del personal de un café.',
      },
      {
        term: "I'd like a coffee, please",
        translationEs: 'Quisiera un café, por favor',
        ipa: '/aɪd laɪk ə ˈkɔːfi pliːz/',
        noteEs: 'Más natural que “I want”.',
      },
      {
        term: 'For here or to go?',
        translationEs: '¿Para tomar aquí o para llevar?',
        ipa: '/fər hɪr ɔːr tə ɡoʊ/',
        noteEs: 'En EE. UU. se dice “to go”.',
      },
      {
        term: 'How much is it?',
        translationEs: '¿Cuánto cuesta?',
        ipa: '/haʊ mʌtʃ ɪz ɪt/',
        noteEs: 'Pregunta directa y habitual.',
      },
      {
        term: "That's all, thanks",
        translationEs: 'Eso es todo, gracias',
        ipa: '/ðæts ɔːl θæŋks/',
        noteEs: 'Útil cuando ya terminaste de pedir.',
      },
    ],
  },
  {
    slug: 'booking-a-table-by-phone',
    title: 'Booking a Table by Phone',
    category: ScenarioCategory.FOOD,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Llamas a un restaurante para reservar una mesa. Das la fecha, la hora y el número de personas, y preguntas por opciones del menú.',
    agentRole: 'Coach de conversación · reservas en restaurantes',
    openingLine: 'Good evening, thank you for calling Bella Vista. How can I help you?',
    learningGoals: [
      'Hacer una reserva por teléfono con datos claros',
      'Preguntar por disponibilidad y opciones',
      'Confirmar los detalles antes de colgar',
    ],
    terms: [
      {
        term: "I'd like to book a table for four",
        translationEs: 'Quisiera reservar una mesa para cuatro',
        ipa: '/aɪd laɪk tə bʊk ə ˈteɪbəl fər fɔːr/',
        noteEs: '“Book a table” es reservar una mesa.',
      },
      {
        term: 'Do you have anything available on Friday?',
        translationEs: '¿Tienen disponibilidad el viernes?',
        ipa: '/duː juː hæv ˈeniθɪŋ əˈveɪləbəl ɑːn ˈfraɪdeɪ/',
        noteEs: '“Available” describe disponibilidad.',
      },
      {
        term: 'Around seven would be perfect',
        translationEs: 'Alrededor de las siete sería perfecto',
        ipa: '/əˈraʊnd ˈsevən wʊd biː ˈpɜːrfɪkt/',
        noteEs: 'Sugerencia flexible y educada.',
      },
      {
        term: 'Could we sit outside?',
        translationEs: '¿Podríamos sentarnos afuera?',
        ipa: '/kʊd wiː sɪt ˌaʊtˈsaɪd/',
        noteEs: 'Petición sencilla al reservar.',
      },
      {
        term: "So that's Friday at seven, for four people",
        translationEs: 'Entonces es viernes a las siete, para cuatro personas',
        ipa: '/soʊ ðæts ˈfraɪdeɪ æt ˈsevən fər fɔːr ˈpiːpəl/',
        noteEs: 'Repetir los datos confirma la reserva.',
      },
    ],
  },
  {
    slug: 'lunch-with-a-coworker',
    title: 'Lunch with a Coworker',
    category: ScenarioCategory.FOOD,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Es la hora de almuerzo y un compañero de trabajo te llama para decidir qué comer juntos, resolver preferencias y dividir la cuenta.',
    agentRole: 'Coach de conversación · comida con compañeros',
    openingLine: 'Hey! Are you ready for lunch? What are you in the mood for?',
    learningGoals: [
      'Expresar lo que te apetece comer',
      'Preguntar y reaccionar a preferencias',
      'Proponer cómo compartir la cuenta',
    ],
    terms: [
      {
        term: 'Are you in the mood for...?',
        translationEs: '¿Te apetece…?',
        ipa: '/ɑːr juː ɪn ðə muːd fər/',
        noteEs: 'Expresión muy natural para planes de comida.',
      },
      {
        term: "I'm craving...",
        translationEs: 'Se me antoja…',
        ipa: '/aɪm ˈkreɪvɪŋ/',
        noteEs: '“Craving” es un deseo fuerte de algo.',
      },
      {
        term: "Let's split the bill",
        translationEs: 'Dividamos la cuenta',
        ipa: '/lets splɪt ðə bɪl/',
        noteEs: 'Fórmula común entre compañeros.',
      },
      {
        term: "I'm allergic to...",
        translationEs: 'Soy alérgico/a a…',
        ipa: '/aɪm əˈlɜːrdʒɪk tə/',
        noteEs: 'Importante si hay restricciones alimentarias.',
      },
      {
        term: "It's on me today",
        translationEs: 'Hoy invito yo',
        ipa: '/ɪts ɑːn miː təˈdeɪ/',
        noteEs: 'Forma informal de decir que pagas tú.',
      },
    ],
  },
  {
    slug: 'hosting-a-potluck-dinner',
    title: 'Hosting a Potluck Dinner',
    category: ScenarioCategory.FOOD,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Organizas una cena donde cada invitado lleva un plato. Coordinas quién lleva qué, explicas alergias y resuelves los últimos detalles.',
    agentRole: 'Coach de conversación · organización de cenas',
    openingLine: "Hey! I'm really excited about the potluck. What are you planning to bring?",
    learningGoals: [
      'Coordinar qué plato lleva cada invitado',
      'Explicar alergias o restricciones con claridad',
      'Repartir tareas y confirmar la logística',
    ],
    terms: [
      {
        term: 'I was thinking of bringing...',
        translationEs: 'Pensaba traer…',
        ipa: '/aɪ wəz ˈθɪŋkɪŋ əv ˈbrɪŋɪŋ/',
        noteEs: 'Propuesta suave y natural en pasado continuo.',
      },
      {
        term: "I'm allergic to nuts",
        translationEs: 'Soy alérgico/a a los frutos secos',
        ipa: '/aɪm əˈlɜːrdʒɪk tə nʌts/',
        noteEs: 'Información clave para organizar la comida.',
      },
      {
        term: "I'm vegetarian, so I'll skip the meat",
        translationEs: 'Soy vegetariano/a, así que me saltaré la carne',
        ipa: '/aɪm ˌvedʒɪˈteriən soʊ aɪl skɪp ðə miːt/',
        noteEs: '“Skip” es evitar o saltarse algo.',
      },
      {
        term: 'Should I bring anything else?',
        translationEs: '¿Debería llevar algo más?',
        ipa: '/ʃʊd aɪ brɪŋ ˈeniθɪŋ els/',
        noteEs: 'Ofrecimiento natural antes de una cena.',
      },
      {
        term: "Let's make sure nobody brings the same dish",
        translationEs: 'Asegurémonos de que nadie traiga el mismo plato',
        ipa: '/lets meɪk ʃʊr ˈnoʊbədi brɪŋz ðə seɪm dɪʃ/',
        noteEs: 'Coordina la variedad de la comida.',
      },
    ],
  },
  {
    slug: 'complaining-politely-about-a-meal',
    title: 'Complaining Politely About a Meal',
    category: ScenarioCategory.FOOD,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Tu plato llega frío y no es lo que pediste. Lo comentas con el mesero de forma educada, pides una solución y mantienes un tono calmado.',
    agentRole: 'Coach de conversación · atención al cliente',
    openingLine: "Hi! I'm sorry to hear something wasn't right. Could you tell me what happened?",
    learningGoals: [
      'Describir un problema con la comida con calma',
      'Pedir una solución razonable',
      'Mantener la cortesía sin ceder en lo importante',
    ],
    terms: [
      {
        term: "Excuse me, I think there's been a mix-up",
        translationEs: 'Disculpe, creo que hubo una confusión',
        ipa: '/ɪkˈskjuːz miː aɪ θɪŋk ðerz bɪn ə ˈmɪks ʌp/',
        noteEs: 'Abre la queja sin sonar agresivo.',
      },
      {
        term: "This isn't what I ordered",
        translationEs: 'Esto no es lo que pedí',
        ipa: '/ðɪs ˈɪzənt wʌt aɪ ˈɔːrdərd/',
        noteEs: 'Describe el error de forma directa.',
      },
      {
        term: 'The dish arrived cold',
        translationEs: 'El plato llegó frío',
        ipa: '/ðə dɪʃ əˈraɪvd koʊld/',
        noteEs: '“Arrive” + adjetivo describe cómo llegó algo.',
      },
      {
        term: 'Would it be possible to...?',
        translationEs: '¿Sería posible…?',
        ipa: '/wʊd ɪt biː ˈpɑːsəbəl tə/',
        noteEs: 'Petición muy educada en atención al cliente.',
      },
      {
        term: "I'd really appreciate a quick solution",
        translationEs: 'Agradecería mucho una solución rápida',
        ipa: '/aɪd ˈrɪəli əˈpriːʃieɪt ə kwɪk səˈluːʃən/',
        noteEs: 'Pide acción manteniendo la cortesía.',
      },
    ],
  },
];
