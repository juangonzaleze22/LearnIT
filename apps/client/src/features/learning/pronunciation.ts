export interface PronunciationAssessment {
  isCorrect: boolean;
  transcript: string;
  tip: string;
}

export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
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
      : 'Casi. Repite la frase marcando bien cada palabra.',
  };
}
