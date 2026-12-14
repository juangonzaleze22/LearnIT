import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { PronunciationAssessment } from './pronunciation';
import { PronunciationResult } from './pronunciation-result';

afterEach(cleanup);

const assessment: PronunciationAssessment = {
  isCorrect: true,
  transcript: 'I go to bed at seven',
  tip: 'Bien.',
  score: 90,
  wordScore: 83,
  pronunciationScore: 95,
  words: [
    { word: 'i', heard: 'i', correct: true },
    { word: 'eleven', heard: 'seven', correct: false },
  ],
  extraWords: ['usually'],
};

describe('PronunciationResult', () => {
  it('muestra puntuaciones, transcripción y comparación de palabras', () => {
    render(<PronunciationResult assessment={assessment} />);

    expect(screen.getByText('Acierto')).toBeVisible();
    expect(screen.getByText('90%')).toBeVisible();
    expect(screen.getByText('83%')).toBeVisible();
    expect(screen.getByText('95%')).toBeVisible();
    expect(screen.getByText('I go to bed at seven')).toBeVisible();
    expect(screen.getByText(/eleven/)).toBeVisible();
    expect(screen.getAllByText(/seven/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Extras: usually/)).toBeVisible();
  });
});
