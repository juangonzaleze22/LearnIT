import {
  ArrowLeft,
  CheckCircle2,
  Languages,
  Lightbulb,
  Mic,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import {
  endSceneSession,
  startSceneSession,
  streamSceneTurn,
  synthesizeSpeech,
  translateToSpanish,
  useScene,
} from '@/features/scenes/scene-api';
import type {
  SceneSessionStart,
  SceneSessionSummary,
  SceneTurn,
  SynthesizedSpeech,
} from '@/features/scenes/types';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';
import { WordDialog } from '@/features/scenes/word-dialog';
import { cn } from '@/lib/utils';

type CallState =
  | 'incoming'
  | 'connecting'
  | 'speaking'
  | 'ready'
  | 'recording'
  | 'processing'
  | 'ended';

const STARTERS = ['I think…', 'In my experience…', 'For example…'];

function formatElapsed(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function cleanWord(value: string): string {
  return value.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

function encodeBase64(chunks: Uint8Array[]): string {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  let binary = '';
  const block = 0x2000;

  for (let index = 0; index < merged.length; index += block) {
    binary += String.fromCharCode(...merged.subarray(index, index + block));
  }

  return btoa(binary);
}

function WordButtons({
  text,
  onWord,
  tone = 'light',
}: {
  text: string;
  onWord: (term: string, sentence: string) => void;
  tone?: 'light' | 'dark';
}) {
  return (
    <span>
      {text.split(/(\s+)/).map((token, index) => {
        const clean = cleanWord(token);

        if (!clean) {
          return <span key={`${token}-${index}`}>{token}</span>;
        }

        return (
          <button
            key={`${token}-${index}`}
            type="button"
            onClick={() => onWord(clean, text)}
            className={
              tone === 'dark'
                ? 'rounded px-0.5 underline decoration-transparent underline-offset-2 transition-colors hover:bg-white/10 hover:decoration-white/30'
                : 'rounded px-0.5 underline decoration-transparent underline-offset-2 transition-colors hover:bg-primary/8 hover:decoration-primary/40'
            }
          >
            {token}
          </button>
        );
      })}
    </span>
  );
}

function AgentSubtitles({
  text,
  speech,
  activeWord,
  focusTerms = [],
  onWord,
}: {
  text: string;
  speech: SynthesizedSpeech | null;
  activeWord: number;
  focusTerms?: string[];
  onWord: (term: string, sentence: string) => void;
}) {
  const timestamps = speech?.wordTimestamps ?? [];
  const words =
    timestamps.length > 0
      ? timestamps
      : text
          .split(/\s+/)
          .filter(Boolean)
          .map((word, index) => ({ word, start: index, end: index + 1 }));
  const focusWords = new Set(
    focusTerms
      .flatMap((term) => term.toLowerCase().match(/[a-z']+/g) ?? [])
      .filter((word) => word.length > 3),
  );

  return (
    <span
      className="inline text-lg leading-relaxed font-semibold text-pretty text-foreground sm:text-xl"
      aria-label={text}
    >
      {words.map((timestamp, index) => {
        const clean = cleanWord(timestamp.word);
        const isFocus = clean.length > 0 && focusWords.has(clean.toLowerCase());

        return (
          <button
            key={`${timestamp.word}-${index}`}
            type="button"
            onClick={() => clean && onWord(clean, text)}
            className={cn(
              'rounded-md px-0.5 transition-colors',
              activeWord === index
                ? 'bg-primary/10 text-primary'
                : isFocus
                  ? 'font-bold text-primary hover:bg-secondary'
                  : 'hover:bg-secondary',
            )}
          >
            {timestamp.word}
          </button>
        );
      })}
    </span>
  );
}

function FeedbackPanel({
  turn,
  onWord,
}: {
  turn: SceneTurn;
  onWord: (term: string, sentence: string) => void;
}) {
  const { feedback } = turn;

  return (
    <Card className="border-primary/15 py-0">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold tracking-[0.13em] text-muted-foreground uppercase">
              Feedback de este turno
            </p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">
              {feedback.overallEs}
            </p>
          </div>
        </div>

        {feedback.naturalVersion ? (
          <div className="rounded-xl border bg-background p-3">
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Una versión más natural
            </p>
            <p className="mt-1 text-sm leading-relaxed">
              <WordButtons text={feedback.naturalVersion} onWord={onWord} />
            </p>
          </div>
        ) : null}

        {feedback.corrections.length > 0 ? (
          <div className="space-y-2">
            {feedback.corrections.map((correction) => (
              <div
                key={`${correction.original}-${correction.better}`}
                className="rounded-xl border bg-background px-3 py-2.5"
              >
                <p className="text-xs text-muted-foreground line-through">
                  {correction.original}
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  <WordButtons text={correction.better} onWord={onWord} />
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {correction.explanationEs}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {feedback.pronunciationNotes.length > 0 ? (
          <div>
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Pronunciación
            </p>
            <div className="mt-2 space-y-2">
              {feedback.pronunciationNotes.map((note) => (
                <div
                  key={`${note.word}-${note.observationEs}`}
                  className="rounded-xl bg-muted px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onWord(cleanWord(note.word), turn.userTranscript)}
                    className="text-sm font-semibold text-foreground underline decoration-transparent underline-offset-2 transition-colors hover:decoration-primary/40"
                  >
                    {note.word}
                  </button>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {note.observationEs} {note.practiceTipEs}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {feedback.wordsToReview.length > 0 ? (
          <div>
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Para repasar
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {feedback.wordsToReview.map((word) => (
                <button
                  key={word.term}
                  type="button"
                  onClick={() => onWord(word.term, turn.userTranscript)}
                  className="flex items-center gap-2 rounded-full border bg-secondary/60 px-3 py-1.5 text-left transition-colors hover:border-primary/30 hover:bg-secondary"
                >
                  <span className="text-xs font-bold text-foreground">{word.term}</span>
                  <span className="text-[0.68rem] text-muted-foreground">
                    {word.translationEs}
                  </span>
                  <Volume2 className="size-3.5 text-primary" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SceneCallPage() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const scene = useScene(sceneId);
  const [session, setSession] = useState<SceneSessionStart | null>(null);
  const [turns, setTurns] = useState<SceneTurn[]>([]);
  const [latestTurn, setLatestTurn] = useState<SceneTurn | null>(null);
  const [activeSpeech, setActiveSpeech] = useState<{
    text: string;
    audio: SynthesizedSpeech | null;
  } | null>(null);
  const [callState, setCallState] = useState<CallState>('incoming');
  const [summary, setSummary] = useState<SceneSessionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<{
    term: string;
    sentence: string;
  } | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [translation, setTranslation] = useState<{
    text: string;
    value: string;
  } | null>(null);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const translationCache = useRef(new Map<string, string>());
  const turnAbortRef = useRef<AbortController | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const recorder = usePcmRecorder();
  const player = useSpeechPlayer(() => {
    setCallState((current) => (current === 'speaking' ? 'ready' : current));
  });

  useEffect(() => {
    return () => {
      turnAbortRef.current?.abort();
    };
  }, []);

  const ensureTranslation = useCallback(async (text: string) => {
    if (!text.trim()) {
      return;
    }

    const cached = translationCache.current.get(text);

    if (cached) {
      setTranslation({ text, value: cached });
      setTranslationError(null);
      return;
    }

    setTranslationLoading(true);
    setTranslationError(null);

    try {
      const response = await translateToSpanish(text);
      translationCache.current.set(text, response.translationEs);
      setTranslation({ text, value: response.translationEs });
    } catch {
      setTranslationError('No pudimos traducir este texto.');
    } finally {
      setTranslationLoading(false);
    }
  }, []);

  useEffect(() => {
    if (showTranslation && activeSpeech?.text) {
      void ensureTranslation(activeSpeech.text);
    }
  }, [activeSpeech?.text, ensureTranslation, showTranslation]);

  useEffect(() => {
    if (!session) {
      return;
    }

    const interval = setInterval(() => {
      setElapsed((value) => value + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [session]);

  async function playAgentSpeech(speech: SynthesizedSpeech | null) {
    if (!speech) {
      setCallState('ready');
      return;
    }

    setCallState('speaking');
    const started = await player.play(speech);

    if (!started) {
      setCallState('ready');
      setError('El navegador no pudo reproducir el audio. Puedes leer la respuesta.');
    }
  }

  async function handleReplay() {
    if (!activeSpeech || callState === 'recording' || callState === 'processing') {
      return;
    }

    if (activeSpeech.audio) {
      await playAgentSpeech(activeSpeech.audio);
      return;
    }

    setError(null);
    setCallState('speaking');

    try {
      const speech = await synthesizeSpeech(activeSpeech.text);
      setActiveSpeech({ text: activeSpeech.text, audio: speech });
      await playAgentSpeech(speech);
    } catch {
      setCallState('ready');
      setError('No pudimos repetir el audio. Inténtalo otra vez.');
    }
  }

  async function handleAnswerCall() {
    if (!sceneId) {
      return;
    }

    setError(null);
    setCallState('connecting');
    setElapsed(0);

    try {
      const nextSession = await startSceneSession(sceneId);
      setSession(nextSession);
      setActiveSpeech({
        text: nextSession.greeting.text,
        audio: nextSession.greeting.audio,
      });
      await playAgentSpeech(nextSession.greeting.audio);
    } catch (startError) {
      setError(
        startError instanceof ApiError
          ? startError.message
          : 'No pudimos iniciar la llamada.',
      );
      setCallState('incoming');
    }
  }

  async function handleMic() {
    setError(null);

    if (callState === 'recording') {
      const audio = await recorder.stop();

      if (!audio) {
        setCallState('ready');
        setError('No se grabó audio. Inténtalo otra vez.');
        return;
      }

      setCallState('processing');

      if (!session) {
        setCallState('ready');
        setError('La llamada no está activa.');
        return;
      }

      const controller = new AbortController();
      turnAbortRef.current = controller;
      const stream = player.startStream();
      const audioParts: Uint8Array[] = [];
      let sampleRate = 24000;

      try {
        await streamSceneTurn(
          session.sessionId,
          audio,
          {
            onTurn: (turn) => {
              const nextTurn = { ...turn, audio: null };
              setTurns((current) => [...current, nextTurn]);
              setLatestTurn(nextTurn);
              setActiveSpeech({
                text: turn.spokenText ?? turn.agentReply,
                audio: null,
              });
              setCallState('speaking');
            },
            onAudio: (chunk) => {
              sampleRate = chunk.sampleRate;
              audioParts.push(decodeBase64(chunk.data));
              stream.push(chunk.data, chunk.sampleRate);
            },
            onDone: (info) => {
              const speech: SynthesizedSpeech = {
                audioBase64: encodeBase64(audioParts),
                mimeType: `audio/pcm;rate=${sampleRate}`,
                sampleRate,
                durationSeconds: info.durationSeconds,
                wordTimestamps: info.wordTimestamps,
              };
              setActiveSpeech((current) =>
                current ? { ...current, audio: speech } : current,
              );
              stream.setTimestamps(info.wordTimestamps);
            },
            onError: (message) => setError(message),
          },
          controller.signal,
        );

        stream.end();
      } catch (turnError) {
        player.stop();

        if (!controller.signal.aborted) {
          setError(
            turnError instanceof ApiError
              ? turnError.message
              : 'No pudimos procesar tu respuesta.',
          );
          setCallState('ready');
        }
      } finally {
        turnAbortRef.current = null;
      }

      return;
    }

    const result = await recorder.start();

    if (result.started) {
      setCallState('recording');
    } else if (result.error) {
      setError(result.error);
    }
  }

  function handleToggleTranslation() {
    setTranslationError(null);
    setShowTranslation((current) => !current);
  }

  function interruptAgent() {
    turnAbortRef.current?.abort();
    player.stop();
    setCallState('ready');
  }

  async function handleEndCall() {
    turnAbortRef.current?.abort();

    if (recorder.recording) {
      await recorder.stop();
    }

    player.stop();

    if (!session) {
      setCallState('ended');
      return;
    }

    try {
      const ended = await endSceneSession(session.sessionId);
      setSummary(ended);
    } catch {
      setSummary({
        sessionId: session.sessionId,
        status: 'COMPLETED',
        durationSeconds: 0,
        turnCount: turns.length,
        correctionsCount: turns.reduce(
          (total, turn) => total + turn.feedback.corrections.length,
          0,
        ),
        wordsToReviewCount: turns.reduce(
          (total, turn) => total + turn.feedback.wordsToReview.length,
          0,
        ),
      });
    }

    setCallState('ended');
  }

  if (scene.isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Preparando la llamada
      </div>
    );
  }

  if (scene.isError) {
    return (
      <ErrorState
        title="No pudimos abrir esta escena"
        description="Revisa tu conexión o vuelve a la lista de escenas e inténtalo de nuevo."
        action={
          <Button type="button" onClick={() => void scene.refetch()}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link to="/app/scenes">Volver a escenas</Link>
          </Button>
        }
      />
    );
  }

  if (callState === 'ended' && session) {
    const corrections = turns.flatMap((turn) => turn.feedback.corrections);
    const words = turns.flatMap((turn) => turn.feedback.wordsToReview);

    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <MobileBackButton
          to={`/app/scenes/${session.sceneId}`}
          label="Volver a la escena"
        />
        <Link
          to={`/app/scenes/${session.sceneId}`}
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a la escena
        </Link>
        <Card className="border-primary/15 py-0 text-center">
          <CardContent className="p-7 sm:p-9">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <CheckCircle2 className="size-7" aria-hidden="true" />
            </span>
            <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
              Llamada terminada
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em]">
              {turns.length} {turns.length === 1 ? 'turno' : 'turnos'} de conversación.
            </h1>
            <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2">
              <div className="rounded-xl bg-muted p-3">
                <p className="font-display text-2xl">{summary?.durationSeconds ?? 0}s</p>
                <p className="text-[0.6rem] text-muted-foreground">en llamada</p>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <p className="font-display text-2xl">{summary?.correctionsCount ?? 0}</p>
                <p className="text-[0.6rem] text-muted-foreground">correcciones</p>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <p className="font-display text-2xl">{words.length}</p>
                <p className="text-[0.6rem] text-muted-foreground">palabras</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {corrections.length > 0 ? (
          <Card className="py-0">
            <CardContent className="p-5">
              <h2 className="font-display text-2xl font-semibold tracking-[-0.025em]">
                Para llevarte
              </h2>
              <div className="mt-4 space-y-3">
                {corrections.map((correction) => (
                  <div
                    key={`${correction.original}-${correction.better}`}
                    className="rounded-xl border p-3.5"
                  >
                    <p className="text-xs text-muted-foreground line-through">
                      {correction.original}
                    </p>
                    <p className="mt-1 font-semibold">{correction.better}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {correction.explanationEs}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : null}

        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          <Button
            type="button"
            size="lg"
            onClick={() => {
              setSession(null);
              setTurns([]);
              setLatestTurn(null);
              setActiveSpeech(null);
              setSummary(null);
              setError(null);
              setElapsed(0);
              setShowHint(false);
              setShowTranslation(false);
              setCallState('incoming');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <RotateCcw aria-hidden="true" />
            Repetir llamada
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/app/scenes">Explorar escenas</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!session || callState === 'incoming' || callState === 'connecting') {
    return (
      <div className="mx-auto max-w-lg">
        <MobileBackButton to={`/app/scenes/${sceneId}`} label="Volver a la escena" />
        <Link
          to={`/app/scenes/${sceneId}`}
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver a la escena
        </Link>

        <Card className="scene-surface mt-6 overflow-hidden border-white/10 py-0 text-center text-white">
          <CardContent className="p-8 sm:p-10">
            <div className="relative mx-auto size-24">
              <span className="absolute inset-0 animate-pulse rounded-full border border-white/15" />
              <span className="absolute inset-3 rounded-full border border-white/15" />
              <span className="absolute inset-0 flex items-center justify-center font-display text-3xl text-[var(--chart-4)]">
                {scene.data.agentName.charAt(0)}
              </span>
            </div>
            <p className="mt-6 text-[0.65rem] font-bold tracking-[0.16em] text-white/45 uppercase">
              Llamada de práctica
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.035em]">
              {scene.data.agentName}
            </h1>
            <p className="mt-2 text-sm text-white/55">{scene.data.agentRole}</p>
            <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-white/65">
              Vas a conversar sobre “{scene.data.title}”. {scene.data.agentName} te responde
              en inglés y te explica tus correcciones y la pronunciación en español. Puedes
              repetir su voz cuando quieras.
            </p>

            {error ? (
              <Alert variant="destructive" className="mt-5 text-left">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <Button
              type="button"
              size="lg"
              className="mt-7 w-full bg-white text-primary hover:bg-white/90"
              onClick={() => void handleAnswerCall()}
              disabled={callState === 'connecting'}
            >
              {callState === 'connecting' ? <Spinner /> : <PhoneCall aria-hidden="true" />}
              {callState === 'connecting' ? 'Conectando…' : 'Contestar llamada'}
            </Button>
            <p className="mt-3 text-[0.65rem] text-white/35">
              Micrófono y audio. No guardamos tu grabación.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusLabel =
    callState === 'recording'
      ? 'Te escucho'
      : callState === 'processing'
        ? 'Pensando'
        : callState === 'speaking'
          ? `${session.agentName} está hablando`
          : 'Tu turno';
  const activeText = activeSpeech?.text ?? '';
  const currentTranslation =
    translation?.text === activeText ? translation.value : null;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge className="gap-1.5 rounded-full border-transparent bg-[var(--accent)]/10 px-3 py-1.5 text-[var(--accent)]">
          <span
            className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]"
            aria-hidden="true"
          />
          En llamada
        </Badge>
        <span className="text-xs font-bold text-muted-foreground">
          {session.sceneTitle} · {formatElapsed(elapsed)}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full border-destructive/20 text-destructive hover:bg-destructive/5 hover:text-destructive"
          onClick={() => void handleEndCall()}
        >
          <PhoneOff aria-hidden="true" />
          Finalizar
        </Button>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-primary/10 bg-secondary/70 p-3 sm:p-4">
        <div className="relative shrink-0">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary font-display text-xl font-bold text-primary-foreground">
            {session.agentName.charAt(0)}
          </span>
          <span
            className={cn(
              'absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-secondary',
              callState === 'speaking'
                ? 'animate-pulse bg-[var(--chart-2)]'
                : 'bg-[var(--accent)]',
            )}
            aria-hidden="true"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight font-bold">
            {session.agentName}
          </p>
          <p className="truncate text-xs font-semibold text-muted-foreground">
            {session.seriesTitle} · {session.agentRole}
          </p>
        </div>
        <Badge
          variant="outline"
          className="shrink-0 rounded-full border-primary/15 bg-card text-primary"
        >
          {statusLabel}
        </Badge>
      </div>

      <Card className="py-0">
        <CardContent className="p-4 sm:p-5">
          {activeSpeech ? (
            <div className="text-base leading-relaxed font-semibold text-foreground sm:text-lg">
              <span aria-hidden="true">“</span>
              <AgentSubtitles
                text={activeSpeech.text}
                speech={activeSpeech.audio}
                activeWord={player.currentWordIndex}
                focusTerms={session.focusTerms.map((term) => term.term)}
                onWord={(term, sentence) => setSelectedWord({ term, sentence })}
              />
              <span aria-hidden="true">”</span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Conectando con {session.agentName}…
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => void handleReplay()}
              disabled={callState === 'recording' || callState === 'processing'}
            >
              {player.isSpeaking ? (
                <Spinner />
              ) : (
                <RotateCcw className="size-3.5" aria-hidden="true" />
              )}
              Repetir
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={handleToggleTranslation}
            >
              <Languages className="size-3.5" aria-hidden="true" />
              {showTranslation ? 'Ocultar español' : 'Ver en español'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              onClick={() => setShowHint((value) => !value)}
            >
              <Lightbulb className="size-3.5" aria-hidden="true" />
              Pista
            </Button>
          </div>

          {showTranslation ? (
            <div className="mt-3 rounded-xl bg-secondary/60 px-3.5 py-3 text-sm leading-relaxed text-foreground">
              {translationLoading && !currentTranslation ? (
                <span className="inline-flex items-center gap-2 text-muted-foreground">
                  <Spinner />
                  Traduciendo…
                </span>
              ) : translationError ? (
                <span className="text-muted-foreground">{translationError}</span>
              ) : (
                (currentTranslation ?? 'Preparando la traducción…')
              )}
            </div>
          ) : null}

          {showHint ? (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-primary/10 bg-secondary/40 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
              <Lightbulb
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                {scene.data.learningGoals[0] ??
                  'Responde con una frase corta y añade un ejemplo concreto.'}
              </span>
            </div>
          ) : null}

          {latestTurn ? (
            <div className="mt-3 rounded-xl border bg-background px-3.5 py-3">
              <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
                Tú dijiste
              </p>
              <p className="mt-1 text-sm leading-relaxed text-foreground">
                <WordButtons
                  text={latestTurn.userTranscript}
                  onWord={(term, sentence) => setSelectedWord({ term, sentence })}
                />
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div>
        <p className="text-xs font-semibold text-muted-foreground">
          Ideas para empezar a responder:
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {STARTERS.map((starter) => (
            <span
              key={starter}
              className="rounded-full border bg-card px-3 py-1.5 text-xs font-semibold text-foreground"
            >
              “{starter}”
            </span>
          ))}
        </div>
      </div>

      <Card
        className={cn(
          'overflow-hidden py-0 transition-colors',
          callState === 'recording'
            ? 'border-primary/25 bg-secondary/70'
            : 'border-border bg-secondary/35',
        )}
      >
        <CardContent className="flex flex-col items-center gap-4 p-5 sm:p-7">
          {callState === 'recording' ? (
            <div className="w-full text-center">
              <div
                className="mx-auto flex h-12 items-end justify-center gap-1"
                aria-hidden="true"
              >
                {[30, 58, 82, 46, 92, 64, 38, 74, 50].map((height, index) => (
                  <span
                    key={`${height}-${index}`}
                    className="w-1.5 animate-pulse rounded-full bg-[var(--accent)]"
                    style={{
                      height: `${height}%`,
                      animationDelay: `${index * 80}ms`,
                    }}
                  />
                ))}
              </div>
              <p className="mt-2 font-mono text-xs text-muted-foreground">
                00:{String(recorder.seconds).padStart(2, '0')} / 00:30
              </p>
            </div>
          ) : null}

          {callState === 'speaking' ? (
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={interruptAgent}
            >
              <Volume2 aria-hidden="true" />
              Interrumpir
            </Button>
          ) : (
            <button
              type="button"
              onClick={() => void handleMic()}
              disabled={callState === 'processing'}
              className={cn(
                'flex size-20 items-center justify-center rounded-full shadow-lg transition-all disabled:opacity-50',
                callState === 'recording'
                  ? 'bg-destructive text-white hover:scale-105'
                  : 'bg-primary text-primary-foreground hover:scale-105',
              )}
              aria-label={callState === 'recording' ? 'Enviar respuesta' : 'Hablar'}
            >
              {callState === 'processing' ? (
                <Spinner className="size-6" />
              ) : callState === 'recording' ? (
                <Square className="size-6 fill-current" aria-hidden="true" />
              ) : (
                <Mic className="size-7" aria-hidden="true" />
              )}
            </button>
          )}

          <p className="text-center text-sm font-semibold text-muted-foreground">
            {callState === 'recording'
              ? 'Pulsa otra vez para enviar tu respuesta'
              : callState === 'speaking'
                ? 'Puedes interrumpir para responder'
                : callState === 'processing'
                  ? 'Procesando tu respuesta…'
                  : 'Pulsa el micrófono y responde en inglés'}
          </p>
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>La llamada necesita atención</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {latestTurn ? (
        <FeedbackPanel
          turn={latestTurn}
          onWord={(term, sentence) => setSelectedWord({ term, sentence })}
        />
      ) : null}

      {turns.length > 1 ? (
        <details className="rounded-2xl border bg-card px-4 py-3">
          <summary className="cursor-pointer text-xs font-bold text-muted-foreground">
            Turnos anteriores ({turns.length - 1})
          </summary>
          <div className="mt-3 space-y-3">
            {turns.slice(0, -1).map((turn) => (
              <div key={turn.turnId} className="rounded-xl bg-muted/50 p-3 text-sm">
                <p className="text-xs text-muted-foreground">Tú: {turn.userTranscript}</p>
                <p className="mt-1 font-semibold">{turn.agentReply}</p>
              </div>
            ))}
          </div>
        </details>
      ) : null}

      {selectedWord ? (
        <WordDialog
          key={`${selectedWord.term}-${selectedWord.sentence}`}
          open
          onOpenChange={(open) => {
            if (!open) {
              setSelectedWord(null);
            }
          }}
          term={selectedWord.term}
          sentence={selectedWord.sentence}
          sceneId={session.sceneId}
        />
      ) : null}
    </div>
  );
}
