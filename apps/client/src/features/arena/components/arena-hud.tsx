import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

import type { PublicPlayer, PublicRound } from '../game-types';
import { FORMAT_META } from '../format-meta';
import { CircularTimer } from './circular-timer';
import { PlayerStrip } from './player-strip';
import { RoundDots } from './round-dots';

export function ArenaHud({
  round,
  players,
  youId,
  answered,
  total,
  onSecondChange,
  answeredLabel = 'respondieron',
  hint = 'Responde rápido para ganar bonus',
}: {
  round: PublicRound;
  players: PublicPlayer[];
  youId: string | undefined;
  answered: number;
  total: number;
  onSecondChange?: (seconds: number) => void;
  answeredLabel?: string;
  hint?: string;
}) {
  const meta = FORMAT_META[round.format];
  const Icon = meta.icon;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.68rem] font-extrabold',
                meta.chipClass,
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
              {meta.label}
            </span>
            <motion.span
              key={round.index}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[0.68rem] font-extrabold tracking-[0.12em] text-muted-foreground uppercase"
            >
              Ronda {round.index} de {round.totalRounds}
            </motion.span>
          </div>
          <RoundDots total={round.totalRounds} current={round.index} />
        </div>

        <CircularTimer
          endsAt={round.endsAt}
          durationMs={round.durationMs}
          onSecondChange={onSecondChange}
        />
      </div>

      <PlayerStrip players={players} youId={youId} />

      <div className="flex items-center justify-between text-[0.65rem] font-extrabold text-muted-foreground">
        <span>
          {answered}/{total} {answeredLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {hint}
        </span>
      </div>
    </div>
  );
}
