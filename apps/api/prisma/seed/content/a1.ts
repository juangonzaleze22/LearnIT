import { a1StudiesLessons } from './a1-intro';
import { buildUnit, img } from './builders';
import type { LessonSpec, UnitSeed } from './types';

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
      { en: 'shower', es: 'ducha', image: img('shower_3d.png') },
      { en: 'toothbrush', es: 'cepillo de dientes', image: img('toothbrush_3d.png') },
      { en: 'alarm clock', es: 'despertador', image: img('alarm_clock_3d.png') },
      { en: 'basket', es: 'cesta', image: img('basket_3d.png') },
    ],
    phrases: [
      { en: 'This is my house.', es: 'Esta es mi casa.' },
      { en: 'There is a bed in my room.', es: 'Hay una cama en mi habitación.' },
      { en: 'I live in a small apartment.', es: 'Vivo en un apartamento pequeño.' },
      { en: 'The key is on the table.', es: 'La llave está sobre la mesa.' },
      {
        en: 'There are two windows in my bedroom.',
        es: 'Hay dos ventanas en mi habitación.',
      },
      { en: 'My house has a small kitchen.', es: 'Mi casa tiene una cocina pequeña.' },
    ],
    readings: [
      {
        question: 'You want to open the door. What do you need?',
        options: ['A key.', 'A chair.', 'A window.'],
        correctIndex: 0,
        explanation: 'Para abrir la puerta necesitas una llave.',
      },
      {
        question:
          'There is a bed, a chair and a window in the room. Where is this?',
        options: ['In a bedroom.', 'In a kitchen.', 'In a supermarket.'],
        correctIndex: 0,
        explanation: 'Una cama, una silla y una ventana describen un dormitorio.',
      },
    ],
    clozes: [
      {
        question: 'There ___ a bed in my room.',
        options: ['is', 'are', 'be'],
        correctIndex: 0,
        explanation: 'Con un sustantivo singular usamos "There is".',
      },
      {
        question: 'I live ___ a small apartment.',
        options: ['in', 'on', 'at'],
        correctIndex: 0,
        explanation: 'Para lugares cerrados usamos "live in".',
      },
    ],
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
      { en: 'coffee', es: 'café', image: img('hot_beverage_3d.png') },
      { en: 'sun', es: 'sol', image: img('sun_3d.png') },
      { en: 'laptop', es: 'portátil', image: img('laptop_3d.png') },
      { en: 'music', es: 'música', image: img('musical_notes_3d.png') },
    ],
    phrases: [
      { en: 'I wake up at seven.', es: 'Me despierto a las siete.' },
      { en: 'I brush my teeth.', es: 'Me cepillo los dientes.' },
      { en: 'I go to bed at eleven.', es: 'Me voy a la cama a las once.' },
      { en: 'I have breakfast at seven.', es: 'Desayuno a las siete.' },
      { en: 'I go to work by bus.', es: 'Voy al trabajo en autobús.' },
      { en: 'I watch TV in the evening.', es: 'Veo la televisión por la noche.' },
    ],
    readings: [
      {
        question: 'Anna wakes up at seven. What does she do first?',
        options: ['She wakes up.', 'She goes to bed.', 'She has dinner.'],
        correctIndex: 0,
        explanation: 'El texto dice que Anna se despierta a las siete.',
      },
      {
        question:
          'Tom wakes up at six, has breakfast and goes to work by bus. How does he go to work?',
        options: ['By bus.', 'By train.', 'On foot.'],
        correctIndex: 0,
        explanation: 'El texto dice que Tom va al trabajo en autobús.',
      },
    ],
    clozes: [
      {
        question: 'I ___ up at seven every day.',
        options: ['wake', 'wakes', 'waking'],
        correctIndex: 0,
        explanation: 'Con "I" usamos la forma base "wake".',
      },
      {
        question: 'She ___ breakfast at eight.',
        options: ['has', 'have', 'having'],
        correctIndex: 0,
        explanation: 'Con she añadimos -s: she has.',
      },
    ],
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
      { en: 'pizza', es: 'pizza', image: img('pizza_3d.png') },
      { en: 'hamburger', es: 'hamburguesa', image: img('hamburger_3d.png') },
      { en: 'salad', es: 'ensalada', image: img('green_salad_3d.png') },
      { en: 'juice', es: 'jugo', image: img('beverage_box_3d.png') },
    ],
    phrases: [
      { en: 'I like bread and cheese.', es: 'Me gusta el pan con queso.' },
      { en: 'Can I have some water?', es: '¿Me puedes dar agua?' },
      { en: 'I drink coffee in the morning.', es: 'Bebo café por la mañana.' },
      { en: 'I do not eat fish.', es: 'No como pescado.' },
      { en: 'Would you like some bread?', es: '¿Quieres un poco de pan?' },
      { en: 'This apple is very sweet.', es: 'Esta manzana es muy dulce.' },
    ],
    readings: [
      {
        question: 'You want a cold drink. What do you choose?',
        options: ['Water.', 'Coffee.', 'Soup.'],
        correctIndex: 0,
        explanation: 'El agua es una bebida fría.',
      },
      {
        question:
          'Anna is a vegetarian. She does not eat fish or meat. What does she eat?',
        options: ['Salad and cheese.', 'Fish and eggs.', 'Coffee and water.'],
        correctIndex: 0,
        explanation:
          'Una vegetariana no come pescado ni carne; la ensalada y el queso son opciones válidas.',
      },
    ],
    clozes: [
      {
        question: 'I ___ coffee in the morning.',
        options: ['drink', 'drinks', 'drinking'],
        correctIndex: 0,
        explanation: 'Con "I" usamos la forma base "drink".',
      },
      {
        question: 'Can I ___ some water, please?',
        options: ['have', 'has', 'having'],
        correctIndex: 0,
        explanation: 'Después de "Can I" usamos el verbo en forma base.',
      },
    ],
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
      { en: 'coffee', es: 'café', image: img('hot_beverage_3d.png') },
      { en: 'water', es: 'agua', image: img('droplet_3d.png') },
      { en: 'milk', es: 'leche', image: img('glass_of_milk_3d.png') },
      { en: 'cheese', es: 'queso', image: img('cheese_wedge_3d.png') },
    ],
    phrases: [
      { en: 'A table for two, please.', es: 'Una mesa para dos, por favor.' },
      { en: 'I would like a pizza.', es: 'Quisiera una pizza.' },
      { en: 'The bill, please.', es: 'La cuenta, por favor.' },
      { en: 'Can I see the menu, please?', es: '¿Puedo ver el menú, por favor?' },
      { en: 'I would like a coffee, please.', es: 'Quisiera un café, por favor.' },
      {
        en: 'Can we have the bill, please?',
        es: '¿Nos puede traer la cuenta, por favor?',
      },
    ],
    readings: [
      {
        question: 'You are at a café and you are hungry. What do you ask for?',
        options: ['The menu.', 'A key.', 'A ticket.'],
        correctIndex: 0,
        explanation: 'En un café pides el menú para ver la comida.',
      },
      {
        question:
          'You have finished eating at a restaurant. What do you ask for?',
        options: ['The bill.', 'The menu.', 'A table.'],
        correctIndex: 0,
        explanation: 'Al terminar de comer pides la cuenta.',
      },
    ],
    clozes: [
      {
        question: 'I would ___ a sandwich.',
        options: ['like', 'likes', 'liking'],
        correctIndex: 0,
        explanation: 'Después de "would" usamos "like".',
      },
      {
        question: 'A table ___ two, please.',
        options: ['for', 'to', 'from'],
        correctIndex: 0,
        explanation: '"A table for two" es la expresión correcta para pedir mesa para dos.',
      },
    ],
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
      { en: 'dress', es: 'vestido', image: img('dress_3d.png') },
      { en: 'coat', es: 'abrigo', image: img('coat_3d.png') },
      { en: 'cap', es: 'gorra', image: img('billed_cap_3d.png') },
      { en: 'ring', es: 'anillo', image: img('ring_3d.png') },
    ],
    phrases: [
      { en: 'How much is this T-shirt?', es: '¿Cuánto cuesta esta camiseta?' },
      { en: 'Do you have a larger size?', es: '¿Tienes una talla más grande?' },
      { en: 'It is too expensive.', es: 'Es demasiado caro.' },
      {
        en: 'Do you have this in a smaller size?',
        es: '¿Tienes esto en una talla más pequeña?',
      },
      { en: 'Can I try these shoes on?', es: '¿Puedo probarme estos zapatos?' },
      { en: 'I will pay in cash.', es: 'Pagaré en efectivo.' },
    ],
    readings: [
      {
        question: 'The T-shirt costs $20. You have $15. Can you buy it?',
        options: ['No, you cannot.', 'Yes, you can.', 'The price is $15.'],
        correctIndex: 0,
        explanation: 'Te faltan $5, así que no puedes comprarla.',
      },
      {
        question:
          'A dress costs $50 and you have $60. Can you buy it?',
        options: ['Yes, you can.', 'No, you cannot.', 'It costs $60.'],
        correctIndex: 0,
        explanation: 'Tienes $60 y cuesta $50, así que puedes comprarlo.',
      },
    ],
    clozes: [
      {
        question: 'How much ___ this bag?',
        options: ['is', 'are', 'am'],
        correctIndex: 0,
        explanation: 'Con un sustantivo singular usamos "is".',
      },
      {
        question: 'Do you have a larger ___?',
        options: ['size', 'price', 'cash'],
        correctIndex: 0,
        explanation: 'Para pedir otra talla preguntas por el "size".',
      },
    ],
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
      { en: 'coin', es: 'moneda', image: img('coin_3d.png') },
      { en: 'money', es: 'dinero', image: img('money_bag_3d.png') },
      { en: 'price', es: 'precio', image: img('label_3d.png') },
      { en: 'bag', es: 'bolso', image: img('handbag_3d.png') },
    ],
    phrases: [
      { en: 'Can I pay by card?', es: '¿Puedo pagar con tarjeta?' },
      { en: 'Here is your receipt.', es: 'Aquí tiene su recibo.' },
      { en: 'I would like a refund.', es: 'Quisiera un reembolso.' },
      { en: 'Keep the change.', es: 'Quédese con el cambio.' },
      { en: 'Can I get a refund, please?', es: '¿Puedo obtener un reembolso, por favor?' },
      { en: 'Please pay at the counter.', es: 'Por favor, pague en el mostrador.' },
    ],
    readings: [
      {
        question: 'You paid by card but you want your money back. What do you ask for?',
        options: ['A refund.', 'A receipt.', 'A basket.'],
        correctIndex: 0,
        explanation: 'Un reembolso devuelve el dinero.',
      },
      {
        question:
          'The shop assistant gives you $5 back when you pay with $20. What is this money called?',
        options: ['Change.', 'A receipt.', 'A refund.'],
        correctIndex: 0,
        explanation: 'El dinero que te devuelven se llama "change" (cambio).',
      },
    ],
    clozes: [
      {
        question: 'Can I pay ___ card?',
        options: ['by', 'in', 'on'],
        correctIndex: 0,
        explanation: 'La expresión es "pay by card".',
      },
      {
        question: 'Here ___ your receipt.',
        options: ['is', 'are', 'am'],
        correctIndex: 0,
        explanation: 'Con "receipt" singular usamos "is".',
      },
    ],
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
      { en: 'airplane', es: 'avión', image: img('airplane_3d.png') },
      { en: 'airport', es: 'aeropuerto', image: img('airplane_departure_3d.png') },
      { en: 'park', es: 'parque', image: img('deciduous_tree_3d.png') },
      { en: 'bridge', es: 'puente', image: img('bridge_at_night_3d.png') },
    ],
    phrases: [
      { en: 'I go to work by bus.', es: 'Voy al trabajo en autobús.' },
      { en: 'Where is the train station?', es: '¿Dónde está la estación de tren?' },
      { en: 'How much is a ticket?', es: '¿Cuánto cuesta un billete?' },
      { en: 'I take the metro every day.', es: 'Tomo el metro todos los días.' },
      { en: 'The bus stops near my house.', es: 'El autobús para cerca de mi casa.' },
      { en: 'Where can I buy a ticket?', es: '¿Dónde puedo comprar un billete?' },
    ],
    readings: [
      {
        question: 'You want to travel around the city. Which is public transport?',
        options: ['The metro.', 'A key.', 'A ticket.'],
        correctIndex: 0,
        explanation: 'El metro es transporte público.',
      },
      {
        question:
          'The metro is faster than the bus, and you are in a hurry. What do you take?',
        options: ['The metro.', 'The bus.', 'A ticket.'],
        correctIndex: 0,
        explanation: 'Si tienes prisa, el metro es la opción más rápida.',
      },
    ],
    clozes: [
      {
        question: 'I go to work ___ bus.',
        options: ['by', 'on', 'with'],
        correctIndex: 0,
        explanation: 'Para hablar de transporte usamos "by bus".',
      },
      {
        question: 'She ___ a bicycle to school.',
        options: ['rides', 'ride', 'riding'],
        correctIndex: 0,
        explanation: 'Con she añadimos -s: she rides.',
      },
    ],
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
      { en: 'map', es: 'mapa', image: img('world_map_3d.png') },
      { en: 'building', es: 'edificio', image: img('office_building_3d.png') },
      { en: 'hotel', es: 'hotel', image: img('hotel_3d.png') },
      { en: 'traffic light', es: 'semáforo', image: img('horizontal_traffic_light_3d.png') },
    ],
    phrases: [
      { en: 'Turn left at the corner.', es: 'Gira a la izquierda en la esquina.' },
      { en: 'Go straight for two blocks.', es: 'Sigue recto dos manzanas.' },
      { en: 'The bank is on the right.', es: 'El banco está a la derecha.' },
      { en: 'Excuse me, where is the station?', es: 'Disculpe, ¿dónde está la estación?' },
      { en: 'Go past the traffic lights.', es: 'Sigue después del semáforo.' },
      { en: 'It is next to the hotel.', es: 'Está al lado del hotel.' },
    ],
    readings: [
      {
        question: 'The bank is on your right. Where do you turn?',
        options: ['Right.', 'Left.', 'Straight.'],
        correctIndex: 0,
        explanation: 'Si el banco está a la derecha, giras a la derecha.',
      },
      {
        question:
          'Go straight, then turn left at the bank. The hotel is there. How do you get to the hotel?',
        options: [
          'Go straight and turn left.',
          'Turn right immediately.',
          'Go straight and turn right.',
        ],
        correctIndex: 0,
        explanation: 'El texto dice: sigue recto y gira a la izquierda.',
      },
    ],
    clozes: [
      {
        question: 'Turn left ___ the corner.',
        options: ['at', 'on', 'in'],
        correctIndex: 0,
        explanation: 'La expresión es "at the corner".',
      },
      {
        question: 'The bank is ___ the right.',
        options: ['on', 'in', 'at'],
        correctIndex: 0,
        explanation: 'Para indicar lado usamos "on the right".',
      },
    ],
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
      { en: 'pill', es: 'pastilla', image: img('pill_3d.png') },
      { en: 'mask', es: 'mascarilla', image: img('face_with_medical_mask_3d.png') },
      { en: 'bandage', es: 'curita', image: img('adhesive_bandage_3d.png') },
      { en: 'bed', es: 'cama', image: img('bed_3d.png') },
    ],
    phrases: [
      { en: 'I have a headache.', es: 'Tengo dolor de cabeza.' },
      { en: 'I need a doctor.', es: 'Necesito un médico.' },
      { en: 'Where is the pharmacy?', es: '¿Dónde está la farmacia?' },
      { en: 'I have a cough and a fever.', es: 'Tengo tos y fiebre.' },
      { en: 'You should take some medicine.', es: 'Deberías tomar medicina.' },
      { en: 'I need to see a doctor.', es: 'Necesito ver a un médico.' },
    ],
    readings: [
      {
        question: 'You have a fever. What do you need?',
        options: ['A doctor.', 'A ticket.', 'A menu.'],
        correctIndex: 0,
        explanation: 'Con fiebre necesitas un médico.',
      },
      {
        question:
          'You have a bad cough. Where do you go to buy medicine?',
        options: ['To the pharmacy.', 'To the park.', 'To the airport.'],
        correctIndex: 0,
        explanation: 'En la farmacia compras medicina.',
      },
    ],
    clozes: [
      {
        question: 'I have a ___.',
        options: ['headache', 'headaches', 'headaching'],
        correctIndex: 0,
        explanation: 'Con "a" usamos el sustantivo singular "headache".',
      },
      {
        question: 'She ___ a doctor.',
        options: ['needs', 'need', 'needing'],
        correctIndex: 0,
        explanation: 'Con she añadimos -s: she needs.',
      },
    ],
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
      { en: 'ambulance', es: 'ambulancia', image: img('ambulance_3d.png') },
      { en: 'hospital', es: 'hospital', image: img('hospital_3d.png') },
      { en: 'warning', es: 'advertencia', image: img('warning_3d.png') },
      { en: 'no entry', es: 'prohibido', image: img('no_entry_3d.png') },
    ],
    phrases: [
      { en: 'Call an ambulance!', es: '¡Llama a una ambulancia!' },
      { en: 'I need help.', es: 'Necesito ayuda.' },
      { en: 'There is a fire.', es: 'Hay un incendio.' },
      { en: 'Call the police, please!', es: '¡Llama a la policía, por favor!' },
      { en: 'Stay calm and wait here.', es: 'Mantén la calma y espera aquí.' },
      { en: 'I am lost. Can you help me?', es: 'Estoy perdido. ¿Puedes ayudarme?' },
    ],
    readings: [
      {
        question: 'There is a fire. What do you do?',
        options: ['Call for help.', 'Go to bed.', 'Buy a ticket.'],
        correctIndex: 0,
        explanation: 'En un incendio pides ayuda.',
      },
      {
        question:
          'A car hits a bicycle. Someone is hurt. What number do you call?',
        options: ['An ambulance.', 'A pizza.', 'A taxi.'],
        correctIndex: 0,
        explanation: 'Si hay alguien herido, llamas a una ambulancia.',
      },
    ],
    clozes: [
      {
        question: 'There ___ a fire in the kitchen.',
        options: ['is', 'are', 'am'],
        correctIndex: 0,
        explanation: 'Con un sustantivo singular usamos "is".',
      },
      {
        question: 'Please call ___ ambulance!',
        options: ['an', 'a', 'the'],
        correctIndex: 0,
        explanation: 'Antes de una palabra que empieza por sonido vocal usamos "an".',
      },
    ],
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
      { en: 'calendar', es: 'calendario', image: img('calendar_3d.png') },
      { en: 'document', es: 'documento', image: img('page_facing_up_3d.png') },
      { en: 'printer', es: 'impresora', image: img('printer_3d.png') },
      { en: 'chair', es: 'silla', image: img('chair_3d.png') },
    ],
    phrases: [
      { en: 'I work in an office.', es: 'Trabajo en una oficina.' },
      { en: 'I have a meeting at nine.', es: 'Tengo una reunión a las nueve.' },
      { en: 'I send emails every day.', es: 'Envío correos todos los días.' },
      { en: 'I work from home on Fridays.', es: 'Trabajo desde casa los viernes.' },
      { en: 'My boss is in a meeting.', es: 'Mi jefe está en una reunión.' },
      { en: 'I answer emails every morning.', es: 'Respondo correos cada mañana.' },
    ],
    readings: [
      {
        question: 'You want to talk to your boss. Who do you speak to?',
        options: ['Your boss.', 'Your doctor.', 'Your driver.'],
        correctIndex: 0,
        explanation: 'Hablas con tu jefe.',
      },
      {
        question:
          'You have a meeting with your colleague at ten. What time do you meet?',
        options: ['At ten.', 'At twelve.', 'At seven.'],
        correctIndex: 0,
        explanation: 'La reunión es a las diez.',
      },
    ],
    clozes: [
      {
        question: 'I ___ in an office.',
        options: ['work', 'works', 'working'],
        correctIndex: 0,
        explanation: 'Con "I" usamos la forma base "work".',
      },
      {
        question: 'He ___ emails every day.',
        options: ['sends', 'send', 'sending'],
        correctIndex: 0,
        explanation: 'Con he añadimos -s: he sends.',
      },
    ],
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
      { en: 'office', es: 'oficina', image: img('office_building_3d.png') },
      { en: 'phone', es: 'teléfono', image: img('mobile_phone_3d.png') },
      { en: 'briefcase', es: 'maletín', image: img('briefcase_3d.png') },
      { en: 'money', es: 'dinero', image: img('money_bag_3d.png') },
    ],
    phrases: [
      { en: 'Can we meet tomorrow?', es: '¿Podemos reunirnos mañana?' },
      { en: 'I am on a break.', es: 'Estoy en un descanso.' },
      { en: 'I need a day off.', es: 'Necesito un día libre.' },
      { en: 'I have a lot of work this week.', es: 'Tengo mucho trabajo esta semana.' },
      { en: 'Can I take a break now?', es: '¿Puedo tomar un descanso ahora?' },
      { en: 'My holiday starts next Monday.', es: 'Mis vacaciones empiezan el próximo lunes.' },
    ],
    readings: [
      {
        question: 'You need to print a document. What do you use?',
        options: ['The printer.', 'The calendar.', 'The beach.'],
        correctIndex: 0,
        explanation: 'La impresora imprime documentos.',
      },
      {
        question:
          'You need to print a document but the printer is broken. What do you need?',
        options: ['Another printer.', 'A salary.', 'A schedule.'],
        correctIndex: 0,
        explanation: 'Si la impresora está rota, necesitas otra impresora.',
      },
    ],
    clozes: [
      {
        question: 'I need a day ___.',
        options: ['off', 'on', 'in'],
        correctIndex: 0,
        explanation: 'La expresión es "a day off" (un día libre).',
      },
      {
        question: 'Can we ___ tomorrow?',
        options: ['meet', 'meets', 'meeting'],
        correctIndex: 0,
        explanation: 'Después de "Can we" usamos la forma base "meet".',
      },
    ],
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
      { en: 'guitar', es: 'guitarra', image: img('guitar_3d.png') },
      { en: 'fishing', es: 'pesca', image: img('fishing_pole_3d.png') },
      { en: 'camping', es: 'camping', image: img('camping_3d.png') },
      { en: 'hiking', es: 'senderismo', image: img('hiking_boot_3d.png') },
    ],
    phrases: [
      { en: 'I play football on Sundays.', es: 'Juego al fútbol los domingos.' },
      { en: 'I go to the gym after work.', es: 'Voy al gimnasio después del trabajo.' },
      { en: 'What do you do in your free time?', es: '¿Qué haces en tu tiempo libre?' },
      { en: 'I play tennis with my friends.', es: 'Juego al tenis con mis amigos.' },
      { en: 'I listen to music every day.', es: 'Escucho música todos los días.' },
      { en: 'I do not like running.', es: 'No me gusta correr.' },
    ],
    readings: [
      {
        question: 'You want to play a sport with a ball. Which one?',
        options: ['Football.', 'Reading.', 'Music.'],
        correctIndex: 0,
        explanation: 'El fútbol se juega con un balón.',
      },
      {
        question:
          'Lucía goes swimming every Monday and plays tennis on Fridays. Which sport does she do on Mondays?',
        options: ['Swimming.', 'Tennis.', 'Football.'],
        correctIndex: 0,
        explanation: 'El texto dice que Lucía nada los lunes.',
      },
    ],
    clozes: [
      {
        question: 'I ___ football on Sundays.',
        options: ['play', 'plays', 'playing'],
        correctIndex: 0,
        explanation: 'Con "I" usamos la forma base "play".',
      },
      {
        question: 'She ___ to the gym after work.',
        options: ['goes', 'go', 'going'],
        correctIndex: 0,
        explanation: 'Con she añadimos -es: she goes.',
      },
    ],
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
      { en: 'tent', es: 'tienda de campaña', image: img('tent_3d.png') },
      { en: 'mountain', es: 'montaña', image: img('mountain_3d.png') },
      { en: 'bicycle', es: 'bicicleta', image: img('bicycle_3d.png') },
      { en: 'coffee', es: 'café', image: img('hot_beverage_3d.png') },
    ],
    phrases: [
      { en: 'What are you doing this weekend?', es: '¿Qué haces este fin de semana?' },
      { en: "Let's go to the cinema.", es: 'Vamos al cine.' },
      { en: 'Do you want to come?', es: '¿Quieres venir?' },
      {
        en: 'I am going to visit my grandparents.',
        es: 'Voy a visitar a mis abuelos.',
      },
      {
        en: 'We are going to have a picnic in the park.',
        es: 'Vamos a hacer un picnic en el parque.',
      },
      { en: 'Are you free on Saturday?', es: '¿Estás libre el sábado?' },
    ],
    readings: [
      {
        question: 'You want to watch a film. Where do you go?',
        options: ['To the cinema.', 'To the gym.', 'To the pharmacy.'],
        correctIndex: 0,
        explanation: 'Para ver una película vas al cine.',
      },
      {
        question:
          'It is raining. You have tickets for an outdoor concert. What do you need?',
        options: ['An umbrella.', 'A swimming pool.', 'A printer.'],
        correctIndex: 0,
        explanation: 'Si llueve en un concierto al aire libre, necesitas un paraguas.',
      },
    ],
    clozes: [
      {
        question: 'What ___ you doing this weekend?',
        options: ['are', 'is', 'am'],
        correctIndex: 0,
        explanation: 'Con "you" usamos "are".',
      },
      {
        question: "Let's ___ to the cinema.",
        options: ['go', 'goes', 'going'],
        correctIndex: 0,
        explanation: "Después de \"Let's\" usamos la forma base \"go\".",
      },
    ],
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
      { en: 'airport', es: 'aeropuerto', image: img('airplane_departure_3d.png') },
      { en: 'train', es: 'tren', image: img('train_3d.png') },
      { en: 'hotel', es: 'hotel', image: img('hotel_3d.png') },
      { en: 'taxi', es: 'taxi', image: img('oncoming_taxi_3d.png') },
    ],
    phrases: [
      { en: 'Where is the gate?', es: '¿Dónde está la puerta de embarque?' },
      { en: 'My flight is delayed.', es: 'Mi vuelo está retrasado.' },
      { en: 'Here is my passport.', es: 'Aquí está mi pasaporte.' },
      { en: 'I am flying to London tomorrow.', es: 'Vuelo a Londres mañana.' },
      { en: 'Where can I check in?', es: '¿Dónde puedo facturar?' },
      { en: 'My seat is next to the window.', es: 'Mi asiento está junto a la ventana.' },
    ],
    readings: [
      {
        question: 'You want to travel by plane. Where do you go?',
        options: ['To the airport.', 'To the pharmacy.', 'To the gym.'],
        correctIndex: 0,
        explanation: 'Para viajar en avión vas al aeropuerto.',
      },
      {
        question:
          'Your flight leaves at 6:00 and it is 5:55. What should you do?',
        options: [
          'Go to the gate quickly.',
          'Go shopping.',
          'Order coffee.',
        ],
        correctIndex: 0,
        explanation:
          'Si el vuelo sale en cinco minutos, ve rápido a la puerta de embarque.',
      },
    ],
    clozes: [
      {
        question: 'Where ___ the gate?',
        options: ['is', 'are', 'am'],
        correctIndex: 0,
        explanation: 'Con "the gate" singular usamos "is".',
      },
      {
        question: 'Here ___ my passport.',
        options: ['is', 'are', 'am'],
        correctIndex: 0,
        explanation: 'Con "my passport" singular usamos "is".',
      },
    ],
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
      { en: 'shower', es: 'ducha', image: img('shower_3d.png') },
      { en: 'window', es: 'ventana', image: img('window_3d.png') },
      { en: 'door', es: 'puerta', image: img('door_3d.png') },
      { en: 'taxi', es: 'taxi', image: img('oncoming_taxi_3d.png') },
    ],
    phrases: [
      { en: 'I have a reservation.', es: 'Tengo una reserva.' },
      { en: 'Is breakfast included?', es: '¿Está incluido el desayuno?' },
      { en: 'Can I have the key?', es: '¿Me da la llave?' },
      { en: 'I would like a double room.', es: 'Quisiera una habitación doble.' },
      { en: 'What time is breakfast?', es: '¿A qué hora es el desayuno?' },
      { en: 'Can I have a towel, please?', es: '¿Me puede dar una toalla, por favor?' },
    ],
    readings: [
      {
        question: 'You arrive at a hotel. What do you say first?',
        options: ['I have a reservation.', 'I have a headache.', 'I play football.'],
        correctIndex: 0,
        explanation: 'Al llegar al hotel dices que tienes una reserva.',
      },
      {
        question:
          'You arrive at the hotel at 3 p.m. Check-in starts at 2 p.m. Can you check in now?',
        options: ['Yes, you can.', 'No, you cannot.', 'The hotel is closed.'],
        correctIndex: 0,
        explanation: 'Llegas a las 3 y el check-in empieza a las 2, así que sí puedes.',
      },
    ],
    clozes: [
      {
        question: 'Is breakfast ___?',
        options: ['included', 'include', 'including'],
        correctIndex: 0,
        explanation: 'La expresión es "Is breakfast included?".',
      },
      {
        question: 'I have ___ reservation.',
        options: ['a', 'an', 'the'],
        correctIndex: 0,
        explanation: 'Antes de "reservation" usamos "a".',
      },
    ],
  },
];

export const a1CategoryUnits: UnitSeed[] = [
  buildUnit(
    'a1-u2-home',
    'Casa y rutina',
    'Tu casa, tus objetos y tu día a día.',
    'home',
    'Home',
    home,
  ),
  buildUnit(
    'a1-u3-food',
    'Comida y restaurante',
    'Alimentos, bebidas y pedir en un café.',
    'food',
    'UtensilsCrossed',
    food,
  ),
  buildUnit(
    'a1-u4-shopping',
    'Compras y dinero',
    'Precios, tallas, pagos y devoluciones.',
    'shopping',
    'ShoppingBag',
    shopping,
  ),
  buildUnit(
    'a1-u5-transport',
    'Transporte y ciudad',
    'Cómo moverte y pedir direcciones.',
    'transport',
    'Bus',
    transport,
  ),
  buildUnit(
    'a1-u6-health',
    'Salud y emergencias',
    'Síntomas, farmacia y ayuda urgente.',
    'health',
    'HeartPulse',
    health,
  ),
  buildUnit(
    'a1-u7-work',
    'Trabajo y oficina',
    'Tu trabajo, reuniones y tareas diarias.',
    'work',
    'Briefcase',
    work,
  ),
  buildUnit(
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
    lessons: a1StudiesLessons,
  },
  buildUnit(
    'a1-u10-travel',
    'Viajes y alojamiento',
    'Aeropuerto, hotel y equipaje para tu próximo viaje.',
    'travel',
    'Plane',
    travel,
  ),
];
