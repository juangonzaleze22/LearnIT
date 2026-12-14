import { Check, X } from 'lucide-react';

import { cn } from '@/lib/utils';

import type { PronunciationAssessment } from './pronunciation';

function scoreTone(value: number) {
  if (value >= 80) {
    return 'border-emerald-600/20 bg-emerald-600/10 text-emerald-800';
  }

  if (value >= 50) {
    return 'border-amber-500/25 bg-amber-500/10 text-amber-800';
  }

  return 'border-destructive/20 bg-destructive/10 text-destructive';
}

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <div className={cn('rounded-xl border p-2.5 text-center', scoreTone(value))}>
      <p className="text-[0.55rem] font-bold tracking-[0.1em] uppercase opacity-70">
        {label}
      </p>
      <p className="font-display text-xl leading-tight font-semibold">{value}%</p>
    </div>
  );
}

export function PronunciationResult({
  assessment,
}: {
  assessment: PronunciationAssessment;
}) {
  return (
    <div className="space-y-3 text-left">
      <div className="grid grid-cols-3 gap-2">
        <ScoreCard label="Acierto" value={assessment.score} />
        <ScoreCard label="Palabras" value={assessment.wordScore} />
        <ScoreCard label="Pronunciación" value={assessment.pronunciationScore} />
      </div>

      <div className="rounded-xl bg-background/70 p-3">
        <p className="text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Lo que dijiste
        </p>
        <p className="mt-1 text-sm font-semibold">
          {assessment.transcript || 'No se detectó voz'}
        </p>
      </div>

      {assessment.words.length > 0 ? (
        <div className="space-y-2">
          <p className="text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
            Palabra por palabra
          </p>
          <div className="flex flex-wrap gap-1.5">
            {assessment.words.map((word, index) => (
              <span
                key={`${word.word}-${index}`}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold',
                  word.correct
                    ? 'bg-emerald-600/10 text-emerald-800'
                    : 'bg-destructive/10 text-destructive',
                )}
              >
                {word.correct ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  <X className="size-3" aria-hidden="true" />
                )}
                {word.word}
                {!word.correct && word.heard ? (
                  <span className="font-normal opacity-80">→ {word.heard}</span>
                ) : null}
                {!word.heard ? (
                  <span className="font-normal opacity-80">(no dicho)</span>
                ) : null}
              </span>
            ))}
          </div>

          {assessment.extraWords.length > 0 ? (
            <p className="text-xs font-semibold text-muted-foreground">
              Extras: {assessment.extraWords.join(', ')}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
