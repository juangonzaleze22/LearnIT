import { CefrLevel, ScenarioCategory } from '@prisma/client';

import type { ScenarioSeed } from './types';

export const technologyScenarios: ScenarioSeed[] = [
  {
    slug: 'calling-tech-support',
    title: 'Calling Tech Support',
    category: ScenarioCategory.TECHNOLOGY,
    cefrMin: CefrLevel.A1,
    cefrMax: CefrLevel.A2,
    contextEs:
      'Llamas al soporte técnico porque tu teléfono no funciona. Explicas el problema, respondes preguntas y sigues instrucciones sencillas.',
    agentRole: 'Coach de conversación · soporte tecnológico',
    openingLine: 'Hi! Thanks for calling tech support. What seems to be the problem?',
    learningGoals: [
      'Explicar un problema técnico sencillo',
      'Responder preguntas sobre tu dispositivo',
      'Seguir instrucciones y pedir ayuda',
    ],
    terms: [
      {
        term: 'What seems to be the problem?',
        translationEs: '¿Cuál parece ser el problema?',
        ipa: '/wʌt siːmz tə biː ðə ˈprɑːbləm/',
        noteEs: 'Pregunta cortés de soporte técnico.',
      },
      {
        term: "My phone isn't working",
        translationEs: 'Mi teléfono no funciona',
        ipa: '/maɪ foʊn ˈɪzənt ˈwɜːrkɪŋ/',
        noteEs: 'Presente continuo con “isn’t working”.',
      },
      {
        term: "It won't turn on",
        translationEs: 'No enciende',
        ipa: '/ɪt woʊnt tɜːrn ɑːn/',
        noteEs: '“Won’t” indica que no funciona aunque lo intentes.',
      },
      {
        term: 'Can you restart it?',
        translationEs: '¿Puedes reiniciarlo?',
        ipa: '/kæn juː ˌriːˈstɑːrt ɪt/',
        noteEs: 'Verbo común en instrucciones técnicas.',
      },
      {
        term: 'Thank you for your help',
        translationEs: 'Gracias por tu ayuda',
        ipa: '/θæŋk juː fər jɔːr help/',
        noteEs: 'Cierre natural de una llamada de soporte.',
      },
    ],
  },
  {
    slug: 'setting-up-a-video-call',
    title: 'Setting Up a Video Call',
    category: ScenarioCategory.TECHNOLOGY,
    cefrMin: CefrLevel.A2,
    cefrMax: CefrLevel.B1,
    contextEs:
      'Ayudas a un familiar a preparar una videollamada. Le explicas cómo revisar el micrófono y la cámara, y resuelves dudas sencillas.',
    agentRole: 'Coach de conversación · videollamadas',
    openingLine:
      "Hi! I'm trying to join a video call, but I can't get my camera to work. Can you help me?",
    learningGoals: [
      'Dar instrucciones sencillas paso a paso',
      'Comprobar si la otra persona entendió',
      'Solucionar problemas básicos de audio y cámara',
    ],
    terms: [
      {
        term: 'Can you see the video button?',
        translationEs: '¿Ves el botón de video?',
        ipa: '/kæn juː siː ðə ˈvɪdioʊ ˈbʌtən/',
        noteEs: 'Comprueba que la otra persona ubica el botón.',
      },
      {
        term: 'Click on the camera icon',
        translationEs: 'Haz clic en el ícono de la cámara',
        ipa: '/klɪk ɑːn ðə ˈkæmərə ˈaɪkɑːn/',
        noteEs: 'Instrucción directa y sencilla.',
      },
      {
        term: 'Can you hear me now?',
        translationEs: '¿Me escuchas ahora?',
        ipa: '/kæn juː hɪr miː naʊ/',
        noteEs: 'Pregunta típica para probar el audio.',
      },
      {
        term: 'Try refreshing the page',
        translationEs: 'Intenta actualizar la página',
        ipa: '/traɪ rɪˈfreʃɪŋ ðə peɪdʒ/',
        noteEs: 'Solución rápida para muchos problemas web.',
      },
      {
        term: 'Do you want me to repeat that?',
        translationEs: '¿Quieres que repita eso?',
        ipa: '/duː juː wɑːnt miː tə rɪˈpiːt ðæt/',
        noteEs: 'Confirma comprensión antes de seguir.',
      },
    ],
  },
  {
    slug: 'talking-about-online-safety',
    title: 'Talking About Online Safety',
    category: ScenarioCategory.TECHNOLOGY,
    cefrMin: CefrLevel.B1,
    cefrMax: CefrLevel.B2,
    contextEs:
      'Una llamada sobre seguridad en internet: comentas un mensaje sospechoso, das tu opinión y explicas qué harías para proteger tu cuenta.',
    agentRole: 'Coach de conversación · tecnología y seguridad',
    openingLine:
      'Hi! Have you heard about the new online scam? Have you ever received a strange message?',
    learningGoals: [
      'Describir una experiencia con mensajes sospechosos',
      'Dar consejos con “should” y “shouldn’t”',
      'Explicar medidas para proteger tus cuentas',
    ],
    terms: [
      {
        term: 'Have you ever received...?',
        translationEs: '¿Alguna vez has recibido…?',
        ipa: '/hæv juː ˈevər rɪˈsiːvd/',
        noteEs: 'Presente perfecto para experiencias.',
      },
      {
        term: 'It looks fake',
        translationEs: 'Parece falso',
        ipa: '/ɪt lʊks feɪk/',
        noteEs: '“Looks” + adjetivo para dar impresión.',
      },
      {
        term: "You shouldn't click that link",
        translationEs: 'No deberías hacer clic en ese enlace',
        ipa: '/juː ˈʃʊdənt klɪk ðæt lɪŋk/',
        noteEs: 'Consejo negativo con “shouldn’t”.',
      },
      {
        term: 'I changed my password',
        translationEs: 'Cambié mi contraseña',
        ipa: '/aɪ tʃeɪndʒd maɪ ˈpæswɜːrd/',
        noteEs: 'Ejemplo de pasado simple con verbo regular.',
      },
      {
        term: 'Better safe than sorry',
        translationEs: 'Más vale prevenir que lamentar',
        ipa: '/ˈbetər seɪf ðæn ˈsɑːri/',
        noteEs: 'Refrán útil al dar consejos.',
      },
    ],
  },
  {
    slug: 'troubleshooting-home-wifi',
    title: 'Troubleshooting Home Wi-Fi',
    category: ScenarioCategory.TECHNOLOGY,
    cefrMin: CefrLevel.B2,
    cefrMax: CefrLevel.C1,
    contextEs:
      'El internet de casa va lento y se corta. Llamas al proveedor, describes las pruebas que hiciste y pides una solución o visita técnica.',
    agentRole: 'Coach de conversación · soporte de internet',
    openingLine:
      'Good morning, thanks for calling your internet provider. What issues are you experiencing with your connection?',
    learningGoals: [
      'Describir síntomas técnicos con precisión',
      'Explicar qué pruebas ya hiciste',
      'Pedir una visita técnica o compensación si corresponde',
    ],
    terms: [
      {
        term: 'The connection keeps dropping',
        translationEs: 'La conexión se sigue cayendo',
        ipa: '/ðə kəˈnekʃən kiːps ˈdrɑːpɪŋ/',
        noteEs: '“Keep” + gerundio indica algo que se repite.',
      },
      {
        term: 'I already restarted the router',
        translationEs: 'Ya reinicié el router',
        ipa: '/aɪ ɔːlˈredi ˌriːˈstɑːrtɪd ðə ˈruːtər/',
        noteEs: 'Adelanta una prueba que suelen pedir.',
      },
      {
        term: 'The speed is much slower than usual',
        translationEs: 'La velocidad es mucho más lenta que de costumbre',
        ipa: '/ðə spiːd ɪz mʌtʃ ˈsloʊər ðæn ˈjuːʒuəl/',
        noteEs: 'Comparativo con “than” para describir el problema.',
      },
      {
        term: 'Could you run a line test?',
        translationEs: '¿Podrías hacer una prueba de línea?',
        ipa: '/kʊd juː rʌn ə laɪn test/',
        noteEs: 'Pide una comprobación técnica concreta.',
      },
      {
        term: "I'd like to schedule a technician visit",
        translationEs: 'Quisiera programar una visita técnica',
        ipa: '/aɪd laɪk tə ˈskedʒuːl ə tekˈnɪʃən ˈvɪzɪt/',
        noteEs: '“Schedule” es programar o agendar.',
      },
    ],
  },
  {
    slug: 'discussing-ai-and-privacy',
    title: 'Discussing AI and Privacy',
    category: ScenarioCategory.TECHNOLOGY,
    cefrMin: CefrLevel.C1,
    cefrMax: CefrLevel.C1,
    contextEs:
      'Conversas sobre el uso de la inteligencia artificial en apps cotidianas. Das tu opinión, hablas de riesgos para la privacidad y propones buenas prácticas.',
    agentRole: 'Coach de conversación · tecnología y privacidad',
    openingLine:
      "Hi! I've been thinking about how much we share with AI apps. Do you think we're giving away too much personal information?",
    learningGoals: [
      'Dar una opinión matizada sobre IA y privacidad',
      'Explicar riesgos y beneficios con ejemplos',
      'Proponer hábitos responsables',
    ],
    terms: [
      {
        term: "It's a double-edged sword",
        translationEs: 'Es un arma de doble filo',
        ipa: '/ɪts ə ˈdʌbəl edʒd sɔːrd/',
        noteEs: 'Describe algo con ventajas y riesgos.',
      },
      {
        term: 'On the one hand... on the other hand...',
        translationEs: 'Por un lado… por otro lado…',
        ipa: '/ɑːn ði wʌn hænd ɑːn ði ˈʌðər hænd/',
        noteEs: 'Estructura para presentar dos perspectivas.',
      },
      {
        term: "I'm concerned about how my data is used",
        translationEs: 'Me preocupa cómo se usan mis datos',
        ipa: '/aɪm kənˈsɜːrnd əˈbaʊt haʊ maɪ ˈdeɪtə ɪz juːzd/',
        noteEs: '“Be concerned about” expresa preocupación.',
      },
      {
        term: "It's worth checking the privacy settings",
        translationEs: 'Vale la pena revisar la configuración de privacidad',
        ipa: '/ɪts wɜːrθ ˈtʃekɪŋ ðə ˈprɪvəsi ˈsetɪŋz/',
        noteEs: '“It’s worth” + gerundio sugiere una acción útil.',
      },
      {
        term: 'We need to weigh the convenience against the risks',
        translationEs: 'Debemos sopesar la comodidad frente a los riesgos',
        ipa: '/wiː niːd tə weɪ ðə kənˈviːniəns əˈɡenst ðə rɪsks/',
        noteEs: '“Weigh X against Y” es comparar ventajas y desventajas.',
      },
    ],
  },
];
