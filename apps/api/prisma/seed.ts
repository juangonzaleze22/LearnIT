import {
  ActivityFormat,
  ActivityType,
  CefrLevel,
  Prisma,
  PrismaClient,
  SceneRightsStatus,
} from '@prisma/client';

import { a1CategoryUnits } from './seed/content/a1';
import { a2CategoryUnits } from './seed/content/a2';
import { b1CategoryUnits } from './seed/content/b1';
import { b2CategoryUnits } from './seed/content/b2';
import { seedArenaQuestions } from './seed/arena-questions';
import { c1CategoryUnits } from './seed/content/c1';
import { seedLibrary } from './seed/library';

const prisma = new PrismaClient();

interface ActivitySeed {
  code: string;
  type: ActivityType;
  format?: ActivityFormat;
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
    description: 'Las frases que necesitas para presentarte y empezar una conversación sencilla.',
    cefrLevel: CefrLevel.A1,
    units: [
      {
        slug: 'a1-u1-introductions',
        title: 'Presentarte',
        description: 'Tu nombre, tu origen y las primeras respuestas naturales.',
        category: 'common',
        icon: 'MessageCircle',
        lessons: [
          {
            slug: 'a1-l1-hello',
            title: "Hello, I'm...",
            description: 'Preséntate con el verbo to be y saluda según el momento del día.',
            estimatedMinutes: 9,
            activities: [
              {
                code: 'a1-l1-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige la forma correcta del verbo.',
                question: 'I ___ from Mexico.',
                options: [
                  { id: 'a', text: 'am' },
                  { id: 'b', text: 'is' },
                  { id: 'c', text: 'are' },
                ],
                correctOptionId: 'a',
                explanation: 'Con "I" usamos "am": I am from Mexico.',
              },
              {
                code: 'a1-l1-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Elige el saludo adecuado.',
                question: 'It is 4 p.m. Which greeting sounds natural?',
                options: [
                  { id: 'a', text: 'Good afternoon.' },
                  { id: 'b', text: 'Good night.' },
                  { id: 'c', text: 'Goodbye.' },
                ],
                correctOptionId: 'a',
                explanation: 'Por la tarde usamos "Good afternoon".',
              },
              {
                code: 'a1-l1-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'sun',
                options: [
                  { id: 'a', text: 'luna', image: '/art/emoji/crescent_moon_3d.png', audioText: 'moon' },
                  { id: 'b', text: 'casa', image: '/art/emoji/house_3d.png', audioText: 'house' },
                  { id: 'c', text: 'sol', image: '/art/emoji/sun_3d.png', audioText: 'sun' },
                  { id: 'd', text: 'manzana', image: '/art/emoji/red_apple_3d.png', audioText: 'apple' },
                ],
                correctOptionId: 'c',
                explanation: 'Sun significa sol. Se pronuncia /sʌn/.',
                hint: 'Piensa en la luz del día.',
              },
              {
                code: 'a1-l1-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué saludo escuchaste?',
                audioText: 'Good morning.',
                options: [
                  { id: 'a', text: 'Good afternoon.' },
                  { id: 'b', text: 'Good morning.' },
                  { id: 'c', text: 'Good night.' },
                  { id: 'd', text: 'Goodbye.' },
                ],
                correctOptionId: 'b',
                explanation: 'Good morning se usa por la mañana.',
                hint: 'Es el saludo que se usa al empezar el día.',
              },
              {
                code: 'a1-l1-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Yo soy Ana.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'am' },
                  { id: 'w3', text: 'Ana' },
                  { id: 'w4', text: 'is' },
                ],
                wordOrder: ['w1', 'w2', 'w3'],
                explanation: 'Con I usamos am: I am Ana.',
                hint: 'El verbo to be con I es am.',
              },
              {
                code: 'a1-l1-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'Hi, how are you?',
                translationEs: 'Hola, ¿cómo estás?',
                audioText: 'Hi, how are you?',
                explanation: 'Frase de saludo informal.',
                hint: 'Marca bien el ritmo de how are you.',
              },
            ],
          },
          {
            slug: 'a1-l2-where-from',
            title: 'Where are you from?',
            description: 'Pregunta y responde de dónde eres sin traducir palabra por palabra.',
            estimatedMinutes: 9,
            activities: [
              {
                code: 'a1-l2-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Completa la pregunta.',
                question: '___ are you from?',
                options: [
                  { id: 'a', text: 'Where' },
                  { id: 'b', text: 'When' },
                  { id: 'c', text: 'Who' },
                ],
                correctOptionId: 'a',
                explanation: 'Usamos "Where" para preguntar por un lugar.',
              },
              {
                code: 'a1-l2-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Completa la expresión.',
                question: 'Nice to ___ you.',
                options: [
                  { id: 'a', text: 'meet' },
                  { id: 'b', text: 'see again' },
                  { id: 'c', text: 'welcome' },
                ],
                correctOptionId: 'a',
                explanation: 'La expresión completa es "Nice to meet you".',
              },
              {
                code: 'a1-l2-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'house',
                options: [
                  { id: 'a', text: 'escuela', image: '/art/emoji/school_3d.png', audioText: 'school' },
                  { id: 'b', text: 'casa', image: '/art/emoji/house_3d.png', audioText: 'house' },
                  { id: 'c', text: 'autobús', image: '/art/emoji/bus_3d.png', audioText: 'bus' },
                  { id: 'd', text: 'manzana', image: '/art/emoji/red_apple_3d.png', audioText: 'apple' },
                ],
                correctOptionId: 'b',
                explanation: 'House significa casa.',
                hint: 'Es el lugar donde vives.',
              },
              {
                code: 'a1-l2-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la pregunta.',
                question: '¿Qué pregunta escuchaste?',
                audioText: 'Where are you from?',
                options: [
                  { id: 'a', text: 'What is your name?' },
                  { id: 'b', text: 'How old are you?' },
                  { id: 'c', text: 'Where are you from?' },
                  { id: 'd', text: 'Where do you live?' },
                ],
                correctOptionId: 'c',
                explanation: 'Where are you from? pregunta por el origen.',
                hint: 'Empieza con Where.',
              },
              {
                code: 'a1-l2-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la pregunta.',
                question: '¿De dónde eres?',
                words: [
                  { id: 'w1', text: 'Where' },
                  { id: 'w2', text: 'are' },
                  { id: 'w3', text: 'you' },
                  { id: 'w4', text: 'from' },
                  { id: 'w5', text: 'is' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4'],
                explanation: 'La pregunta completa es Where are you from?',
                hint: 'El verbo va antes del sujeto en las preguntas.',
              },
              {
                code: 'a1-l2-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la pregunta en voz alta.',
                question: '',
                targetPhrase: 'Where are you from?',
                translationEs: '¿De dónde eres?',
                audioText: 'Where are you from?',
                explanation: 'Pregunta básica para conocer el origen.',
                hint: 'Pronuncia from con una vocal corta.',
              },
            ],
          },
          {
            slug: 'a1-l3-small-talk',
            title: 'Small talk básico',
            description: 'Responde con naturalidad a las preguntas más habituales.',
            estimatedMinutes: 10,
            activities: [
              {
                code: 'a1-l3-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Completa la pregunta.',
                question: 'How ___ you?',
                options: [
                  { id: 'a', text: 'are' },
                  { id: 'b', text: 'is' },
                  { id: 'c', text: 'am' },
                ],
                correctOptionId: 'a',
                explanation: 'Con "you" usamos "are": How are you?',
              },
              {
                code: 'a1-l3-a2',
                type: ActivityType.READING,
                prompt: 'Lee y elige la interpretación correcta.',
                question: 'Maria says: "I am fine, thanks." What does she mean?',
                options: [
                  { id: 'a', text: 'She feels okay.' },
                  { id: 'b', text: 'She is angry.' },
                  { id: 'c', text: 'She is leaving.' },
                ],
                correctOptionId: 'a',
                explanation: '"I am fine" significa que se encuentra bien.',
              },
              {
                code: 'a1-l3-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'happy',
                options: [
                  { id: 'a', text: 'café', image: '/art/emoji/hot_beverage_3d.png', audioText: 'coffee' },
                  { id: 'b', text: 'reloj', image: '/art/emoji/alarm_clock_3d.png', audioText: 'clock' },
                  { id: 'c', text: 'libros', image: '/art/emoji/books_3d.png', audioText: 'books' },
                  { id: 'd', text: 'feliz', image: '/art/emoji/grinning_face_3d.png', audioText: 'happy' },
                ],
                correctOptionId: 'd',
                explanation: 'Happy significa feliz.',
                hint: 'Es una emoción positiva.',
              },
              {
                code: 'a1-l3-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la respuesta.',
                question: '¿Qué frase escuchaste?',
                audioText: 'I am fine, thanks.',
                options: [
                  { id: 'a', text: 'I am tired, thanks.' },
                  { id: 'b', text: 'I am fine, thanks.' },
                  { id: 'c', text: 'I am from Mexico.' },
                  { id: 'd', text: 'I am ten years old.' },
                ],
                correctOptionId: 'b',
                explanation: 'I am fine, thanks significa estoy bien, gracias.',
                hint: 'Fíjate en la palabra fine.',
              },
              {
                code: 'a1-l3-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Estoy bien, gracias.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'am' },
                  { id: 'w3', text: 'fine' },
                  { id: 'w4', text: 'thanks' },
                  { id: 'w5', text: 'sorry' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4'],
                explanation: 'La frase es I am fine, thanks.',
                hint: 'Primero el sujeto, luego el verbo.',
              },
              {
                code: 'a1-l3-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'I am fine, thanks.',
                translationEs: 'Estoy bien, gracias.',
                audioText: 'I am fine, thanks.',
                explanation: 'Respuesta típica a How are you?',
                hint: 'Enlaza fine y thanks sin pausas largas.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'a2-everyday-life',
    title: 'Vida cotidiana',
    subtitle: 'Cuenta tu día',
    description: 'Rutinas, planes y situaciones cotidianas con estructuras más naturales.',
    cefrLevel: CefrLevel.A2,
    units: [
      {
        slug: 'a2-u1-routines',
        title: 'Rutinas y planes',
        description: 'Habla de lo que haces normalmente y de lo que viene después.',
        category: 'home',
        icon: 'CalendarClock',
        lessons: [
          {
            slug: 'a2-l1-daily-routine',
            title: 'My daily routine',
            description: 'Describe tu día con presente simple y vocabulario frecuente.',
            estimatedMinutes: 10,
            activities: [
              {
                code: 'a2-l1-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige la forma correcta.',
                question: 'She ___ breakfast at seven.',
                options: [
                  { id: 'a', text: 'has' },
                  { id: 'b', text: 'have' },
                  { id: 'c', text: 'having' },
                ],
                correctOptionId: 'a',
                explanation: 'Con he/she/it añadimos -s: she has.',
              },
              {
                code: 'a2-l1-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Completa la rutina.',
                question: 'I usually ___ up at six.',
                options: [
                  { id: 'a', text: 'wake' },
                  { id: 'b', text: 'waking' },
                  { id: 'c', text: 'woke' },
                ],
                correctOptionId: 'a',
                explanation: 'La expresión es "wake up".',
              },
              {
                code: 'a2-l1-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'coffee',
                options: [
                  { id: 'a', text: 'cama', image: '/art/emoji/bed_3d.png', audioText: 'bed' },
                  { id: 'b', text: 'café', image: '/art/emoji/hot_beverage_3d.png', audioText: 'coffee' },
                  { id: 'c', text: 'autobús', image: '/art/emoji/bus_3d.png', audioText: 'bus' },
                  { id: 'd', text: 'manzana', image: '/art/emoji/red_apple_3d.png', audioText: 'apple' },
                ],
                correctOptionId: 'b',
                explanation: 'Coffee significa café.',
                hint: 'Es la bebida caliente de la mañana.',
              },
              {
                code: 'a2-l1-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué frase escuchaste?',
                audioText: 'I wake up at seven.',
                options: [
                  { id: 'a', text: 'I go to bed at ten.' },
                  { id: 'b', text: 'I wake up at seven.' },
                  { id: 'c', text: 'I have breakfast at eight.' },
                  { id: 'd', text: 'I work at nine.' },
                ],
                correctOptionId: 'b',
                explanation: 'I wake up at seven significa me despierto a las siete.',
                hint: 'Fíjate en la hora: seven.',
              },
              {
                code: 'a2-l1-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Me despierto a las siete.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'wake' },
                  { id: 'w3', text: 'up' },
                  { id: 'w4', text: 'at' },
                  { id: 'w5', text: 'seven' },
                  { id: 'w6', text: 'to' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5'],
                explanation: 'La frase es I wake up at seven.',
                hint: 'Wake y up forman una expresión juntos.',
              },
              {
                code: 'a2-l1-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'I wake up at seven.',
                translationEs: 'Me despierto a las siete.',
                audioText: 'I wake up at seven.',
                explanation: 'Frase típica para describir la rutina.',
                hint: 'Enlaza wake up como una sola unidad.',
              },
            ],
          },
          {
            slug: 'a2-l2-weekend-plans',
            title: 'Weekend plans',
            description: 'Habla de planes cercanos e invita a alguien de forma amable.',
            estimatedMinutes: 10,
            activities: [
              {
                code: 'a2-l2-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Completa el plan.',
                question: 'We ___ visit my family this weekend.',
                options: [
                  { id: 'a', text: 'are going to' },
                  { id: 'b', text: 'going to' },
                  { id: 'c', text: 'are go to' },
                ],
                correctOptionId: 'a',
                explanation: 'Para planes usamos "be going to + verbo".',
              },
              {
                code: 'a2-l2-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Elige la expresión natural.',
                question: 'Do you want to ___ for coffee?',
                options: [
                  { id: 'a', text: 'meet' },
                  { id: 'b', text: 'meet up' },
                  { id: 'c', text: 'meeting' },
                ],
                correctOptionId: 'b',
                explanation: '"Meet up" es una forma natural de quedar con alguien.',
              },
              {
                code: 'a2-l2-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'movie',
                options: [
                  { id: 'a', text: 'libros', image: '/art/emoji/books_3d.png', audioText: 'books' },
                  { id: 'b', text: 'película', image: '/art/emoji/movie_camera_3d.png', audioText: 'movie' },
                  { id: 'c', text: 'portátil', image: '/art/emoji/laptop_3d.png', audioText: 'laptop' },
                  { id: 'd', text: 'cámara', image: '/art/emoji/camera_3d.png', audioText: 'camera' },
                ],
                correctOptionId: 'b',
                explanation: 'Movie significa película.',
                hint: 'Se ve con palomitas y pantalla grande.',
              },
              {
                code: 'a2-l2-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué plan escuchaste?',
                audioText: 'I am going to visit my family.',
                options: [
                  { id: 'a', text: 'I am going to work on Saturday.' },
                  { id: 'b', text: 'I am going to watch a movie.' },
                  { id: 'c', text: 'I am going to visit my family.' },
                  { id: 'd', text: 'I am going to study English.' },
                ],
                correctOptionId: 'c',
                explanation: 'I am going to visit my family significa voy a visitar a mi familia.',
                hint: 'Fíjate en la palabra family.',
              },
              {
                code: 'a2-l2-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Voy a visitar a mi familia.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'am' },
                  { id: 'w3', text: 'going' },
                  { id: 'w4', text: 'to' },
                  { id: 'w5', text: 'visit' },
                  { id: 'w6', text: 'my' },
                  { id: 'w7', text: 'family' },
                  { id: 'w8', text: 'movie' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
                explanation: 'La estructura es be going to + verbo.',
                hint: 'Después de going viene to.',
              },
              {
                code: 'a2-l2-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'I am going to visit my family.',
                translationEs: 'Voy a visitar a mi familia.',
                audioText: 'I am going to visit my family.',
                explanation: 'Frase para hablar de planes cercanos.',
                hint: 'Enlaza going to como “gonna” al hablar rápido.',
              },
            ],
          },
          {
            slug: 'a2-l3-travel',
            title: 'A travel mix-up',
            description: 'Entiende un problema de viaje y cuenta algo que ocurrió.',
            estimatedMinutes: 11,
            activities: [
              {
                code: 'a2-l3-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige el pasado correcto.',
                question: 'They ___ to Rome last year.',
                options: [
                  { id: 'a', text: 'go' },
                  { id: 'b', text: 'went' },
                  { id: 'c', text: 'gone' },
                ],
                correctOptionId: 'b',
                explanation: '"Go" es irregular: go → went.',
              },
              {
                code: 'a2-l3-a2',
                type: ActivityType.READING,
                prompt: 'Lee la situación y responde.',
                question:
                  'The train leaves at 8:15. You arrive at the station at 8:30. What happened?',
                options: [
                  { id: 'a', text: 'You missed the train.' },
                  { id: 'b', text: 'You caught the train.' },
                  { id: 'c', text: 'The train was late.' },
                ],
                correctOptionId: 'a',
                explanation: 'Llegaste después de la salida, así que perdiste el tren.',
              },
              {
                code: 'a2-l3-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'luggage',
                options: [
                  { id: 'a', text: 'avión', image: '/art/emoji/airplane_3d.png', audioText: 'airplane' },
                  { id: 'b', text: 'equipaje', image: '/art/emoji/luggage_3d.png', audioText: 'luggage' },
                  { id: 'c', text: 'autobús', image: '/art/emoji/bus_3d.png', audioText: 'bus' },
                  { id: 'd', text: 'tren', image: '/art/emoji/train_3d.png', audioText: 'train' },
                ],
                correctOptionId: 'b',
                explanation: 'Luggage significa equipaje.',
                hint: 'Es lo que llevas en el aeropuerto.',
              },
              {
                code: 'a2-l3-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige el problema.',
                question: '¿Qué problema escuchaste?',
                audioText: 'My flight is delayed.',
                options: [
                  { id: 'a', text: 'My bus is late.' },
                  { id: 'b', text: 'My flight is delayed.' },
                  { id: 'c', text: 'My train is cancelled.' },
                  { id: 'd', text: 'My luggage is lost.' },
                ],
                correctOptionId: 'b',
                explanation: 'My flight is delayed significa mi vuelo está retrasado.',
                hint: 'Fíjate en la palabra flight.',
              },
              {
                code: 'a2-l3-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Mi vuelo está retrasado.',
                words: [
                  { id: 'w1', text: 'My' },
                  { id: 'w2', text: 'flight' },
                  { id: 'w3', text: 'is' },
                  { id: 'w4', text: 'delayed' },
                  { id: 'w5', text: 'train' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4'],
                explanation: 'La frase es My flight is delayed.',
                hint: 'El verbo is va después del sujeto.',
              },
              {
                code: 'a2-l3-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'My flight is delayed.',
                translationEs: 'Mi vuelo está retrasado.',
                audioText: 'My flight is delayed.',
                explanation: 'Frase útil en el aeropuerto.',
                hint: 'Pronuncia delayed con el acento en -lay-',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'b1-real-conversations',
    title: 'Conversaciones reales',
    subtitle: 'Cuenta y opina',
    description: 'Conecta ideas, cuenta historias y expresa una opinión con más matiz.',
    cefrLevel: CefrLevel.B1,
    units: [
      {
        slug: 'b1-u1-tell-your-story',
        title: 'Tell your story',
        description: 'Narra experiencias y reacciona a lo que ocurre.',
        category: 'conversation',
        icon: 'MessagesSquare',
        lessons: [
          {
            slug: 'b1-l1-story',
            title: 'The story behind it',
            description: 'Combina pasado simple y continuo para dar contexto.',
            estimatedMinutes: 11,
            activities: [
              {
                code: 'b1-l1-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige la forma que da contexto.',
                question: 'I ___ home when I saw the accident.',
                options: [
                  { id: 'a', text: 'walked' },
                  { id: 'b', text: 'was walking' },
                  { id: 'c', text: 'had walked' },
                ],
                correctOptionId: 'b',
                explanation: 'El pasado continuo describe la acción en desarrollo.',
              },
              {
                code: 'b1-l1-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Completa con el phrasal verb correcto.',
                question: "At first, I couldn't ___ what he was saying.",
                options: [
                  { id: 'a', text: 'make out' },
                  { id: 'b', text: 'make up' },
                  { id: 'c', text: 'make off' },
                ],
                correctOptionId: 'a',
                explanation: '"Make out" significa entender algo que se oye con dificultad.',
              },
              {
                code: 'b1-l1-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'newspaper',
                options: [
                  { id: 'a', text: 'libros', image: '/art/emoji/books_3d.png', audioText: 'books' },
                  { id: 'b', text: 'periódico', image: '/art/emoji/newspaper_3d.png', audioText: 'newspaper' },
                  { id: 'c', text: 'teléfono', image: '/art/emoji/mobile_phone_3d.png', audioText: 'phone' },
                  { id: 'd', text: 'cámara', image: '/art/emoji/camera_3d.png', audioText: 'camera' },
                ],
                correctOptionId: 'b',
                explanation: 'Newspaper significa periódico.',
                hint: 'Ahí se leen las noticias impresas.',
              },
              {
                code: 'b1-l1-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué frase escuchaste?',
                audioText: 'It happened when I was living in Madrid.',
                options: [
                  { id: 'a', text: 'It happened when I was working in London.' },
                  { id: 'b', text: 'It happened when I was studying in Madrid.' },
                  { id: 'c', text: 'It happened when I was living in Madrid.' },
                  { id: 'd', text: 'It happened when I was traveling to Madrid.' },
                ],
                correctOptionId: 'c',
                explanation: 'It happened when I was living in Madrid usa pasado continuo para el contexto.',
                hint: 'Antes de Madrid se dice living in.',
              },
              {
                code: 'b1-l1-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Sucedió cuando vivía en Madrid.',
                words: [
                  { id: 'w1', text: 'It' },
                  { id: 'w2', text: 'happened' },
                  { id: 'w3', text: 'when' },
                  { id: 'w4', text: 'I' },
                  { id: 'w5', text: 'was' },
                  { id: 'w6', text: 'living' },
                  { id: 'w7', text: 'in' },
                  { id: 'w8', text: 'Madrid' },
                  { id: 'w9', text: 'lived' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'],
                explanation: 'El pasado continuo describe la situación de fondo.',
                hint: 'Was + verbo en -ing describe la acción en desarrollo.',
              },
              {
                code: 'b1-l1-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'It happened when I was living in Madrid.',
                translationEs: 'Sucedió cuando vivía en Madrid.',
                audioText: 'It happened when I was living in Madrid.',
                explanation: 'Frase para narrar una anécdota.',
                hint: 'Enlaza when I was para dar fluidez.',
              },
            ],
          },
          {
            slug: 'b1-l2-opinions',
            title: 'A different opinion',
            description: 'Concede un punto y expresa desacuerdo con precisión.',
            estimatedMinutes: 11,
            activities: [
              {
                code: 'b1-l2-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige el conector correcto.',
                question: '___ it was raining, we went out.',
                options: [
                  { id: 'a', text: 'Although' },
                  { id: 'b', text: 'Despite' },
                  { id: 'c', text: 'However' },
                ],
                correctOptionId: 'a',
                explanation: '"Although" introduce una cláusula completa.',
              },
              {
                code: 'b1-l2-a2',
                type: ActivityType.READING,
                prompt: 'Lee y elige la intención probable.',
                question:
                  '"I see your point, but I think we should wait." What is the speaker doing?',
                options: [
                  { id: 'a', text: 'Agreeing completely.' },
                  { id: 'b', text: 'Disagreeing politely.' },
                  { id: 'c', text: 'Changing the subject.' },
                ],
                correctOptionId: 'b',
                explanation: 'Reconoce la idea del otro, pero propone otra acción.',
              },
              {
                code: 'b1-l2-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'think',
                options: [
                  { id: 'a', text: 'mensaje', image: '/art/emoji/speech_balloon_3d.png', audioText: 'message' },
                  { id: 'b', text: 'pensar', image: '/art/emoji/thinking_face_3d.png', audioText: 'think' },
                  { id: 'c', text: 'corazón', image: '/art/emoji/red_heart_3d.png', audioText: 'heart' },
                  { id: 'd', text: 'feliz', image: '/art/emoji/grinning_face_3d.png', audioText: 'happy' },
                ],
                correctOptionId: 'b',
                explanation: 'Think significa pensar.',
                hint: 'Es lo que haces antes de dar una opinión.',
              },
              {
                code: 'b1-l2-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué dijo la persona?',
                audioText: 'I see your point, but I disagree.',
                options: [
                  { id: 'a', text: 'I agree with you completely.' },
                  { id: 'b', text: 'I see your point, but I disagree.' },
                  { id: 'c', text: "I don't understand your point." },
                  { id: 'd', text: 'I think you are right.' },
                ],
                correctOptionId: 'b',
                explanation: 'Reconoce el punto del otro, pero no está de acuerdo.',
                hint: 'Después de but aparece disagree.',
              },
              {
                code: 'b1-l2-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Entiendo tu punto, pero no estoy de acuerdo.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'see' },
                  { id: 'w3', text: 'your' },
                  { id: 'w4', text: 'point' },
                  { id: 'w5', text: 'but' },
                  { id: 'w6', text: 'I' },
                  { id: 'w7', text: 'disagree' },
                  { id: 'w8', text: 'agree' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
                explanation: 'La frase es I see your point, but I disagree.',
                hint: 'But marca el contraste entre las dos ideas.',
              },
              {
                code: 'b1-l2-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'I see your point, but I disagree.',
                translationEs: 'Entiendo tu punto, pero no estoy de acuerdo.',
                audioText: 'I see your point, but I disagree.',
                explanation: 'Frase para discrepar con educación.',
                hint: 'Haz una pausa breve antes de but.',
              },
            ],
          },
          {
            slug: 'b1-l3-work',
            title: 'Work conversations',
            description: 'Pide algo con claridad y mantén un tono profesional.',
            estimatedMinutes: 11,
            activities: [
              {
                code: 'b1-l3-a1',
                type: ActivityType.VOCABULARY,
                prompt: 'Completa la petición.',
                question: 'Could you ___ me know by Friday?',
                options: [
                  { id: 'a', text: 'let' },
                  { id: 'b', text: 'allow' },
                  { id: 'c', text: 'say' },
                ],
                correctOptionId: 'a',
                explanation: 'La expresión es "let me know".',
              },
              {
                code: 'b1-l3-a2',
                type: ActivityType.GRAMMAR,
                prompt: 'Completa la frase formal.',
                question: 'I look forward to ___ from you.',
                options: [
                  { id: 'a', text: 'hear' },
                  { id: 'b', text: 'hearing' },
                  { id: 'c', text: 'heard' },
                ],
                correctOptionId: 'b',
                explanation: 'Después de "look forward to" usamos gerundio.',
              },
              {
                code: 'b1-l3-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'briefcase',
                options: [
                  { id: 'a', text: 'portátil', image: '/art/emoji/laptop_3d.png', audioText: 'laptop' },
                  { id: 'b', text: 'maletín', image: '/art/emoji/briefcase_3d.png', audioText: 'briefcase' },
                  { id: 'c', text: 'calendario', image: '/art/emoji/calendar_3d.png', audioText: 'calendar' },
                  { id: 'd', text: 'dinero', image: '/art/emoji/money_bag_3d.png', audioText: 'money' },
                ],
                correctOptionId: 'b',
                explanation: 'Briefcase significa maletín.',
                hint: 'Se lleva al trabajo con documentos.',
              },
              {
                code: 'b1-l3-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la petición.',
                question: '¿Qué petición escuchaste?',
                audioText: 'Could we move the meeting to Thursday?',
                options: [
                  { id: 'a', text: 'Could we cancel the meeting on Thursday?' },
                  { id: 'b', text: 'Could we move the meeting to Thursday?' },
                  { id: 'c', text: 'Could we start the meeting at three?' },
                  { id: 'd', text: 'Could we finish the report by Friday?' },
                ],
                correctOptionId: 'b',
                explanation: 'Could we move the meeting to Thursday pide cambiar la reunión.',
                hint: 'Fíjate en move y Thursday.',
              },
              {
                code: 'b1-l3-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la petición.',
                question: '¿Podemos mover la reunión al jueves?',
                words: [
                  { id: 'w1', text: 'Could' },
                  { id: 'w2', text: 'we' },
                  { id: 'w3', text: 'move' },
                  { id: 'w4', text: 'the' },
                  { id: 'w5', text: 'meeting' },
                  { id: 'w6', text: 'to' },
                  { id: 'w7', text: 'Thursday' },
                  { id: 'w8', text: 'Friday' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
                explanation: 'Could we + verbo es una petición educada.',
                hint: 'Empieza con Could we.',
              },
              {
                code: 'b1-l3-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la petición en voz alta.',
                question: '',
                targetPhrase: 'Could we move the meeting to Thursday?',
                translationEs: '¿Podemos mover la reunión al jueves?',
                audioText: 'Could we move the meeting to Thursday?',
                explanation: 'Petición educada para cambiar una reunión.',
                hint: 'Enlaza could we y marca Thursday.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'b2-nuance-opinion',
    title: 'Matices y opinión',
    subtitle: 'Di lo que piensas',
    description: 'Estructuras avanzadas, registro y lectura de intención para conversaciones exigentes.',
    cefrLevel: CefrLevel.B2,
    units: [
      {
        slug: 'b2-u1-take-a-position',
        title: 'Take a position',
        description: 'Argumenta, concede y elige el registro adecuado.',
        category: 'opinion',
        icon: 'Scale',
        lessons: [
          {
            slug: 'b2-l1-register',
            title: 'Finding the right register',
            description: 'Reconoce estructuras formales y colocaciones habituales.',
            estimatedMinutes: 12,
            activities: [
              {
                code: 'b2-l1-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Completa la inversión.',
                question: 'Not only ___ the deadline, but she also improved the process.',
                options: [
                  { id: 'a', text: 'she met' },
                  { id: 'b', text: 'did she meet' },
                  { id: 'c', text: 'she did meet' },
                ],
                correctOptionId: 'b',
                explanation: 'Tras "Not only" al inicio se invierte el orden.',
              },
              {
                code: 'b2-l1-a2',
                type: ActivityType.VOCABULARY,
                prompt: 'Elige la colocación natural.',
                question: 'The evidence allowed us to ___ a clear conclusion.',
                options: [
                  { id: 'a', text: 'draw' },
                  { id: 'b', text: 'take' },
                  { id: 'c', text: 'build' },
                ],
                correctOptionId: 'a',
                explanation: 'La colocación es "draw a conclusion".',
              },
              {
                code: 'b2-l1-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'speech',
                options: [
                  { id: 'a', text: 'periódico', image: '/art/emoji/newspaper_3d.png', audioText: 'newspaper' },
                  { id: 'b', text: 'mensaje', image: '/art/emoji/speech_balloon_3d.png', audioText: 'speech' },
                  { id: 'c', text: 'teléfono', image: '/art/emoji/mobile_phone_3d.png', audioText: 'phone' },
                  { id: 'd', text: 'calendario', image: '/art/emoji/calendar_3d.png', audioText: 'calendar' },
                ],
                correctOptionId: 'b',
                explanation: 'Speech significa discurso o mensaje hablado.',
                hint: 'Piensa en un bocadillo de conversación.',
              },
              {
                code: 'b2-l1-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase formal.',
                question: '¿Qué frase escuchaste?',
                audioText: 'I would appreciate it if you could send me the details.',
                options: [
                  { id: 'a', text: 'Send me the details now.' },
                  { id: 'b', text: 'I need the details today.' },
                  { id: 'c', text: 'I would appreciate it if you could send me the details.' },
                  { id: 'd', text: 'Can you send the details?' },
                ],
                correctOptionId: 'c',
                explanation: 'I would appreciate it if... es una petición formal y educada.',
                hint: 'Empieza con I would appreciate it.',
              },
              {
                code: 'b2-l1-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la petición formal.',
                question: 'Agradecería que me enviaras los detalles.',
                words: [
                  { id: 'w1', text: 'I' },
                  { id: 'w2', text: 'would' },
                  { id: 'w3', text: 'appreciate' },
                  { id: 'w4', text: 'it' },
                  { id: 'w5', text: 'if' },
                  { id: 'w6', text: 'you' },
                  { id: 'w7', text: 'could' },
                  { id: 'w8', text: 'send' },
                  { id: 'w9', text: 'me' },
                  { id: 'w10', text: 'the' },
                  { id: 'w11', text: 'details' },
                  { id: 'w12', text: 'send' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10', 'w11'],
                explanation: 'La estructura formal es I would appreciate it if you could...',
                hint: 'No olvides it después de appreciate.',
              },
              {
                code: 'b2-l1-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'I would appreciate it if you could send me the details.',
                translationEs: 'Agradecería que me enviaras los detalles.',
                audioText: 'I would appreciate it if you could send me the details.',
                explanation: 'Petición formal para correo o trabajo.',
                hint: 'Enlaza would appreciate it con suavidad.',
              },
            ],
          },
          {
            slug: 'b2-l2-debate',
            title: 'A fair argument',
            description: 'Concede un punto sin perder tu postura.',
            estimatedMinutes: 12,
            activities: [
              {
                code: 'b2-l2-a1',
                type: ActivityType.GRAMMAR,
                prompt: 'Elige la forma correcta.',
                question: '___ the criticism, the plan has real merit.',
                options: [
                  { id: 'a', text: 'Despite' },
                  { id: 'b', text: 'Despite of' },
                  { id: 'c', text: 'Although' },
                ],
                correctOptionId: 'a',
                explanation: '"Despite" va seguido de sustantivo.',
              },
              {
                code: 'b2-l2-a2',
                type: ActivityType.READING,
                prompt: 'Interpreta el tono.',
                question:
                  '"The policy promises efficiency, though its implementation has been uneven." What is the tone?',
                options: [
                  { id: 'a', text: 'Cautiously critical.' },
                  { id: 'b', text: 'Completely enthusiastic.' },
                  { id: 'c', text: 'Openly mocking.' },
                ],
                correctOptionId: 'a',
                explanation: 'Reconoce una promesa, pero señala problemas: crítica cauta.',
              },
              {
                code: 'b2-l2-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'heart',
                options: [
                  { id: 'a', text: 'feliz', image: '/art/emoji/grinning_face_3d.png', audioText: 'happy' },
                  { id: 'b', text: 'corazón', image: '/art/emoji/red_heart_3d.png', audioText: 'heart' },
                  { id: 'c', text: 'pensar', image: '/art/emoji/thinking_face_3d.png', audioText: 'think' },
                  { id: 'd', text: 'mensaje', image: '/art/emoji/speech_balloon_3d.png', audioText: 'message' },
                ],
                correctOptionId: 'b',
                explanation: 'Heart significa corazón.',
                hint: 'Es el símbolo del afecto.',
              },
              {
                code: 'b2-l2-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué dijo la persona?',
                audioText: 'While I understand your concern, the evidence suggests otherwise.',
                options: [
                  { id: 'a', text: 'I completely agree with your concern.' },
                  { id: 'b', text: 'While I understand your concern, the evidence suggests otherwise.' },
                  { id: 'c', text: 'The evidence is not important here.' },
                  { id: 'd', text: "I don't understand your concern." },
                ],
                correctOptionId: 'b',
                explanation: 'Concede el punto y luego presenta evidencia contraria.',
                hint: 'Empieza con While I understand.',
              },
              {
                code: 'b2-l2-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'Aunque entiendo tu preocupación, la evidencia sugiere lo contrario.',
                words: [
                  { id: 'w1', text: 'While' },
                  { id: 'w2', text: 'I' },
                  { id: 'w3', text: 'understand' },
                  { id: 'w4', text: 'your' },
                  { id: 'w5', text: 'concern' },
                  { id: 'w6', text: 'the' },
                  { id: 'w7', text: 'evidence' },
                  { id: 'w8', text: 'suggests' },
                  { id: 'w9', text: 'otherwise' },
                  { id: 'w10', text: 'agree' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'],
                explanation: 'While introduce una concesión y luego la idea principal.',
                hint: 'La coma separa la concesión de la idea principal.',
              },
              {
                code: 'b2-l2-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'While I understand your concern, the evidence suggests otherwise.',
                translationEs: 'Aunque entiendo tu preocupación, la evidencia sugiere lo contrario.',
                audioText: 'While I understand your concern, the evidence suggests otherwise.',
                explanation: 'Frase para debatir con matiz.',
                hint: 'Haz una pausa después de concern.',
              },
            ],
          },
          {
            slug: 'b2-l3-media',
            title: 'Reading between the lines',
            description: 'Interpreta implicaciones, modismos y la intención del autor.',
            estimatedMinutes: 12,
            activities: [
              {
                code: 'b2-l3-a1',
                type: ActivityType.VOCABULARY,
                prompt: 'Completa el modismo.',
                question: "The article's argument simply doesn't hold ___.",
                options: [
                  { id: 'a', text: 'water' },
                  { id: 'b', text: 'ground' },
                  { id: 'c', text: 'space' },
                ],
                correctOptionId: 'a',
                explanation: '"Doesn\'t hold water" significa que no resiste análisis.',
              },
              {
                code: 'b2-l3-a2',
                type: ActivityType.READING,
                prompt: 'Elige la implicación más precisa.',
                question:
                  '"The company has finally started listening to its customers." What does this imply?',
                options: [
                  { id: 'a', text: 'It did not listen much before.' },
                  { id: 'b', text: 'It has always listened carefully.' },
                  { id: 'c', text: 'It has no customers now.' },
                ],
                correctOptionId: 'a',
                explanation: '"Finally" sugiere que la actitud anterior era distinta.',
              },
              {
                code: 'b2-l3-a3',
                type: ActivityType.VOCABULARY,
                format: ActivityFormat.IMAGE_SELECT,
                prompt: 'Escucha y elige la imagen.',
                question: 'Toca la imagen que corresponde.',
                audioText: 'newspaper',
                options: [
                  { id: 'a', text: 'película', image: '/art/emoji/movie_camera_3d.png', audioText: 'movie' },
                  { id: 'b', text: 'periódico', image: '/art/emoji/newspaper_3d.png', audioText: 'newspaper' },
                  { id: 'c', text: 'cámara', image: '/art/emoji/camera_3d.png', audioText: 'camera' },
                  { id: 'd', text: 'teléfono', image: '/art/emoji/mobile_phone_3d.png', audioText: 'phone' },
                ],
                correctOptionId: 'b',
                explanation: 'Newspaper significa periódico.',
                hint: 'Es el formato clásico de las noticias.',
              },
              {
                code: 'b2-l3-a4',
                type: ActivityType.LISTENING,
                format: ActivityFormat.LISTEN_SELECT,
                prompt: 'Escucha y elige la frase.',
                question: '¿Qué implica el artículo?',
                audioText: 'The article implies that the policy may fail.',
                options: [
                  { id: 'a', text: 'The article proves that the policy will work.' },
                  { id: 'b', text: 'The article implies that the policy may fail.' },
                  { id: 'c', text: 'The article ignores the policy completely.' },
                  { id: 'd', text: 'The article supports the policy strongly.' },
                ],
                correctOptionId: 'b',
                explanation: 'Implies que la política may fail es una implicación, no una prueba.',
                hint: 'Fíjate en implies y may fail.',
              },
              {
                code: 'b2-l3-a5',
                type: ActivityType.GRAMMAR,
                format: ActivityFormat.WORD_BANK,
                prompt: 'Ordena la frase.',
                question: 'El artículo implica que la política podría fracasar.',
                words: [
                  { id: 'w1', text: 'The' },
                  { id: 'w2', text: 'article' },
                  { id: 'w3', text: 'implies' },
                  { id: 'w4', text: 'that' },
                  { id: 'w5', text: 'the' },
                  { id: 'w6', text: 'policy' },
                  { id: 'w7', text: 'may' },
                  { id: 'w8', text: 'fail' },
                  { id: 'w9', text: 'work' },
                ],
                wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8'],
                explanation: 'The article implies that the policy may fail.',
                hint: 'That introduce la idea implicada.',
              },
              {
                code: 'b2-l3-a6',
                type: ActivityType.LISTENING,
                format: ActivityFormat.PRONUNCIATION,
                prompt: 'Di la frase en voz alta.',
                question: '',
                targetPhrase: 'The article implies that the policy may fail.',
                translationEs: 'El artículo implica que la política podría fracasar.',
                audioText: 'The article implies that the policy may fail.',
                explanation: 'Frase para interpretar un texto.',
                hint: 'Pronuncia implies con acento en -plies.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: 'c1-mastery',
    title: 'Dominio y matiz',
    subtitle: 'Precisión real',
    description:
      'Registro fino, argumentación y lectura de intención para conversaciones exigentes.',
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
  {
    unitSlug: 'a1-u9-studies',
    lesson: {
      slug: 'a1-l4-my-school',
      title: 'My school',
      description: 'Habla de tu escuela y de lo que hay cerca con there is y there are.',
      estimatedMinutes: 9,
      activities: [
        {
          code: 'a1-l4-a1',
          type: ActivityType.GRAMMAR,
          prompt: 'Elige la forma correcta.',
          question: '___ a library in my school.',
          options: [
            { id: 'a', text: 'There is' },
            { id: 'b', text: 'There are' },
            { id: 'c', text: 'It have' },
          ],
          correctOptionId: 'a',
          explanation: 'Con un sustantivo singular usamos "There is".',
        },
        {
          code: 'a1-l4-a2',
          type: ActivityType.VOCABULARY,
          prompt: 'Completa la frase.',
          question: 'I ___ to school by bus.',
          options: [
            { id: 'a', text: 'go' },
            { id: 'b', text: 'goes' },
            { id: 'c', text: 'going' },
          ],
          correctOptionId: 'a',
          explanation: 'Con "I" usamos "go": I go to school.',
        },
        {
          code: 'a1-l4-a3',
          type: ActivityType.VOCABULARY,
          format: ActivityFormat.IMAGE_SELECT,
          prompt: 'Escucha y elige la imagen.',
          question: 'Toca la imagen que corresponde.',
          audioText: 'school',
          options: [
            { id: 'a', text: 'casa', image: '/art/emoji/house_3d.png', audioText: 'house' },
            { id: 'b', text: 'escuela', image: '/art/emoji/school_3d.png', audioText: 'school' },
            { id: 'c', text: 'autobús', image: '/art/emoji/bus_3d.png', audioText: 'bus' },
            { id: 'd', text: 'libros', image: '/art/emoji/books_3d.png', audioText: 'books' },
          ],
          correctOptionId: 'b',
          explanation: 'School significa escuela.',
          hint: 'Es el lugar donde estudias.',
        },
        {
          code: 'a1-l4-a4',
          type: ActivityType.LISTENING,
          format: ActivityFormat.LISTEN_SELECT,
          prompt: 'Escucha y elige la frase.',
          question: '¿Qué frase escuchaste?',
          audioText: 'There are twenty students in my class.',
          options: [
            { id: 'a', text: 'There is a library in my school.' },
            { id: 'b', text: 'There are twenty students in my class.' },
            { id: 'c', text: 'I go to school by bus.' },
            { id: 'd', text: 'My school is very small.' },
          ],
          correctOptionId: 'b',
          explanation: 'There are twenty students in my class habla de los estudiantes.',
          hint: 'Fíjate en twenty students.',
        },
        {
          code: 'a1-l4-a5',
          type: ActivityType.GRAMMAR,
          format: ActivityFormat.WORD_BANK,
          prompt: 'Ordena la frase.',
          question: 'Hay una biblioteca en mi escuela.',
          words: [
            { id: 'w1', text: 'There' },
            { id: 'w2', text: 'is' },
            { id: 'w3', text: 'a' },
            { id: 'w4', text: 'library' },
            { id: 'w5', text: 'in' },
            { id: 'w6', text: 'my' },
            { id: 'w7', text: 'school' },
            { id: 'w8', text: 'are' },
          ],
          wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'],
          explanation: 'La frase es There is a library in my school.',
          hint: 'There is va seguido de un sustantivo singular.',
        },
        {
          code: 'a1-l4-a6',
          type: ActivityType.LISTENING,
          format: ActivityFormat.PRONUNCIATION,
          prompt: 'Di la frase en voz alta.',
          question: '',
          targetPhrase: 'There is a library in my school.',
          translationEs: 'Hay una biblioteca en mi escuela.',
          audioText: 'There is a library in my school.',
          explanation: 'Frase útil para describir tu escuela.',
          hint: 'Enlaza there is como una sola unidad.',
        },
      ],
    },
  },
  {
    unitSlug: 'a2-u3-shopping',
    lesson: {
      slug: 'a2-l4-shopping',
      title: 'At the store',
      description: 'Pide precios, cantidades y resuelve una compra sencilla.',
      estimatedMinutes: 10,
      activities: [
        {
          code: 'a2-l4-a1',
          type: ActivityType.GRAMMAR,
          prompt: 'Completa la pregunta.',
          question: 'How ___ is this T-shirt?',
          options: [
            { id: 'a', text: 'much' },
            { id: 'b', text: 'many' },
            { id: 'c', text: 'cost' },
          ],
          correctOptionId: 'a',
          explanation: 'Con precios usamos "How much".',
        },
        {
          code: 'a2-l4-a2',
          type: ActivityType.VOCABULARY,
          prompt: 'Elige la expresión natural.',
          question: 'I would like to ___ this jacket.',
          options: [
            { id: 'a', text: 'try on' },
            { id: 'b', text: 'try in' },
            { id: 'c', text: 'trying' },
          ],
          correctOptionId: 'a',
          explanation: '"Try on" significa probarse ropa.',
        },
        {
          code: 'a2-l4-a3',
          type: ActivityType.VOCABULARY,
          format: ActivityFormat.IMAGE_SELECT,
          prompt: 'Escucha y elige la imagen.',
          question: 'Toca la imagen que corresponde.',
          audioText: 'money',
          options: [
            { id: 'a', text: 'dinero', image: '/art/emoji/money_bag_3d.png', audioText: 'money' },
            { id: 'b', text: 'manzana', image: '/art/emoji/red_apple_3d.png', audioText: 'apple' },
            { id: 'c', text: 'autobús', image: '/art/emoji/bus_3d.png', audioText: 'bus' },
            { id: 'd', text: 'portátil', image: '/art/emoji/laptop_3d.png', audioText: 'laptop' },
          ],
          correctOptionId: 'a',
          explanation: 'Money significa dinero.',
          hint: 'Lo necesitas para pagar en la tienda.',
        },
        {
          code: 'a2-l4-a4',
          type: ActivityType.LISTENING,
          format: ActivityFormat.LISTEN_SELECT,
          prompt: 'Escucha y elige la pregunta.',
          question: '¿Qué pregunta escuchaste?',
          audioText: 'How much does it cost?',
          options: [
            { id: 'a', text: 'How many do you need?' },
            { id: 'b', text: 'How much does it cost?' },
            { id: 'c', text: 'Where is the store?' },
            { id: 'd', text: 'When does it open?' },
          ],
          correctOptionId: 'b',
          explanation: 'How much does it cost pregunta el precio.',
          hint: 'Fíjate en how much.',
        },
        {
          code: 'a2-l4-a5',
          type: ActivityType.GRAMMAR,
          format: ActivityFormat.WORD_BANK,
          prompt: 'Ordena la pregunta.',
          question: '¿Cuánto cuesta esta chaqueta?',
          words: [
            { id: 'w1', text: 'How' },
            { id: 'w2', text: 'much' },
            { id: 'w3', text: 'does' },
            { id: 'w4', text: 'this' },
            { id: 'w5', text: 'jacket' },
            { id: 'w6', text: 'cost' },
            { id: 'w7', text: 'many' },
          ],
          wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
          explanation: 'La pregunta es How much does this jacket cost?',
          hint: 'Does va antes del sujeto en las preguntas con he/she/it.',
        },
        {
          code: 'a2-l4-a6',
          type: ActivityType.LISTENING,
          format: ActivityFormat.PRONUNCIATION,
          prompt: 'Di la pregunta en voz alta.',
          question: '',
          targetPhrase: 'How much does this jacket cost?',
          translationEs: '¿Cuánto cuesta esta chaqueta?',
          audioText: 'How much does this jacket cost?',
          explanation: 'Pregunta básica para conocer un precio.',
          hint: 'Enlaza how much y marca cost al final.',
        },
      ],
    },
  },
  {
    unitSlug: 'b1-u1-tell-your-story',
    lesson: {
      slug: 'b1-l4-advice',
      title: 'Giving advice',
      description: 'Da consejos con should, why don’t you y had better.',
      estimatedMinutes: 11,
      activities: [
        {
          code: 'b1-l4-a1',
          type: ActivityType.GRAMMAR,
          prompt: 'Elige la forma correcta.',
          question: 'You ___ see a doctor.',
          options: [
            { id: 'a', text: 'should' },
            { id: 'b', text: 'should to' },
            { id: 'c', text: 'are should' },
          ],
          correctOptionId: 'a',
          explanation: 'Should va seguido del verbo sin to: should see.',
        },
        {
          code: 'b1-l4-a2',
          type: ActivityType.READING,
          prompt: 'Lee y elige el mejor consejo.',
          question: 'A friend says: "I am exhausted." What is the best advice?',
          options: [
            { id: 'a', text: "Why don't you take a break?" },
            { id: 'b', text: 'You must work more.' },
            { id: 'c', text: 'You should ignore it.' },
          ],
          correctOptionId: 'a',
          explanation: 'Why don’t you + verbo es una forma amable de sugerir.',
        },
        {
          code: 'b1-l4-a3',
          type: ActivityType.VOCABULARY,
          format: ActivityFormat.IMAGE_SELECT,
          prompt: 'Escucha y elige la imagen.',
          question: 'Toca la imagen que corresponde.',
          audioText: 'think',
          options: [
            { id: 'a', text: 'periódico', image: '/art/emoji/newspaper_3d.png', audioText: 'newspaper' },
            { id: 'b', text: 'pensar', image: '/art/emoji/thinking_face_3d.png', audioText: 'think' },
            { id: 'c', text: 'mensaje', image: '/art/emoji/speech_balloon_3d.png', audioText: 'message' },
            { id: 'd', text: 'corazón', image: '/art/emoji/red_heart_3d.png', audioText: 'heart' },
          ],
          correctOptionId: 'b',
          explanation: 'Think significa pensar.',
          hint: 'Es lo que haces antes de dar un consejo.',
        },
        {
          code: 'b1-l4-a4',
          type: ActivityType.LISTENING,
          format: ActivityFormat.LISTEN_SELECT,
          prompt: 'Escucha y elige el consejo.',
          question: '¿Qué consejo escuchaste?',
          audioText: 'You had better get some rest.',
          options: [
            { id: 'a', text: 'You should work tonight.' },
            { id: 'b', text: 'You had better get some rest.' },
            { id: 'c', text: 'You can stay here.' },
            { id: 'd', text: 'You had better call me.' },
          ],
          correctOptionId: 'b',
          explanation: 'Had better get some rest es una recomendación fuerte.',
          hint: 'Fíjate en rest.',
        },
        {
          code: 'b1-l4-a5',
          type: ActivityType.GRAMMAR,
          format: ActivityFormat.WORD_BANK,
          prompt: 'Ordena la frase.',
          question: 'Deberías descansar esta noche.',
          words: [
            { id: 'w1', text: 'You' },
            { id: 'w2', text: 'should' },
            { id: 'w3', text: 'get' },
            { id: 'w4', text: 'some' },
            { id: 'w5', text: 'rest' },
            { id: 'w6', text: 'tonight' },
            { id: 'w7', text: 'resting' },
          ],
          wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'],
          explanation: 'La frase es You should get some rest tonight.',
          hint: 'Should va seguido del verbo base.',
        },
        {
          code: 'b1-l4-a6',
          type: ActivityType.LISTENING,
          format: ActivityFormat.PRONUNCIATION,
          prompt: 'Di el consejo en voz alta.',
          question: '',
          targetPhrase: 'You had better get some rest.',
          translationEs: 'Será mejor que descanses.',
          audioText: 'You had better get some rest.',
          explanation: 'Consejo directo para cuidar la salud.',
          hint: 'Enlaza had better como una sola expresión.',
        },
      ],
    },
  },
  {
    unitSlug: 'b2-u1-take-a-position',
    lesson: {
      slug: 'b2-l4-negotiation',
      title: 'Negotiating a deal',
      description: 'Propón condiciones, suaviza el tono y cierra un acuerdo.',
      estimatedMinutes: 12,
      activities: [
        {
          code: 'b2-l4-a1',
          type: ActivityType.GRAMMAR,
          prompt: 'Completa la condicional.',
          question: 'If we ___ the price, we would close the deal.',
          options: [
            { id: 'a', text: 'lowered' },
            { id: 'b', text: 'lower' },
            { id: 'c', text: 'will lower' },
          ],
          correctOptionId: 'a',
          explanation: 'El segundo condicional usa pasado en la condición.',
        },
        {
          code: 'b2-l4-a2',
          type: ActivityType.VOCABULARY,
          prompt: 'Elige la colocación natural.',
          question: 'We are willing to ___ a compromise.',
          options: [
            { id: 'a', text: 'reach' },
            { id: 'b', text: 'arrive' },
            { id: 'c', text: 'get' },
          ],
          correctOptionId: 'a',
          explanation: 'La colocación es "reach a compromise".',
        },
        {
          code: 'b2-l4-a3',
          type: ActivityType.VOCABULARY,
          format: ActivityFormat.IMAGE_SELECT,
          prompt: 'Escucha y elige la imagen.',
          question: 'Toca la imagen que corresponde.',
          audioText: 'briefcase',
          options: [
            { id: 'a', text: 'maletín', image: '/art/emoji/briefcase_3d.png', audioText: 'briefcase' },
            { id: 'b', text: 'portátil', image: '/art/emoji/laptop_3d.png', audioText: 'laptop' },
            { id: 'c', text: 'calendario', image: '/art/emoji/calendar_3d.png', audioText: 'calendar' },
            { id: 'd', text: 'dinero', image: '/art/emoji/money_bag_3d.png', audioText: 'money' },
          ],
          correctOptionId: 'a',
          explanation: 'Briefcase significa maletín.',
          hint: 'Se usa para llevar documentos a una reunión.',
        },
        {
          code: 'b2-l4-a4',
          type: ActivityType.LISTENING,
          format: ActivityFormat.LISTEN_SELECT,
          prompt: 'Escucha y elige la propuesta.',
          question: '¿Qué propuesta escuchaste?',
          audioText: 'We could offer a discount if you increase the order.',
          options: [
            { id: 'a', text: 'We could cancel the order if you pay now.' },
            { id: 'b', text: 'We could offer a discount if you increase the order.' },
            { id: 'c', text: 'We could increase the price next week.' },
            { id: 'd', text: 'We could offer a discount on a smaller order.' },
          ],
          correctOptionId: 'b',
          explanation: 'La propuesta cambia descuento por un pedido mayor.',
          hint: 'Fíjate en discount y increase.',
        },
        {
          code: 'b2-l4-a5',
          type: ActivityType.GRAMMAR,
          format: ActivityFormat.WORD_BANK,
          prompt: 'Ordena la propuesta.',
          question: 'Podríamos ofrecer un descuento si aumentas el pedido.',
          words: [
            { id: 'w1', text: 'We' },
            { id: 'w2', text: 'could' },
            { id: 'w3', text: 'offer' },
            { id: 'w4', text: 'a' },
            { id: 'w5', text: 'discount' },
            { id: 'w6', text: 'if' },
            { id: 'w7', text: 'you' },
            { id: 'w8', text: 'increase' },
            { id: 'w9', text: 'the' },
            { id: 'w10', text: 'order' },
            { id: 'w11', text: 'order' },
          ],
          wordOrder: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9', 'w10'],
          explanation: 'Could + verbo suaviza la propuesta en una negociación.',
          hint: 'If introduce la condición.',
        },
        {
          code: 'b2-l4-a6',
          type: ActivityType.LISTENING,
          format: ActivityFormat.PRONUNCIATION,
          prompt: 'Di la propuesta en voz alta.',
          question: '',
          targetPhrase: 'We could offer a discount if you increase the order.',
          translationEs: 'Podríamos ofrecer un descuento si aumentas el pedido.',
          audioText: 'We could offer a discount if you increase the order.',
          explanation: 'Propuesta habitual en una negociación.',
          hint: 'Haz una pausa breve antes de if.',
        },
      ],
    },
  },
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
    prompt: 'Elige la opción correcta.',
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
    explanation: 'Respondemos al estado de ánimo de forma breve y natural.',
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
    explanation: 'La información aparece directamente en la frase.',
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
    prompt: 'Elige la colocación correcta.',
    question: 'We need to ___ a decision.',
    options: [
      { id: 'a', text: 'make' },
      { id: 'b', text: 'do' },
      { id: 'c', text: 'take' },
    ],
    correctOptionId: 'a',
    explanation: 'En inglés se dice "make a decision".',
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
    explanation: 'El segundo condicional usa pasado en la condición.',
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
    explanation: '"Remained attentive" indica que el servicio siguió siendo bueno.',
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
    explanation: 'La inversión es obligatoria después de "Not only" al inicio.',
  },
  {
    code: 'pv-b2-02',
    skill: 'vocabulary',
    cefrLevel: CefrLevel.B2,
    difficulty: 4.1,
    prompt: 'Elige la combinación natural.',
    question: 'The proposal was met with ___ skepticism.',
    options: [
      { id: 'a', text: 'widespread' },
      { id: 'b', text: 'broad' },
      { id: 'c', text: 'large' },
    ],
    correctOptionId: 'a',
    explanation: '"Widespread skepticism" es una colocación habitual.',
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
    explanation: 'Reconoce la promesa, pero cuestiona la implementación y el impacto.',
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
    explanation: 'Le faltan $3, así que no puede comprarlo.',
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
    prompt: 'Elige la colocación natural.',
    question: 'We need to ___ a solution before Friday.',
    options: [
      { id: 'a', text: 'come up with' },
      { id: 'b', text: 'come up' },
      { id: 'c', text: 'get up with' },
    ],
    correctOptionId: 'a',
    explanation: '"Come up with a solution" significa proponer una solución.',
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
    prompt: 'Elige la combinación natural.',
    question: 'The report was ___ criticized for its lack of evidence.',
    options: [
      { id: 'a', text: 'heavily' },
      { id: 'b', text: 'strongly' },
      { id: 'c', text: 'hardly' },
    ],
    correctOptionId: 'a',
    explanation: '"Heavily criticized" es una colocación habitual.',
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
    explanation: '"No sooner ... than" es la correlación correcta; hardly y scarcely van con when.',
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
    prompt: 'Lee y elige la implicación correcta.',
    question:
      'The report is ostensibly neutral, yet it relies almost entirely on one lobby group. What does the writer imply?',
    options: [
      { id: 'a', text: 'The report may not be truly impartial.' },
      { id: 'b', text: 'The report is too short.' },
      { id: 'c', text: 'The lobby group wrote the report.' },
    ],
    correctOptionId: 'a',
    explanation: '"Ostensibly" señala que la neutralidad es aparente, no real.',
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
    prompt: 'Elige la expresión natural.',
    question: 'After the scandal, the minister was forced to ___ his earlier remarks.',
    options: [
      { id: 'a', text: 'walk back' },
      { id: 'b', text: 'walk out' },
      { id: 'c', text: 'walk off' },
    ],
    correctOptionId: 'a',
    explanation: '"Walk back" significa retractarse o matizar una declaración.',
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
    explanation: '"To say the least" y "generous" marcan ironía y crítica.',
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

        for (const [activityIndex, activity] of lesson.activities.entries()) {
          const format = activity.format ?? ActivityFormat.MULTIPLE_CHOICE;
          const base = {
            prompt: activity.prompt,
            ...(activity.hint ? { hint: activity.hint } : {}),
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

const sceneLines = [
  {
    speaker: 'Narrator',
    text: 'Tip Top Trading is one of London’s fastest-growing companies. How are you feeling, Anna?',
    translationEs: 'Tip Top Trading es una de las empresas de más rápido crecimiento de Londres. ¿Cómo te sientes, Anna?',
    startMs: 0,
    endMs: 3000,
  },
  {
    speaker: 'Anna',
    text: 'Oh, a little nervous, but I really want this job.',
    translationEs: 'Oh, un poco nerviosa, pero realmente quiero este trabajo.',
    startMs: 3000,
    endMs: 7000,
  },
  {
    speaker: 'Colleague',
    text: "Well, don't worry, Anna. As long as you say the right things, you'll be fine.",
    translationEs: 'Bueno, no te preocupes, Anna. Si dices las cosas correctas, todo irá bien.',
    startMs: 7000,
    endMs: 12000,
  },
  {
    speaker: 'Anna',
    text: 'The right things? Like what?',
    translationEs: '¿Las cosas correctas? ¿Como qué?',
    startMs: 12000,
    endMs: 15000,
  },
  {
    speaker: 'Colleague',
    text: 'You need to sell yourself: be confident, not arrogant, and give examples.',
    translationEs: 'Tienes que venderte: sé segura, no arrogante, y da ejemplos.',
    startMs: 15000,
    endMs: 20000,
  },
  {
    speaker: 'Colleague',
    text: 'Like: “A good example that comes to mind…”, “I’m particularly proud of…”, “Timekeeping is important to me.”',
    translationEs: 'Por ejemplo: “Un buen ejemplo que me viene a la mente…”, “Estoy especialmente orgullosa de…”, “Para mí es importante ser puntual”.',
    startMs: 20000,
    endMs: 28000,
  },
  {
    speaker: 'Anna',
    text: 'Oh, right, thanks. Perhaps you can come with me?',
    translationEs: 'Ah, vale, gracias. ¿Quizá puedas venir conmigo?',
    startMs: 28000,
    endMs: 31000,
  },
  {
    speaker: 'Colleague',
    text: 'Sorry, Anna, you are on your own now, but we will be listening in. Good luck!',
    translationEs: 'Lo siento, Anna, ahora estás sola, pero estaremos escuchando. ¡Buena suerte!',
    startMs: 31000,
    endMs: 39000,
  },
  {
    speaker: 'Paul',
    text: 'Come in. Hello, I’m Paul, the manager of Tip Top Trading. And you must be…?',
    translationEs: 'Pasa. Hola, soy Paul, el gerente de Tip Top Trading. Y tú debes de ser…?',
    startMs: 44000,
    endMs: 50000,
  },
  {
    speaker: 'Anna',
    text: 'It’s Anna.',
    translationEs: 'Soy Anna.',
    startMs: 50000,
    endMs: 53000,
  },
  {
    speaker: 'Paul',
    text: 'Yes, very good. Thanks for coming. Now, somewhere in this pile, I’ve got your CV.',
    translationEs: 'Sí, muy bien. Gracias por venir. Ahora, en algún lugar de esta pila tengo tu currículum.',
    startMs: 53000,
    endMs: 59000,
  },
  {
    speaker: 'Anna',
    text: 'Err, is that it there?',
    translationEs: 'Eh, ¿está ahí?',
    startMs: 59000,
    endMs: 62000,
  },
  {
    speaker: 'Paul',
    text: 'Oh, yes. Thanks, Hannah. Your qualifications look impressive, but what sales experience can you bring to our company?',
    translationEs: 'Ah, sí. Gracias, Hannah. Tus cualificaciones parecen impresionantes, pero ¿qué experiencia en ventas puedes aportar a nuestra empresa?',
    startMs: 62000,
    endMs: 69000,
  },
  {
    speaker: 'Anna',
    text: 'I worked in a shop once.',
    translationEs: 'Trabajé una vez en una tienda.',
    startMs: 69000,
    endMs: 72000,
  },
  {
    speaker: 'Coach',
    text: 'Ohh, Anna! Sell yourself. Give a good example!',
    translationEs: '¡Ay, Anna! Véndete. ¡Da un buen ejemplo!',
    startMs: 72000,
    endMs: 78000,
  },
  {
    speaker: 'Anna',
    text: 'A good example that comes to mind is when I was involved with a campaign to promote and sell a new range of clothes.',
    translationEs: 'Un buen ejemplo que me viene a la mente es cuando participé en una campaña para promocionar y vender una nueva línea de ropa.',
    startMs: 78000,
    endMs: 90000,
  },
];

const sceneTermSeeds = [
  {
    term: 'nervous',
    translationEs: 'nervioso/a',
    ipa: '/ˈnɜːrvəs/',
    noteEs: 'Útil para describir cómo te sientes antes de una entrevista.',
    linePosition: 1,
  },
  {
    term: 'sell yourself',
    translationEs: 'venderte, destacar tus fortalezas',
    ipa: '/sel jɔːrˈself/',
    noteEs: 'Expresión clave en entrevistas: hablar de tu valor sin sonar arrogante.',
    linePosition: 4,
  },
  {
    term: 'particularly proud of',
    translationEs: 'especialmente orgulloso/a de',
    ipa: '/pərˈtɪkjələrli praʊd əv/',
    noteEs: 'Sirve para introducir un logro concreto.',
    linePosition: 5,
  },
  {
    term: 'timekeeping',
    translationEs: 'puntualidad',
    ipa: '/ˈtaɪmkiːpɪŋ/',
    noteEs: 'En el Reino Unido se valora mencionar la puntualidad como fortaleza.',
    linePosition: 5,
  },
  {
    term: 'qualifications',
    translationEs: 'cualificaciones, formación',
    ipa: '/ˌkwɑːlɪfɪˈkeɪʃənz/',
    noteEs: 'Se refiere a títulos y estudios, no a experiencia práctica.',
    linePosition: 12,
  },
  {
    term: 'sales experience',
    translationEs: 'experiencia en ventas',
    ipa: '/seɪlz ɪkˈspɪriəns/',
    noteEs: 'La pregunta central de la entrevista.',
    linePosition: 12,
  },
];

async function seedScene() {
  const scene = await prisma.seriesScene.upsert({
    where: { slug: 'english-at-work-the-interview' },
    update: {
      title: 'The Interview',
      seriesTitle: 'BBC Learning English · English at Work',
      youtubeVideoId: 'KN2jyw6D1ak',
      startSeconds: 20,
      endSeconds: 110,
      cefrMin: CefrLevel.A2,
      cefrMax: CefrLevel.B1,
      locale: 'en-US',
      contextEs:
        'Anna quiere entrar en Tip Top Trading. Mientras espera su entrevista, recibe consejos sobre cómo vender su experiencia. Cuando entra, Paul le hace una pregunta que la obliga a demostrar lo que vale.',
      agentName: 'Maya',
      agentRole: 'Coach de conversación y entrevistas',
      openingLine:
        "Hey, that interview got tense, right? Anna had experience, but she wasn't selling herself. If you were in that room, how would you answer Paul's question about sales experience?",
      learningGoals: [
        'Responder preguntas de entrevista con ejemplos concretos',
        'Usar expresiones para presentar experiencia y fortalezas',
        'Ajustar el tono para sonar seguro sin parecer arrogante',
      ] satisfies Prisma.InputJsonValue,
      rightsStatus: 'APPROVED',
      rightsNotes:
        'Fuente oficial de BBC Learning English en YouTube. Embedding verificado mediante oEmbed; revisar condiciones antes de un lanzamiento comercial.',
      embedValidatedAt: new Date(),
      isPublished: true,
    },
    create: {
      slug: 'english-at-work-the-interview',
      title: 'The Interview',
      seriesTitle: 'BBC Learning English · English at Work',
      youtubeVideoId: 'KN2jyw6D1ak',
      startSeconds: 20,
      endSeconds: 110,
      cefrMin: CefrLevel.A2,
      cefrMax: CefrLevel.B1,
      locale: 'en-US',
      contextEs:
        'Anna quiere entrar en Tip Top Trading. Mientras espera su entrevista, recibe consejos sobre cómo vender su experiencia. Cuando entra, Paul le hace una pregunta que la obliga a demostrar lo que vale.',
      agentName: 'Maya',
      agentRole: 'Coach de conversación y entrevistas',
      openingLine:
        "Hey, that interview got tense, right? Anna had experience, but she wasn't selling herself. If you were in that room, how would you answer Paul's question about sales experience?",
      learningGoals: [
        'Responder preguntas de entrevista con ejemplos concretos',
        'Usar expresiones para presentar experiencia y fortalezas',
        'Ajustar el tono para sonar seguro sin parecer arrogante',
      ] satisfies Prisma.InputJsonValue,
      rightsStatus: 'APPROVED',
      rightsNotes:
        'Fuente oficial de BBC Learning English en YouTube. Embedding verificado mediante oEmbed; revisar condiciones antes de un lanzamiento comercial.',
      embedValidatedAt: new Date(),
      isPublished: true,
    },
  });

  const lineIdByPosition = new Map<number, string>();

  for (const [index, line] of sceneLines.entries()) {
    const position = index + 1;
    const savedLine = await prisma.sceneLine.upsert({
      where: { sceneId_position: { sceneId: scene.id, position } },
      update: {
        speaker: line.speaker,
        text: line.text,
        translationEs: line.translationEs,
        startMs: line.startMs,
        endMs: line.endMs,
      },
      create: {
        sceneId: scene.id,
        speaker: line.speaker,
        text: line.text,
        translationEs: line.translationEs,
        startMs: line.startMs,
        endMs: line.endMs,
        position,
      },
    });
    lineIdByPosition.set(position, savedLine.id);
  }

  for (const [index, term] of sceneTermSeeds.entries()) {
    await prisma.sceneTerm.upsert({
      where: { sceneId_term: { sceneId: scene.id, term: term.term } },
      update: {
        translationEs: term.translationEs,
        ipa: term.ipa,
        noteEs: term.noteEs,
        lineId: lineIdByPosition.get(term.linePosition) ?? null,
        position: index + 1,
      },
      create: {
        sceneId: scene.id,
        lineId: lineIdByPosition.get(term.linePosition) ?? null,
        term: term.term,
        translationEs: term.translationEs,
        ipa: term.ipa,
        noteEs: term.noteEs,
        position: index + 1,
      },
    });
  }
}

interface SceneLineSeed {
  speaker: string;
  text: string;
  translationEs: string;
  startMs: number;
  endMs: number;
}

interface SceneTermSeed {
  term: string;
  translationEs: string;
  ipa?: string;
  noteEs?: string;
  linePosition: number;
}

interface SceneSeed {
  slug: string;
  title: string;
  seriesTitle: string;
  youtubeVideoId: string;
  startSeconds: number;
  endSeconds: number;
  cefrMin: CefrLevel;
  cefrMax: CefrLevel;
  locale: string;
  contextEs: string;
  agentName: string;
  agentRole: string;
  openingLine: string;
  learningGoals: string[];
  rightsStatus: SceneRightsStatus;
  rightsNotes: string;
  lines: SceneLineSeed[];
  terms: SceneTermSeed[];
}

const extraSceneSeeds: SceneSeed[] = [
  {
    slug: 'disney-encanto-antonios-gift',
    title: "Antonio's Gift",
    seriesTitle: 'Disney · Encanto',
    youtubeVideoId: 'Ndoh-PDuXTQ',
    startSeconds: 0,
    endSeconds: 60,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    locale: 'en-US',
    contextEs:
      'Es la noche de la ceremonia del don de Antonio. Mirabel lo acompaña y, por primera vez, el pequeño descubre que puede hablar con los animales.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación para principiantes',
    openingLine:
      'Hey! That was such a sweet moment. Antonio was nervous, and then he heard the animals! Do you remember a time you felt nervous and then something good happened? Try to tell me in simple English.',
    learningGoals: [
      'Describir emociones básicas como nervous, scared y brave',
      'Usar frases cortas en presente y pasado simple',
      'Hablar de la familia y los animales con vocabulario cotidiano',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial Disney Kids en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Mirabel',
        text: 'Are you ready, Antonio? It is almost time.',
        translationEs: '¿Estás listo, Antonio? Ya casi es la hora.',
        startMs: 0,
        endMs: 5000,
      },
      {
        speaker: 'Antonio',
        text: 'I am scared. What if I do not get a gift?',
        translationEs: 'Tengo miedo. ¿Y si no recibo un don?',
        startMs: 5000,
        endMs: 11000,
      },
      {
        speaker: 'Mirabel',
        text: 'You will. Just be brave and open your door.',
        translationEs: 'Lo vas a recibir. Solo sé valiente y abre tu puerta.',
        startMs: 11000,
        endMs: 17000,
      },
      {
        speaker: 'Abuela',
        text: 'Antonio, this is your night. Touch the candle.',
        translationEs: 'Antonio, esta noche es tuya. Toca la vela.',
        startMs: 17000,
        endMs: 24000,
      },
      {
        speaker: 'Antonio',
        text: 'Wait... I can hear something!',
        translationEs: 'Espera... ¡puedo oír algo!',
        startMs: 24000,
        endMs: 30000,
      },
      {
        speaker: 'Mirabel',
        text: 'What do you hear?',
        translationEs: '¿Qué oyes?',
        startMs: 30000,
        endMs: 33000,
      },
      {
        speaker: 'Antonio',
        text: 'The animals! They are talking to me!',
        translationEs: '¡Los animales! ¡Me están hablando!',
        startMs: 33000,
        endMs: 39000,
      },
      {
        speaker: 'Narrator',
        text: 'Antonio has his gift: he can talk to animals.',
        translationEs: 'El don de Antonio ya está aquí: puede hablar con los animales.',
        startMs: 39000,
        endMs: 46000,
      },
      {
        speaker: 'Mirabel',
        text: 'That is the best gift ever!',
        translationEs: '¡Es el mejor don de todos!',
        startMs: 46000,
        endMs: 52000,
      },
    ],
    terms: [
      {
        term: 'scared',
        translationEs: 'asustado, con miedo',
        ipa: '/skeərd/',
        noteEs: 'Adjetivo para decir que tienes miedo.',
        linePosition: 2,
      },
      {
        term: 'brave',
        translationEs: 'valiente',
        ipa: '/breɪv/',
        noteEs: 'Se usa mucho con niños y en películas.',
        linePosition: 3,
      },
      {
        term: 'candle',
        translationEs: 'vela',
        ipa: '/ˈkændəl/',
        noteEs: 'La vela mágica de la familia Madrigal.',
        linePosition: 4,
      },
      {
        term: 'hear',
        translationEs: 'oír',
        ipa: '/hɪr/',
        noteEs: 'Verbo irregular: hear → heard.',
        linePosition: 5,
      },
      {
        term: 'animals',
        translationEs: 'animales',
        ipa: '/ˈænɪməlz/',
        noteEs: 'Plural de animal; aparece al hablar de la naturaleza.',
        linePosition: 7,
      },
      {
        term: 'gift',
        translationEs: 'don, regalo',
        ipa: '/ɡɪft/',
        noteEs: 'Aquí significa “don”, no un regalo material.',
        linePosition: 8,
      },
    ],
  },
  {
    slug: 'friends-the-first-date',
    title: 'The First Date',
    seriesTitle: 'Friends · Warner Bros. TV',
    youtubeVideoId: 'Lhpu3GdlV3w',
    startSeconds: 0,
    endSeconds: 60,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    locale: 'en-US',
    contextEs:
      'El grupo intenta que una primera cita salga bien, pero los amigos aparecen justo cuando la pareja quiere estar sola. Humor, nervios y frases típicas para romper el hielo.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y small talk',
    openingLine:
      'So, first dates, huh? Fun, but a little awkward. Their friends keep showing up at the worst time. How would you break the ice on a first date in English?',
    learningGoals: [
      'Romper el hielo en una primera cita',
      'Usar expresiones informales para quedar y hacer planes',
      'Reaccionar con humor y sonar natural en una conversación',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial Friends en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Ross',
        text: 'So, this is our first real date. Just us, no coffee shop.',
        translationEs: 'Así que esta es nuestra primera cita de verdad. Solo nosotros, sin cafetería.',
        startMs: 0,
        endMs: 6000,
      },
      {
        speaker: 'Rachel',
        text: 'I know. It is a little weird, right?',
        translationEs: 'Lo sé. Es un poco raro, ¿no?',
        startMs: 6000,
        endMs: 11000,
      },
      {
        speaker: 'Ross',
        text: 'Weird good or weird bad?',
        translationEs: '¿Raro bueno o raro malo?',
        startMs: 11000,
        endMs: 14000,
      },
      {
        speaker: 'Rachel',
        text: 'Let us find out. So, what is the plan for tonight?',
        translationEs: 'Vamos a descubrirlo. Entonces, ¿qué plan hay para esta noche?',
        startMs: 14000,
        endMs: 20000,
      },
      {
        speaker: 'Chandler',
        text: 'Hey, you two! We were just in the neighborhood.',
        translationEs: '¡Hola, vosotros dos! Pasábamos por el barrio.',
        startMs: 20000,
        endMs: 26000,
      },
      {
        speaker: 'Ross',
        text: 'Of course you were.',
        translationEs: 'Claro que sí.',
        startMs: 26000,
        endMs: 29000,
      },
      {
        speaker: 'Rachel',
        text: 'Do you want to join us?',
        translationEs: '¿Quieres acompañarnos?',
        startMs: 29000,
        endMs: 32000,
      },
      {
        speaker: 'Chandler',
        text: 'No, no, I can see it is a date. I will leave you alone.',
        translationEs: 'No, no, veo que es una cita. Os dejo solos.',
        startMs: 32000,
        endMs: 39000,
      },
      {
        speaker: 'Ross',
        text: 'Thank you.',
        translationEs: 'Gracias.',
        startMs: 39000,
        endMs: 41000,
      },
      {
        speaker: 'Chandler',
        text: 'But first, one quick question: is that your car outside?',
        translationEs: 'Pero primero una pregunta rápida: ¿ese coche de ahí es tuyo?',
        startMs: 41000,
        endMs: 48000,
      },
      {
        speaker: 'Rachel',
        text: 'Chandler!',
        translationEs: '¡Chandler!',
        startMs: 48000,
        endMs: 50000,
      },
      {
        speaker: 'Narrator',
        text: 'A first date with friends around is never really private.',
        translationEs: 'Una primera cita con amigos cerca nunca es realmente privada.',
        startMs: 50000,
        endMs: 57000,
      },
    ],
    terms: [
      {
        term: 'first date',
        translationEs: 'primera cita',
        ipa: '/fɜːrst deɪt/',
        noteEs: 'La primera cita de una pareja.',
        linePosition: 1,
      },
      {
        term: 'weird',
        translationEs: 'raro, extraño',
        ipa: '/wɪrd/',
        noteEs: 'Muy frecuente en conversación informal.',
        linePosition: 2,
      },
      {
        term: 'plan',
        translationEs: 'plan',
        ipa: '/plæn/',
        noteEs: 'Puede ser un plan o una intención.',
        linePosition: 4,
      },
      {
        term: 'neighborhood',
        translationEs: 'barrio, zona',
        ipa: '/ˈneɪbərhʊd/',
        noteEs: 'El barrio o la zona donde vives.',
        linePosition: 5,
      },
      {
        term: 'join',
        translationEs: 'unirse, acompañar',
        ipa: '/dʒɔɪn/',
        noteEs: 'Unirse a alguien o acompañar a un grupo.',
        linePosition: 7,
      },
      {
        term: 'leave alone',
        translationEs: 'dejar en paz',
        ipa: '/liːv əˈloʊn/',
        noteEs: 'Dejar a alguien tranquilo o en paz.',
        linePosition: 8,
      },
    ],
  },
  {
    slug: 'the-big-bang-theory-fun-with-flags',
    title: 'Fun with Flags',
    seriesTitle: 'The Big Bang Theory · Warner Bros. TV',
    youtubeVideoId: 'dJxP85txY9I',
    startSeconds: 1842,
    endSeconds: 1927,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    locale: 'en-US',
    contextEs:
      'Sheldon graba un episodio de su serie “Fun with Flags” y convierte un tema sencillo en una lección muy técnica. Amy intenta seguirle el ritmo mientras el humor nace de los detalles.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y presentaciones',
    openingLine:
      'Okay, that was classic Sheldon: a whole show about flags. He loves details and he cannot help explaining everything. What is something you could talk about for ten minutes in English?',
    learningGoals: [
      'Presentar un tema con estructura clara',
      'Usar conectores y vocabulario para explicar detalles',
      'Reconocer el humor basado en el contraste y la exageración',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial The Big Bang Theory en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Sheldon',
        text: 'Hello, and welcome to Fun with Flags. I am Dr. Sheldon Cooper.',
        translationEs: 'Hola y bienvenidos a Diversión con Banderas. Soy el doctor Sheldon Cooper.',
        startMs: 0,
        endMs: 6000,
      },
      {
        speaker: 'Amy',
        text: 'Sheldon, we have been recording for three hours.',
        translationEs: 'Sheldon, llevamos tres horas grabando.',
        startMs: 6000,
        endMs: 11000,
      },
      {
        speaker: 'Sheldon',
        text: 'Amy, this is important. Today we are discussing the flag of Nepal.',
        translationEs: 'Amy, esto es importante. Hoy hablamos de la bandera de Nepal.',
        startMs: 11000,
        endMs: 18000,
      },
      {
        speaker: 'Amy',
        text: 'And why is Nepal so important?',
        translationEs: '¿Y por qué es tan importante Nepal?',
        startMs: 18000,
        endMs: 22000,
      },
      {
        speaker: 'Sheldon',
        text: 'Because it is the only national flag that is not a quadrilateral.',
        translationEs: 'Porque es la única bandera nacional que no es un cuadrilátero.',
        startMs: 22000,
        endMs: 29000,
      },
      {
        speaker: 'Amy',
        text: 'So it is a triangle.',
        translationEs: 'Entonces es un triángulo.',
        startMs: 29000,
        endMs: 32000,
      },
      {
        speaker: 'Sheldon',
        text: 'It is two triangles, actually. Please, Amy, precision.',
        translationEs: 'En realidad son dos triángulos. Por favor, Amy, precisión.',
        startMs: 32000,
        endMs: 39000,
      },
      {
        speaker: 'Amy',
        text: 'Of course. Sorry.',
        translationEs: 'Claro. Perdón.',
        startMs: 39000,
        endMs: 42000,
      },
      {
        speaker: 'Sheldon',
        text: 'The flag also has a sun and a moon. That is very poetic.',
        translationEs: 'La bandera también tiene un sol y una luna. Eso es muy poético.',
        startMs: 42000,
        endMs: 50000,
      },
      {
        speaker: 'Amy',
        text: 'I have to admit, that is kind of beautiful.',
        translationEs: 'Tengo que admitir que es bastante bonita.',
        startMs: 50000,
        endMs: 56000,
      },
      {
        speaker: 'Sheldon',
        text: 'Kind of? It is mathematically beautiful.',
        translationEs: '¿Bastante? Es matemáticamente bonita.',
        startMs: 56000,
        endMs: 62000,
      },
      {
        speaker: 'Amy',
        text: 'Can we take a break? I am hungry.',
        translationEs: '¿Podemos hacer una pausa? Tengo hambre.',
        startMs: 62000,
        endMs: 66000,
      },
      {
        speaker: 'Sheldon',
        text: 'We can break for lunch. But we are coming back to the sun.',
        translationEs: 'Podemos parar para comer. Pero volvemos al sol.',
        startMs: 66000,
        endMs: 74000,
      },
      {
        speaker: 'Narrator',
        text: 'For Sheldon, even a small topic becomes a serious lesson.',
        translationEs: 'Para Sheldon, incluso un tema pequeño se convierte en una lección seria.',
        startMs: 74000,
        endMs: 82000,
      },
    ],
    terms: [
      {
        term: 'flags',
        translationEs: 'banderas',
        ipa: '/flæɡz/',
        noteEs: 'Plural de flag (bandera).',
        linePosition: 1,
      },
      {
        term: 'recording',
        translationEs: 'grabando',
        ipa: '/rɪˈkɔːrdɪŋ/',
        noteEs: 'Grabar un vídeo o audio: record → recording.',
        linePosition: 2,
      },
      {
        term: 'quadrilateral',
        translationEs: 'cuadrilátero',
        ipa: '/ˌkwɑːdrɪˈlætərəl/',
        noteEs: 'Figura de cuatro lados; vocabulario técnico.',
        linePosition: 5,
      },
      {
        term: 'precision',
        translationEs: 'precisión',
        ipa: '/prɪˈsɪʒən/',
        noteEs: 'Exactitud al hablar o medir.',
        linePosition: 7,
      },
      {
        term: 'poetic',
        translationEs: 'poético',
        ipa: '/poʊˈɛtɪk/',
        noteEs: 'Algo con belleza o emoción.',
        linePosition: 9,
      },
      {
        term: 'break',
        translationEs: 'pausa',
        ipa: '/breɪk/',
        noteEs: 'Una pausa; también “romper” en otro contexto.',
        linePosition: 12,
      },
    ],
  },
  {
    slug: 'two-and-a-half-men-a-broken-engagement',
    title: 'A Broken Engagement',
    seriesTitle: 'Two and a Half Men · Warner Bros. TV',
    youtubeVideoId: 'DLNj6U89fio',
    startSeconds: 0,
    endSeconds: 52,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    locale: 'en-US',
    contextEs:
      'Alan recibe una noticia que cambia su vida y necesita ayuda. Una conversación familiar tensa que mezcla emociones, dinero y decisiones difíciles.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y situaciones cotidianas',
    openingLine:
      'Wow, that got serious fast. One minute they are a family, and the next Alan needs a place to stay. How would you ask a friend for help in English?',
    learningGoals: [
      'Hablar de problemas personales con empatía',
      'Usar expresiones para pedir ayuda y ofrecerla',
      'Contrastar presente y pasado en una conversación cotidiana',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial Two and a Half Men en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Alan',
        text: 'Judith, we need to talk. Something is wrong, is it not?',
        translationEs: 'Judith, tenemos que hablar. Algo va mal, ¿verdad?',
        startMs: 0,
        endMs: 6000,
      },
      {
        speaker: 'Judith',
        text: 'Alan, I want a divorce.',
        translationEs: 'Alan, quiero el divorcio.',
        startMs: 6000,
        endMs: 9000,
      },
      {
        speaker: 'Alan',
        text: 'A divorce? But we have a son. We have a life.',
        translationEs: '¿El divorcio? Pero tenemos un hijo. Tenemos una vida.',
        startMs: 9000,
        endMs: 15000,
      },
      {
        speaker: 'Judith',
        text: 'I am sorry. I have thought about it for a long time.',
        translationEs: 'Lo siento. Lo he pensado durante mucho tiempo.',
        startMs: 15000,
        endMs: 21000,
      },
      {
        speaker: 'Alan',
        text: 'Where am I going to live? I cannot afford my own place.',
        translationEs: '¿Dónde voy a vivir? No puedo pagar un lugar propio.',
        startMs: 21000,
        endMs: 28000,
      },
      {
        speaker: 'Judith',
        text: 'You could stay with your brother.',
        translationEs: 'Podrías quedarte con tu hermano.',
        startMs: 28000,
        endMs: 32000,
      },
      {
        speaker: 'Alan',
        text: 'Charlie? He is going to love this.',
        translationEs: '¿Con Charlie? Le va a encantar esto.',
        startMs: 32000,
        endMs: 36000,
      },
      {
        speaker: 'Charlie',
        text: 'Hello? Alan? What is going on?',
        translationEs: '¿Diga? ¿Alan? ¿Qué pasa?',
        startMs: 36000,
        endMs: 40000,
      },
      {
        speaker: 'Alan',
        text: 'Judith wants a divorce. Can I stay at your place?',
        translationEs: 'Judith quiere el divorcio. ¿Puedo quedarme en tu casa?',
        startMs: 40000,
        endMs: 46000,
      },
      {
        speaker: 'Charlie',
        text: 'Sure. Bring a bottle. Actually, bring two.',
        translationEs: 'Claro. Trae una botella. En realidad, trae dos.',
        startMs: 46000,
        endMs: 52000,
      },
    ],
    terms: [
      {
        term: 'divorce',
        translationEs: 'divorcio',
        ipa: '/dɪˈvɔːrs/',
        noteEs: 'Separación legal de un matrimonio.',
        linePosition: 2,
      },
      {
        term: 'afford',
        translationEs: 'poder pagar',
        ipa: '/əˈfɔːrd/',
        noteEs: 'Se usa con can/can’t: cannot afford.',
        linePosition: 5,
      },
      {
        term: 'stay',
        translationEs: 'quedarse',
        ipa: '/steɪ/',
        noteEs: 'Quedarse en un lugar o con alguien.',
        linePosition: 6,
      },
      {
        term: 'place',
        translationEs: 'casa, vivienda',
        ipa: '/pleɪs/',
        noteEs: 'Aquí significa “casa” o “vivienda”.',
        linePosition: 9,
      },
      {
        term: 'actually',
        translationEs: 'en realidad',
        ipa: '/ˈæktʃuəli/',
        noteEs: 'Sirve para corregir o añadir información.',
        linePosition: 10,
      },
      {
        term: 'bring',
        translationEs: 'traer',
        ipa: '/brɪŋ/',
        noteEs: 'Verbo irregular: bring → brought.',
        linePosition: 10,
      },
    ],
  },
  {
    slug: 'modern-family-dylans-return',
    title: "Dylan's Return",
    seriesTitle: 'Modern Family · Hulu',
    youtubeVideoId: 'yaSBXuwEZJE',
    startSeconds: 185,
    endSeconds: 298,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    locale: 'en-US',
    contextEs:
      'Dylan vuelve a casa de los Dunphy y la familia reacciona con sorpresa y humor. Una escena de salón con frases cotidianas para saludar, presentar a alguien y hablar de relaciones.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y vida familiar',
    openingLine:
      'So Dylan is back, and the whole family is trying to act normal. That is not easy! How would you introduce your partner to your family in English?',
    learningGoals: [
      'Saludar y presentar a alguien en casa',
      'Hablar de relaciones y sentimientos con frases simples',
      'Reaccionar con humor en una conversación familiar',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial de Hulu en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Haley',
        text: 'Mom, Dad, look who is here! Dylan is back.',
        translationEs: 'Mamá, papá, ¡mirad quién está aquí! Dylan ha vuelto.',
        startMs: 0,
        endMs: 6000,
      },
      {
        speaker: 'Claire',
        text: 'Dylan! We did not know you were coming.',
        translationEs: '¡Dylan! No sabíamos que venías.',
        startMs: 6000,
        endMs: 12000,
      },
      {
        speaker: 'Dylan',
        text: 'Surprise! I wanted to see Haley.',
        translationEs: '¡Sorpresa! Quería ver a Haley.',
        startMs: 12000,
        endMs: 17000,
      },
      {
        speaker: 'Phil',
        text: 'That is... great. Really great.',
        translationEs: 'Eso es... genial. Muy genial.',
        startMs: 17000,
        endMs: 22000,
      },
      {
        speaker: 'Haley',
        text: 'Dad, please be nice.',
        translationEs: 'Papá, por favor, sé amable.',
        startMs: 22000,
        endMs: 26000,
      },
      {
        speaker: 'Phil',
        text: 'I am nice! I am the nicest dad in the world.',
        translationEs: '¡Soy amable! Soy el papá más amable del mundo.',
        startMs: 26000,
        endMs: 33000,
      },
      {
        speaker: 'Dylan',
        text: 'I brought my guitar. Should I play a song?',
        translationEs: 'Traje mi guitarra. ¿Toco una canción?',
        startMs: 33000,
        endMs: 40000,
      },
      {
        speaker: 'Claire',
        text: 'Maybe later. First, let us all sit down.',
        translationEs: 'Quizá más tarde. Primero, sentémonos todos.',
        startMs: 40000,
        endMs: 47000,
      },
      {
        speaker: 'Haley',
        text: 'Dylan, this is my family. My family, this is Dylan.',
        translationEs: 'Dylan, esta es mi familia. Familia, este es Dylan.',
        startMs: 47000,
        endMs: 56000,
      },
      {
        speaker: 'Phil',
        text: 'We have met. Many times.',
        translationEs: 'Ya nos conocemos. Muchas veces.',
        startMs: 56000,
        endMs: 60000,
      },
      {
        speaker: 'Narrator',
        text: 'Dylan is back, and the family has no idea what to say.',
        translationEs: 'Dylan ha vuelto y la familia no sabe qué decir.',
        startMs: 60000,
        endMs: 68000,
      },
      {
        speaker: 'Dylan',
        text: 'I can play something happy or something sad. Your choice.',
        translationEs: 'Puedo tocar algo alegre o algo triste. Tú eliges.',
        startMs: 68000,
        endMs: 76000,
      },
      {
        speaker: 'Claire',
        text: 'Happy. Definitely happy.',
        translationEs: 'Alegre. Sin duda, alegre.',
        startMs: 76000,
        endMs: 80000,
      },
      {
        speaker: 'Haley',
        text: 'This is going to be a long night.',
        translationEs: 'Esta va a ser una noche larga.',
        startMs: 80000,
        endMs: 86000,
      },
    ],
    terms: [
      {
        term: 'surprise',
        translationEs: 'sorpresa',
        ipa: '/sərˈpraɪz/',
        noteEs: 'Se usa al llegar sin avisar o al dar una noticia.',
        linePosition: 3,
      },
      {
        term: 'nice',
        translationEs: 'amable, simpático',
        ipa: '/naɪs/',
        noteEs: 'Muy común para describir a una persona agradable.',
        linePosition: 5,
      },
      {
        term: 'guitar',
        translationEs: 'guitarra',
        ipa: '/ɡɪˈtɑːr/',
        noteEs: 'Instrumento; ojo a la pronunciación de la -u, casi muda.',
        linePosition: 7,
      },
      {
        term: 'sit down',
        translationEs: 'sentarse',
        ipa: '/sɪt daʊn/',
        noteEs: 'Phrasal verb para tomar asiento.',
        linePosition: 8,
      },
      {
        term: 'family',
        translationEs: 'familia',
        ipa: '/ˈfæməli/',
        noteEs: 'Se pronuncia con tres sílabas en inglés americano.',
        linePosition: 9,
      },
      {
        term: 'choice',
        translationEs: 'elección, opción',
        ipa: '/tʃɔɪs/',
        noteEs: 'Your choice = tú eliges.',
        linePosition: 12,
      },
    ],
  },
  {
    slug: 'the-office-roast-of-michael',
    title: 'The Roast of Michael Scott',
    seriesTitle: 'The Office · Peacock',
    youtubeVideoId: 'OS-utbiLy6o',
    startSeconds: 0,
    endSeconds: 90,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    locale: 'en-US',
    contextEs:
      'La oficina organiza una “roast” para Michael después de un susto de salud. Todos se ríen de él con cariño, pero Michael no siempre entiende las bromas.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y humor en el trabajo',
    openingLine:
      'A roast is when friends make jokes about you, and everyone is supposed to laugh together. Did Michael enjoy it? How would you handle a joke about yourself at work?',
    learningGoals: [
      'Entender humor y bromas en el trabajo',
      'Reaccionar a comentarios con ironía y cortesía',
      'Hablar de límites y emociones en el trabajo',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial The Office en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Michael',
        text: 'Welcome, everyone. This is my roast. Be honest, but be nice.',
        translationEs: 'Bienvenidos todos. Este es mi homenaje-broma. Sed sinceros, pero amables.',
        startMs: 0,
        endMs: 7000,
      },
      {
        speaker: 'Jim',
        text: 'Michael, you are a great boss... in a very specific, unusual way.',
        translationEs: 'Michael, eres un gran jefe... de una forma muy concreta y poco habitual.',
        startMs: 7000,
        endMs: 15000,
      },
      {
        speaker: 'Michael',
        text: 'That does not sound like a compliment.',
        translationEs: 'Eso no suena a cumplido.',
        startMs: 15000,
        endMs: 19000,
      },
      {
        speaker: 'Pam',
        text: 'It is! We all love your energy.',
        translationEs: '¡Lo es! Todos adoramos tu energía.',
        startMs: 19000,
        endMs: 24000,
      },
      {
        speaker: 'Dwight',
        text: 'Michael, I would follow you into battle. I would also plan the battle.',
        translationEs: 'Michael, te seguiría a la batalla. También planearía la batalla.',
        startMs: 24000,
        endMs: 32000,
      },
      {
        speaker: 'Michael',
        text: 'Thank you, Dwight. Finally, a real friend.',
        translationEs: 'Gracias, Dwight. Por fin, un amigo de verdad.',
        startMs: 32000,
        endMs: 37000,
      },
      {
        speaker: 'Oscar',
        text: 'Michael, you once asked if the office had a fun budget for balloons.',
        translationEs: 'Michael, una vez preguntaste si la oficina tenía presupuesto para globos.',
        startMs: 37000,
        endMs: 45000,
      },
      {
        speaker: 'Michael',
        text: 'Balloons are good for morale!',
        translationEs: '¡Los globos son buenos para la moral!',
        startMs: 45000,
        endMs: 49000,
      },
      {
        speaker: 'Jim',
        text: 'That is true. They are also good for someone else.',
        translationEs: 'Es verdad. También son buenos para otra persona.',
        startMs: 49000,
        endMs: 55000,
      },
      {
        speaker: 'Michael',
        text: 'Okay, that is enough. I am the boss here.',
        translationEs: 'Vale, ya es suficiente. Aquí el jefe soy yo.',
        startMs: 55000,
        endMs: 63000,
      },
      {
        speaker: 'Narrator',
        text: 'Everyone laughs, but Michael is not completely sure why.',
        translationEs: 'Todos se ríen, pero Michael no está del todo seguro de por qué.',
        startMs: 63000,
        endMs: 72000,
      },
      {
        speaker: 'Michael',
        text: 'Next year, I am roasting all of you. With a microphone.',
        translationEs: 'El año que viene os hago una broma a todos. Con micrófono.',
        startMs: 72000,
        endMs: 82000,
      },
    ],
    terms: [
      {
        term: 'roast',
        translationEs: 'broma colectiva, homenaje burlón',
        ipa: '/roʊst/',
        noteEs: 'Evento donde los amigos se burlan con cariño.',
        linePosition: 1,
      },
      {
        term: 'honest',
        translationEs: 'sincero',
        ipa: '/ˈɑːnɪst/',
        noteEs: 'La h no se pronuncia.',
        linePosition: 1,
      },
      {
        term: 'compliment',
        translationEs: 'cumplido, elogio',
        ipa: '/ˈkɑːmplɪmənt/',
        noteEs: 'No confundir con complement.',
        linePosition: 3,
      },
      {
        term: 'battle',
        translationEs: 'batalla',
        ipa: '/ˈbætəl/',
        noteEs: 'Se usa en sentido literal y figurado.',
        linePosition: 5,
      },
      {
        term: 'morale',
        translationEs: 'moral, ánimo del equipo',
        ipa: '/məˈræl/',
        noteEs: 'Good for morale = bueno para el ánimo.',
        linePosition: 8,
      },
      {
        term: 'enough',
        translationEs: 'suficiente',
        ipa: '/ɪˈnʌf/',
        noteEs: 'That is enough = ya es suficiente.',
        linePosition: 10,
      },
    ],
  },
  {
    slug: 'brooklyn-nine-nine-i-want-it-that-way',
    title: 'I Want It That Way',
    seriesTitle: 'Brooklyn Nine-Nine · NBC',
    youtubeVideoId: '58bRNmxUSUg',
    startSeconds: 0,
    endSeconds: 78,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    locale: 'en-US',
    contextEs:
      'Jake hace una rueda de reconocimiento muy poco ortodoxa: los sospechosos cantan una canción de los Backstreet Boys. El humor está en los detalles y en una revelación inesperada.',
    agentName: 'Maya',
    agentRole: 'Coach de conversación y humor policial',
    openingLine:
      'Okay, that was the strangest lineup ever. Jake turned a singing group into a clue! Which detail gave the witness away? Try to explain it in English.',
    learningGoals: [
      'Contar una escena y explicar lo que pasa',
      'Usar vocabulario de canciones, pistas y humor',
      'Practicar el past simple al narrar',
    ],
    rightsStatus: SceneRightsStatus.REVIEW,
    rightsNotes:
      'Clip del canal oficial Brooklyn Nine-Nine en YouTube, reproducido con el reproductor embebido de YouTube. Uso educativo; revisar la licencia antes de monetizar. La transcripción es una adaptación didáctica aproximada.',
    lines: [
      {
        speaker: 'Jake',
        text: 'Okay, everybody, let us try something different. Number one, step forward.',
        translationEs: 'Vale, todos, probemos algo distinto. Número uno, da un paso al frente.',
        startMs: 0,
        endMs: 6000,
      },
      {
        speaker: 'Suspect One',
        text: 'Tell me why?',
        translationEs: '¿Dime por qué?',
        startMs: 6000,
        endMs: 9000,
      },
      {
        speaker: 'Suspect Two',
        text: 'Ain’t nothing but a heartache.',
        translationEs: 'No es más que un dolor de corazón.',
        startMs: 9000,
        endMs: 13000,
      },
      {
        speaker: 'Jake',
        text: 'Tell me why?',
        translationEs: '¿Dime por qué?',
        startMs: 13000,
        endMs: 15000,
      },
      {
        speaker: 'Suspect Three',
        text: 'Ain’t nothing but a mistake.',
        translationEs: 'No es más que un error.',
        startMs: 15000,
        endMs: 19000,
      },
      {
        speaker: 'Jake',
        text: 'Now, number five. I never want to hear you say...',
        translationEs: 'Ahora, número cinco. Nunca quiero oírte decir...',
        startMs: 19000,
        endMs: 26000,
      },
      {
        speaker: 'Suspect Five',
        text: 'I want it that way.',
        translationEs: 'Lo quiero así.',
        startMs: 26000,
        endMs: 32000,
      },
      {
        speaker: 'Witness',
        text: 'That is him. Number five killed my brother.',
        translationEs: 'Ese es. El número cinco mató a mi hermano.',
        startMs: 32000,
        endMs: 40000,
      },
      {
        speaker: 'Jake',
        text: 'Oh my God. I forgot about that part.',
        translationEs: 'Dios mío. Olvidé esa parte.',
        startMs: 40000,
        endMs: 47000,
      },
      {
        speaker: 'Amy',
        text: 'Jake, you cannot use a song in a lineup.',
        translationEs: 'Jake, no puedes usar una canción en una rueda de reconocimiento.',
        startMs: 47000,
        endMs: 54000,
      },
      {
        speaker: 'Jake',
        text: 'It worked, did it not?',
        translationEs: 'Funcionó, ¿no?',
        startMs: 54000,
        endMs: 58000,
      },
      {
        speaker: 'Narrator',
        text: 'A simple song becomes the clue that solves the case.',
        translationEs: 'Una simple canción se convierte en la pista que resuelve el caso.',
        startMs: 58000,
        endMs: 66000,
      },
      {
        speaker: 'Rosa',
        text: 'You are an idiot. A lucky idiot.',
        translationEs: 'Eres un idiota. Un idiota con suerte.',
        startMs: 66000,
        endMs: 73000,
      },
    ],
    terms: [
      {
        term: 'lineup',
        translationEs: 'rueda de reconocimiento',
        ipa: '/ˈlaɪnʌp/',
        noteEs: 'En policía, fila de sospechosos para identificar a alguien.',
        linePosition: 1,
      },
      {
        term: 'heartache',
        translationEs: 'dolor de corazón, pena',
        ipa: '/ˈhɑːrteɪk/',
        noteEs: 'Aparece en la letra de la canción.',
        linePosition: 3,
      },
      {
        term: 'mistake',
        translationEs: 'error',
        ipa: '/mɪˈsteɪk/',
        noteEs: 'Make a mistake = cometer un error.',
        linePosition: 5,
      },
      {
        term: 'killed',
        translationEs: 'mató',
        ipa: '/kɪld/',
        noteEs: 'Pasado de kill; la -ed final suena como /d/.',
        linePosition: 8,
      },
      {
        term: 'forgot',
        translationEs: 'olvidé',
        ipa: '/fərˈɡɑːt/',
        noteEs: 'Pasado irregular de forget.',
        linePosition: 9,
      },
      {
        term: 'lucky',
        translationEs: 'con suerte, afortunado',
        ipa: '/ˈlʌki/',
        noteEs: 'A lucky idiot = un idiota que tiene suerte.',
        linePosition: 13,
      },
    ],
  },
];

async function seedExtraScenes() {
  for (const seed of extraSceneSeeds) {
    const scene = await prisma.seriesScene.upsert({
      where: { slug: seed.slug },
      update: {
        title: seed.title,
        seriesTitle: seed.seriesTitle,
        youtubeVideoId: seed.youtubeVideoId,
        startSeconds: seed.startSeconds,
        endSeconds: seed.endSeconds,
        cefrMin: seed.cefrMin,
        cefrMax: seed.cefrMax,
        locale: seed.locale,
        contextEs: seed.contextEs,
        agentName: seed.agentName,
        agentRole: seed.agentRole,
        openingLine: seed.openingLine,
        learningGoals: seed.learningGoals satisfies Prisma.InputJsonValue,
        rightsStatus: seed.rightsStatus,
        rightsNotes: seed.rightsNotes,
        embedValidatedAt: new Date(),
        isPublished: true,
      },
      create: {
        slug: seed.slug,
        title: seed.title,
        seriesTitle: seed.seriesTitle,
        youtubeVideoId: seed.youtubeVideoId,
        startSeconds: seed.startSeconds,
        endSeconds: seed.endSeconds,
        cefrMin: seed.cefrMin,
        cefrMax: seed.cefrMax,
        locale: seed.locale,
        contextEs: seed.contextEs,
        agentName: seed.agentName,
        agentRole: seed.agentRole,
        openingLine: seed.openingLine,
        learningGoals: seed.learningGoals satisfies Prisma.InputJsonValue,
        rightsStatus: seed.rightsStatus,
        rightsNotes: seed.rightsNotes,
        embedValidatedAt: new Date(),
        isPublished: true,
      },
    });

    const lineIdByPosition = new Map<number, string>();

    for (const [index, line] of seed.lines.entries()) {
      const position = index + 1;
      const savedLine = await prisma.sceneLine.upsert({
        where: { sceneId_position: { sceneId: scene.id, position } },
        update: {
          speaker: line.speaker,
          text: line.text,
          translationEs: line.translationEs,
          startMs: line.startMs,
          endMs: line.endMs,
        },
        create: {
          sceneId: scene.id,
          speaker: line.speaker,
          text: line.text,
          translationEs: line.translationEs,
          startMs: line.startMs,
          endMs: line.endMs,
          position,
        },
      });
      lineIdByPosition.set(position, savedLine.id);
    }

    for (const [index, term] of seed.terms.entries()) {
      await prisma.sceneTerm.upsert({
        where: { sceneId_term: { sceneId: scene.id, term: term.term } },
        update: {
          translationEs: term.translationEs,
          ipa: term.ipa ?? null,
          noteEs: term.noteEs ?? null,
          lineId: lineIdByPosition.get(term.linePosition) ?? null,
          position: index + 1,
        },
        create: {
          sceneId: scene.id,
          lineId: lineIdByPosition.get(term.linePosition) ?? null,
          term: term.term,
          translationEs: term.translationEs,
          ipa: term.ipa ?? null,
          noteEs: term.noteEs ?? null,
          position: index + 1,
        },
      });
    }
  }
}

async function main() {
  await seedCurriculum();
  await seedPlacementItems();
  await seedArenaQuestions(prisma);
  await seedLibrary(prisma);
  await seedScene();
  await seedExtraScenes();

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
    `Seed complete: ${sections} sections, ${lessons} lessons, ${activities} activities, ${items} placement items, ${gameQuestions} game questions, ${scenes} scenes, ${libraryTopics} library topics, ${libraryQuestions} library questions.`,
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
