import { Check, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';

import { ArenaAvatar } from './components/arena-avatar';
import {
  AssessmentNotices,
  AssessmentPanel,
} from './speaking-assessment';
import type {
  PublicStanding,
  SpeakingAssessment,
  SpeakingRoundResults,
} from './game-types';
import { speakerLines, RESULTS_BAR_MS } from './speaking-format';
import { LiveStandings } from './arena-results';
import { easeOut, staggerChild, staggerParent } from './motion/presets';
import { cn } from '@/lib/utils';

type PlayerResult = SpeakingRoundResults['players'][number];

function resultStatusInfo(mine: PlayerResult | undefined) {
  if (!mine) {
    return { tone: 'bg-muted text-muted-foreground', label: 'Ronda terminada', check: false };
  }
  if (!mine.answered) {
    return {
      tone: 'bg-muted text-muted-foreground',
      label: 'No enviaste audio a tiempo',
      check: false,
    };
  }
  if (mine.failed) {
    return {
      tone: 'bg-amber-100 text-amber-800',
      label: 'No pudimos evaluar tu audio · no afecta tu racha',
      check: false,
    };
  }
  if (mine.correct) {
    return {
      tone: 'bg-emerald-100 text-emerald-700',
      label: `¡Bien dicho! · +${mine.points} puntos`,
      check: true,
    };
  }
  return {
    tone: 'bg-rose-100 text-rose-700',
    label: `Casi lo tienes · +${mine.points} puntos`,
    check: false,
  };
}

function ResultsSummary({
  results,
  mine,
  reducedMotion,
}: {
  results: SpeakingRoundResults;
  mine: PlayerResult | undefined;
  reducedMotion: boolean | null;
}) {
  const lines = speakerLines(results.content);
  const status = resultStatusInfo(mine);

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
          status.tone,
        )}
      >
        {status.check ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <X className="size-4" aria-hidden="true" />
        )}
        {status.label}
      </span>

      <p className="mt-4 text-[0.62rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
        Frase objetivo
      </p>
      <p className="mt-1 font-display text-2xl leading-snug font-semibold tracking-[-0.02em] sm:text-3xl">
        {lines.targetEn}
      </p>
      <p className="mx-auto mt-1 max-w-xl text-sm leading-relaxed font-semibold text-muted-foreground">
        {lines.translationEs}
      </p>
    </motion.div>
  );
}

function playerDetail(player: PlayerResult): string {
  if (!player.answered) {
    return 'Sin envío';
  }
  if (player.failed) {
    return 'Sin evaluar';
  }
  return `${player.quality}% claridad · ${player.accuracy}% palabras`;
}

function ResultsPlayers({
  players,
  youId,
  reducedMotion,
}: {
  players: PlayerResult[];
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
                answered={player.answered}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold">
                  {player.displayName}
                  {player.userId === youId ? ' (tú)' : ''}
                </p>
                <p className="text-[0.6rem] font-bold text-muted-foreground">
                  {playerDetail(player)}
                </p>
              </div>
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

export function SpeakingResultsStage({
  results,
  assessment,
  standings,
  youId,
}: {
  results: SpeakingRoundResults;
  assessment: SpeakingAssessment | null;
  standings: PublicStanding[];
  youId: string | undefined;
}) {
  const reducedMotion = useReducedMotion();
  const mine = results.players.find((player) => player.userId === youId);

  return (
    <div className="space-y-5" data-testid="speaking-results">
      <ResultsSummary results={results} mine={mine} reducedMotion={reducedMotion} />

      {mine?.answered && assessment?.status === 'ok' ? (
        <AssessmentPanel assessment={assessment} reducedMotion={reducedMotion} />
      ) : null}

      <AssessmentNotices
        assessment={assessment}
        answered={mine ? mine.answered : null}
      />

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
          transition={{
            duration: reducedMotion ? 0 : RESULTS_BAR_MS / 1000,
            ease: 'linear',
          }}
        />
      </div>
      <p className="text-center text-[0.62rem] font-bold text-muted-foreground">
        Siguiente ronda en unos segundos...
      </p>
    </div>
  );
}
