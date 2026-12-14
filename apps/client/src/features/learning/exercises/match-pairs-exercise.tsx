import { Check, Volume2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { isNativePlatform } from '@/features/auth/platform';
import { cn } from '@/lib/utils';

import type {
  MatchPair,
  MatchPairAnswer,
  MatchPairsContent,
} from '../types';
import { spring } from '../motion';
import { useSpeech } from '../use-speech';
import { prefetchSpeech, useSpeechPlayback } from '../use-speech-playback';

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
  const browserSpeech = useSpeech();
  const ttsSpeech = useSpeechPlayback();
  const usesTts = !browserSpeech.supported;
  const speechSupported = usesTts ? true : browserSpeech.supported;
  const [selected, setSelected] = useState<{
    side: 'left' | 'right';
    id: string;
  } | null>(null);

  useEffect(() => {
    if (!isNativePlatform) {
      return;
    }

    for (const pair of content.pairs) {
      prefetchSpeech(pair.left);
    }
  }, [content.pairs]);

  function speakPair(text: string) {
    if (usesTts) {
      void ttsSpeech.speak(text);
      return;
    }

    browserSpeech.speak(text);
  }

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
      setSelected(null);
      return;
    }

    if (selected?.side === 'right') {
      onMatch(pairId, selected.id);
      setSelected(null);
      return;
    }

    setSelected((current) =>
      current?.side === 'left' && current.id === pairId
        ? null
        : { side: 'left', id: pairId },
    );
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
      setSelected(null);
      return;
    }

    if (selected?.side === 'left') {
      onMatch(selected.id, pairId);
      setSelected(null);
      return;
    }

    setSelected((current) =>
      current?.side === 'right' && current.id === pairId
        ? null
        : { side: 'right', id: pairId },
    );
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
          Toca una palabra en inglés y luego su significado en español. También puedes
          empezar al revés.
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
          {content.pairs.map((pair, index) => {
            const isSelected =
              selected?.side === 'left' && selected.id === pair.id;
            const isMatched = matchedLeftIds.has(pair.id);
            const isAvailable =
              !isMatched && selected?.side === 'right' && !feedback;
            const state = leftState(pair.id);

            return (
              <motion.div
                key={pair.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: Math.min(index * 0.04, 0.2) }}
                data-state={state}
                className={cn(
                  'flex items-stretch gap-1 rounded-xl border-2 transition-all',
                  !feedback && isSelected && 'border-primary bg-secondary/70 shadow-sm',
                  !feedback &&
                    !isSelected &&
                    !isMatched &&
                    'border-border bg-background/60',
                  !feedback &&
                    !isSelected &&
                    !isMatched &&
                    isAvailable &&
                    'border-primary/40 bg-secondary/40',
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
                  aria-pressed={isSelected || isMatched}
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
                  onClick={() => speakPair(pair.left)}
                  disabled={!speechSupported || disabled || Boolean(feedback)}
                  className="flex w-9 shrink-0 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                  aria-label={`Escuchar ${pair.left}`}
                >
                  {usesTts && ttsSpeech.loadingText === pair.left ? (
                    <Spinner className="size-4" />
                  ) : (
                    <Volume2 className="size-4" aria-hidden="true" />
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>

        <div className="space-y-2" role="group" aria-label="Significados en español">
          {rightPairs.map((pair, index) => {
            const isSelected =
              selected?.side === 'right' && selected.id === pair.id;
            const isMatched = matchedRightIds.has(pair.id);
            const state = rightState(pair.id);
            const isAvailable =
              !isMatched && selected?.side === 'left' && !feedback;

            return (
              <motion.button
                key={pair.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: Math.min(index * 0.04, 0.2) }}
                whileTap={disabled || feedback ? undefined : { scale: 0.985 }}
                type="button"
                data-testid={`match-right-${pair.id}`}
                data-state={state}
                onClick={() => handleRightClick(pair.id)}
                disabled={disabled || Boolean(feedback) || state === 'correct'}
                aria-pressed={isSelected || isMatched}
                className={cn(
                  'w-full rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold transition-all disabled:cursor-default',
                  !feedback &&
                    !isMatched &&
                    'border-border bg-background/60',
                  !feedback &&
                    isSelected &&
                    'border-primary bg-secondary/70 shadow-sm',
                  !feedback &&
                    !isSelected &&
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
              </motion.button>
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
