import { ArrowRight, Crown, Gamepad2, Share2, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { hapticWin } from '@/features/arena/arena-haptics';
import { shareUrlForRoom } from '@/features/arena/arena-share';
import { playArenaSound } from '@/features/arena/arena-sound';
import { cn } from '@/lib/utils';

import type { PublicStanding } from '../game-types';
import { ArenaAvatar } from './arena-avatar';
import { ConfettiBurst } from './confetti-burst';
import { CountUp } from './count-up';

const MEDALS = ['🥇', '🥈', '🥉'];

export function Podium({
  roomCode,
  standings,
  youId,
  isHost,
  onRematch,
  rankingHref = '/app/arena/ranking',
  exitHref = '/app/arena',
}: {
  roomCode: string;
  standings: PublicStanding[];
  youId: string | undefined;
  isHost: boolean;
  onRematch: () => void;
  rankingHref?: string;
  exitHref?: string;
}) {
  const mine = standings.find((standing) => standing.userId === youId);
  const celebrated = useRef(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    if (celebrated.current || standings.length === 0) {
      return;
    }

    celebrated.current = true;
    playArenaSound('victory');
    hapticWin();
  }, [standings.length]);

  async function shareResult() {
    const placement = mine?.placement ?? standings.length;
    const text = mine
      ? `Quedé ${placement}º en una partida de LearnIt Arena con ${mine.leaguePoints ?? 0} puntos de liga. ¿Me alcanzas?`
      : 'Juega conmigo en LearnIt Arena.';
    const url = shareUrlForRoom(roomCode);

    if (navigator.share) {
      try {
        await navigator.share({ title: 'LearnIt Arena', text, url });
        return;
      } catch {
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared(true);
      window.setTimeout(() => setShared(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  }

  const order = [standings[1], standings[0], standings[2]].filter(
    (standing): standing is PublicStanding => Boolean(standing),
  );
  const heights = ['h-20', 'h-28', 'h-16'];
  const delays = [0.12, 0, 0.22];

  return (
    <div className="space-y-4">
      <ConfettiBurst />

      <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-card shadow-[0_24px_60px_-40px_rgba(40,30,90,0.35)]">
        <div className="relative bg-gradient-to-b from-secondary/80 via-card to-card px-5 pt-6 pb-5 sm:px-7">
          <div className="text-center">
            <motion.span
              initial={{ scale: 0.5, rotate: -12, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="inline-flex size-16 items-center justify-center rounded-full bg-amber-100 text-amber-500 shadow-inner"
            >
              <Trophy className="size-8" aria-hidden="true" />
            </motion.span>
            <h2 className="mt-3 font-display text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              {mine?.placement === 1
                ? '¡Ganaste la partida!'
                : mine?.placement
                  ? `Terminaste ${mine.placement}º`
                  : 'Partida terminada'}
            </h2>
            {mine ? (
              <p className="mt-1 text-sm font-extrabold text-primary">
                +{mine.leaguePoints ?? 0} puntos de liga
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex items-end justify-center gap-2 sm:gap-4">
            {order.map((standing, index) => {
              const realIndex = standings.indexOf(standing);
              const place = realIndex + 1;

              return (
                <motion.div
                  key={standing.userId}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: delays[index],
                    type: 'spring',
                    stiffness: 260,
                    damping: 24,
                  }}
                  className="flex w-24 flex-col items-center gap-1.5 sm:w-28"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {MEDALS[realIndex] ?? place}
                  </span>
                  <ArenaAvatar
                    userId={standing.userId}
                    name={standing.displayName}
                    size={place === 1 ? 'lg' : 'md'}
                    isYou={standing.userId === youId}
                  />
                  <span className="mt-0.5 w-full truncate text-center text-xs font-extrabold">
                    {standing.displayName}
                    {standing.userId === youId ? ' (tú)' : ''}
                  </span>
                  <span className="text-[0.65rem] font-bold text-muted-foreground tabular-nums">
                    <CountUp value={standing.score} /> pts
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    transition={{ delay: 0.25 + delays[index], duration: 0.4 }}
                    className={cn(
                      'mt-1 w-full origin-bottom rounded-t-2xl',
                      heights[index] ?? 'h-16',
                      place === 1
                        ? 'bg-gradient-to-t from-primary/35 to-primary/10'
                        : 'bg-secondary',
                    )}
                  />
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 px-5 pb-5 sm:px-7 sm:pb-6">
          {standings.map((standing, index) => (
            <motion.div
              key={standing.userId}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + index * 0.04 }}
              className={cn(
                'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-sm',
                standing.userId === youId
                  ? 'border-primary/30 bg-secondary/70'
                  : 'border-border/60 bg-card',
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-5 text-center font-display text-xs font-semibold text-muted-foreground">
                  {standing.placement}
                </span>
                <ArenaAvatar
                  userId={standing.userId}
                  name={standing.displayName}
                  size="xs"
                  isYou={standing.userId === youId}
                />
                <span className="truncate font-extrabold">
                  {standing.displayName}
                  {standing.userId === youId ? ' (tú)' : ''}
                </span>
                {standing.placement === 1 ? (
                  <Crown className="size-3.5 shrink-0 text-amber-500" aria-hidden="true" />
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-3 font-display font-semibold tabular-nums">
                <span>{standing.score}</span>
                <span className="text-[0.68rem] font-bold text-primary">
                  +{standing.leaguePoints ?? 0} liga
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {isHost ? (
          <Button size="lg" className="rounded-full" onClick={onRematch}>
            <Gamepad2 aria-hidden="true" />
            Revancha
          </Button>
        ) : (
          <p className="text-xs font-semibold text-muted-foreground">
            Espera a que el anfitrión pida la revancha.
          </p>
        )}

        <Button
          type="button"
          size="lg"
          variant="secondary"
          className="rounded-full"
          onClick={() => void shareResult()}
        >
          <Share2 aria-hidden="true" />
          {shared ? 'Copiado' : 'Compartir'}
        </Button>

        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link to={rankingHref}>
            Ver ranking
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>

        <Button asChild size="lg" variant="ghost" className="rounded-full">
          <Link to={exitHref}>Salir</Link>
        </Button>
      </div>

      <p className="text-center text-[0.6rem] font-bold text-muted-foreground">
        Sala {roomCode}
      </p>
    </div>
  );
}
