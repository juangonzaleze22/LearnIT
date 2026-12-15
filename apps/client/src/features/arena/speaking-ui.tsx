import {
  Check,
  Headphones,
  Mic,
  Sparkles,
  Square,
  TimerReset,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/learning/use-speech';
import { useSpeechPlayback } from '@/features/learning/use-speech-playback';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';
import { cn } from '@/lib/utils';

import type {
  PublicQuestionContent,
  PublicRound,
  PublicStanding,
  RoundAudio,
  SpeakingAssessment,
  SpeakingRoundResults,
  SpeakingRoundSummary,
} from './game-types';
import { useCountdown } from './use-countdown';
import { ArenaAvatar } from './components/arena-avatar';
import { CountUp } from './components/count-up';
import { easeOut, spring, staggerChild, staggerParent } from './motion/presets';

type SubmitState = 'idle' | 'sending' | 'sent';

const MAX_RECORDING_SECONDS = 12;
const RESULTS_BAR_MS = 5_300;

function speakerLines(content: PublicQuestionContent) {
  return {
    topicEs: content.topicEs ?? 'Conversación',
    topic: content.topic ?? 'Conversation',
    contextSpeaker: content.contextSpeaker ?? 'Maya',
    contextEn: content.contextEn ?? '',
    contextEs: content.contextEs ?? '',
    speaker: content.speaker ?? 'Tú',
    targetEn: content.targetEn ?? '',
    translationEs: content.translationEs ?? '',
  };
}

function scoreTone(value: number) {
  if (value >= 80) {
    return 'border-emerald-600/20 bg-emerald-600/10 text-emerald-800';
  }

  if (value >= 55) {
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

function SpeakButton({
  round,
  disabled,
  stopPlayback = false,
}: {
  round: PublicRound;
  disabled?: boolean;
  stopPlayback?: boolean;
}) {
  const { play, isSpeaking, stop } = useSpeechPlayer();
  const {
    speak: speakTts,
    stop: stopTts,
    activeText: ttsActiveText,
    isSpeaking: ttsSpeaking,
    loadingText: ttsLoadingText,
    error: ttsError,
  } = useSpeechPlayback();
  const {
    speak: speakBrowser,
    stop: stopBrowser,
    speaking: browserSpeaking,
    supported: browserSupported,
  } = useSpeech();
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const autoplayedRef = useRef<string | null>(null);
  const audio: RoundAudio | undefined = round.audio;
  const canPlay = Boolean(audio) || Boolean(round.fallbackText);
  const usesTtsFallback = !browserSupported;
  const listening =
    isSpeaking ||
    browserSpeaking ||
    (usesTtsFallback && ttsSpeaking && ttsActiveText === round.fallbackText);
  const loading = usesTtsFallback && ttsLoadingText === round.fallbackText;
  const playRef = useRef(play);
  const browserSpeakRef = useRef(speakBrowser);
  const ttsSpeakRef = useRef(speakTts);

  useEffect(() => {
    playRef.current = play;
    browserSpeakRef.current = speakBrowser;
    ttsSpeakRef.current = speakTts;
  });

  const replay = useCallback(() => {
    setFailed(false);

    if (audio) {
      stopBrowser();
      stopTts();
      void playRef.current({
        audioBase64: audio.audioBase64,
        mimeType: audio.mimeType,
        sampleRate: audio.sampleRate,
        durationSeconds: audio.durationSeconds,
        wordTimestamps: [],
      }).then((played) => setFailed(!played));
      return;
    }

    const text = round.fallbackText;

    if (!text) {
      return;
    }

    stop();
    stopTts();

    if (usesTtsFallback) {
      void ttsSpeakRef.current(text);
      return;
    }

    const played = browserSpeakRef.current(text, 'en-US');
    setFailed(!played);
  }, [audio, round.fallbackText, stop, stopBrowser, stopTts, usesTtsFallback]);

  const replayRef = useRef(replay);

  useEffect(() => {
    replayRef.current = replay;
  });

  useEffect(() => {
    if (autoplayedRef.current === round.id) {
      return;
    }

    autoplayedRef.current = round.id;
    replayRef.current();

    return () => {
      autoplayedRef.current = null;
    };
  }, [round.id]);

  useEffect(() => {
    if (!stopPlayback) {
      return;
    }

    stop();
    stopBrowser();
    stopTts();
  }, [stop, stopBrowser, stopPlayback, stopTts]);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button
        type="button"
        data-testid="speaking-listen"
        size="lg"
        variant="secondary"
        className="rounded-full"
        onClick={replay}
        disabled={disabled || !canPlay || loading}
      >
        <Headphones aria-hidden="true" />
        {loading
          ? 'Cargando audio…'
          : listening
            ? 'Reproduciendo…'
            : audio || round.fallbackText
              ? 'Escuchar de nuevo'
              : 'Audio no disponible'}
      </Button>

      <div className="flex h-5 items-end justify-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <motion.span
            key={bar}
            className="w-1.5 rounded-full bg-primary/70"
            animate={
              listening && !reducedMotion
                ? { height: [5, 17, 8, 21, 6][bar % 5] }
                : { height: 5 }
            }
            transition={{
              duration: 0.35,
              repeat: listening && !reducedMotion ? Number.POSITIVE_INFINITY : 0,
              repeatType: 'reverse',
              delay: bar * 0.06,
            }}
          />
        ))}
      </div>

      {failed || ttsError ? (
        <p className="text-xs font-semibold text-destructive">
          {failed ? 'Toca el botón para escuchar la frase.' : ttsError}
        </p>
      ) : null}
    </div>
  );
}

function TargetPhrase({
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
  const recorder = usePcmRecorder();
  const remaining = useCountdown(round.endsAt);
  const reducedMotion = useReducedMotion();
  const [localError, setLocalError] = useState<string | null>(null);
  const finishingRef = useRef(false);
  const submittedRef = useRef(false);
  const busy = submitState !== 'idle' || recorder.recording;

  const finishRecording = useCallback(async () => {
    if (finishingRef.current || submittedRef.current) {
      return;
    }

    const active = recorder.recording;

    if (!active) {
      return;
    }

    finishingRef.current = true;
    setLocalError(null);
    const blob = await recorder.stop();

    if (!blob || blob.size <= 44) {
      finishingRef.current = false;
      setLocalError('No se grabó audio. Inténtalo otra vez.');
      return;
    }

    submittedRef.current = true;

    try {
      await onSubmit(blob);
    } finally {
      finishingRef.current = false;
    }
  }, [onSubmit, recorder]);

  useEffect(() => {
    if (!recorder.recording) {
      return;
    }

    if (remaining <= 800 || recorder.seconds >= MAX_RECORDING_SECONDS) {
      const timer = window.setTimeout(() => {
        void finishRecording();
      }, 0);

      return () => window.clearTimeout(timer);
    }
  }, [finishRecording, recorder.recording, recorder.seconds, remaining]);

  useEffect(() => {
    if (submitState === 'idle' && !recorder.recording) {
      submittedRef.current = false;
    }
  }, [recorder.recording, submitState]);

  async function startRecording() {
    if (busy || remaining <= 0) {
      return;
    }

    setLocalError(null);
    const started = await recorder.start();

    if (!started.started) {
      setLocalError(started.error ?? 'No pudimos acceder al micrófono.');
    }
  }

  async function handleMic() {
    if (submitState !== 'idle') {
      return;
    }

    if (recorder.recording) {
      await finishRecording();
      return;
    }

    await startRecording();
  }

  const recordingSeconds = Math.min(
    MAX_RECORDING_SECONDS,
    Math.max(0, Math.floor(recorder.seconds)),
  );
  const statusLabel =
    submitState === 'sending'
      ? 'Enviando grabación…'
      : submitState === 'sent'
        ? 'Grabación enviada'
        : recorder.recording
          ? 'Detener y enviar'
          : 'Grabar mi frase';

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
          {lines.speaker.trim().toLowerCase() === 'you'
            ? 'Repite esta frase'
            : `Repite como ${lines.speaker}`}
        </p>
        <TargetPhrase content={round.content} reducedMotion={reducedMotion} />
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed font-semibold text-muted-foreground">
          {lines.translationEs}
        </p>
      </div>

      <div className="flex flex-col items-center gap-2">
        {submitState === 'sent' ? (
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
        ) : (
          <div className="relative flex items-center justify-center">
            {recorder.recording && !reducedMotion ? (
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
                  transition={{
                    duration: 1.3,
                    repeat: Number.POSITIVE_INFINITY,
                    delay: 0.35,
                  }}
                  aria-hidden="true"
                />
              </>
            ) : null}
            <motion.button
              type="button"
              data-testid="speaking-record"
              whileTap={busy ? undefined : { scale: 0.94 }}
              transition={spring}
              onClick={() => void handleMic()}
              disabled={submitState !== 'idle' || remaining <= 0}
              aria-label={statusLabel}
              className={cn(
                'relative z-10 flex size-20 items-center justify-center rounded-full text-white shadow-[0_14px_30px_-14px_rgba(108,92,231,0.8)] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                recorder.recording
                  ? 'bg-destructive shadow-[0_14px_30px_-14px_rgba(220,38,38,0.7)]'
                  : 'bg-primary',
              )}
            >
              {submitState === 'sending' ? (
                <span className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : recorder.recording ? (
                <Square className="size-6 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="size-7" aria-hidden="true" />
              )}
            </motion.button>
          </div>
        )}

        <p className="text-sm font-extrabold">
          {recorder.recording
            ? `Grabando… ${recordingSeconds}s · toca para enviar`
            : submitState === 'sent'
              ? 'Espera a que terminen los demás jugadores'
              : 'Toca el micrófono, repite la frase y vuelve a tocar para enviar'}
        </p>

        {recorder.recording && !reducedMotion ? (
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
        ) : null}

        {localError ?? recorder.error ? (
          <p className="text-xs font-semibold text-destructive">
            {localError ?? recorder.error}
          </p>
        ) : null}

        <p className="max-w-md text-center text-[0.68rem] leading-relaxed text-muted-foreground">
          Una sola oportunidad por ronda. No guardamos tu grabación: solo se
          transcribe para evaluar tu claridad.
        </p>
      </div>
    </div>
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
  const lines = speakerLines(results.content);
  const mine = results.players.find((player) => player.userId === youId);
  const ownAssessment = assessment;

  return (
    <div className="space-y-5" data-testid="speaking-results">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: easeOut }}
        className="text-center"
      >
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold',
            !mine?.answered
              ? 'bg-muted text-muted-foreground'
              : mine.failed
                ? 'bg-amber-100 text-amber-800'
                : mine.correct
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-rose-100 text-rose-700',
          )}
        >
          {mine?.correct ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <X className="size-4" aria-hidden="true" />
          )}
          {!mine
            ? 'Ronda terminada'
            : !mine.answered
              ? 'No enviaste audio a tiempo'
              : mine.failed
                ? 'No pudimos evaluar tu audio · no afecta tu racha'
                : mine.correct
                  ? `¡Bien dicho! · +${mine.points} puntos`
                  : `Casi lo tienes · +${mine.points} puntos`}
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

      {mine?.answered && ownAssessment && ownAssessment.status === 'ok' ? (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.3, ease: easeOut }}
          className="space-y-3 rounded-2xl border border-border/60 bg-background/60 p-4"
        >
          <div className="grid grid-cols-3 gap-2">
            <ScoreCard label="Calidad" value={ownAssessment.score} />
            <ScoreCard label="Palabras" value={ownAssessment.wordScore} />
            <ScoreCard label="Similitud" value={ownAssessment.similarityScore} />
          </div>

          <div>
            <p className="mb-2 text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Palabra por palabra
            </p>
            <motion.div
              variants={staggerParent}
              initial={reducedMotion ? false : 'initial'}
              animate="animate"
              className="flex flex-wrap gap-1.5"
            >
              {ownAssessment.words.map((word, index) => (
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
            {ownAssessment.extraWords.length > 0 ? (
              <p className="mt-2 text-xs font-semibold text-muted-foreground">
                Extras: {ownAssessment.extraWords.join(', ')}
              </p>
            ) : null}
          </div>

          <div className="rounded-xl bg-background/80 p-3">
            <p className="text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              Lo que entendimos
            </p>
            <p className="mt-1 text-sm font-semibold">
              {ownAssessment.transcript || 'No se detectó voz'}
            </p>
          </div>

          {ownAssessment.message ? (
            <p className="text-xs leading-relaxed font-semibold text-muted-foreground">
              {ownAssessment.message}
            </p>
          ) : null}
        </motion.div>
      ) : null}

      {mine?.answered && ownAssessment === null ? (
        <div className="rounded-2xl border border-border/60 bg-background/60 p-4 text-center text-xs font-semibold text-muted-foreground">
          Estamos terminando de evaluar tu audio…
        </div>
      ) : null}

      {ownAssessment?.status === 'no_speech' ? (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center text-xs font-semibold text-amber-800">
          {ownAssessment.message ??
            'No escuchamos tu voz. Acércate al micrófono e inténtalo en la próxima ronda.'}
        </div>
      ) : null}

      {ownAssessment?.status === 'failed' ? (
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center text-xs font-semibold text-amber-800">
          {ownAssessment.message ??
            'No pudimos evaluar tu audio. Esta ronda no cuenta para tu racha.'}
        </div>
      ) : null}

      {mine && !mine.answered ? (
        <div className="rounded-2xl border border-border/60 bg-background/60 p-4 text-center text-xs font-semibold text-muted-foreground">
          Se acabó el tiempo antes de que enviaras tu grabación. Escucha la frase
          y prepárate para la siguiente.
        </div>
      ) : null}

      <motion.div
        variants={staggerParent}
        initial={reducedMotion ? false : 'initial'}
        animate="animate"
        className="grid gap-2 sm:grid-cols-2"
      >
        {[...results.players]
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
                    {player.answered
                      ? player.failed
                        ? 'Sin evaluar'
                        : `${player.quality}% claridad · ${player.accuracy}% palabras`
                      : 'Sin envío'}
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

      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full bg-primary/60"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: reducedMotion ? 0 : RESULTS_BAR_MS / 1000, ease: 'linear' }}
        />
      </div>
      <p className="text-center text-[0.62rem] font-bold text-muted-foreground">
        Siguiente ronda en unos segundos...
      </p>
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
          <div
            key={round.roundId}
            className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 px-3 py-2.5"
          >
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
                {round.answered && !round.failed ? `${round.quality}%` : '—'}
              </p>
              <p className="mt-0.5 text-[0.5rem] font-bold tracking-[0.08em] uppercase opacity-70">
                {round.failed ? 'Sin evaluar' : 'Calidad'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </motion.section>
  );
}

export function MicCheck() {
  const recorder = usePcmRecorder();
  const [status, setStatus] = useState<'idle' | 'recording' | 'ok' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const stopRef = useRef(recorder.stop);

  useEffect(() => {
    stopRef.current = recorder.stop;
  }, [recorder.stop]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCheck() {
    if (status === 'recording') {
      return;
    }

    setMessage(null);
    const started = await recorder.start();

    if (!started.started) {
      setStatus('error');
      setMessage(started.error ?? 'No pudimos acceder al micrófono.');
      return;
    }

    setStatus('recording');
    timerRef.current = window.setTimeout(() => {
      void stopRef.current().then((blob) => {
        if (blob && blob.size > 44) {
          setStatus('ok');
          setMessage('Micrófono listo. Cuando quieras, marca “Listo”.');
        } else {
          setStatus('error');
          setMessage('No se escuchó nada. Revisa tu micrófono e inténtalo otra vez.');
        }
      });
    }, 1500);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-background/50 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-full',
            status === 'ok'
              ? 'bg-emerald-100 text-emerald-700'
              : status === 'error'
                ? 'bg-destructive/10 text-destructive'
                : 'bg-secondary text-primary',
          )}
        >
          {status === 'ok' ? (
            <Check className="size-4" aria-hidden="true" />
          ) : status === 'error' ? (
            <X className="size-4" aria-hidden="true" />
          ) : (
            <Mic className="size-4" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold">
            {status === 'ok'
              ? 'Micrófono listo'
              : status === 'recording'
                ? 'Probando micrófono…'
                : status === 'error'
                  ? 'Revisa tu micrófono'
                  : 'Prueba tu micrófono antes de jugar'}
          </p>
          <p className="text-[0.65rem] font-semibold text-muted-foreground">
            {message ?? 'Necesitamos permiso para grabar tu frase en cada ronda.'}
          </p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant={status === 'ok' ? 'secondary' : 'outline'}
        className="rounded-full"
        data-testid="speaking-mic-check"
        onClick={() => void handleCheck()}
        disabled={status === 'recording'}
      >
        {recorder.recording ? (
          <span className="size-3.5 animate-pulse rounded-full bg-destructive" />
        ) : (
          <Mic aria-hidden="true" />
        )}
        {status === 'ok' ? 'Probar de nuevo' : 'Probar micrófono'}
      </Button>
    </div>
  );
}
