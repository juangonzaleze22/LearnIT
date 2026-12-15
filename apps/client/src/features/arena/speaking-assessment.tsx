import { Check, X } from 'lucide-react';
import { motion } from 'motion/react';

import type { SpeakingAssessment } from './game-types';
import { scoreTone } from './speaking-format';
import { easeOut, staggerChild, staggerParent } from './motion/presets';
import { cn } from '@/lib/utils';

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

function AssessmentWords({
  words,
  extraWords,
}: {
  words: SpeakingAssessment['words'];
  extraWords: string[];
}) {
  return (
    <div>
      <p className="mb-2 text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
        Palabra por palabra
      </p>
      <motion.div
        variants={staggerParent}
        initial={false}
        animate="animate"
        className="flex flex-wrap gap-1.5"
      >
        {words.map((word, index) => (
          <motion.span
            key={`${word.word}-${index}`}
            variants={staggerChild}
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
            {!word.correct && !word.heard ? (
              <span className="font-normal opacity-80">(no dicho)</span>
            ) : null}
          </motion.span>
        ))}
      </motion.div>
      {extraWords.length > 0 ? (
        <p className="mt-2 text-xs font-semibold text-muted-foreground">
          Extras: {extraWords.join(', ')}
        </p>
      ) : null}
    </div>
  );
}

export function AssessmentPanel({
  assessment,
  reducedMotion,
}: {
  assessment: SpeakingAssessment;
  reducedMotion: boolean | null;
}) {
  if (assessment.status !== 'ok') {
    return null;
  }

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08, duration: 0.3, ease: easeOut }}
      className="space-y-3 rounded-2xl border border-border/60 bg-background/60 p-4"
    >
      <div className="grid grid-cols-3 gap-2">
        <ScoreCard label="Calidad" value={assessment.score} />
        <ScoreCard label="Palabras" value={assessment.wordScore} />
        <ScoreCard label="Similitud" value={assessment.similarityScore} />
      </div>

      <AssessmentWords
        words={assessment.words}
        extraWords={assessment.extraWords}
      />

      <div className="rounded-xl bg-background/80 p-3">
        <p className="text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          Lo que entendimos
        </p>
        <p className="mt-1 text-sm font-semibold">
          {assessment.transcript || 'No se detectó voz'}
        </p>
      </div>

      {assessment.message ? (
        <p className="text-xs leading-relaxed font-semibold text-muted-foreground">
          {assessment.message}
        </p>
      ) : null}
    </motion.div>
  );
}

export function AssessmentNotices({
  assessment,
  answered,
}: {
  assessment: SpeakingAssessment | null;
  answered: boolean | null;
}) {
  const failedNotice = assessment?.message;

  if (answered === true && assessment === null) {
    return (
      <div className="rounded-2xl border border-border/60 bg-background/60 p-4 text-center text-xs font-semibold text-muted-foreground">
        Estamos terminando de evaluar tu audio…
      </div>
    );
  }

  if (assessment?.status === 'no_speech') {
    return (
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center text-xs font-semibold text-amber-800">
        {failedNotice ??
          'No escuchamos tu voz. Acércate al micrófono e inténtalo en la próxima ronda.'}
      </div>
    );
  }

  if (assessment?.status === 'failed') {
    return (
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center text-xs font-semibold text-amber-800">
        {failedNotice ??
          'No pudimos evaluar tu audio. Esta ronda no cuenta para tu racha.'}
      </div>
    );
  }

  if (answered === false) {
    return (
      <div className="rounded-2xl border border-border/60 bg-background/60 p-4 text-center text-xs font-semibold text-muted-foreground">
        Se acabó el tiempo antes de que enviaras tu grabación. Escucha la frase y
        prepárate para la siguiente.
      </div>
    );
  }

  return null;
}
