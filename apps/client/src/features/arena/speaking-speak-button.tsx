import { Headphones } from 'lucide-react';
import { motion } from 'motion/react';

import { Button } from '@/components/ui/button';

import type { PublicRound } from './game-types';
import { useSpeakingSpeakButton } from './use-speaking-speak-button';

export function SpeakButton({
  round,
  disabled,
  stopPlayback = false,
}: {
  round: PublicRound;
  disabled?: boolean;
  stopPlayback?: boolean;
}) {
  const {
    reducedMotion,
    audio,
    canPlay,
    listening,
    loading,
    failed,
    ttsError,
    replay,
  } = useSpeakingSpeakButton(round, stopPlayback);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        type="button"
        data-testid="speaking-listen"
        size="lg"
        variant="secondary"
        className="rounded-full"
        onClick={replay}
        disabled={disabled || !canPlay || loading}
      >
        <Headphones aria-hidden="true" />
        {loading
          ? 'Cargando audio…'
          : listening
            ? 'Reproduciendo…'
            : audio || round.fallbackText
              ? 'Escuchar de nuevo'
              : 'Audio no disponible'}
      </Button>

      <div className="flex h-5 items-end justify-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <motion.span
            key={bar}
            className="w-1.5 rounded-full bg-primary/70"
            animate={
              listening && !reducedMotion
                ? { height: [5, 17, 8, 21, 6][bar % 5] }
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

      {failed || ttsError ? (
        <p className="text-xs font-semibold text-destructive">
          {failed ? 'Toca el botón para escuchar la frase.' : ttsError}
        </p>
      ) : null}
    </div>
  );
}
