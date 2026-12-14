import { buildAdvancedUnit, img } from './builders';
import type { LessonSpec, UnitSeed } from './types';

const argumentation: LessonSpec[] = [
  {
    slug: 'c1-argumentation-l1-conceding-rebutting',
    title: 'Conceding and rebutting',
    description: 'Concede un punto y refútalo con precisión y registro formal.',
    minutes: 14,
    words: [
      { en: 'albeit', es: 'aunque, si bien', image: img('page_facing_up_3d.png') },
      { en: 'notwithstanding', es: 'no obstante', image: img('compass_3d.png') },
      { en: 'granted', es: 'concedido, cierto', image: img('check_mark_button_3d.png') },
      { en: 'refute', es: 'refutar', image: img('warning_3d.png') },
      { en: 'concede', es: 'conceder, admitir', image: img('handshake_3d.png') },
      { en: 'premise', es: 'premisa', image: img('thinking_face_3d.png') },
      { en: 'rebuttal', es: 'réplica, refutación', image: img('microphone_3d.png') },
      { en: 'that said', es: 'dicho esto', image: img('speech_balloon_3d.png') },
    ],
    phrases: [
      {
        en: 'Granted, the data is limited, but the trend is clear.',
        es: 'Cierto, los datos son limitados, pero la tendencia es clara.',
      },
      {
        en: 'The proposal, albeit ambitious, is feasible.',
        es: 'La propuesta, aunque ambiciosa, es viable.',
      },
      {
        en: 'Notwithstanding these concerns, I would still proceed.',
        es: 'No obstante estas preocupaciones, yo seguiría adelante.',
      },
    ],
    reading: {
      question:
        'The author writes: "Granted, the sample was small; nevertheless, the pattern held across three regions." What is the attitude of the author?',
      options: ['Cautiously supportive', 'Openly hostile', 'Completely indifferent'],
      correctIndex: 0,
      explanation: 'Concede una limitación y aun así defiende el patrón: apoyo cauteloso.',
    },
    cloze: {
      question: '___ the criticism, the team delivered on time.',
      options: ['Notwithstanding', 'Despite of', 'Although'],
      correctIndex: 0,
      explanation:
        '"Notwithstanding" va seguido de un sustantivo; "despite of" es incorrecto y "although" pide una cláusula.',
    },
    distractors: ['so', 'very'],
  },
  {
    slug: 'c1-argumentation-l2-hedging-precision',
    title: 'Hedging and precision',
    description: 'Matiza afirmaciones con adverbios de cautela y distancia.',
    minutes: 14,
    words: [
      { en: 'ostensibly', es: 'aparentemente', image: img('thinking_face_3d.png') },
      { en: 'arguably', es: 'podría decirse', image: img('speech_balloon_3d.png') },
      { en: 'purportedly', es: 'supuestamente', image: img('identification_card_3d.png') },
      { en: 'allegedly', es: 'presuntamente', image: img('warning_3d.png') },
      { en: 'tentative', es: 'provisional', image: img('page_facing_up_3d.png') },
      { en: 'evidently', es: 'evidentemente', image: img('check_mark_button_3d.png') },
      { en: 'presumably', es: 'presumiblemente', image: img('compass_3d.png') },
      { en: 'implicitly', es: 'implícitamente', image: img('label_3d.png') },
    ],
    phrases: [
      {
        en: 'The measure is ostensibly aimed at safety.',
        es: 'La medida, aparentemente, busca la seguridad.',
      },
      {
        en: 'This is arguably the most important ruling this year.',
        es: 'Podría decirse que es el fallo más importante del año.',
      },
      {
        en: 'The report allegedly ignored key evidence.',
        es: 'Según se alega, el informe ignoró pruebas clave.',
      },
    ],
    reading: {
      question:
        'The company ostensibly cut prices to help families, though profits rose sharply. What does "ostensibly" suggest?',
      options: [
        'The stated reason may not be the real one',
        'The prices were raised instead',
        'The company lost money',
      ],
      correctIndex: 0,
      explanation: 'Sugiere que el motivo declarado puede no ser el real.',
    },
    cloze: {
      question: 'The minister ___ knew about the deal, though she denies it.',
      options: ['presumably', 'presumable', 'presuming'],
      correctIndex: 0,
      explanation: 'Necesitamos un adverbio que exprese probabilidad: presumably.',
    },
    distractors: ['maybe', 'quite'],
  },
];

const academic: LessonSpec[] = [
  {
    slug: 'c1-academic-l1-reading-between-lines',
    title: 'Reading between the lines',
    description: 'Deduce implicaciones y detecta matices en textos densos.',
    minutes: 14,
    words: [
      { en: 'infer', es: 'inferir, deducir', image: img('thinking_face_3d.png') },
      { en: 'implication', es: 'implicación', image: img('speech_balloon_3d.png') },
      { en: 'caveat', es: 'salvedad, advertencia', image: img('warning_3d.png') },
      { en: 'scrutiny', es: 'escrutinio', image: img('microphone_3d.png') },
      { en: 'underlying', es: 'subyacente', image: img('globe_with_meridians_3d.png') },
      { en: 'ambiguous', es: 'ambiguo', image: img('compass_3d.png') },
      { en: 'elusive', es: 'esquivo, difícil de definir', image: img('cloud_3d.png') },
      { en: 'corroborate', es: 'corroborar', image: img('check_mark_button_3d.png') },
    ],
    phrases: [
      {
        en: 'The results imply a link, though not causation.',
        es: 'Los resultados implican una relación, aunque no causalidad.',
      },
      {
        en: 'The author adds a caveat about the sample size.',
        es: 'El autor añade una salvedad sobre el tamaño de la muestra.',
      },
      {
        en: 'The evidence failed to corroborate the claim.',
        es: 'Las pruebas no lograron corroborar la afirmación.',
      },
    ],
    reading: {
      question:
        'The correlation is striking, though we should be wary of reading too much into a single study. What is the author doing?',
      options: ['Qualifying the finding', 'Rejecting the data entirely', 'Changing the topic'],
      correctIndex: 0,
      explanation: '"Though we should be wary" matiza el hallazgo sin rechazarlo.',
    },
    cloze: {
      question: 'The study rests on an ___ assumption that was never tested.',
      options: ['underlying', 'underlain', 'under'],
      correctIndex: 0,
      explanation: 'El adjetivo que acompaña a "assumption" es "underlying" (subyacente).',
    },
    distractors: ['main', 'only'],
  },
  {
    slug: 'c1-academic-l2-academic-conventions',
    title: 'Academic conventions',
    description: 'Fundamenta, cita y sintetiza como en un artículo académico.',
    minutes: 14,
    words: [
      { en: 'substantiate', es: 'fundamentar, respaldar', image: img('check_mark_button_3d.png') },
      { en: 'contend', es: 'sostener, argumentar', image: img('microphone_3d.png') },
      { en: 'empirical', es: 'empírico', image: img('microbe_3d.png') },
      { en: 'cite', es: 'citar', image: img('page_facing_up_3d.png') },
      { en: 'paraphrase', es: 'parafrasear', image: img('speech_balloon_3d.png') },
      { en: 'synthesize', es: 'sintetizar', image: img('books_3d.png') },
      { en: 'plausible', es: 'plausible', image: img('thinking_face_3d.png') },
      { en: 'rigorous', es: 'riguroso', image: img('compass_3d.png') },
    ],
    phrases: [
      {
        en: 'The authors substantiate their claim with two experiments.',
        es: 'Los autores respaldan su afirmación con dos experimentos.',
      },
      {
        en: 'She contends that the policy has failed.',
        es: 'Ella sostiene que la política ha fracasado.',
      },
      {
        en: 'The argument is plausible but not yet proven.',
        es: 'El argumento es plausible pero aún no está probado.',
      },
    ],
    reading: {
      question:
        'While the hypothesis is plausible, the authors concede that the data are preliminary. What do the authors admit?',
      options: ['The evidence is not final', 'The hypothesis is false', 'The data were fabricated'],
      correctIndex: 0,
      explanation: '"Preliminary" indica que los datos aún no son definitivos.',
    },
    cloze: {
      question: 'Researchers must ___ their sources carefully.',
      options: ['cite', 'site', 'sight'],
      correctIndex: 0,
      explanation: '"Cite" significa citar una fuente; "site" es sitio y "sight" es vista.',
    },
    distractors: ['quote', 'check'],
  },
];

const professional: LessonSpec[] = [
  {
    slug: 'c1-professional-l1-high-stakes-meetings',
    title: 'High-stakes meetings',
    description: 'Negocia prioridades, recursos y decisiones bajo presión.',
    minutes: 14,
    words: [
      { en: 'leverage', es: 'aprovechar, influir', image: img('hammer_and_wrench_3d.png') },
      { en: 'alignment', es: 'alineación', image: img('compass_3d.png') },
      { en: 'trade-off', es: 'compensación, equilibrio', image: img('currency_exchange_3d.png') },
      { en: 'bandwidth', es: 'capacidad, disponibilidad', image: img('antenna_bars_3d.png') },
      { en: 'contingency', es: 'contingencia', image: img('warning_3d.png') },
      { en: 'deliverable', es: 'entregable', image: img('page_facing_up_3d.png') },
      { en: 'escalate', es: 'escalar un asunto', image: img('up_arrow_3d.png') },
      { en: 'streamline', es: 'agilizar, optimizar', image: img('clockwise_vertical_arrows_3d.png') },
    ],
    phrases: [
      {
        en: 'Let us align on the priorities before we commit.',
        es: 'Alineemos las prioridades antes de comprometernos.',
      },
      {
        en: 'There is a trade-off between speed and quality.',
        es: 'Hay un equilibrio entre velocidad y calidad.',
      },
      {
        en: 'We need a contingency plan in case the supplier fails.',
        es: 'Necesitamos un plan de contingencia por si falla el proveedor.',
      },
    ],
    reading: {
      question:
        'We are at capacity this quarter, so adding the audit would mean dropping a deliverable. What is the speaker highlighting?',
      options: ['A trade-off', 'A promotion', 'A holiday'],
      correctIndex: 0,
      explanation: 'Añadir el trabajo obliga a quitar otro: es un trade-off.',
    },
    cloze: {
      question: 'Please ___ the issue to the legal team.',
      options: ['escalate', 'escalade', 'scale'],
      correctIndex: 0,
      explanation: 'Escalar un asunto es "escalate"; "escalade" y "scale" no encajan.',
    },
    distractors: ['send', 'raise'],
  },
  {
    slug: 'c1-professional-l2-crisis-communication',
    title: 'Crisis communication',
    description: 'Gestiona retractaciones, reputación y transparencia.',
    minutes: 14,
    words: [
      { en: 'pushback', es: 'resistencia, rechazo', image: img('no_entry_3d.png') },
      { en: 'fallout', es: 'repercusiones', image: img('cloud_with_lightning_3d.png') },
      { en: 'mitigate', es: 'mitigar', image: img('hammer_and_wrench_3d.png') },
      {
        en: 'walk back',
        es: 'retractarse, matizar',
        image: img('counterclockwise_arrows_button_3d.png'),
      },
      { en: 'damage control', es: 'control de daños', image: img('adhesive_bandage_3d.png') },
      { en: 'transparency', es: 'transparencia', image: img('window_3d.png') },
      { en: 'accountability', es: 'responsabilidad', image: img('check_mark_button_3d.png') },
      { en: 'redress', es: 'reparación, resarcimiento', image: img('handshake_3d.png') },
    ],
    phrases: [
      {
        en: 'The company walked back its earlier statement.',
        es: 'La empresa se retractó de su declaración anterior.',
      },
      {
        en: 'We need to mitigate the reputational fallout.',
        es: 'Necesitamos mitigar las repercusiones reputacionales.',
      },
      {
        en: 'Transparency is the fastest route to accountability.',
        es: 'La transparencia es el camino más rápido hacia la responsabilidad.',
      },
    ],
    reading: {
      question:
        'The CEO apologised, but the pushback continued. What does "pushback" mean here?',
      options: ['Public resistance', 'A refund', 'A promotion'],
      correctIndex: 0,
      explanation: '"Pushback" es la resistencia o el rechazo del público.',
    },
    cloze: {
      question: 'The board demanded full ___ for the losses.',
      options: ['accountability', 'accountable', 'account'],
      correctIndex: 0,
      explanation: 'Tras "full" necesitamos el sustantivo "accountability".',
    },
    distractors: ['answer', 'reason'],
  },
];

const ethics: LessonSpec[] = [
  {
    slug: 'c1-ethics-l1-ethics-responsibility',
    title: 'Ethics and responsibility',
    description: 'Debate sobre integridad, consentimiento y abuso de poder.',
    minutes: 14,
    words: [
      { en: 'integrity', es: 'integridad', image: img('check_mark_button_3d.png') },
      { en: 'culpability', es: 'culpabilidad', image: img('warning_3d.png') },
      { en: 'whistleblower', es: 'denunciante', image: img('microphone_3d.png') },
      { en: 'dilemma', es: 'dilema', image: img('compass_3d.png') },
      { en: 'uphold', es: 'defender, respetar', image: img('handshake_3d.png') },
      { en: 'breach', es: 'incumplimiento, violación', image: img('broken_chain_3d.png') },
      { en: 'consent', es: 'consentimiento', image: img('identification_card_3d.png') },
      { en: 'ethical', es: 'ético', image: img('thinking_face_3d.png') },
    ],
    phrases: [
      {
        en: 'A whistleblower exposed the breach of trust.',
        es: 'Un denunciante sacó a la luz la ruptura de confianza.',
      },
      {
        en: 'We must uphold the principles we claim to value.',
        es: 'Debemos defender los principios que decimos valorar.',
      },
      {
        en: 'Informed consent is non-negotiable.',
        es: 'El consentimiento informado no es negociable.',
      },
    ],
    reading: {
      question:
        'The board knew of the risks but chose not to inform patients. What does this describe?',
      options: ['A breach of consent', 'A routine audit', 'A refund policy'],
      correctIndex: 0,
      explanation: 'Ocultar riesgos a los pacientes rompe el consentimiento informado.',
    },
    cloze: {
      question: 'The court found the company ___ for the damage.',
      options: ['liable', 'libel', 'reliable'],
      correctIndex: 0,
      explanation: '"Liable" significa legalmente responsable; "libel" es difamación y "reliable" es fiable.',
    },
    distractors: ['guilty', 'charged'],
  },
  {
    slug: 'c1-ethics-l2-law-public-debate',
    title: 'Law and public debate',
    description: 'Analiza fallos, precedentes y debates legislativos.',
    minutes: 14,
    words: [
      { en: 'precedent', es: 'precedente', image: img('classical_building_3d.png') },
      { en: 'ruling', es: 'fallo, decisión', image: img('page_facing_up_3d.png') },
      { en: 'scrutinize', es: 'examinar con detalle', image: img('microphone_3d.png') },
      { en: 'contentious', es: 'polémico', image: img('warning_3d.png') },
      { en: 'unprecedented', es: 'sin precedentes', image: img('glowing_star_3d.png') },
      { en: 'legislate', es: 'legislar', image: img('identification_card_3d.png') },
      { en: 'judiciary', es: 'poder judicial', image: img('classical_building_3d.png') },
      { en: 'statute', es: 'estatuto, ley', image: img('books_3d.png') },
    ],
    phrases: [
      {
        en: 'The ruling sets a dangerous precedent.',
        es: 'El fallo sienta un precedente peligroso.',
      },
      {
        en: 'The proposal remains deeply contentious.',
        es: 'La propuesta sigue siendo muy polémica.',
      },
      {
        en: 'The court scrutinized the evidence for months.',
        es: 'El tribunal examinó las pruebas durante meses.',
      },
    ],
    reading: {
      question:
        'The decision is unprecedented, and critics warn it could set a precedent. What are the critics worried about?',
      options: [
        'Future cases relying on this ruling',
        'The court closing down',
        'A change in the weather',
      ],
      correctIndex: 0,
      explanation: 'Un precedente condiciona casos futuros.',
    },
    cloze: {
      question: 'The new ___ will take effect in January.',
      options: ['statute', 'statue', 'status'],
      correctIndex: 0,
      explanation: 'Una ley es un "statute"; "statue" es estatua y "status" es estado.',
    },
    distractors: ['very', 'quite'],
  },
];

const culture: LessonSpec[] = [
  {
    slug: 'c1-culture-l1-tone-irony',
    title: 'Tone and irony',
    description: 'Detecta ironía, sarcasmo y atenuación en el habla real.',
    minutes: 14,
    words: [
      { en: 'deadpan', es: 'impasible, sin expresión', image: img('speech_balloon_3d.png') },
      { en: 'sarcasm', es: 'sarcasmo', image: img('speech_balloon_3d.png') },
      { en: 'tongue-in-cheek', es: 'irónico, en broma', image: img('grinning_face_3d.png') },
      { en: 'understatement', es: 'atenuación', image: img('compass_3d.png') },
      { en: 'euphemism', es: 'eufemismo', image: img('label_3d.png') },
      { en: 'subtlety', es: 'sutileza', image: img('thinking_face_3d.png') },
      { en: 'irony', es: 'ironía', image: img('performing_arts_3d.png') },
      { en: 'facetious', es: 'jocoso, poco serio', image: img('party_popper_3d.png') },
    ],
    phrases: [
      {
        en: 'He said it in a deadpan tone, so nobody laughed.',
        es: 'Lo dijo con un tono impasible, así que nadie se rió.',
      },
      {
        en: 'Calling that a minor setback is quite an understatement.',
        es: 'Llamar a eso un pequeño contratiempo es quedarse corto.',
      },
      {
        en: 'Her remark was tongue-in-cheek, not literal.',
        es: 'Su comentario era irónico, no literal.',
      },
    ],
    reading: {
      question:
        'After the fourth delay, he said, "Well, this is going splendidly." What is the speaker doing?',
      options: ['Using irony to criticise', 'Genuinely celebrating', 'Asking for help'],
      correctIndex: 0,
      explanation: 'Decir "splendidly" tras cuatro retrasos es ironía crítica.',
    },
    cloze: {
      question: 'Saying "let you go" instead of "fire you" is a(n) ___.',
      options: ['euphemism', 'euphemist', 'euphoria'],
      correctIndex: 0,
      explanation: 'Un eufemismo suaviza una expresión dura: euphemism.',
    },
    distractors: ['idiom', 'insult'],
  },
  {
    slug: 'c1-culture-l2-idioms-allusion',
    title: 'Idioms and allusion',
    description: 'Interpreta expresiones idiomáticas y referencias culturales.',
    minutes: 14,
    words: [
      { en: 'bite the bullet', es: 'armarse de valor', image: img('hammer_and_wrench_3d.png') },
      {
        en: 'the elephant in the room',
        es: 'el tema incómodo obvio',
        image: img('thinking_face_3d.png'),
      },
      { en: 'throw shade', es: 'lanzar indirectas', image: img('speech_balloon_3d.png') },
      { en: 'a far cry from', es: 'muy lejos de', image: img('compass_3d.png') },
      { en: 'read the room', es: 'captar el ambiente', image: img('people_hugging_3d.png') },
      { en: 'the last straw', es: 'el colmo', image: img('broken_chain_3d.png') },
      { en: 'cut corners', es: 'hacer las cosas a medias', image: img('hammer_and_wrench_3d.png') },
      { en: 'water under the bridge', es: 'agua pasada', image: img('droplet_3d.png') },
    ],
    phrases: [
      {
        en: 'Let us just bite the bullet and announce the delay.',
        es: 'Armémonos de valor y anunciemos el retraso.',
      },
      {
        en: 'Nobody mentioned the budget cuts, the elephant in the room.',
        es: 'Nadie mencionó los recortes, el tema incómodo evidente.',
      },
      {
        en: 'Her comment was water under the bridge.',
        es: 'Su comentario era agua pasada.',
      },
    ],
    reading: {
      question:
        'Everyone knew the project was over budget, but no one addressed the elephant in the room. What had nobody done?',
      options: ['Raised the obvious problem', 'Left the building', 'Hired an elephant'],
      correctIndex: 0,
      explanation:
        '"The elephant in the room" es el problema evidente que todos evitan mencionar.',
    },
    cloze: {
      question: 'The new cafe is a far ___ from the old one.',
      options: ['cry', 'call', 'shout'],
      correctIndex: 0,
      explanation: 'La expresión es "a far cry from" (muy lejos de).',
    },
    distractors: ['very', 'quite'],
  },
];

export const c1CategoryUnits: UnitSeed[] = [
  buildAdvancedUnit(
    'c1-u1-argumentation',
    'Argumentación avanzada',
    'Conceder, refutar y matizar con precisión.',
    'opinion',
    'Scale',
    [...argumentation],
  ),
  buildAdvancedUnit(
    'c1-u2-academic',
    'Pensamiento académico',
    'Inferencia, citas y escritura académica.',
    'studies',
    'GraduationCap',
    [...academic],
  ),
  buildAdvancedUnit(
    'c1-u3-professional',
    'Comunicación profesional',
    'Reuniones decisivas y gestión de crisis.',
    'work',
    'Briefcase',
    [...professional],
  ),
  buildAdvancedUnit(
    'c1-u4-ethics',
    'Ética, derecho y sociedad',
    'Responsabilidad, fallos y debate público.',
    'society',
    'FileText',
    [...ethics],
  ),
  buildAdvancedUnit(
    'c1-u5-culture',
    'Ironía y registro',
    'Tono, ironía e idiomas figurados.',
    'culture',
    'Clapperboard',
    [...culture],
  ),
];
