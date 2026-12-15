import { useEffect } from 'react';

import type { PublicRound } from './game-types';

type McqOption = { id: string; text: string; image?: string };

function ignoresShortcut(event: KeyboardEvent): boolean {
  return event.repeat || event.metaKey || event.ctrlKey || event.altKey;
}

function handleTrueFalseKey(
  event: KeyboardEvent,
  key: string,
  answerBoolean: (value: boolean) => void,
): boolean {
  if (key === 'v' || key === '1') {
    event.preventDefault();
    answerBoolean(true);
    return true;
  }
  if (key === 'f' || key === '2') {
    event.preventDefault();
    answerBoolean(false);
    return true;
  }
  return false;
}

function handleMcqKey(
  event: KeyboardEvent,
  key: string,
  round: PublicRound,
  answerMcq: (option: McqOption) => void,
): void {
  const options = round.content.options ?? [];
  const indexFromNumber = Number(key) - 1;

  if (Number.isInteger(indexFromNumber) && indexFromNumber >= 0) {
    const option = options[indexFromNumber];
    if (option) {
      event.preventDefault();
      answerMcq(option);
    }
    return;
  }

  const indexFromLetter = key.charCodeAt(0) - 97;
  if (indexFromLetter >= 0 && indexFromLetter < options.length) {
    const option = options[indexFromLetter];
    if (option) {
      event.preventDefault();
      answerMcq(option);
    }
  }
}

export function useArenaRoundKeys(input: {
  round: PublicRound;
  answerState: 'idle' | 'sending' | 'sent';
  answerMcq: (option: McqOption) => void;
  answerBoolean: (value: boolean) => void;
}) {
  const { round, answerState, answerMcq, answerBoolean } = input;

  useEffect(() => {
    if (answerState === 'sending') {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (ignoresShortcut(event)) {
        return;
      }

      const key = event.key.toLowerCase();

      if (round.format === 'TRUE_FALSE') {
        handleTrueFalseKey(event, key, answerBoolean);
        return;
      }

      if (round.format !== 'WORD_ORDER') {
        handleMcqKey(event, key, round, answerMcq);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answerState, round, answerMcq, answerBoolean]);
}
