import { Flame } from 'lucide-react';
import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

import type { PublicPlayer } from '../game-types';
import { ArenaAvatar } from './arena-avatar';
import { CountUp } from './count-up';

export function PlayerStrip({
  players,
  youId,
}: {
  players: PublicPlayer[];
  youId: string | undefined;
}) {
  return (
    <div className="-mx-0.5 flex snap-x gap-2 overflow-x-auto px-0.5 pb-1">
      {players.map((player) => {
        const isYou = player.userId === youId;

        return (
          <motion.div
            key={player.userId}
            layout
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cn(
              'flex min-w-[8.75rem] shrink-0 snap-start items-center gap-2.5 rounded-2xl border px-2.5 py-2',
              isYou
                ? 'border-primary/30 bg-secondary/70'
                : 'border-border/60 bg-card',
              !player.connected && 'opacity-50',
            )}
          >
            <ArenaAvatar
              userId={player.userId}
              name={player.displayName}
              size="sm"
              isHost={player.isHost}
              isYou={isYou}
              answered={player.answered}
              connected={player.connected}
            />

            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.68rem] leading-tight font-extrabold">
                {player.displayName}
                {isYou ? ' (tú)' : ''}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <CountUp
                  value={player.score}
                  className="font-display text-base leading-none font-semibold tabular-nums"
                />
                <span className="text-[0.55rem] font-bold text-muted-foreground">
                  pts
                </span>
                {player.streak >= 2 ? (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1 py-0.5 text-[0.55rem] font-extrabold text-amber-700"
                  >
                    <Flame className="size-2.5" aria-hidden="true" />
                    {player.streak}
                  </motion.span>
                ) : null}
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
