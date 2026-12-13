import { ActivityFormat, ActivityType } from '@prisma/client';

interface WordSeed {
  en: string;
  es: string;
  image: string;
}

interface PhraseSeed {
  en: string;
  es: string;
}

interface ReadingSeed {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface LessonSpec {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  words: WordSeed[];
  phrases: PhraseSeed[];
  reading: ReadingSeed;
}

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

export interface A1LessonSeed {
  slug: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  activities: ActivitySeed[];
}

export interface A1UnitSeed {
  slug: string;
  title: string;
  description: string;
  category: string;
  icon: string;
  lessons: A1LessonSeed[];
}

const img = (file: string) => `/art/emoji/${file}`;
const optionId = (index: number) => String.fromCharCode(97 + index);

function rotate<T>(items: T[], offset: number): T[] {
  if (items.length === 0) {
    return [];
  }

  const start = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(start), ...items.slice(0, start)];
}

function imageSelect(
  lessonSlug: string,
  number: number,
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
    audioText: word.en,
    image: word.image,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.IMAGE_SELECT,
    prompt: 'Escucha y elige la imagen.',
    question: 'Toca la imagen que corresponde.',
    audioText: target.en,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: `Piensa en ${target.es}.`,
  };
}

function listenSelect(
  lessonSlug: string,
  number: number,
  target: PhraseSeed,
  phrases: PhraseSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    phrases.filter((phrase) => phrase.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((phrase, index) => ({
    id: optionId(index),
    text: phrase.en,
  }));
  const correctIndex = ordered.findIndex((phrase) => phrase.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.LISTENING,
    format: ActivityFormat.LISTEN_SELECT,
    prompt: 'Escucha y elige la frase.',
    question: '¿Qué frase escuchaste?',
    audioText: target.en,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: 'Escucha la primera palabra de la frase.',
  };
}

function matchPairs(
  lessonSlug: string,
  number: number,
  words: WordSeed[],
): ActivitySeed {
  const pairs = words.slice(0, 5).map((word, index) => ({
    id: `p${index + 1}`,
    left: word.en,
    right: word.es,
  }));

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.VOCABULARY,
    format: ActivityFormat.MATCH_PAIRS,
    prompt: 'Une cada palabra con su significado.',
    question: 'Empareja las palabras en inglés con su traducción.',
    pairs,
    explanation: 'Relaciona cada palabra con su significado.',
    hint: 'Toca una palabra y luego su significado.',
  };
}

function wordBank(
  lessonSlug: string,
  number: number,
  phrase: PhraseSeed,
  extraWords: string[],
): ActivitySeed {
  const parts = phrase.en.replace(/[.!?]$/, '').split(/\s+/);
  const words = parts.map((text, index) => ({
    id: `w${index + 1}`,
    text,
  }));
  const extras = extraWords.map((text, index) => ({
    id: `x${index + 1}`,
    text,
  }));

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.GRAMMAR,
    format: ActivityFormat.WORD_BANK,
    prompt: 'Ordena la frase.',
    question: phrase.es,
    words: [...words, ...extras],
    wordOrder: words.map((word) => word.id),
    explanation: `La frase es "${phrase.en}".`,
    hint: 'Fíjate en el orden natural del español.',
  };
}

function pronunciation(
  lessonSlug: string,
  number: number,
  phrase: PhraseSeed,
): ActivitySeed {
  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.LISTENING,
    format: ActivityFormat.PRONUNCIATION,
    prompt: 'Di la frase en voz alta.',
    question: '',
    targetPhrase: phrase.en,
    translationEs: phrase.es,
    audioText: phrase.en,
    explanation: `Frase útil: ${phrase.es}.`,
    hint: 'Escucha y repite con calma.',
  };
}

function reading(
  lessonSlug: string,
  number: number,
  spec: ReadingSeed,
): ActivitySeed {
  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.READING,
    prompt: 'Lee la situación y responde.',
    question: spec.question,
    options: spec.options.map((text, index) => ({
      id: optionId(index),
      text,
    })),
    correctOptionId: optionId(spec.correctIndex),
    explanation: spec.explanation,
    hint: 'Lee con calma y busca la idea principal.',
  };
}

function meaningChoice(
  lessonSlug: string,
  number: number,
  target: WordSeed,
  words: WordSeed[],
  offset: number,
): ActivitySeed {
  const distractors = rotate(
    words.filter((word) => word.en !== target.en),
    offset,
  ).slice(0, 3);
  const ordered = [...distractors];
  ordered.splice(offset % 4, 0, target);
  const options = ordered.map((word, index) => ({
    id: optionId(index),
    text: word.es,
  }));
  const correctIndex = ordered.findIndex((word) => word.en === target.en);

  return {
    code: `${lessonSlug}-a${number}`,
    type: ActivityType.VOCABULARY,
    prompt: 'Elige el significado correcto.',
    question: `What does "${target.en}" mean?`,
    options,
    correctOptionId: optionId(correctIndex),
    explanation: `${target.en} significa ${target.es}.`,
    hint: `Piensa en ${target.es}.`,
  };
}

function buildLesson(spec: LessonSpec, index: number): A1LessonSeed {
  const firstPhrase = spec.phrases[0];
  const secondPhrase = spec.phrases[1];
  const thirdPhrase = spec.phrases[2];

  return {
    slug: spec.slug,
    title: spec.title,
    description: spec.description,
    estimatedMinutes: spec.minutes,
    activities: [
      imageSelect(spec.slug, 1, spec.words[0], spec.words, index),
      listenSelect(spec.slug, 2, firstPhrase, spec.phrases, index + 1),
      matchPairs(spec.slug, 3, spec.words),
      wordBank(spec.slug, 4, secondPhrase, ['not', 'very']),
      pronunciation(spec.slug, 5, thirdPhrase),
      reading(spec.slug, 6, spec.reading),
      meaningChoice(spec.slug, 7, spec.words[1], spec.words, index + 2),
    ],
  };
}

const home: LessonSpec[] = [
  {
    slug: 'a1-home-l1-my-home',
    title: 'My home',
    description: 'Describe tu casa y los objetos que hay en ella.',
    minutes: 9,
    words: [
      { en: 'house', es: 'casa', image: img('house_3d.png') },
      { en: 'bed', es: 'cama', image: img('bed_3d.png') },
      { en: 'door', es: 'puerta', image: img('door_3d.png') },
      { en: 'window', es: 'ventana', image: img('window_3d.png') },
      { en: 'key', es: 'llave', image: img('key_3d.png') },
      { en: 'chair', es: 'silla', image: img('chair_3d.png') },
      { en: 'light', es: 'luz', image: img('light_bulb_3d.png') },
      { en: 'bathroom', es: 'baño', image: img('bathtub_3d.png') },
    ],
    phrases: [
      { en: 'This is my house.', es: 'Esta es mi casa.' },
      { en: 'There is a bed in my room.', es: 'Hay una cama en mi habitación.' },
      { en: 'I live in a small apartment.', es: 'Vivo en un apartamento pequeño.' },
    ],
    reading: {
      question: 'You want to open the door. What do you need?',
      options: ['A key.', 'A chair.', 'A window.'],
      correctIndex: 0,
      explanation: 'Para abrir la puerta necesitas una llave.',
    },
  },
  {
    slug: 'a1-home-l2-my-day',
    title: 'My day',
    description: 'Cuenta tu rutina desde que te levantas hasta que duermes.',
    minutes: 9,
    words: [
      { en: 'alarm clock', es: 'despertador', image: img('alarm_clock_3d.png') },
      { en: 'toothbrush', es: 'cepillo de dientes', image: img('toothbrush_3d.png') },
      { en: 'shower', es: 'ducha', image: img('shower_3d.png') },
      { en: 'breakfast', es: 'desayuno', image: img('croissant_3d.png') },
      { en: 'bus', es: 'autobús', image: img('bus_3d.png') },
      { en: 'work', es: 'trabajo', image: img('briefcase_3d.png') },
      { en: 'moon', es: 'luna', image: img('crescent_moon_3d.png') },
      { en: 'bed', es: 'cama', image: img('bed_3d.png') },
    ],
    phrases: [
      { en: 'I wake up at seven.', es: 'Me despierto a las siete.' },
      { en: 'I brush my teeth.', es: 'Me cepillo los dientes.' },
      { en: 'I go to bed at eleven.', es: 'Me voy a la cama a las once.' },
    ],
    reading: {
      question: 'Anna wakes up at seven. What does she do first?',
      options: ['She wakes up.', 'She goes to bed.', 'She has dinner.'],
      correctIndex: 0,
      explanation: 'El texto dice que Anna se despierta a las siete.',
    },
  },
];

const food: LessonSpec[] = [
  {
    slug: 'a1-food-l1-food-drinks',
    title: 'Food & drinks',
    description: 'Nombra comidas y bebidas básicas y pide lo que quieres.',
    minutes: 9,
    words: [
      { en: 'apple', es: 'manzana', image: img('red_apple_3d.png') },
      { en: 'bread', es: 'pan', image: img('bread_3d.png') },
      { en: 'cheese', es: 'queso', image: img('cheese_wedge_3d.png') },
      { en: 'egg', es: 'huevo', image: img('egg_3d.png') },
      { en: 'fish', es: 'pescado', image: img('fish_3d.png') },
      { en: 'water', es: 'agua', image: img('droplet_3d.png') },
      { en: 'coffee', es: 'café', image: img('hot_beverage_3d.png') },
      { en: 'milk', es: 'leche', image: img('glass_of_milk_3d.png') },
    ],
    phrases: [
      { en: 'I like bread and cheese.', es: 'Me gusta el pan con queso.' },
      { en: 'Can I have some water?', es: '¿Me puedes dar agua?' },
      { en: 'I drink coffee in the morning.', es: 'Bebo café por la mañana.' },
    ],
    reading: {
      question: 'You want a cold drink. What do you choose?',
      options: ['Water.', 'Coffee.', 'Soup.'],
      correctIndex: 0,
      explanation: 'El agua es una bebida fría.',
    },
  },
  {
    slug: 'a1-food-l2-at-the-cafe',
    title: 'At the café',
    description: 'Pide en una cafetería, elige comida y pide la cuenta.',
    minutes: 10,
    words: [
      { en: 'pizza', es: 'pizza', image: img('pizza_3d.png') },
      { en: 'hamburger', es: 'hamburguesa', image: img('hamburger_3d.png') },
      { en: 'salad', es: 'ensalada', image: img('green_salad_3d.png') },
      { en: 'sandwich', es: 'sándwich', image: img('sandwich_3d.png') },
      { en: 'juice', es: 'jugo', image: img('beverage_box_3d.png') },
      { en: 'cake', es: 'pastel', image: img('birthday_cake_3d.png') },
      { en: 'menu', es: 'menú', image: img('label_3d.png') },
      { en: 'bill', es: 'cuenta', image: img('receipt_3d.png') },
    ],
    phrases: [
      { en: 'A table for two, please.', es: 'Una mesa para dos, por favor.' },
      { en: 'I would like a pizza.', es: 'Quisiera una pizza.' },
      { en: 'The bill, please.', es: 'La cuenta, por favor.' },
    ],
    reading: {
      question: 'You are at a café and you are hungry. What do you ask for?',
      options: ['The menu.', 'A key.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'En un café pides el menú para ver la comida.',
    },
  },
];

const shopping: LessonSpec[] = [
  {
    slug: 'a1-shopping-l1-prices-sizes',
    title: 'Prices & sizes',
    description: 'Pregunta precios, tallas y decide si compras algo.',
    minutes: 10,
    words: [
      { en: 'T-shirt', es: 'camiseta', image: img('t-shirt_3d.png') },
      { en: 'jeans', es: 'vaqueros', image: img('jeans_3d.png') },
      { en: 'shoes', es: 'zapatos', image: img('mans_shoe_3d.png') },
      { en: 'bag', es: 'bolso', image: img('handbag_3d.png') },
      { en: 'money', es: 'dinero', image: img('money_bag_3d.png') },
      { en: 'credit card', es: 'tarjeta de crédito', image: img('credit_card_3d.png') },
      { en: 'price', es: 'precio', image: img('label_3d.png') },
      { en: 'cash', es: 'efectivo', image: img('dollar_banknote_3d.png') },
    ],
    phrases: [
      { en: 'How much is this T-shirt?', es: '¿Cuánto cuesta esta camiseta?' },
      { en: 'Do you have a larger size?', es: '¿Tienes una talla más grande?' },
      { en: 'It is too expensive.', es: 'Es demasiado caro.' },
    ],
    reading: {
      question: 'The T-shirt costs $20. You have $15. Can you buy it?',
      options: ['No, you cannot.', 'Yes, you can.', 'The price is $15.'],
      correctIndex: 0,
      explanation: 'Te faltan $5, así que no puedes comprarla.',
    },
  },
  {
    slug: 'a1-shopping-l2-paying-returns',
    title: 'Paying & returns',
    description: 'Paga con tarjeta o efectivo y resuelve una devolución.',
    minutes: 10,
    words: [
      { en: 'cash', es: 'efectivo', image: img('dollar_banknote_3d.png') },
      { en: 'receipt', es: 'recibo', image: img('receipt_3d.png') },
      { en: 'change', es: 'cambio', image: img('coin_3d.png') },
      { en: 'refund', es: 'reembolso', image: img('currency_exchange_3d.png') },
      { en: 'basket', es: 'cesta', image: img('basket_3d.png') },
      { en: 'shopping bags', es: 'bolsas de compra', image: img('shopping_bags_3d.png') },
      { en: 'card', es: 'tarjeta', image: img('credit_card_3d.png') },
      { en: 'shop assistant', es: 'dependiente', image: img('name_badge_3d.png') },
    ],
    phrases: [
      { en: 'Can I pay by card?', es: '¿Puedo pagar con tarjeta?' },
      { en: 'Here is your receipt.', es: 'Aquí tiene su recibo.' },
      { en: 'I would like a refund.', es: 'Quisiera un reembolso.' },
    ],
    reading: {
      question: 'You paid by card but you want your money back. What do you ask for?',
      options: ['A refund.', 'A receipt.', 'A basket.'],
      correctIndex: 0,
      explanation: 'Un reembolso devuelve el dinero.',
    },
  },
];

const transport: LessonSpec[] = [
  {
    slug: 'a1-transport-l1-getting-around',
    title: 'Getting around',
    description: 'Habla de cómo moverte por la ciudad y pide un billete.',
    minutes: 10,
    words: [
      { en: 'bus', es: 'autobús', image: img('bus_3d.png') },
      { en: 'train', es: 'tren', image: img('bullet_train_3d.png') },
      { en: 'taxi', es: 'taxi', image: img('oncoming_taxi_3d.png') },
      { en: 'bicycle', es: 'bicicleta', image: img('bicycle_3d.png') },
      { en: 'car', es: 'coche', image: img('automobile_3d.png') },
      { en: 'metro', es: 'metro', image: img('metro_3d.png') },
      { en: 'ticket', es: 'billete', image: img('admission_tickets_3d.png') },
      { en: 'map', es: 'mapa', image: img('world_map_3d.png') },
    ],
    phrases: [
      { en: 'I go to work by bus.', es: 'Voy al trabajo en autobús.' },
      { en: 'Where is the train station?', es: '¿Dónde está la estación de tren?' },
      { en: 'How much is a ticket?', es: '¿Cuánto cuesta un billete?' },
    ],
    reading: {
      question: 'You want to travel around the city. Which is public transport?',
      options: ['The metro.', 'A key.', 'A ticket.'],
      correctIndex: 0,
      explanation: 'El metro es transporte público.',
    },
  },
  {
    slug: 'a1-transport-l2-directions',
    title: 'Asking for directions',
    description: 'Pide y da direcciones sencillas por la calle.',
    minutes: 10,
    words: [
      { en: 'left', es: 'izquierda', image: img('left_arrow_3d.png') },
      { en: 'right', es: 'derecha', image: img('right_arrow_3d.png') },
      { en: 'straight', es: 'recto', image: img('up_arrow_3d.png') },
      { en: 'street', es: 'calle', image: img('motorway_3d.png') },
      { en: 'bridge', es: 'puente', image: img('bridge_at_night_3d.png') },
      { en: 'park', es: 'parque', image: img('deciduous_tree_3d.png') },
      { en: 'corner', es: 'esquina', image: img('compass_3d.png') },
      { en: 'station', es: 'estación', image: img('bullet_train_3d.png') },
    ],
    phrases: [
      { en: 'Turn left at the corner.', es: 'Gira a la izquierda en la esquina.' },
      { en: 'Go straight for two blocks.', es: 'Sigue recto dos manzanas.' },
      { en: 'The bank is on the right.', es: 'El banco está a la derecha.' },
    ],
    reading: {
      question: 'The bank is on your right. Where do you turn?',
      options: ['Right.', 'Left.', 'Straight.'],
      correctIndex: 0,
      explanation: 'Si el banco está a la derecha, giras a la derecha.',
    },
  },
];

const health: LessonSpec[] = [
  {
    slug: 'a1-health-l1-not-well',
    title: "I don't feel well",
    description: 'Describe síntomas y pide ayuda en una farmacia o consulta.',
    minutes: 10,
    words: [
      { en: 'headache', es: 'dolor de cabeza', image: img('face_with_head-bandage_3d.png') },
      { en: 'fever', es: 'fiebre', image: img('face_with_thermometer_3d.png') },
      { en: 'cough', es: 'tos', image: img('face_with_medical_mask_3d.png') },
      { en: 'medicine', es: 'medicina', image: img('pill_3d.png') },
      { en: 'doctor', es: 'médico', image: img('stethoscope_3d.png') },
      { en: 'hospital', es: 'hospital', image: img('hospital_3d.png') },
      { en: 'ambulance', es: 'ambulancia', image: img('ambulance_3d.png') },
      { en: 'pharmacy', es: 'farmacia', image: img('adhesive_bandage_3d.png') },
    ],
    phrases: [
      { en: 'I have a headache.', es: 'Tengo dolor de cabeza.' },
      { en: 'I need a doctor.', es: 'Necesito un médico.' },
      { en: 'Where is the pharmacy?', es: '¿Dónde está la farmacia?' },
    ],
    reading: {
      question: 'You have a fever. What do you need?',
      options: ['A doctor.', 'A ticket.', 'A menu.'],
      correctIndex: 0,
      explanation: 'Con fiebre necesitas un médico.',
    },
  },
  {
    slug: 'a1-health-l2-help',
    title: 'Help!',
    description: 'Pide ayuda en una emergencia y avisa del peligro.',
    minutes: 10,
    words: [
      { en: 'emergency', es: 'emergencia', image: img('warning_3d.png') },
      { en: 'police', es: 'policía', image: img('oncoming_police_car_3d.png') },
      { en: 'fire', es: 'fuego', image: img('fire_3d.png') },
      { en: 'help', es: 'ayuda', image: img('ambulance_3d.png') },
      { en: 'danger', es: 'peligro', image: img('no_entry_3d.png') },
      { en: 'accident', es: 'accidente', image: img('collision_3d.png') },
      { en: 'lost', es: 'perdido', image: img('compass_3d.png') },
      { en: 'safe', es: 'a salvo', image: img('check_mark_button_3d.png') },
    ],
    phrases: [
      { en: 'Call an ambulance!', es: '¡Llama a una ambulancia!' },
      { en: 'I need help.', es: 'Necesito ayuda.' },
      { en: 'There is a fire.', es: 'Hay un incendio.' },
    ],
    reading: {
      question: 'There is a fire. What do you do?',
      options: ['Call for help.', 'Go to bed.', 'Buy a ticket.'],
      correctIndex: 0,
      explanation: 'En un incendio pides ayuda.',
    },
  },
];

const work: LessonSpec[] = [
  {
    slug: 'a1-work-l1-my-job',
    title: 'My job',
    description: 'Habla de tu trabajo, tu oficina y tus reuniones.',
    minutes: 10,
    words: [
      { en: 'job', es: 'trabajo', image: img('briefcase_3d.png') },
      { en: 'office', es: 'oficina', image: img('office_building_3d.png') },
      { en: 'boss', es: 'jefe', image: img('necktie_3d.png') },
      { en: 'colleague', es: 'compañero de trabajo', image: img('handshake_3d.png') },
      { en: 'meeting', es: 'reunión', image: img('calendar_3d.png') },
      { en: 'email', es: 'correo electrónico', image: img('e-mail_3d.png') },
      { en: 'computer', es: 'ordenador', image: img('desktop_computer_3d.png') },
      { en: 'phone', es: 'teléfono', image: img('mobile_phone_3d.png') },
    ],
    phrases: [
      { en: 'I work in an office.', es: 'Trabajo en una oficina.' },
      { en: 'I have a meeting at nine.', es: 'Tengo una reunión a las nueve.' },
      { en: 'I send emails every day.', es: 'Envío correos todos los días.' },
    ],
    reading: {
      question: 'You want to talk to your boss. Who do you speak to?',
      options: ['Your boss.', 'Your doctor.', 'Your driver.'],
      correctIndex: 0,
      explanation: 'Hablas con tu jefe.',
    },
  },
  {
    slug: 'a1-work-l2-at-work',
    title: 'At work',
    description: 'Resuelve tareas, pausas y días libres en la oficina.',
    minutes: 10,
    words: [
      { en: 'document', es: 'documento', image: img('page_facing_up_3d.png') },
      { en: 'printer', es: 'impresora', image: img('printer_3d.png') },
      { en: 'schedule', es: 'horario', image: img('calendar_3d.png') },
      { en: 'break', es: 'descanso', image: img('hot_beverage_3d.png') },
      { en: 'salary', es: 'salario', image: img('money_bag_3d.png') },
      { en: 'holiday', es: 'vacaciones', image: img('beach_with_umbrella_3d.png') },
      { en: 'chair', es: 'silla', image: img('chair_3d.png') },
      { en: 'laptop', es: 'portátil', image: img('laptop_3d.png') },
    ],
    phrases: [
      { en: 'Can we meet tomorrow?', es: '¿Podemos reunirnos mañana?' },
      { en: 'I am on a break.', es: 'Estoy en un descanso.' },
      { en: 'I need a day off.', es: 'Necesito un día libre.' },
    ],
    reading: {
      question: 'You need to print a document. What do you use?',
      options: ['The printer.', 'The calendar.', 'The beach.'],
      correctIndex: 0,
      explanation: 'La impresora imprime documentos.',
    },
  },
];

const sports: LessonSpec[] = [
  {
    slug: 'a1-sports-l1-sports-hobbies',
    title: 'Sports & hobbies',
    description: 'Habla de deportes, gimnasio y lo que haces en tu tiempo libre.',
    minutes: 10,
    words: [
      { en: 'football', es: 'fútbol', image: img('soccer_ball_3d.png') },
      { en: 'basketball', es: 'baloncesto', image: img('basketball_3d.png') },
      { en: 'tennis', es: 'tenis', image: img('tennis_3d.png') },
      { en: 'swimming', es: 'natación', image: img('droplet_3d.png') },
      { en: 'running', es: 'correr', image: img('mans_shoe_3d.png') },
      { en: 'gym', es: 'gimnasio', image: img('bicycle_3d.png') },
      { en: 'music', es: 'música', image: img('musical_notes_3d.png') },
      { en: 'reading', es: 'lectura', image: img('books_3d.png') },
    ],
    phrases: [
      { en: 'I play football on Sundays.', es: 'Juego al fútbol los domingos.' },
      { en: 'I go to the gym after work.', es: 'Voy al gimnasio después del trabajo.' },
      { en: 'What do you do in your free time?', es: '¿Qué haces en tu tiempo libre?' },
    ],
    reading: {
      question: 'You want to play a sport with a ball. Which one?',
      options: ['Football.', 'Reading.', 'Music.'],
      correctIndex: 0,
      explanation: 'El fútbol se juega con un balón.',
    },
  },
  {
    slug: 'a1-sports-l2-weekend-plans',
    title: 'Weekend plans',
    description: 'Haz planes para el fin de semana e invita a un amigo.',
    minutes: 10,
    words: [
      { en: 'movie', es: 'película', image: img('movie_camera_3d.png') },
      { en: 'concert', es: 'concierto', image: img('guitar_3d.png') },
      { en: 'party', es: 'fiesta', image: img('party_popper_3d.png') },
      { en: 'beach', es: 'playa', image: img('beach_with_umbrella_3d.png') },
      { en: 'park', es: 'parque', image: img('deciduous_tree_3d.png') },
      { en: 'restaurant', es: 'restaurante', image: img('fork_and_knife_with_plate_3d.png') },
      { en: 'friend', es: 'amigo', image: img('people_hugging_3d.png') },
      { en: 'weekend', es: 'fin de semana', image: img('calendar_3d.png') },
    ],
    phrases: [
      { en: 'What are you doing this weekend?', es: '¿Qué haces este fin de semana?' },
      { en: "Let's go to the cinema.", es: 'Vamos al cine.' },
      { en: 'Do you want to come?', es: '¿Quieres venir?' },
    ],
    reading: {
      question: 'You want to watch a film. Where do you go?',
      options: ['To the cinema.', 'To the gym.', 'To the pharmacy.'],
      correctIndex: 0,
      explanation: 'Para ver una película vas al cine.',
    },
  },
];

const travel: LessonSpec[] = [
  {
    slug: 'a1-travel-l1-at-the-airport',
    title: 'At the airport',
    description: 'Resuelve el aeropuerto: billete, equipaje y puerta de embarque.',
    minutes: 10,
    words: [
      { en: 'airplane', es: 'avión', image: img('airplane_3d.png') },
      { en: 'passport', es: 'pasaporte', image: img('identification_card_3d.png') },
      { en: 'luggage', es: 'equipaje', image: img('luggage_3d.png') },
      { en: 'ticket', es: 'billete', image: img('admission_tickets_3d.png') },
      { en: 'gate', es: 'puerta de embarque', image: img('door_3d.png') },
      { en: 'map', es: 'mapa', image: img('world_map_3d.png') },
      { en: 'camera', es: 'cámara', image: img('camera_3d.png') },
      { en: 'seat', es: 'asiento', image: img('chair_3d.png') },
    ],
    phrases: [
      { en: 'Where is the gate?', es: '¿Dónde está la puerta de embarque?' },
      { en: 'My flight is delayed.', es: 'Mi vuelo está retrasado.' },
      { en: 'Here is my passport.', es: 'Aquí está mi pasaporte.' },
    ],
    reading: {
      question: 'You want to travel by plane. Where do you go?',
      options: ['To the airport.', 'To the pharmacy.', 'To the gym.'],
      correctIndex: 0,
      explanation: 'Para viajar en avión vas al aeropuerto.',
    },
  },
  {
    slug: 'a1-travel-l2-at-the-hotel',
    title: 'At the hotel',
    description: 'Haz una reserva, pide la llave y pregunta por el desayuno.',
    minutes: 10,
    words: [
      { en: 'hotel', es: 'hotel', image: img('hotel_3d.png') },
      { en: 'room', es: 'habitación', image: img('door_3d.png') },
      { en: 'key', es: 'llave', image: img('key_3d.png') },
      { en: 'bed', es: 'cama', image: img('bed_3d.png') },
      { en: 'breakfast', es: 'desayuno', image: img('croissant_3d.png') },
      { en: 'beach', es: 'playa', image: img('beach_with_umbrella_3d.png') },
      { en: 'bill', es: 'cuenta', image: img('receipt_3d.png') },
      { en: 'towel', es: 'toalla', image: img('bathtub_3d.png') },
    ],
    phrases: [
      { en: 'I have a reservation.', es: 'Tengo una reserva.' },
      { en: 'Is breakfast included?', es: '¿Está incluido el desayuno?' },
      { en: 'Can I have the key?', es: '¿Me da la llave?' },
    ],
    reading: {
      question: 'You arrive at a hotel. What do you say first?',
      options: ['I have a reservation.', 'I have a headache.', 'I play football.'],
      correctIndex: 0,
      explanation: 'Al llegar al hotel dices que tienes una reserva.',
    },
  },
];

function unit(
  slug: string,
  title: string,
  description: string,
  category: string,
  icon: string,
  lessons: LessonSpec[],
): A1UnitSeed {
  return {
    slug,
    title,
    description,
    category,
    icon,
    lessons: lessons.map((lesson, index) => buildLesson(lesson, index)),
  };
}

export const a1CategoryUnits: A1UnitSeed[] = [
  unit(
    'a1-u2-home',
    'Casa y rutina',
    'Tu casa, tus objetos y tu día a día.',
    'home',
    'Home',
    home,
  ),
  unit(
    'a1-u3-food',
    'Comida y restaurante',
    'Alimentos, bebidas y pedir en un café.',
    'food',
    'UtensilsCrossed',
    food,
  ),
  unit(
    'a1-u4-shopping',
    'Compras y dinero',
    'Precios, tallas, pagos y devoluciones.',
    'shopping',
    'ShoppingBag',
    shopping,
  ),
  unit(
    'a1-u5-transport',
    'Transporte y ciudad',
    'Cómo moverte y pedir direcciones.',
    'transport',
    'Bus',
    transport,
  ),
  unit(
    'a1-u6-health',
    'Salud y emergencias',
    'Síntomas, farmacia y ayuda urgente.',
    'health',
    'HeartPulse',
    health,
  ),
  unit(
    'a1-u7-work',
    'Trabajo y oficina',
    'Tu trabajo, reuniones y tareas diarias.',
    'work',
    'Briefcase',
    work,
  ),
  unit(
    'a1-u8-sports',
    'Deportes y tiempo libre',
    'Deportes, hobbies y planes de fin de semana.',
    'sports',
    'Dumbbell',
    sports,
  ),
  {
    slug: 'a1-u9-studies',
    title: 'Estudios',
    description: 'La escuela, los materiales y la vida de estudiante.',
    category: 'studies',
    icon: 'GraduationCap',
    lessons: [],
  },
  unit(
    'a1-u10-travel',
    'Viajes y alojamiento',
    'Aeropuerto, hotel y equipaje para tu próximo viaje.',
    'travel',
    'Plane',
    travel,
  ),
];
