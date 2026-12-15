import { Check, TimerReset, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { cn } from '@/lib/utils';

import type {
  PublicStanding,
  RoundPlayerResult,
  RoundResults,
} from './game-types';
import { ArenaAvatar } from './components/arena-avatar';
import { CountUp } from './components/count-up';
import { FORMAT_META } from './format-meta';
import { easeOut, staggerChild, staggerParent } from './motion/presets';

function formatAnswer(results: RoundResults): string {
  const answer = results.correctAnswer;

  if ('value' in answer) {
    return answer.value ? 'Verdadero' : 'Falso';
  }

  if ('order' in answer) {
    const words = results.content.words ?? [];
    return answer.order
      .map((id) => words.find((word) => word.id === id)?.text ?? id)
      .join(' ');
  }

  const option = results.content.options?.find((item) => item.id === answer.optionId);
  return option?.text ?? answer.optionId;
}

function ResultsSummary({
  results,
  mine,
  reducedMotion,
}: {
  results: RoundResults;
  mine: RoundPlayerResult | undefined;
  reducedMotion: boolean | null;
}) {
  const meta = FORMAT_META[results.format];
  const Icon = meta.icon;

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: easeOut }}
      className="text-center"
    >
      <span
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold',
          mine?.correct ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700',
        )}
      >
        {mine?.correct ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <X className="size-4" aria-hidden="true" />
        )}
        {mine?.correct
          ? `Correcto · +${mine.points} puntos`
          : mine
            ? 'Esta vez no era esa'
            : 'No respondiste a tiempo'}
      </span>

      <div className="mt-4 flex items-center justify-center gap-2 text-[0.65rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
        <Icon className="size-3.5" aria-hidden="true" />
        Respuesta correcta
      </div>
      <p className="mt-1 font-display text-2xl leading-snug font-semibold tracking-[-0.02em] sm:text-3xl">
        {formatAnswer(results)}
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed font-semibold text-muted-foreground">
        {results.explanation}
      </p>
    </motion.div>
  );
}

function ResultsPlayers({
  players,
  youId,
  reducedMotion,
}: {
  players: RoundPlayerResult[];
  youId: string | undefined;
  reducedMotion: boolean | null;
}) {
  return (
    <motion.div
      variants={staggerParent}
      initial={reducedMotion ? false : 'initial'}
      animate="animate"
      className="grid gap-2 sm:grid-cols-2"
    >
      {[...players]
        .sort((left, right) => right.points - left.points)
        .map((player) => (
          <motion.div
            key={player.userId}
            variants={staggerChild}
            className={cn(
              'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5',
              player.userId === youId
                ? 'border-primary/30 bg-secondary/70'
                : 'border-border/60 bg-card',
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              <ArenaAvatar
                userId={player.userId}
                name={player.displayName}
                size="xs"
                isYou={player.userId === youId}
                answered={player.answer !== null}
              />
              <span className="truncate text-xs font-extrabold">
                {player.displayName}
                {player.userId === youId ? ' (tú)' : ''}
              </span>
            </div>
            <span
              className={cn(
                'font-display text-sm font-semibold tabular-nums',
                player.correct ? 'text-emerald-600' : 'text-muted-foreground',
              )}
            >
              +{player.points}
            </span>
          </motion.div>
        ))}
    </motion.div>
  );
}

export function LiveStandings({ standings }: { standings: PublicStanding[] }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-3.5">
      <p className="mb-2 flex items-center gap-2 text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
        <TimerReset className="size-3.5" aria-hidden="true" />
        Tabla en vivo
      </p>
      <div className="space-y-1.5">
        {standings.slice(0, 5).map((standing, index) => (
          <motion.div
            key={standing.userId}
            layout
            className="flex items-center justify-between text-sm"
          >
            <span className="flex min-w-0 items-center gap-2 font-bold">
              <span className="w-4 text-center text-xs text-muted-foreground">
                {index + 1}
              </span>
              <span className="truncate">{standing.displayName}</span>
            </span>
            <CountUp
              value={standing.score}
              className="font-display font-semibold tabular-nums"
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function ResultsStage({
  results,
  standings,
  youId,
}: {
  results: RoundResults;
  standings: PublicStanding[];
  youId: string | undefined;
}) {
  const mine = results.players.find((player) => player.userId === youId);
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-5" data-testid="arena-results">
      <ResultsSummary results={results} mine={mine} reducedMotion={reducedMotion} />
      <ResultsPlayers
        players={results.players}
        youId={youId}
        reducedMotion={reducedMotion}
      />
      <LiveStandings standings={standings} />

      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full bg-primary/60"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: reducedMotion ? 0 : 3.4, ease: 'linear' }}
        />
      </div>
      <p className="text-center text-[0.62rem] font-bold text-muted-foreground">
        Siguiente ronda en unos segundos...
      </p>
    </div>
  );
}
