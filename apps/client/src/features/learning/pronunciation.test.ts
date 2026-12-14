import { describe, expect, it } from 'vitest';

import { assessPronunciation, normalizeSpeech } from './pronunciation';

describe('pronunciation', () => {
  it('normaliza contracciones y puntuación', () => {
    expect(normalizeSpeech("I'm fine, thanks.")).toBe('i am fine thanks');
    expect(normalizeSpeech("Let's go.")).toBe('let us go');
    expect(normalizeSpeech("What's the weather like?")).toBe(
      'what is the weather like',
    );
    expect(normalizeSpeech('I go to bed at 11.')).toBe(
      'i go to bed at eleven',
    );
  });

  it('acepta una frase correcta', () => {
    expect(assessPronunciation('I am fine, thanks.', 'I am fine thanks').isCorrect).toBe(
      true,
    );
  });

  it('acepta contracciones equivalentes', () => {
    expect(assessPronunciation("I'm fine, thanks.", 'I am fine thanks').isCorrect).toBe(
      true,
    );
    expect(
      assessPronunciation("Let's go to the cinema.", 'let us go to the cinema')
        .isCorrect,
    ).toBe(true);
    expect(
      assessPronunciation('I am going to visit my family.', 'I am gonna visit my family')
        .isCorrect,
    ).toBe(true);
    expect(assessPronunciation('I cannot go.', 'I can not go').isCorrect).toBe(true);
  });

  it('rechaza una frase distinta', () => {
    expect(assessPronunciation('I am fine, thanks.', 'I like pizza').isCorrect).toBe(
      false,
    );
  });

  it('rechaza una transcripción vacía', () => {
    const result = assessPronunciation('Hello.', '');

    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.wordScore).toBe(0);
    expect(result.pronunciationScore).toBe(0);
    expect(result.words).toEqual([
      { word: 'hello', heard: null, correct: false },
    ]);
  });

  it('calcula el porcentaje de palabras y pronunciación', () => {
    const result = assessPronunciation(
      'I go to bed at eleven.',
      'I go to bed at eleven',
    );

    expect(result.wordScore).toBe(100);
    expect(result.pronunciationScore).toBe(100);
    expect(result.score).toBe(100);
    expect(result.words.every((word) => word.correct)).toBe(true);
  });

  it('marca la palabra que se dijo mal', () => {
    const result = assessPronunciation(
      'I go to bed at eleven.',
      'I go to bed at seven',
    );
    const lastWord = result.words.at(-1);

    expect(result.wordScore).toBe(83);
    expect(result.isCorrect).toBe(true);
    expect(lastWord).toEqual({
      word: 'eleven',
      heard: 'seven',
      correct: false,
    });
  });

  it('marca palabras no dichas y palabras extra', () => {
    const missing = assessPronunciation(
      'I go to bed at eleven.',
      'I go to bed',
    );
    const extra = assessPronunciation(
      'I go to bed at eleven.',
      'I usually go to bed at eleven',
    );

    expect(missing.wordScore).toBe(67);
    expect(missing.words.slice(-2)).toEqual([
      { word: 'at', heard: null, correct: false },
      { word: 'eleven', heard: null, correct: false },
    ]);
    expect(extra.wordScore).toBe(100);
    expect(extra.extraWords).toEqual(['usually']);
  });
});
