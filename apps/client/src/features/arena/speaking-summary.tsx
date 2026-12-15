import { motion, useReducedMotion } from 'motion/react';

import type { SpeakingRoundSummary } from './game-types';
import { easeOut } from './motion/presets';
import { scoreTone } from './speaking-format';
import { cn } from '@/lib/utils';

function SummaryRow({ round }: { round: SpeakingRoundSummary }) {
  const showQuality = round.answered && !round.failed;

  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 px-3 py-2.5">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary font-display text-xs font-semibold text-primary">
          {round.roundIndex}
        </span>
        <div className="min-w-0">
          <p className="text-sm leading-snug font-extrabold">{round.targetEn}</p>
          <p className="mt-0.5 text-[0.65rem] font-semibold text-muted-foreground">
            {round.translationEs}
          </p>
          {round.missedWords.length > 0 ? (
            <p className="mt-1 text-[0.65rem] font-bold text-destructive">
              Repasa: {round.missedWords.join(', ')}
            </p>
          ) : null}
        </div>
      </div>
      <div
        className={cn(
          'shrink-0 rounded-xl border px-2.5 py-1 text-center',
          scoreTone(round.quality),
        )}
      >
        <p className="font-display text-sm leading-none font-semibold">
          {showQuality ? `${round.quality}%` : '—'}
        </p>
        <p className="mt-0.5 text-[0.5rem] font-bold tracking-[0.08em] uppercase opacity-70">
          {round.failed ? 'Sin evaluar' : 'Calidad'}
        </p>
      </div>
    </div>
  );
}

export function SpeakingSummary({ summary }: { summary: SpeakingRoundSummary[] }) {
  const reducedMotion = useReducedMotion();

  if (summary.length === 0) {
    return null;
  }

  const missed = summary.flatMap((round) => round.missedWords);

  return (
    <motion.section
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: easeOut }}
      className="rounded-[1.75rem] border border-border/60 bg-card p-4 sm:p-6"
      data-testid="speaking-summary"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[0.62rem] font-extrabold tracking-[0.16em] text-primary uppercase">
            Tu resumen de práctica
          </p>
          <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em]">
            Palabras para seguir puliendo
          </h3>
        </div>
        {missed.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {[...new Set(missed)].slice(0, 12).map((word) => (
              <span
                key={word}
                className="rounded-lg bg-destructive/10 px-2 py-1 text-[0.68rem] font-bold text-destructive"
              >
                {word}
              </span>
            ))}
          </div>
        ) : (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-[0.68rem] font-extrabold text-emerald-700">
            ¡Sin palabras falladas!
          </span>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {summary.map((round) => (
          <SummaryRow key={round.roundId} round={round} />
        ))}
      </div>
    </motion.section>
  );
}
