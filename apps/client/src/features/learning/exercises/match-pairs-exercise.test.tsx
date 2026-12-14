import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MatchPairAnswer, MatchPairsContent } from '../types';

import { MatchPairsExercise } from './match-pairs-exercise';

const content: MatchPairsContent = {
  prompt: 'Une cada palabra con su significado.',
  pairs: [
    { id: 'p1', left: 'house', right: 'casa' },
    { id: 'p2', left: 'bed', right: 'cama' },
  ],
};

function renderExercise(selectedMatches: MatchPairAnswer[] = []) {
  const onMatch = vi.fn();
  const onUnmatch = vi.fn();
  const onCheck = vi.fn();

  render(
    <MatchPairsExercise
      content={content}
      rightPairs={[...content.pairs].reverse()}
      selectedMatches={selectedMatches}
      disabled={false}
      checking={false}
      feedback={null}
      onMatch={onMatch}
      onUnmatch={onUnmatch}
      onCheck={onCheck}
    />,
  );

  return { onMatch, onUnmatch, onCheck };
}

afterEach(cleanup);

describe('MatchPairsExercise', () => {
  it('empareja una palabra con su significado', () => {
    const { onMatch } = renderExercise();

    fireEvent.click(screen.getByTestId('match-left-p1'));
    fireEvent.click(screen.getByTestId('match-right-p2'));

    expect(onMatch).toHaveBeenCalledWith('p1', 'p2');
  });

  it('permite empezar por el significado', () => {
    const { onMatch } = renderExercise();

    fireEvent.click(screen.getByTestId('match-right-p2'));
    fireEvent.click(screen.getByTestId('match-left-p1'));

    expect(onMatch).toHaveBeenCalledWith('p1', 'p2');
  });

  it('permite deshacer un emparejamiento incorrecto', () => {
    const { onUnmatch } = renderExercise([
      { leftId: 'p1', rightId: 'p2' },
    ]);

    fireEvent.click(screen.getByTestId('match-left-p1'));

    expect(onUnmatch).toHaveBeenCalledWith('p1');
  });

  it('permite deshacer un emparejamiento desde el significado', () => {
    const { onUnmatch } = renderExercise([
      { leftId: 'p1', rightId: 'p2' },
    ]);

    fireEvent.click(screen.getByTestId('match-right-p2'));

    expect(onUnmatch).toHaveBeenCalledWith('p1');
  });

  it('bloquea una pareja correcta para que no se deshaga', () => {
    const { onUnmatch } = renderExercise([
      { leftId: 'p1', rightId: 'p1' },
    ]);

    fireEvent.click(screen.getByTestId('match-left-p1'));

    expect(onUnmatch).not.toHaveBeenCalled();
  });

  it('marca una pareja correcta al instante', () => {
    renderExercise([{ leftId: 'p1', rightId: 'p1' }]);

    expect(
      screen.getByTestId('match-left-p1').closest('[data-state="correct"]'),
    ).not.toBeNull();
    expect(screen.getByTestId('match-right-p1').getAttribute('data-state')).toBe(
      'correct',
    );
  });

  it('marca una pareja incorrecta al instante', () => {
    renderExercise([{ leftId: 'p1', rightId: 'p2' }]);

    expect(
      screen.getByTestId('match-left-p1').closest('[data-state="incorrect"]'),
    ).not.toBeNull();
    expect(screen.getByTestId('match-right-p2').getAttribute('data-state')).toBe(
      'incorrect',
    );
  });
});
