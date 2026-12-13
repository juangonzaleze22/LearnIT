import { Check, Volume2, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import type {
  MatchPair,
  MatchPairAnswer,
  MatchPairsContent,
} from '../types';
import { useSpeech } from '../use-speech';

export function MatchPairsExercise({
  content,
  rightPairs,
  selectedMatches,
  disabled,
  checking,
  feedback,
  onMatch,
  onUnmatch,
  onCheck,
}: {
  content: MatchPairsContent;
  rightPairs: MatchPair[];
  selectedMatches: MatchPairAnswer[];
  disabled: boolean;
  checking: boolean;
  feedback: { isCorrect: boolean } | null;
  onMatch: (leftId: string, rightId: string) => void;
  onUnmatch: (leftId: string) => void;
  onCheck: () => void;
}) {
  const speech = useSpeech();
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);

  const matchedLeftIds = new Set(selectedMatches.map((match) => match.leftId));
  const matchedRightIds = new Set(selectedMatches.map((match) => match.rightId));
  const matchedRightByLeft = new Map(
    selectedMatches.map((match) => [match.leftId, match.rightId]),
  );
  const matchedLeftByRight = new Map(
    selectedMatches.map((match) => [match.rightId, match.leftId]),
  );
  const correctCount = selectedMatches.filter(
    (match) => match.leftId === match.rightId,
  ).length;
  const totalPairs = content.pairs.length;

  function handleLeftClick(pairId: string) {
    if (disabled) {
      return;
    }

    const rightId = matchedRightByLeft.get(pairId);

    if (rightId !== undefined) {
      if (rightId === pairId) {
        return;
      }

      onUnmatch(pairId);
      setSelectedLeftId(null);
      return;
    }

    setSelectedLeftId((current) => (current === pairId ? null : pairId));
  }

  function handleRightClick(pairId: string) {
    if (disabled) {
      return;
    }

    const leftId = matchedLeftByRight.get(pairId);

    if (leftId !== undefined) {
      if (leftId === pairId) {
        return;
      }

      onUnmatch(leftId);
      return;
    }

    if (!selectedLeftId) {
      return;
    }

    onMatch(selectedLeftId, pairId);
    setSelectedLeftId(null);
  }

  function leftState(leftId: string) {
    const rightId = matchedRightByLeft.get(leftId);

    if (rightId === undefined) {
      return 'idle';
    }

    return rightId === leftId ? 'correct' : 'incorrect';
  }

  function rightState(rightId: string) {
    const leftId = matchedLeftByRight.get(rightId);

    if (leftId === undefined) {
      return 'idle';
    }

    return leftId === rightId ? 'correct' : 'incorrect';
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-muted-foreground">
          Toca una palabra en inglés y luego su significado en español.
        </p>
        <span
          className={cn(
            'rounded-full px-2.5 py-1 text-[0.65rem] font-bold',
            correctCount === totalPairs && totalPairs > 0
              ? 'bg-emerald-600/10 text-emerald-700'
              : 'bg-secondary text-muted-foreground',
          )}
        >
          {correctCount}/{totalPairs} correctas
        </span>
      </div>
      <p className="sr-only" aria-live="polite">
        {selectedMatches.length > 0
          ? `${correctCount} de ${totalPairs} parejas correctas.`
          : ''}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2" role="group" aria-label="Palabras en inglés">
          {content.pairs.map((pair) => {
            const isSelected = selectedLeftId === pair.id;
            const isMatched = matchedLeftIds.has(pair.id);
            const state = leftState(pair.id);

            return (
              <div
                key={pair.id}
                data-state={state}
                className={cn(
                  'flex items-stretch gap-1 rounded-xl border-2 transition-all',
                  !feedback && isSelected && 'border-primary bg-secondary/70 shadow-sm',
                  !feedback &&
                    !isSelected &&
                    !isMatched &&
                    'border-border bg-background/60',
                  !feedback && isMatched && 'border-primary/30 bg-muted/60',
                  state === 'correct' &&
                    'animate-pop border-emerald-600 bg-emerald-600/10 text-emerald-900',
                  state === 'incorrect' &&
                    'animate-shake border-destructive bg-destructive/10 text-destructive',
                )}
              >
                <button
                  type="button"
                  data-testid={`match-left-${pair.id}`}
                  onClick={() => handleLeftClick(pair.id)}
                  disabled={disabled || Boolean(feedback) || state === 'correct'}
                  aria-pressed={isSelected}
                  className="min-w-0 flex-1 px-3 py-2.5 text-left text-sm font-bold disabled:cursor-default"
                >
                  <span className="flex items-center gap-1.5">
                    {pair.left}
                    {state === 'correct' ? (
                      <Check className="size-4 shrink-0" aria-hidden="true" />
                    ) : state === 'incorrect' ? (
                      <X className="size-4 shrink-0" aria-hidden="true" />
                    ) : null}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => speech.speak(pair.left)}
                  disabled={!speech.supported || disabled || Boolean(feedback)}
                  className="flex w-9 shrink-0 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  aria-label={`Escuchar ${pair.left}`}
                >
                  <Volume2 className="size-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="space-y-2" role="group" aria-label="Significados en español">
          {rightPairs.map((pair) => {
            const isMatched = matchedRightIds.has(pair.id);
            const state = rightState(pair.id);
            const isAvailable = !isMatched && Boolean(selectedLeftId) && !feedback;

            return (
              <button
                key={pair.id}
                type="button"
                data-testid={`match-right-${pair.id}`}
                data-state={state}
                onClick={() => handleRightClick(pair.id)}
                disabled={disabled || Boolean(feedback) || state === 'correct'}
                aria-pressed={isMatched}
                className={cn(
                  'w-full rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold transition-all disabled:cursor-default',
                  !feedback &&
                    !isMatched &&
                    'border-border bg-background/60',
                  !feedback &&
                    isAvailable &&
                    'border-primary/40 bg-secondary/40 hover:border-primary',
                  !feedback && isMatched && 'border-primary/30 bg-muted/60',
                  state === 'correct' &&
                    'animate-pop border-emerald-600 bg-emerald-600/10 text-emerald-900',
                  state === 'incorrect' &&
                    'animate-shake border-destructive bg-destructive/10 text-destructive',
                )}
              >
                <span className="flex items-center gap-1.5">
                  {pair.right}
                  {state === 'correct' ? (
                    <Check className="size-4 shrink-0" aria-hidden="true" />
                  ) : state === 'incorrect' ? (
                    <X className="size-4 shrink-0" aria-hidden="true" />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Button
        type="button"
        size="lg"
        className="mt-5 w-full"
        disabled={
          disabled ||
          checking ||
          feedback !== null ||
          selectedMatches.length !== content.pairs.length
        }
        onClick={onCheck}
      >
        {checking ? <Spinner /> : <Check aria-hidden="true" />}
        Comprobar
      </Button>
    </div>
  );
}
