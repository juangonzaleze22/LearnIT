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
      { en: 'nonetheless', es: 'sin embargo', image: img('counterclockwise_arrows_button_3d.png') },
      { en: 'whereas', es: 'mientras que', image: img('currency_exchange_3d.png') },
      { en: 'valid', es: 'válido', image: img('identification_card_3d.png') },
      { en: 'flawed', es: 'defectuoso', image: img('cross_mark_3d.png') },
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
      {
        en: 'The argument is valid, whereas the conclusion is not.',
        es: 'El argumento es válido, mientras que la conclusión no lo es.',
      },
      {
        en: 'Nonetheless, the evidence remains inconclusive.',
        es: 'No obstante, la evidencia sigue sin ser concluyente.',
      },
      {
        en: 'Granted, the plan is flawed, but it is the best option.',
        es: 'Cierto, el plan tiene fallos, pero es la mejor opción.',
      },
    ],
    readings: [
      {
        question:
          'The author writes: "Granted, the sample was small; nevertheless, the pattern held across three regions." What is the attitude of the author?',
        options: ['Cautiously supportive', 'Openly hostile', 'Completely indifferent'],
        correctIndex: 0,
        explanation: 'Concede una limitación y aun así defiende el patrón: apoyo cauteloso.',
      },
      {
        question:
          '"Critics claim the reform is too costly. However, similar reforms have cut waiting times in half." What is the writer doing?',
        options: [
          'Acknowledging a criticism and responding to it.',
          'Agreeing that the reform is pointless.',
          'Changing the subject completely.',
        ],
        correctIndex: 0,
        explanation: 'Recoge la objeción y responde con un argumento contrario.',
      },
      {
        question:
          '"Although the sample was small, the findings were replicated in three countries." What is the main point?',
        options: [
          'The findings are probably reliable despite a limitation.',
          'The study proves nothing.',
          'The sample was very large.',
        ],
        correctIndex: 0,
        explanation:
          'Aunque el muestreo era pequeño, la replicación en varios países refuerza los resultados.',
      },
    ],
    clozes: [
      {
        question: '___ the criticism, the team delivered on time.',
        options: ['Notwithstanding', 'Despite of', 'Although'],
        correctIndex: 0,
        explanation:
          '"Notwithstanding" va seguido de un sustantivo; "despite of" es incorrecto y "although" pide una cláusula.',
      },
      {
        question: 'The proposal has merit; ___, the costs are too high.',
        options: ['however', 'although', 'despite'],
        correctIndex: 0,
        explanation: '"However" marca el contraste entre oraciones.',
      },
      {
        question: 'The proposal, ___ ambitious, is feasible.',
        options: ['albeit', 'however', 'despite'],
        correctIndex: 0,
        explanation:
          '"Albeit" introduce un adjetivo o frase sin verbo conjugado.',
      },
    ],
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
      { en: 'explicitly', es: 'explícitamente', image: img('books_3d.png') },
      { en: 'unlikely', es: 'improbable', image: img('cross_mark_3d.png') },
      { en: 'roughly', es: 'aproximadamente', image: img('counterclockwise_arrows_button_3d.png') },
      { en: 'widely', es: 'ampliamente', image: img('globe_with_meridians_3d.png') },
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
      {
        en: 'The figures suggest, rather than prove, a connection.',
        es: 'Las cifras sugieren, más que prueban, una relación.',
      },
      {
        en: 'It is unlikely that the policy will succeed on its own.',
        es: 'Es improbable que la política funcione por sí sola.',
      },
      {
        en: 'The claim is widely accepted, but the evidence is thin.',
        es: 'La afirmación está ampliamente aceptada, pero la evidencia es escasa.',
      },
    ],
    readings: [
      {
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
      {
        question:
          '"He is reportedly considering leaving the company." What does "reportedly" imply?',
        options: [
          'The writer has not confirmed it personally.',
          'The fact is completely certain.',
          'He publicly announced it.',
        ],
        correctIndex: 0,
        explanation: '"Reportedly" atribuye la información a terceros sin confirmarla.',
      },
      {
        question:
          '"Despite the tentative agreement, both sides remain wary." Why is the agreement called tentative?',
        options: ['It is provisional and not final.', 'It is illegal.', 'It was signed years ago.'],
        correctIndex: 0,
        explanation: '"Tentative" significa provisional.',
      },
    ],
    clozes: [
      {
        question: 'The minister ___ knew about the deal, though she denies it.',
        options: ['presumably', 'presumable', 'presuming'],
        correctIndex: 0,
        explanation: 'Necesitamos un adverbio que exprese probabilidad: presumably.',
      },
      {
        question: 'The report is ___, not definitive.',
        options: ['tentative', 'tentatively', 'tentativeness'],
        correctIndex: 0,
        explanation: 'Necesitamos el adjetivo "tentative".',
      },
      {
        question: 'The figures suggest, rather ___ prove, a link.',
        options: ['than', 'that', 'to'],
        correctIndex: 0,
        explanation: 'La estructura es "rather than".',
      },
    ],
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
      { en: 'evidence', es: 'evidencia', image: img('page_facing_up_3d.png') },
      { en: 'context', es: 'contexto', image: img('books_3d.png') },
      { en: 'assumption', es: 'suposición', image: img('identification_card_3d.png') },
      { en: 'interpretation', es: 'interpretación', image: img('label_3d.png') },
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
      {
        en: 'The passage suggests a tension between the two claims.',
        es: 'El pasaje sugiere una tensión entre las dos afirmaciones.',
      },
      {
        en: 'The writer leaves the conclusion deliberately ambiguous.',
        es: 'El autor deja la conclusión deliberadamente ambigua.',
      },
      {
        en: 'Such caveats do not undermine the central argument.',
        es: 'Tales salvedades no socavan el argumento central.',
      },
    ],
    readings: [
      {
        question:
          'The correlation is striking, though we should be wary of reading too much into a single study. What is the author doing?',
        options: ['Qualifying the finding', 'Rejecting the data entirely', 'Changing the topic'],
        correctIndex: 0,
        explanation: '"Though we should be wary" matiza el hallazgo sin rechazarlo.',
      },
      {
        question:
          '"The report stops short of accusing the company of fraud." What does this mean?',
        options: [
          'It implies suspicion without making a direct accusation.',
          'It fully accuses the company.',
          'It defends the company completely.',
        ],
        correctIndex: 0,
        explanation: '"Stops short of" indica que no llega a afirmarlo directamente.',
      },
      {
        question:
          '"The data are suggestive rather than conclusive." How should the results be read?',
        options: ['As hints that need more evidence.', 'As final proof.', 'As irrelevant.'],
        correctIndex: 0,
        explanation: '"Suggestive rather than conclusive" indica indicios, no prueba definitiva.',
      },
    ],
    clozes: [
      {
        question: 'The study rests on an ___ assumption that was never tested.',
        options: ['underlying', 'underlain', 'under'],
        correctIndex: 0,
        explanation: 'El adjetivo que acompaña a "assumption" es "underlying" (subyacente).',
      },
      {
        question: 'The evidence does not ___ the claim.',
        options: ['corroborate', 'corroborates', 'corroborating'],
        correctIndex: 0,
        explanation: 'Después de "does not" usamos la forma base "corroborate".',
      },
      {
        question: 'The wording is deliberately ___ , allowing two readings.',
        options: ['ambiguous', 'ambiguity', 'ambiguously'],
        correctIndex: 0,
        explanation: 'Después de "is" usamos el adjetivo "ambiguous".',
      },
    ],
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
      { en: 'methodology', es: 'metodología', image: img('hammer_and_wrench_3d.png') },
      { en: 'findings', es: 'hallazgos', image: img('label_3d.png') },
      { en: 'literature', es: 'literatura', image: img('newspaper_3d.png') },
      { en: 'peer review', es: 'revisión por pares', image: img('identification_card_3d.png') },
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
      {
        en: 'The study was peer-reviewed before publication.',
        es: 'El estudio fue revisado por pares antes de publicarse.',
      },
      {
        en: 'The methodology section describes how the data were collected.',
        es: 'La sección de metodología describe cómo se recogieron los datos.',
      },
      {
        en: 'The findings are consistent with earlier research.',
        es: 'Los hallazgos son coherentes con investigaciones anteriores.',
      },
    ],
    readings: [
      {
        question:
          'While the hypothesis is plausible, the authors concede that the data are preliminary. What do the authors admit?',
        options: ['The evidence is not final', 'The hypothesis is false', 'The data were fabricated'],
        correctIndex: 0,
        explanation: '"Preliminary" indica que los datos aún no son definitivos.',
      },
      {
        question:
          '"The paper synthesizes twenty years of research on the topic." What does the paper do?',
        options: [
          'It combines and summarises existing studies.',
          'It ignores previous research.',
          'It invents new data.',
        ],
        correctIndex: 0,
        explanation: '"Synthesize" es combinar y resumir fuentes.',
      },
      {
        question:
          'A reviewer asks the authors to substantiate a key claim. What does the reviewer want?',
        options: ['More supporting evidence.', 'A shorter title.', 'A new cover.'],
        correctIndex: 0,
        explanation: '"Substantiate" es aportar pruebas que respalden.',
      },
    ],
    clozes: [
      {
        question: 'Researchers must ___ their sources carefully.',
        options: ['cite', 'site', 'sight'],
        correctIndex: 0,
        explanation: '"Cite" significa citar una fuente; "site" es sitio y "sight" es vista.',
      },
      {
        question: 'The authors ___ that the policy has failed.',
        options: ['contend', 'contends', 'contending'],
        correctIndex: 0,
        explanation: 'Con "the authors" en plural usamos "contend".',
      },
      {
        question: 'The argument is ___ but not yet proven.',
        options: ['plausible', 'plausibility', 'plausibly'],
        correctIndex: 0,
        explanation: 'Usamos el adjetivo "plausible".',
      },
    ],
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
      { en: 'priority', es: 'prioridad', image: img('check_mark_button_3d.png') },
      { en: 'resource', es: 'recurso', image: img('briefcase_3d.png') },
      { en: 'deadline', es: 'fecha límite', image: img('alarm_clock_3d.png') },
      { en: 'stakeholder', es: 'parte interesada', image: img('people_hugging_3d.png') },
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
      {
        en: 'We need to prioritise the most urgent deliverable.',
        es: 'Necesitamos priorizar el entregable más urgente.',
      },
      {
        en: "Let's revisit the budget before making a decision.",
        es: 'Revisemos el presupuesto antes de decidir.',
      },
      {
        en: 'I would like to flag a potential risk early.',
        es: 'Quisiera señalar un riesgo potencial desde el principio.',
      },
    ],
    readings: [
      {
        question:
          'We are at capacity this quarter, so adding the audit would mean dropping a deliverable. What is the speaker highlighting?',
        options: ['A trade-off', 'A promotion', 'A holiday'],
        correctIndex: 0,
        explanation: 'Añadir el trabajo obliga a quitar otro: es un trade-off.',
      },
      {
        question:
          '"We cannot take on another project without extra resources." What is the speaker doing?',
        options: ['Setting a condition.', 'Accepting the project immediately.', 'Changing the subject.'],
        correctIndex: 0,
        explanation: 'Pone una condición para poder aceptar.',
      },
      {
        question:
          '"Let us park that question for now and return to it later." What does "park" mean here?',
        options: ['Postpone the discussion.', 'End the meeting.', 'Reject the idea forever.'],
        correctIndex: 0,
        explanation: '"Park" una idea es dejarla aparcada para más tarde.',
      },
    ],
    clozes: [
      {
        question: 'Please ___ the issue to the legal team.',
        options: ['escalate', 'escalade', 'scale'],
        correctIndex: 0,
        explanation: 'Escalar un asunto es "escalate"; "escalade" y "scale" no encajan.',
      },
      {
        question: 'There is a ___ between speed and quality.',
        options: ['trade-off', 'trade-offs', 'trading'],
        correctIndex: 0,
        explanation: 'El sustantivo singular es "trade-off".',
      },
      {
        question: 'Let us ___ on the priorities before we commit.',
        options: ['align', 'alignment', 'aligned'],
        correctIndex: 0,
        explanation: 'Después de "let us" usamos la forma base "align".',
      },
    ],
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
      { en: 'apology', es: 'disculpa', image: img('speech_balloon_3d.png') },
      { en: 'reputation', es: 'reputación', image: img('glowing_star_3d.png') },
      { en: 'statement', es: 'declaración', image: img('microphone_3d.png') },
      { en: 'stakeholder', es: 'parte interesada', image: img('people_hugging_3d.png') },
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
      {
        en: 'We need to issue a clear statement as soon as possible.',
        es: 'Necesitamos emitir una declaración clara cuanto antes.',
      },
      {
        en: 'The company apologised and promised to compensate customers.',
        es: 'La empresa se disculpó y prometió compensar a los clientes.',
      },
      {
        en: 'A transparent response can help rebuild trust.',
        es: 'Una respuesta transparente puede ayudar a reconstruir la confianza.',
      },
    ],
    readings: [
      {
        question:
          'The CEO apologised, but the pushback continued. What does "pushback" mean here?',
        options: ['Public resistance', 'A refund', 'A promotion'],
        correctIndex: 0,
        explanation: '"Pushback" es la resistencia o el rechazo del público.',
      },
      {
        question:
          '"The company was forced to walk back its claim after experts found errors." What happened?',
        options: [
          'It publicly withdrew or softened its claim.',
          'It repeated the claim louder.',
          'It bought more experts.',
        ],
        correctIndex: 0,
        explanation: '"Walk back" es retractarse o matizar una afirmación.',
      },
      {
        question:
          '"The apology came too late to prevent serious fallout." What does "fallout" refer to?',
        options: ['The negative consequences.', 'A cloud in the sky.', 'An accounting error.'],
        correctIndex: 0,
        explanation: '"Fallout" son las repercusiones negativas.',
      },
    ],
    clozes: [
      {
        question: 'The board demanded full ___ for the losses.',
        options: ['accountability', 'accountable', 'account'],
        correctIndex: 0,
        explanation: 'Tras "full" necesitamos el sustantivo "accountability".',
      },
      {
        question: 'We must ___ the reputational fallout.',
        options: ['mitigate', 'mitigates', 'mitigating'],
        correctIndex: 0,
        explanation: 'Después de "must" usamos la forma base "mitigate".',
      },
      {
        question: 'She issued a short ___ explaining the delay.',
        options: ['statement', 'state', 'stating'],
        correctIndex: 0,
        explanation: 'El sustantivo es "statement" (declaración).',
      },
    ],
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
      { en: 'accountability', es: 'rendición de cuentas', image: img('page_facing_up_3d.png') },
      { en: 'conflict of interest', es: 'conflicto de interés', image: img('currency_exchange_3d.png') },
      { en: 'misconduct', es: 'mala conducta', image: img('cross_mark_3d.png') },
      { en: 'obligation', es: 'obligación', image: img('books_3d.png') },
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
      {
        en: 'The report exposed serious misconduct within the department.',
        es: 'El informe sacó a la luz una mala conducta grave en el departamento.',
      },
      {
        en: 'Public officials have an obligation to act in the public interest.',
        es: 'Los cargos públicos tienen la obligación de actuar en el interés público.',
      },
      {
        en: 'There is a clear conflict of interest in this decision.',
        es: 'Hay un claro conflicto de interés en esta decisión.',
      },
    ],
    readings: [
      {
        question:
          'The board knew of the risks but chose not to inform patients. What does this describe?',
        options: ['A breach of consent', 'A routine audit', 'A refund policy'],
        correctIndex: 0,
        explanation: 'Ocultar riesgos a los pacientes rompe el consentimiento informado.',
      },
      {
        question:
          '"The judge owned shares in the company, so he withdrew from the case." What issue did he avoid?',
        options: ['A conflict of interest.', 'A grammar mistake.', 'A budget cut.'],
        correctIndex: 0,
        explanation: 'Tener intereses en una de las partes es un conflicto de interés.',
      },
      {
        question:
          '"Ignoring the warning was not merely a mistake; it was gross negligence." How serious is the accusation?',
        options: ['Very serious, beyond a simple error.', 'Unimportant.', 'A minor misunderstanding.'],
        correctIndex: 0,
        explanation: '"Gross negligence" es una negligencia muy grave.',
      },
    ],
    clozes: [
      {
        question: 'The court found the company ___ for the damage.',
        options: ['liable', 'libel', 'reliable'],
        correctIndex: 0,
        explanation: '"Liable" significa legalmente responsable; "libel" es difamación y "reliable" es fiable.',
      },
      {
        question: 'The company denied any ___ in the scandal.',
        options: ['wrongdoing', 'wrong do', 'wrongly'],
        correctIndex: 0,
        explanation: 'El sustantivo es "wrongdoing" (conducta indebida).',
      },
      {
        question: 'We must ___ the principles we claim to value.',
        options: ['uphold', 'upheld', 'upholding'],
        correctIndex: 0,
        explanation: 'Después de "must" usamos la forma base "uphold".',
      },
    ],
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
      { en: 'appeal', es: 'apelación', image: img('counterclockwise_arrows_button_3d.png') },
      { en: 'compliance', es: 'cumplimiento', image: img('check_mark_button_3d.png') },
      { en: 'amendment', es: 'enmienda', image: img('label_3d.png') },
      { en: 'enforce', es: 'hacer cumplir', image: img('hammer_and_wrench_3d.png') },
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
      {
        en: "The court's ruling was upheld on appeal.",
        es: 'El fallo del tribunal se confirmó en apelación.',
      },
      {
        en: 'The new law will be strictly enforced.',
        es: 'La nueva ley se aplicará estrictamente.',
      },
      {
        en: 'MPs voted on the proposed amendment yesterday.',
        es: 'Los diputados votaron ayer sobre la enmienda propuesta.',
      },
    ],
    readings: [
      {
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
      {
        question:
          '"The ruling was overturned on appeal." What happened to the original decision?',
        options: [
          'A higher court reversed it.',
          'It became permanent.',
          'It was never appealed.',
        ],
        correctIndex: 0,
        explanation: '"Overturn on appeal" es revocar una decisión en apelación.',
      },
      {
        question:
          '"The government faces pressure to amend the law." What is being requested?',
        options: [
          'A change to the legislation.',
          'A complete cancellation of the court.',
          'A new election.',
        ],
        correctIndex: 0,
        explanation: '"Amend" significa modificar o enmendar la ley.',
      },
    ],
    clozes: [
      {
        question: 'The new ___ will take effect in January.',
        options: ['statute', 'statue', 'status'],
        correctIndex: 0,
        explanation: 'Una ley es un "statute"; "statue" es estatua y "status" es estado.',
      },
      {
        question: 'The government must ___ the new regulations.',
        options: ['enforce', 'enforces', 'enforcing'],
        correctIndex: 0,
        explanation: 'Después de "must" usamos la forma base "enforce".',
      },
      {
        question: 'The proposal remains deeply ___.',
        options: ['contentious', 'content', 'contention'],
        correctIndex: 0,
        explanation: 'El adjetivo es "contentious" (polémico).',
      },
    ],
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
      { en: 'mocking', es: 'burlón', image: img('warning_3d.png') },
      { en: 'literal', es: 'literal', image: img('page_facing_up_3d.png') },
      { en: 'nuance', es: 'matiz', image: img('microphone_3d.png') },
      { en: 'tone', es: 'tono', image: img('musical_notes_3d.png') },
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
      {
        en: 'Her tone was mocking rather than serious.',
        es: 'Su tono era burlón más que serio.',
      },
      {
        en: "You shouldn't take his remark literally.",
        es: 'No deberías tomar su comentario al pie de la letra.',
      },
      {
        en: 'The nuance is easy to miss in translation.',
        es: 'El matiz es fácil de pasar por alto en la traducción.',
      },
    ],
    readings: [
      {
        question:
          'After the fourth delay, he said, "Well, this is going splendidly." What is the speaker doing?',
        options: ['Using irony to criticise', 'Genuinely celebrating', 'Asking for help'],
        correctIndex: 0,
        explanation: 'Decir "splendidly" tras cuatro retrasos es ironía crítica.',
      },
      {
        question:
          '"Oh, brilliant. Another meeting that could have been an email." What is the speaker expressing?',
        options: ['Sarcastic irritation.', 'Genuine admiration.', 'Formal agreement.'],
        correctIndex: 0,
        explanation: 'Decir "brilliant" ante algo molesto es sarcasmo.',
      },
      {
        question:
          '"He called the hurricane a bit of weather." What device is he using?',
        options: ['Understatement.', 'Hyperbole.', 'Euphemism.'],
        correctIndex: 0,
        explanation: 'Minimizar un huracán como "a bit of weather" es atenuación.',
      },
    ],
    clozes: [
      {
        question: 'Saying "let you go" instead of "fire you" is a(n) ___.',
        options: ['euphemism', 'euphemist', 'euphoria'],
        correctIndex: 0,
        explanation: 'Un eufemismo suaviza una expresión dura: euphemism.',
      },
      {
        question: 'His ___ tone made it hard to tell whether he was serious.',
        options: ['deadpan', 'deadpans', 'deadpanning'],
        correctIndex: 0,
        explanation: 'El adjetivo es "deadpan" (impasible).',
      },
      {
        question: 'The phrase should not be taken ___ ; it was a joke.',
        options: ['literally', 'literal', 'literalness'],
        correctIndex: 0,
        explanation: 'Usamos el adverbio "literally".',
      },
    ],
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
      { en: 'spill the beans', es: 'revelar el secreto', image: img('label_3d.png') },
      { en: 'break the ice', es: 'romper el hielo', image: img('cloud_with_snow_3d.png') },
      { en: 'once in a blue moon', es: 'muy de vez en cuando', image: img('crescent_moon_3d.png') },
      { en: 'on the same page', es: 'en sintonía', image: img('books_3d.png') },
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
      {
        en: "Let's break the ice with a quick introduction.",
        es: 'Rompamos el hielo con una breve presentación.',
      },
      {
        en: 'She spilled the beans about the surprise party.',
        es: 'Ella soltó la liebre sobre la fiesta sorpresa.',
      },
      {
        en: 'We only meet once in a blue moon.',
        es: 'Solo nos vemos muy de vez en cuando.',
      },
    ],
    readings: [
      {
        question:
          'Everyone knew the project was over budget, but no one addressed the elephant in the room. What had nobody done?',
        options: ['Raised the obvious problem', 'Left the building', 'Hired an elephant'],
        correctIndex: 0,
        explanation:
          '"The elephant in the room" es el problema evidente que todos evitan mencionar.',
      },
      {
        question:
          '"Let us make sure we are on the same page before the launch." What does the speaker want?',
        options: ['Shared understanding.', 'A printed document.', 'A new plan.'],
        correctIndex: 0,
        explanation: '"On the same page" es estar de acuerdo o alineados.',
      },
      {
        question: '"That was the last straw." How did the speaker feel?',
        options: [
          'They reached the limit of their patience.',
          'They were delighted.',
          'They were indifferent.',
        ],
        correctIndex: 0,
        explanation: 'El colmo de una situación insostenible es "the last straw".',
      },
    ],
    clozes: [
      {
        question: 'The new cafe is a far ___ from the old one.',
        options: ['cry', 'call', 'shout'],
        correctIndex: 0,
        explanation: 'La expresión es "a far cry from" (muy lejos de).',
      },
      {
        question: 'Let us ___ the bullet and announce the delay.',
        options: ['bite', 'bit', 'biting'],
        correctIndex: 0,
        explanation: 'Después de "let us" usamos la forma base "bite".',
      },
      {
        question: 'Nobody mentioned the budget cuts, the elephant ___ the room.',
        options: ['in', 'on', 'at'],
        correctIndex: 0,
        explanation: 'La expresión es "the elephant in the room".',
      },
    ],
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
