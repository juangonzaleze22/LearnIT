import { ArrowLeft, CalendarDays, Crown, History, Trophy } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { InlineError } from '@/components/inline-error';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import {
  useArenaHistory,
  useArenaLeaderboard,
  useSpeakingHistory,
  useSpeakingLeaderboard,
} from '@/features/arena/arena-api';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { CountUp } from '@/features/arena/components/count-up';
import { easeOut, spring, staggerChild, staggerParent } from '@/features/arena/motion/presets';
import { cn } from '@/lib/utils';

const MEDALS = ['🥇', '🥈', '🥉'];
const TABS = [
  { value: 'all', label: 'Global', icon: Trophy },
  { value: 'week', label: 'Semanal', icon: CalendarDays },
] as const;

export function ArenaRankingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const speaking = searchParams.get('mode') === 'speaking';
  const [scope, setScope] = useState<'all' | 'week'>('all');
  const quizLeaderboard = useArenaLeaderboard(scope, !speaking);
  const speakingLeaderboard = useSpeakingLeaderboard(scope, speaking);
  const quizHistory = useArenaHistory(!speaking);
  const speakingHistory = useSpeakingHistory(speaking);
  const leaderboard = speaking ? speakingLeaderboard : quizLeaderboard;
  const history = speaking ? speakingHistory : quizHistory;
  const reducedMotion = useReducedMotion();
  const entries = leaderboard.data?.entries ?? [];
  const you = leaderboard.data?.you;
  const youInList = entries.some((entry) => entry.isYou);
  const podium = [entries[1], entries[0], entries[2]].filter(
    (entry): entry is (typeof entries)[number] => Boolean(entry),
  );

  function handleModeChange(nextMode: string) {
    const next = new URLSearchParams(searchParams);

    if (nextMode === 'SPEAK_REPEAT') {
      next.set('mode', 'speaking');
    } else {
      next.delete('mode');
    }

    setSearchParams(next, { replace: true });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <MobileBackButton to="/app/arena" label="Volver a la arena" />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="Volver a la arena"
            className="hidden sm:inline-flex"
          >
            <Link to="/app/arena">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <div>
            <p className="text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              {speaking ? 'Liga de Arena Speaking' : 'Liga de la arena'}
            </p>
            <h1 className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
              Ranking
            </h1>
          </div>
        </div>

        <div className="relative flex rounded-full bg-muted p-1">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setScope(tab.value)}
              aria-pressed={scope === tab.value}
              className={cn(
                'relative z-10 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition-colors',
                scope === tab.value ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {scope === tab.value ? (
                <motion.span
                  layoutId="ranking-tab"
                  className="absolute inset-0 -z-10 rounded-full bg-card shadow-sm"
                  transition={spring}
                />
              ) : null}
              <tab.icon className="size-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3">
        <div className="w-full space-y-1.5 sm:w-80">
          <Label htmlFor="ranking-mode">Tipo de juego</Label>
          <NativeSelect
            id="ranking-mode"
            value={speaking ? 'SPEAK_REPEAT' : 'QUIZ'}
            onChange={(event) => handleModeChange(event.target.value)}
          >
            <option value="QUIZ">Arena normal · preguntas</option>
            <option value="SPEAK_REPEAT">Arena Speaking · escucha y repite</option>
          </NativeSelect>
        </div>
        <p className="text-[0.68rem] font-semibold text-muted-foreground">
          {speaking
            ? 'Ranking propio de escucha y repetición.'
            : 'Ranking de preguntas, vocabulario y listening.'}
        </p>
      </div>

      {leaderboard.isError ? (
        <InlineError
          title="No pudimos cargar el ranking"
          error={leaderboard.error}
          onRetry={() => void leaderboard.refetch()}
          retrying={leaderboard.isFetching}
        />
      ) : null}

      {leaderboard.isPending ? (
        <div className="flex items-center justify-center py-12">
          <Spinner />
        </div>
      ) : entries.length === 0 ? (
        <Card className="border-0 bg-card py-0">
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Trophy className="size-6" aria-hidden="true" />
            </span>
            <p className="font-display text-lg font-semibold">La liga está vacía</p>
            <p className="max-w-sm text-xs font-semibold text-muted-foreground">
              Juega la primera partida de la {scope === 'week' ? 'semana' : 'liga'} y
              aparecerás aquí.
            </p>
            <Button asChild className="mt-2 rounded-full">
              <Link to="/app/arena">Crear una sala</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${speaking ? 'speaking' : 'quiz'}-${scope}`}
              variants={screenContainer}
              initial={reducedMotion ? false : 'initial'}
              animate="animate"
              exit={reducedMotion ? undefined : 'exit'}
              className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-gradient-to-b from-secondary/70 via-card to-card px-4 pt-5 pb-4 sm:px-6"
            >
              <div className="flex items-end justify-center gap-2 sm:gap-5">
                {podium.map((entry) => {
                  const place = entries.indexOf(entry) + 1;
                  return (
                    <motion.div
                      key={entry.userId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: place * 0.05, type: 'spring', stiffness: 260, damping: 24 }}
                      className="flex w-24 flex-col items-center gap-1.5 sm:w-28"
                    >
                      <span className="text-xl" aria-hidden="true">
                        {MEDALS[place - 1] ?? place}
                      </span>
                      <ArenaAvatar
                        userId={entry.userId}
                        name={entry.displayName}
                        size={place === 1 ? 'lg' : 'md'}
                        isYou={entry.isYou}
                      />
                      <span className="w-full truncate text-center text-xs font-extrabold">
                        {entry.displayName}
                        {entry.isYou ? ' (tú)' : ''}
                      </span>
                      <span className="font-display text-sm font-semibold tabular-nums">
                        <CountUp value={entry.totalPoints} /> pts
                      </span>
                      <div
                        className={cn(
                          'w-full rounded-t-xl',
                          place === 1 ? 'h-20 bg-primary/20' : place === 2 ? 'h-14 bg-secondary' : 'h-10 bg-secondary/70',
                        )}
                      />
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <motion.div
            variants={staggerParent}
            initial={reducedMotion ? false : 'initial'}
            animate="animate"
            className="overflow-hidden rounded-2xl border border-border/60 bg-card"
          >
            <div className="flex items-center justify-between px-4 py-2.5 text-[0.6rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
              <span>Jugador</span>
              <span>Puntos · Victorias</span>
            </div>

            <div className="divide-y divide-border/60">
              {entries.map((entry) => (
                <motion.div
                  key={entry.userId}
                  variants={staggerChild}
                  className={cn(
                    'flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4',
                    entry.isYou && 'bg-secondary/60',
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="w-6 text-center text-xs font-extrabold">
                      {MEDALS[entry.rank - 1] ?? entry.rank}
                    </span>
                    <ArenaAvatar
                      userId={entry.userId}
                      name={entry.displayName}
                      size="xs"
                      isYou={entry.isYou}
                    />
                    <span className="truncate text-sm font-extrabold">
                      {entry.displayName}
                      {entry.isYou ? ' (tú)' : ''}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs font-bold text-muted-foreground">
                    <span className="font-display text-base font-semibold text-foreground tabular-nums">
                      {entry.totalPoints}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Crown className="size-3.5 text-amber-500" aria-hidden="true" />
                      {entry.wins}
                    </span>
                    <span className="hidden sm:inline">{entry.gamesPlayed} partidas</span>
                  </div>
                </motion.div>
              ))}
            </div>

            {you && !youInList ? (
              <div className="border-t border-primary/20 bg-secondary/70 px-3 py-2.5 sm:px-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 text-center text-xs font-extrabold">{you.rank}</span>
                    <ArenaAvatar userId={you.userId} name={you.displayName} size="xs" isYou />
                    <span className="text-sm font-extrabold">{you.displayName} (tú)</span>
                  </div>
                  <span className="font-display text-base font-semibold tabular-nums">
                    {you.totalPoints}
                  </span>
                </div>
              </div>
            ) : null}
          </motion.div>
        </div>
      )}

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <History className="size-4 text-muted-foreground" aria-hidden="true" />
          Tus últimas partidas
        </h2>

        {history.isPending ? (
          <div className="flex justify-center py-4">
            <Spinner />
          </div>
        ) : history.data?.length ? (
          <motion.div
            variants={staggerParent}
            initial={reducedMotion ? false : 'initial'}
            animate="animate"
            className="space-y-1.5"
          >
            {history.data.slice(0, 6).map((entry) => (
              <motion.div
                key={entry.matchId}
                variants={staggerChild}
                className="flex items-center justify-between rounded-2xl border border-border/60 bg-card px-3 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2 font-extrabold">
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.62rem] text-secondary-foreground">
                    {entry.level}
                  </span>
                  {entry.placement ? `${entry.placement}º puesto` : 'Partida'}
                </span>
                <span className="flex items-center gap-3 font-display font-semibold tabular-nums">
                  <span>{entry.score} pts</span>
                  <span className="text-xs font-bold text-primary">
                    +{entry.leaguePoints} liga
                  </span>
                </span>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <p className="text-xs font-semibold text-muted-foreground">
            Todavía no has jugado ninguna partida.
          </p>
        )}
      </section>
    </div>
  );
}

const screenContainer = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: easeOut } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.18 } },
};
