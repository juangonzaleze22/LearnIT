import { describe, expect, it } from 'vitest';

import { assessPronunciation, normalizeSpeech } from './pronunciation';

describe('pronunciation', () => {
  it('normaliza contracciones y puntuación', () => {
    expect(normalizeSpeech("I'm fine, thanks.")).toBe('i am fine thanks');
    expect(normalizeSpeech("Let's go.")).toBe('let us go');
    expect(normalizeSpeech("What's the weather like?")).toBe(
      'what is the weather like',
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
    expect(assessPronunciation('Hello.', '').isCorrect).toBe(false);
  });
});
