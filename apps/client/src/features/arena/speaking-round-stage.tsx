import { Mic, Sparkles, Square } from 'lucide-react';
import { motion } from 'motion/react';

import type { PublicQuestionContent, PublicRound } from './game-types';
import { SpeakButton } from './speaking-speak-button';
import {
  speakerLines,
  speakTargetLabel,
  type SubmitState,
} from './speaking-format';
import { spring, staggerChild, staggerParent } from './motion/presets';
import { useSpeakingRecorder } from './use-speaking-recorder';
import { cn } from '@/lib/utils';

export function TargetPhrase({
  content,
  reducedMotion,
}: {
  content: PublicQuestionContent;
  reducedMotion: boolean | null;
}) {
  const lines = speakerLines(content);
  const words = lines.targetEn.split(/\s+/).filter(Boolean);

  return (
    <motion.div
      variants={staggerParent}
      initial={reducedMotion ? false : 'initial'}
      animate="animate"
      className="mt-3 flex flex-wrap justify-center gap-x-1.5 gap-y-1 font-display text-2xl leading-snug font-semibold tracking-[-0.02em] text-balance sm:text-3xl"
      data-testid="speaking-target"
    >
      {words.map((word, index) => (
        <motion.span key={`${word}-${index}`} variants={staggerChild}>
          {word}
        </motion.span>
      ))}
    </motion.div>
  );
}

function SpeakingPromptCard({
  round,
  reducedMotion,
}: {
  round: PublicRound;
  reducedMotion: boolean | null;
}) {
  const lines = speakerLines(round.content);

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-4 text-center sm:p-6">
      <div className="flex items-center justify-center gap-2 text-[0.62rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
        <span className="inline-flex size-5 items-center justify-center rounded-full bg-secondary text-primary">
          {lines.contextSpeaker.charAt(0).toUpperCase()}
        </span>
        {lines.contextSpeaker}
      </div>
      <p className="mx-auto mt-1.5 max-w-xl text-sm leading-relaxed font-bold text-muted-foreground sm:text-base">
        “{lines.contextEn}”
      </p>
      <p className="mx-auto mt-0.5 max-w-xl text-[0.68rem] font-semibold text-muted-foreground/80">
        {lines.contextEs}
      </p>

      <div className="my-4 h-px bg-border/70" aria-hidden="true" />

      <p className="text-[0.62rem] font-extrabold tracking-[0.14em] text-primary uppercase">
        {speakTargetLabel(lines.speaker)}
      </p>
      <TargetPhrase content={round.content} reducedMotion={reducedMotion} />
      <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed font-semibold text-muted-foreground">
        {lines.translationEs}
      </p>
    </div>
  );
}

function EvaluatingBadge({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={spring}
      className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-xs font-extrabold text-emerald-700"
    >
      <span className="flex gap-0.5" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="size-1.5 rounded-full bg-emerald-600"
            animate={reducedMotion ? undefined : { opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Number.POSITIVE_INFINITY,
              delay: dot * 0.15,
            }}
          />
        ))}
      </span>
      Evaluando tu pronunciación…
    </motion.div>
  );
}

function RecordingPulse({ reducedMotion }: { reducedMotion: boolean | null }) {
  if (reducedMotion) {
    return null;
  }

  return (
    <>
      <motion.span
        className="absolute size-20 rounded-full border-2 border-destructive/40"
        animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
        transition={{ duration: 1.3, repeat: Number.POSITIVE_INFINITY }}
        aria-hidden="true"
      />
      <motion.span
        className="absolute size-20 rounded-full border-2 border-destructive/30"
        animate={{ scale: [1, 2.1], opacity: [0.5, 0] }}
        transition={{ duration: 1.3, repeat: Number.POSITIVE_INFINITY, delay: 0.35 }}
        aria-hidden="true"
      />
    </>
  );
}

function RecordingWave({ reducedMotion }: { reducedMotion: boolean | null }) {
  if (reducedMotion) {
    return null;
  }

  return (
    <div className="flex items-end justify-center gap-1" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
        <motion.span
          key={bar}
          className="w-1.5 rounded-full bg-destructive/80"
          animate={{ height: [6, 20, 10, 26, 8][bar % 5] }}
          transition={{
            duration: 0.32,
            repeat: Number.POSITIVE_INFINITY,
            repeatType: 'reverse',
            delay: bar * 0.05,
          }}
        />
      ))}
    </div>
  );
}

function RecordControl({
  submitState,
  recording,
  busy,
  disabled,
  statusLabel,
  reducedMotion,
  onMic,
}: {
  submitState: SubmitState;
  recording: boolean;
  busy: boolean;
  disabled: boolean;
  statusLabel: string;
  reducedMotion: boolean | null;
  onMic: () => void;
}) {
  return (
    <div className="relative flex items-center justify-center">
      {recording && !reducedMotion ? <RecordingPulse reducedMotion={reducedMotion} /> : null}
      <motion.button
        type="button"
        data-testid="speaking-record"
        whileTap={busy ? undefined : { scale: 0.94 }}
        transition={spring}
        onClick={onMic}
        disabled={disabled}
        aria-label={statusLabel}
        className={cn(
          'relative z-10 flex size-20 items-center justify-center rounded-full text-white shadow-[0_14px_30px_-14px_rgba(108,92,231,0.8)] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          recording
            ? 'bg-destructive shadow-[0_14px_30px_-14px_rgba(220,38,38,0.7)]'
            : 'bg-primary',
        )}
      >
        {submitState === 'sending' ? (
          <span className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        ) : recording ? (
          <Square className="size-6 fill-current" aria-hidden="true" />
        ) : (
          <Mic className="size-7" aria-hidden="true" />
        )}
      </motion.button>
    </div>
  );
}

function statusLabelFor(submitState: SubmitState, recording: boolean) {
  if (submitState === 'sending') {
    return 'Enviando grabación…';
  }
  if (submitState === 'sent') {
    return 'Grabación enviada';
  }
  return recording ? 'Detener y enviar' : 'Grabar mi frase';
}

export function SpeakingRoundStage({
  round,
  submitState,
  onSubmit,
}: {
  round: PublicRound;
  submitState: SubmitState;
  onSubmit: (audio: Blob) => void | Promise<unknown>;
}) {
  const lines = speakerLines(round.content);
  const { recorder, reducedMotion, localError, busy, recordingSeconds, remaining, handleMic } =
    useSpeakingRecorder({ endsAt: round.endsAt, submitState, onSubmit });
  const statusLabel = statusLabelFor(submitState, recorder.recording);

  return (
    <div className="space-y-4" data-testid="speaking-round-stage">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-100 px-2.5 py-1 text-[0.62rem] font-extrabold tracking-[0.12em] text-fuchsia-700 uppercase">
          <Sparkles className="size-3" aria-hidden="true" />
          {lines.topicEs}
        </p>
      </div>

      <SpeakButton
        round={round}
        disabled={recorder.recording || submitState !== 'idle'}
        stopPlayback={recorder.recording}
      />

      <SpeakingPromptCard round={round} reducedMotion={reducedMotion} />

      <div className="flex flex-col items-center gap-2">
        {submitState === 'sent' ? (
          <EvaluatingBadge reducedMotion={reducedMotion} />
        ) : (
          <RecordControl
            submitState={submitState}
            recording={recorder.recording}
            busy={busy}
            disabled={submitState !== 'idle' || remaining <= 0}
            statusLabel={statusLabel}
            reducedMotion={reducedMotion}
            onMic={() => void handleMic()}
          />
        )}

        <p className="text-sm font-extrabold">
          {recorder.recording
            ? `Grabando… ${recordingSeconds}s · toca para enviar`
            : submitState === 'sent'
              ? 'Espera a que terminen los demás jugadores'
              : 'Toca el micrófono, repite la frase y vuelve a tocar para enviar'}
        </p>

        {recorder.recording ? <RecordingWave reducedMotion={reducedMotion} /> : null}

        {localError ?? recorder.error ? (
          <p className="text-xs font-semibold text-destructive">
            {localError ?? recorder.error}
          </p>
        ) : null}

        <p className="max-w-md text-center text-[0.68rem] leading-relaxed text-muted-foreground">
          Una sola oportunidad por ronda. No guardamos tu grabación: solo se transcribe
          para evaluar tu claridad.
        </p>
      </div>
    </div>
  );
}
