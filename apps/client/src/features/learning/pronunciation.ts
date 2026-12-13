export interface PronunciationAssessment {
  isCorrect: boolean;
  transcript: string;
  tip: string;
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

export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(CONTRACTION_PATTERN, (match) => CONTRACTIONS[match] ?? match)
    .replace(SPOKEN_FORM_PATTERN, (match) => SPOKEN_FORMS[match] ?? match)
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

export function assessPronunciation(
  target: string,
  transcript: string,
): PronunciationAssessment {
  const expected = normalizeSpeech(target);
  const heard = normalizeSpeech(transcript);

  if (!heard) {
    return {
      isCorrect: false,
      transcript,
      tip: 'No escuchamos nada. Acércate al micrófono y prueba otra vez.',
    };
  }

  const distance = levenshtein(expected, heard);
  const similarity = Math.max(
    0,
    1 - distance / Math.max(expected.length, heard.length, 1),
  );
  const expectedWords = expected.split(' ').filter(Boolean);
  const heardWords = new Set(heard.split(' '));
  const matchedWords = expectedWords.filter((word) => heardWords.has(word)).length;
  const wordRatio = expectedWords.length ? matchedWords / expectedWords.length : 0;
  const isCorrect =
    expected === heard ||
    similarity >= 0.8 ||
    (expectedWords.length <= 6 && wordRatio >= 0.8);

  return {
    isCorrect,
    transcript,
    tip: isCorrect
      ? 'Bien: la frase se entiende. Sigue practicando el ritmo.'
      : 'No pudimos confirmar la frase. Escucha el modelo y prueba otra vez.',
  };
}
