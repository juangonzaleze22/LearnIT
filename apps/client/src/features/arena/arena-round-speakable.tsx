import { Headphones } from 'lucide-react';
import { motion } from 'motion/react';

import { Button } from '@/components/ui/button';

import type { PublicRound } from './game-types';
import { useArenaSpeakable } from './use-arena-speakable';

export function Speakable({
  round,
  enabled,
}: {
  round: PublicRound;
  enabled: boolean;
}) {
  const { canPlay, listening, audioError, replay, reducedMotion } =
    useArenaSpeakable(round, enabled);

  if (!enabled) {
    return null;
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        type="button"
        size="lg"
        variant="secondary"
        className="rounded-full"
        onClick={replay}
        disabled={!canPlay}
      >
        <Headphones aria-hidden="true" />
        {canPlay ? 'Escuchar otra vez' : 'Audio no disponible'}
      </Button>

      <div className="flex h-6 items-end justify-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <motion.span
            key={bar}
            className="w-1.5 rounded-full bg-primary/70"
            animate={
              listening && !reducedMotion
                ? { height: [5, 18, 8, 22, 6][bar % 5] }
                : { height: 5 }
            }
            transition={{
              duration: 0.35,
              repeat: listening && !reducedMotion ? Number.POSITIVE_INFINITY : 0,
              repeatType: 'reverse',
              delay: bar * 0.06,
            }}
          />
        ))}
      </div>

      {audioError ? (
        <p className="text-xs font-semibold text-destructive">{audioError}</p>
      ) : null}
    </div>
  );
}
