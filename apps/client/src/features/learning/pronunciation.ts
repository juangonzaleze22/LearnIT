export interface PronunciationWordResult {
  word: string;
  heard: string | null;
  correct: boolean;
}

export interface PronunciationAssessment {
  isCorrect: boolean;
  transcript: string;
  tip: string;
  score: number;
  wordScore: number;
  pronunciationScore: number;
  words: PronunciationWordResult[];
  extraWords: string[];
}

const CONTRACTIONS: Record<string, string> = {
  "i'm": 'i am',
  "you're": 'you are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "we're": 'we are',
  "they're": 'they are',
  "i've": 'i have',
  "you've": 'you have',
  "we've": 'we have',
  "they've": 'they have',
  "i'll": 'i will',
  "you'll": 'you will',
  "he'll": 'he will',
  "she'll": 'she will',
  "we'll": 'we will',
  "they'll": 'they will',
  "i'd": 'i would',
  "you'd": 'you would',
  "he'd": 'he would',
  "she'd": 'she would',
  "we'd": 'we would',
  "they'd": 'they would',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "hadn't": 'had not',
  "wouldn't": 'would not',
  "couldn't": 'could not',
  "shouldn't": 'should not',
  "can't": 'cannot',
  "won't": 'will not',
  "mustn't": 'must not',
  "needn't": 'need not',
  "let's": 'let us',
  "that's": 'that is',
  "there's": 'there is',
  "here's": 'here is',
  "what's": 'what is',
  "where's": 'where is',
  "who's": 'who is',
  "when's": 'when is',
  "why's": 'why is',
  "how's": 'how is',
};

const CONTRACTION_PATTERN = new RegExp(
  `\\b(${Object.keys(CONTRACTIONS).join('|')})\\b`,
  'g',
);

const SPOKEN_FORMS: Record<string, string> = {
  gonna: 'going to',
  wanna: 'want to',
  gotta: 'got to',
  kinda: 'kind of',
  lemme: 'let me',
  gimme: 'give me',
  cuz: 'because',
  cause: 'because',
};

const SPOKEN_FORM_PATTERN = new RegExp(
  `\\b(${Object.keys(SPOKEN_FORMS).join('|')})\\b`,
  'g',
);

const NUMBER_WORDS: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '13': 'thirteen',
  '14': 'fourteen',
  '15': 'fifteen',
  '16': 'sixteen',
  '17': 'seventeen',
  '18': 'eighteen',
  '19': 'nineteen',
  '20': 'twenty',
};

export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(CONTRACTION_PATTERN, (match) => CONTRACTIONS[match] ?? match)
    .replace(SPOKEN_FORM_PATTERN, (match) => SPOKEN_FORMS[match] ?? match)
    .replace(/\b(\d{1,2})\b/g, (match) => NUMBER_WORDS[match] ?? match)
    .replace(/\bcan not\b/g, 'cannot')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(left: string, right: string): number {
  const rows = left.length + 1;
  const columns = right.length + 1;
  const matrix = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      row === 0 ? column : column === 0 ? row : 0,
    ),
  );

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const cost = left[row - 1] === right[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost,
      );
    }
  }

  return matrix[rows - 1][columns - 1];
}

function alignWords(
  expectedWords: string[],
  heardWords: string[],
): {
  words: PronunciationWordResult[];
  extraWords: string[];
  matched: number;
} {
  const rows = expectedWords.length + 1;
  const columns = heardWords.length + 1;
  const matrix = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) =>
      row === 0 ? column : column === 0 ? row : 0,
    ),
  );

  for (let row = 1; row < rows; row += 1) {
    for (let column = 1; column < columns; column += 1) {
      const cost = expectedWords[row - 1] === heardWords[column - 1] ? 0 : 1;
      matrix[row][column] = Math.min(
        matrix[row - 1][column] + 1,
        matrix[row][column - 1] + 1,
        matrix[row - 1][column - 1] + cost,
      );
    }
  }

  const words: PronunciationWordResult[] = [];
  const extraWords: string[] = [];
  let matched = 0;
  let row = expectedWords.length;
  let column = heardWords.length;

  while (row > 0 || column > 0) {
    if (row > 0 && column > 0) {
      const cost = expectedWords[row - 1] === heardWords[column - 1] ? 0 : 1;

      if (matrix[row][column] === matrix[row - 1][column - 1] + cost) {
        const correct = cost === 0;

        if (correct) {
          matched += 1;
        }

        words.unshift({
          word: expectedWords[row - 1],
          heard: heardWords[column - 1],
          correct,
        });
        row -= 1;
        column -= 1;
        continue;
      }
    }

    if (row > 0 && matrix[row][column] === matrix[row - 1][column] + 1) {
      words.unshift({
        word: expectedWords[row - 1],
        heard: null,
        correct: false,
      });
      row -= 1;
      continue;
    }

    if (column > 0) {
      extraWords.unshift(heardWords[column - 1]);
      column -= 1;
    }
  }

  return { words, extraWords, matched };
}

export function assessPronunciation(
  target: string,
  transcript: string,
): PronunciationAssessment {
  const expected = normalizeSpeech(target);
  const heard = normalizeSpeech(transcript);
  const expectedWords = expected.split(' ').filter(Boolean);
  const heardWords = heard.split(' ').filter(Boolean);
  const { words, extraWords, matched } = alignWords(expectedWords, heardWords);
  const wordScore = expectedWords.length
    ? Math.round((matched / expectedWords.length) * 100)
    : 0;
  const distance = levenshtein(expected, heard);
  const similarity = Math.max(
    0,
    1 - distance / Math.max(expected.length, heard.length, 1),
  );
  const pronunciationScore = Math.round(similarity * 100);
  const score = Math.round(wordScore * 0.6 + pronunciationScore * 0.4);

  if (!heard) {
    return {
      isCorrect: false,
      transcript,
      tip: 'No escuchamos nada. Acércate al micrófono y prueba otra vez.',
      score: 0,
      wordScore: 0,
      pronunciationScore: 0,
      words: expectedWords.map((word) => ({
        word,
        heard: null,
        correct: false,
      })),
      extraWords: [],
    };
  }

  const isCorrect = expected === heard || wordScore >= 80;
  const tip = isCorrect
    ? 'Bien: la frase se entiende. Revisa las palabras marcadas para pulir detalles.'
    : 'Vamos por buen camino. Repite las palabras marcadas en rojo.';

  return {
    isCorrect,
    transcript,
    tip,
    score,
    wordScore,
    pronunciationScore,
    words,
    extraWords,
  };
}
