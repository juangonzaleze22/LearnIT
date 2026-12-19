import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const greetingsScenarios: ScenarioSeed[] = [
  {
    slug: 'first-phone-call',
    title: 'First Phone Call',
    category: ScenarioCategory.GREETINGS,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Suena el teléfono: es una primera llamada para conocerse. Saludas, dices tu nombre y de dónde eres, y preguntas cómo está la otra persona.',
    agentRole: 'Coach de conversación · primera llamada',
    openingLine: 'Hi! How are you? Where are you from?',
    learningGoals: [
      'Saludar y responder cómo estás',
      'Decir tu nombre y de dónde eres',
      'Hacer una pregunta sencilla para continuar la charla',
    ],
    terms: [
      {
        term: 'Hi',
        translationEs: 'Hola',
        ipa: '/haɪ/',
        noteEs: 'Saludo informal para empezar una llamada.',
      },
      {
        term: 'How are you?',
        translationEs: '¿Cómo estás?',
        ipa: '/haʊ ɑːr juː/',
        noteEs: 'Pregunta básica; puedes responder “I’m good, thanks”.',
      },
      {
        term: "I'm good, thanks",
        translationEs: 'Estoy bien, gracias',
        ipa: '/aɪm ɡʊd θæŋks/',
        noteEs: 'Respuesta corta y natural.',
      },
      {
        term: 'Where are you from?',
        translationEs: '¿De dónde eres?',
        ipa: '/wer ɑːr juː frʌm/',
        noteEs: 'Fíjate en cómo se enlaza “where” con “are”.',
      },
      {
        term: "I'm from Venezuela",
        translationEs: 'Soy de Venezuela',
        ipa: '/aɪm frʌm ˌvenəˈzweɪlə/',
        noteEs: 'Cambia el país por el tuyo.',
      },
      {
        term: 'Nice to meet you',
        translationEs: 'Mucho gusto',
        ipa: '/naɪs tə miːt juː/',
        noteEs: 'Se dice al conocer a alguien.',
      },
    ],
  },
  {
    slug: 'catching-up-with-a-friend',
    title: 'Catching Up with a Friend',
    category: ScenarioCategory.GREETINGS,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Llamas a un amigo con quien no hablas hace tiempo. Se ponen al día sobre la vida, el trabajo y los planes.',
    agentRole: 'Coach de conversación · amigos',
    openingLine: "Hey! It's been a while. How have you been?",
    learningGoals: [
      'Retomar el contacto con un amigo',
      'Contar brevemente cómo te ha ido',
      'Preguntar por la otra persona y proponer verse',
    ],
    terms: [
      {
        term: "It's been a while",
        translationEs: 'Hace tiempo que no nos vemos',
        ipa: '/ɪts bɪn ə waɪl/',
        noteEs: 'Expresión natural para retomar el contacto.',
      },
      {
        term: 'How have you been?',
        translationEs: '¿Cómo has estado?',
        ipa: '/haʊ hæv juː bɪn/',
        noteEs: 'Se usa cuando hace tiempo que no hablan.',
      },
      {
        term: "I've been busy",
        translationEs: 'He estado ocupado/a',
        ipa: '/aɪv bɪn ˈbɪzi/',
        noteEs: 'Contrato natural de “I have been busy”.',
      },
      {
        term: 'Not much, you?',
        translationEs: 'Nada nuevo, ¿y tú?',
        ipa: '/nɑːt mʌtʃ juː/',
        noteEs: 'Respuesta corta para devolver la pregunta.',
      },
      {
        term: 'We should catch up',
        translationEs: 'Deberíamos ponernos al día',
        ipa: '/wiː ʃʊd kætʃ ʌp/',
        noteEs: '“Catch up” también significa ponerse al día.',
      },
    ],
  },
  {
    slug: 'small-talk-at-a-party',
    title: 'Small Talk at a Party',
    category: ScenarioCategory.GREETINGS,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Estás en una fiesta y alguien se acerca a saludar. Hablan de cómo se conocen, a qué se dedican y qué les gusta hacer los fines de semana.',
    agentRole: 'Coach de conversación · charla en una fiesta',
    openingLine: "Hey! I don't think we've met. I'm Maya. How do you know the host?",
    learningGoals: [
      'Presentarte en un evento social',
      'Encontrar temas de conversación y seguir la charla',
      'Cerrar una conversación con cortesía',
    ],
    terms: [
      {
        term: 'How do you know the host?',
        translationEs: '¿Cómo conoces al anfitrión?',
        ipa: '/haʊ duː juː noʊ ðə hoʊst/',
        noteEs: 'Pregunta clásica para romper el hielo en una fiesta.',
      },
      {
        term: "I'm here with a friend",
        translationEs: 'Vine con un amigo/a',
        ipa: '/aɪm hɪr wɪð ə frend/',
        noteEs: 'Útil para explicar por qué estás en el evento.',
      },
      {
        term: 'What do you do for fun?',
        translationEs: '¿Qué haces para divertirte?',
        ipa: '/wʌt duː juː duː fər fʌn/',
        noteEs: 'Alternativa relajada a preguntar por el trabajo.',
      },
      {
        term: "I'm really into...",
        translationEs: 'Me encanta / me interesa mucho…',
        ipa: '/aɪm ˈrɪəli ˈɪntuː/',
        noteEs: '“Be into” + sustantivo o verbo en -ing.',
      },
      {
        term: 'It was nice talking to you',
        translationEs: 'Fue un placer hablar contigo',
        ipa: '/ɪt wəz naɪs ˈtɔːkɪŋ tə juː/',
        noteEs: 'Cierra la charla de forma amable.',
      },
    ],
  },
  {
    slug: 'reconnecting-with-an-old-friend',
    title: 'Reconnecting with an Old Friend',
    category: ScenarioCategory.GREETINGS,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Te reencuentras con una amiga de hace años. Actualizan sus vidas, recuerdan anécdotas y planean volver a verse.',
    agentRole: 'Coach de conversación · reencuentro',
    openingLine: "Oh my gosh, it's really you! It's been ages. What have you been up to?",
    learningGoals: [
      'Retomar una amistad después de años',
      'Contar cambios de vida con detalle',
      'Proponer un plan concreto para volver a verse',
    ],
    terms: [
      {
        term: "It's been ages",
        translationEs: 'Ha pasado muchísimo tiempo',
        ipa: '/ɪts bɪn ˈeɪdʒɪz/',
        noteEs: 'Forma expresiva de decir “hace muchísimo tiempo”.',
      },
      {
        term: 'What have you been up to?',
        translationEs: '¿Qué has estado haciendo?',
        ipa: '/wʌt hæv juː bɪn ʌp tuː/',
        noteEs: 'Presente perfecto continuo para retomar el contacto.',
      },
      {
        term: 'I ended up moving to...',
        translationEs: 'Terminé mudándome a…',
        ipa: '/aɪ ˈendɪd ʌp ˈmuːvɪŋ tə/',
        noteEs: '“End up” + gerundio cuenta un resultado inesperado.',
      },
      {
        term: 'We should definitely keep in touch',
        translationEs: 'Definitivamente deberíamos mantener el contacto',
        ipa: '/wiː ʃʊd ˈdefɪnətli kiːp ɪn tʌtʃ/',
        noteEs: '“Keep in touch” es mantener el contacto.',
      },
      {
        term: "Let's grab coffee sometime",
        translationEs: 'Tomemos un café alguna vez',
        ipa: '/lets ɡræb ˈkɔːfi ˈsʌmtaɪm/',
        noteEs: 'Plan informal y natural para quedar.',
      },
    ],
  },
  {
    slug: 'networking-at-a-work-event',
    title: 'Networking at a Work Event',
    category: ScenarioCategory.GREETINGS,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Estás en un evento profesional y quieres presentarte, hablar de tu experiencia y mantener el contacto sin sonar insistente.',
    agentRole: 'Coach de conversación · networking profesional',
    openingLine: "Hi, I don't think we've met. I'm Maya. What brings you to the event?",
    learningGoals: [
      'Presentarte con seguridad en un evento profesional',
      'Describir tu experiencia en una frase clara',
      'Proponer un seguimiento por correo o LinkedIn',
    ],
    terms: [
      {
        term: 'What brings you to the event?',
        translationEs: '¿Qué te trae al evento?',
        ipa: '/wʌt brɪŋz juː tə ði ɪˈvent/',
        noteEs: 'Pregunta elegante para abrir una conversación profesional.',
      },
      {
        term: 'I work in...',
        translationEs: 'Trabajo en…',
        ipa: '/aɪ wɜːrk ɪn/',
        noteEs: 'Va seguido del campo o sector: marketing, education...',
      },
      {
        term: "I'm currently focused on...",
        translationEs: 'Actualmente me enfoco en…',
        ipa: '/aɪm ˈkɜːrəntli ˈfoʊkəst ɑːn/',
        noteEs: 'Suena profesional y claro al hablar de tu trabajo.',
      },
      {
        term: 'Would you be open to staying in touch?',
        translationEs: '¿Estarías dispuesto/a a mantener el contacto?',
        ipa: '/wʊd juː biː ˈoʊpən tə ˈsteɪɪŋ ɪn tʌtʃ/',
        noteEs: 'Petición cortés para intercambiar contactos.',
      },
      {
        term: "I'd love to hear more about your work",
        translationEs: 'Me encantaría saber más de tu trabajo',
        ipa: '/aɪd lʌv tə hɪr mɔːr əˈbaʊt jɔːr wɜːrk/',
        noteEs: 'Muestra interés genuino en la otra persona.',
      },
      {
        term: "I'll follow up with you next week",
        translationEs: 'Te escribiré la próxima semana',
        ipa: '/aɪl ˈfɑːloʊ ʌp wɪð juː nekst wiːk/',
        noteEs: '“Follow up” es retomar el contacto después.',
      },
    ],
  },
];
