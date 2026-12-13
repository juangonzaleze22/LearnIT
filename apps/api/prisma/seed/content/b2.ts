import { buildUnit, img } from './builders';
import type { LessonSpec, UnitSeed } from './types';

const business: LessonSpec[] = [
  {
    slug: 'b2-business-l1-leadership',
    title: 'Leadership',
    description: 'Habla de liderazgo, estrategia y toma de decisiones.',
    minutes: 13,
    words: [
      { en: 'leadership', es: 'liderazgo', image: img('necktie_3d.png') },
      { en: 'strategy', es: 'estrategia', image: img('compass_3d.png') },
      { en: 'decision', es: 'decisión', image: img('check_mark_button_3d.png') },
      { en: 'team', es: 'equipo', image: img('people_hugging_3d.png') },
      { en: 'motivation', es: 'motivación', image: img('fire_3d.png') },
      { en: 'responsibility', es: 'responsabilidad', image: img('warning_3d.png') },
      { en: 'vision', es: 'visión', image: img('globe_with_meridians_3d.png') },
      { en: 'feedback', es: 'comentarios', image: img('speech_balloon_3d.png') },
    ],
    phrases: [
      { en: 'A good leader listens to the team.', es: 'Un buen líder escucha al equipo.' },
      { en: 'We need a clear strategy.', es: 'Necesitamos una estrategia clara.' },
      { en: 'She takes responsibility for her decisions.', es: 'Ella asume la responsabilidad de sus decisiones.' },
    ],
    reading: {
      question: 'A leader wants to motivate the team. What should they do?',
      options: ['Give feedback.', 'Buy a ticket.', 'Open an account.'],
      correctIndex: 0,
      explanation: 'Dar comentarios útiles ayuda a motivar al equipo.',
    },
  },
  {
    slug: 'b2-business-l2-negotiation',
    title: 'Negotiation',
    description: 'Negocia propuestas, presupuestos y contratos.',
    minutes: 13,
    words: [
      { en: 'negotiation', es: 'negociación', image: img('handshake_3d.png') },
      { en: 'compromise', es: 'acuerdo intermedio', image: img('check_mark_button_3d.png') },
      { en: 'proposal', es: 'propuesta', image: img('page_facing_up_3d.png') },
      { en: 'deadline', es: 'fecha límite', image: img('alarm_clock_3d.png') },
      { en: 'budget', es: 'presupuesto', image: img('money_bag_3d.png') },
      { en: 'contract', es: 'contrato', image: img('briefcase_3d.png') },
      { en: 'stakeholder', es: 'parte interesada', image: img('people_hugging_3d.png') },
      { en: 'risk', es: 'riesgo', image: img('warning_3d.png') },
    ],
    phrases: [
      { en: 'We are willing to reach a compromise.', es: 'Estamos dispuestos a llegar a un acuerdo.' },
      { en: 'The proposal is within our budget.', es: 'La propuesta está dentro de nuestro presupuesto.' },
      { en: "Let's discuss the terms of the contract.", es: 'Hablemos de los términos del contrato.' },
    ],
    reading: {
      question: 'Both sides want an agreement. What do they reach?',
      options: ['A compromise.', 'A prescription.', 'A refund.'],
      correctIndex: 0,
      explanation: 'Cuando ambas partes ceden, llegan a un acuerdo intermedio.',
    },
  },
];

const society: LessonSpec[] = [
  {
    slug: 'b2-society-l1-issues',
    title: 'Social issues',
    description: 'Debate sobre educación, vivienda y políticas sociales.',
    minutes: 13,
    words: [
      { en: 'inequality', es: 'desigualdad', image: img('warning_3d.png') },
      { en: 'education', es: 'educación', image: img('school_3d.png') },
      { en: 'healthcare', es: 'sanidad', image: img('stethoscope_3d.png') },
      { en: 'housing', es: 'vivienda', image: img('house_3d.png') },
      { en: 'unemployment', es: 'desempleo', image: img('briefcase_3d.png') },
      { en: 'migration', es: 'migración', image: img('airplane_3d.png') },
      { en: 'community', es: 'comunidad', image: img('people_hugging_3d.png') },
      { en: 'policy', es: 'política', image: img('page_facing_up_3d.png') },
    ],
    phrases: [
      { en: 'Education is a basic right.', es: 'La educación es un derecho básico.' },
      { en: 'The government announced a new policy.', es: 'El gobierno anunció una nueva política.' },
      { en: 'Housing prices are rising.', es: 'Los precios de la vivienda están subiendo.' },
    ],
    reading: {
      question: 'A government creates a new rule. What is it?',
      options: ['A policy.', 'A menu.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'Una regla nueva del gobierno es una política.',
    },
  },
  {
    slug: 'b2-society-l2-media',
    title: 'Media and information',
    description: 'Analiza fuentes, sesgos y credibilidad.',
    minutes: 13,
    words: [
      { en: 'media', es: 'medios de comunicación', image: img('microphone_3d.png') },
      { en: 'bias', es: 'sesgo', image: img('compass_3d.png') },
      { en: 'source', es: 'fuente', image: img('identification_card_3d.png') },
      { en: 'headline', es: 'titular', image: img('newspaper_3d.png') },
      { en: 'propaganda', es: 'propaganda', image: img('warning_3d.png') },
      { en: 'censorship', es: 'censura', image: img('no_entry_3d.png') },
      { en: 'audience', es: 'público', image: img('people_hugging_3d.png') },
      { en: 'credibility', es: 'credibilidad', image: img('check_mark_button_3d.png') },
    ],
    phrases: [
      { en: 'Always check your sources.', es: 'Comprueba siempre tus fuentes.' },
      { en: 'The media can influence public opinion.', es: 'Los medios pueden influir en la opinión pública.' },
      { en: 'The article showed a clear bias.', es: 'El artículo mostraba un sesgo claro.' },
    ],
    reading: {
      question: 'You want to trust a news article. What should you check?',
      options: ['The source.', 'The menu.', 'The ticket.'],
      correctIndex: 0,
      explanation: 'La fuente indica de dónde viene la información.',
    },
  },
];

const environment: LessonSpec[] = [
  {
    slug: 'b2-environment-l1-climate',
    title: 'Climate change',
    description: 'Habla de emisiones, energías renovables y biodiversidad.',
    minutes: 13,
    words: [
      { en: 'climate', es: 'clima', image: img('cloud_3d.png') },
      { en: 'emissions', es: 'emisiones', image: img('fire_3d.png') },
      { en: 'renewable', es: 'renovable', image: img('sun_3d.png') },
      { en: 'sustainable', es: 'sostenible', image: img('green_salad_3d.png') },
      { en: 'pollution', es: 'contaminación', image: img('warning_3d.png') },
      { en: 'biodiversity', es: 'biodiversidad', image: img('deciduous_tree_3d.png') },
      { en: 'drought', es: 'sequía', image: img('droplet_3d.png') },
      { en: 'policy', es: 'política', image: img('page_facing_up_3d.png') },
    ],
    phrases: [
      { en: 'We must reduce carbon emissions.', es: 'Debemos reducir las emisiones de carbono.' },
      { en: 'Renewable energy is the future.', es: 'La energía renovable es el futuro.' },
      { en: 'Climate change affects biodiversity.', es: 'El cambio climático afecta a la biodiversidad.' },
    ],
    reading: {
      question: 'You want clean energy from the sun. What is it?',
      options: ['Renewable energy.', 'A menu.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'La energía solar es una energía renovable.',
    },
  },
  {
    slug: 'b2-environment-l2-research',
    title: 'Science and research',
    description: 'Habla de investigación, datos e innovación.',
    minutes: 13,
    words: [
      { en: 'research', es: 'investigación', image: img('books_3d.png') },
      { en: 'experiment', es: 'experimento', image: img('microbe_3d.png') },
      { en: 'evidence', es: 'evidencia', image: img('page_facing_up_3d.png') },
      { en: 'hypothesis', es: 'hipótesis', image: img('thinking_face_3d.png') },
      { en: 'data', es: 'datos', image: img('floppy_disk_3d.png') },
      { en: 'discovery', es: 'descubrimiento', image: img('light_bulb_3d.png') },
      { en: 'technology', es: 'tecnología', image: img('desktop_computer_3d.png') },
      { en: 'innovation', es: 'innovación', image: img('globe_with_meridians_3d.png') },
    ],
    phrases: [
      { en: 'The research provides strong evidence.', es: 'La investigación aporta pruebas sólidas.' },
      { en: 'We need more data.', es: 'Necesitamos más datos.' },
      { en: 'Technology drives innovation.', es: 'La tecnología impulsa la innovación.' },
    ],
    reading: {
      question: 'A scientist tests an idea. What is the idea called?',
      options: ['A hypothesis.', 'A menu.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'Una idea que se pone a prueba es una hipótesis.',
    },
  },
];

const culture: LessonSpec[] = [
  {
    slug: 'b2-culture-l1-arts',
    title: 'Arts and criticism',
    description: 'Habla de obras maestras, crítica y fuentes de inspiración.',
    minutes: 13,
    words: [
      { en: 'masterpiece', es: 'obra maestra', image: img('classical_building_3d.png') },
      { en: 'criticism', es: 'crítica', image: img('speech_balloon_3d.png') },
      { en: 'exhibition', es: 'exposición', image: img('performing_arts_3d.png') },
      { en: 'artist', es: 'artista', image: img('microphone_3d.png') },
      { en: 'audience', es: 'público', image: img('people_hugging_3d.png') },
      { en: 'review', es: 'reseña', image: img('newspaper_3d.png') },
      { en: 'genre', es: 'género', image: img('books_3d.png') },
      { en: 'inspiration', es: 'inspiración', image: img('light_bulb_3d.png') },
    ],
    phrases: [
      { en: 'The painting is considered a masterpiece.', es: 'La pintura se considera una obra maestra.' },
      { en: 'The critic wrote a positive review.', es: 'El crítico escribió una reseña positiva.' },
      { en: 'The artist found inspiration in nature.', es: 'El artista encontró inspiración en la naturaleza.' },
    ],
    reading: {
      question: 'An artist creates an excellent work. What is it?',
      options: ['A masterpiece.', 'A menu.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'Una obra excepcional es una obra maestra.',
    },
  },
  {
    slug: 'b2-culture-l2-storytelling',
    title: 'Media and storytelling',
    description: 'Analiza narrativas, personajes y adaptaciones.',
    minutes: 13,
    words: [
      { en: 'narrative', es: 'narrativa', image: img('books_3d.png') },
      { en: 'character', es: 'personaje', image: img('people_hugging_3d.png') },
      { en: 'plot', es: 'trama', image: img('movie_camera_3d.png') },
      { en: 'adaptation', es: 'adaptación', image: img('counterclockwise_arrows_button_3d.png') },
      { en: 'audience', es: 'público', image: img('clapper_board_3d.png') },
      { en: 'streaming', es: 'streaming', image: img('desktop_computer_3d.png') },
      { en: 'documentary', es: 'documental', image: img('newspaper_3d.png') },
      { en: 'influence', es: 'influencia', image: img('warning_3d.png') },
    ],
    phrases: [
      { en: 'The narrative is easy to follow.', es: 'La narrativa es fácil de seguir.' },
      { en: 'The character is very believable.', es: 'El personaje es muy creíble.' },
      { en: 'The film is an adaptation of a novel.', es: 'La película es una adaptación de una novela.' },
    ],
    reading: {
      question: 'A film is based on a book. What is it?',
      options: ['An adaptation.', 'A prescription.', 'A refund.'],
      correctIndex: 0,
      explanation: 'Una película basada en un libro es una adaptación.',
    },
  },
];

export const b2CategoryUnits: UnitSeed[] = [
  buildUnit(
    'b2-u2-business',
    'Negocios y liderazgo',
    'Liderazgo, estrategia, negociación y contratos.',
    'business',
    'Briefcase',
    [...business],
  ),
  buildUnit(
    'b2-u3-society',
    'Sociedad y actualidad',
    'Problemas sociales, medios y credibilidad.',
    'society',
    'Scale',
    [...society],
  ),
  buildUnit(
    'b2-u4-environment',
    'Medio ambiente y ciencia',
    'Cambio climático, investigación e innovación.',
    'environment',
    'Leaf',
    [...environment],
  ),
  buildUnit(
    'b2-u5-culture',
    'Cultura y medios',
    'Arte, crítica, narrativas y adaptaciones.',
    'culture',
    'Clapperboard',
    [...culture],
  ),
];
