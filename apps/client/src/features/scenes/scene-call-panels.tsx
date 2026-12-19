import {
  Languages,
  Lightbulb,
  Mic,
  PhoneOff,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import { formatElapsed, type CallState } from './scene-call-helpers';
import { AgentSubtitles, WordButtons } from './scene-call-messages';
import { SCENARIO_CATEGORY_LABELS } from './scenario-categories';
import type {
  SceneSessionStart,
  SceneTurn,
  SynthesizedSpeech,
} from './types';

const STARTERS = ['I think…', 'In my experience…', 'For example…'];

export function CallHeader({
  session,
  elapsed,
  callState,
  onEnd,
}: {
  session: SceneSessionStart;
  elapsed: number;
  callState: CallState;
  onEnd: () => void;
}) {
  const statusLabel =
    callState === 'recording'
      ? 'Te escucho'
      : callState === 'processing'
        ? 'Pensando'
        : callState === 'speaking'
          ? `${session.agentName} está hablando`
          : 'Tu turno';

  return (
    <>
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
          onClick={onEnd}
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
            {SCENARIO_CATEGORY_LABELS[session.category]} · {session.agentRole}
          </p>
        </div>
        <Badge
          variant="outline"
          className="shrink-0 rounded-full border-primary/15 bg-card text-primary"
        >
          {statusLabel}
        </Badge>
      </div>
    </>
  );
}

function SpeechExtras({
  showTranslation,
  translationLoading,
  translationError,
  currentTranslation,
  showHint,
  hintText,
  latestTurn,
  onWord,
}: {
  showTranslation: boolean;
  translationLoading: boolean;
  translationError: string | null;
  currentTranslation: string | null;
  showHint: boolean;
  hintText: string;
  latestTurn: SceneTurn | null;
  onWord: (term: string, sentence: string) => void;
}) {
  return (
    <>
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
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{hintText}</span>
        </div>
      ) : null}

      {latestTurn ? (
        <div className="mt-3 rounded-xl border bg-background px-3.5 py-3">
          <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
            Tú dijiste
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            <WordButtons text={latestTurn.userTranscript} onWord={onWord} />
          </p>
        </div>
      ) : null}
    </>
  );
}

interface SpeechTranslationState {
  showTranslation: boolean;
  loading: boolean;
  error: string | null;
  value: string | null;
}

export function SpeechCard(props: {
  activeSpeech: { text: string; audio: SynthesizedSpeech | null } | null;
  agentName: string;
  currentWordIndex: number;
  focusTerms: string[];
  callState: CallState;
  isSpeaking: boolean;
  translation: SpeechTranslationState;
  showHint: boolean;
  hintText: string;
  latestTurn: SceneTurn | null;
  onReplay: () => void;
  onToggleTranslation: () => void;
  onToggleHint: () => void;
  onWord: (term: string, sentence: string) => void;
}) {
  return (
    <Card className="py-0">
      <CardContent className="p-4 sm:p-5">
        {props.activeSpeech ? (
          <div className="text-base leading-relaxed font-semibold text-foreground sm:text-lg">
            <span aria-hidden="true">“</span>
            <AgentSubtitles
              text={props.activeSpeech.text}
              speech={props.activeSpeech.audio}
              activeWord={props.currentWordIndex}
              focusTerms={props.focusTerms}
              onWord={props.onWord}
            />
            <span aria-hidden="true">”</span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Conectando con {props.agentName}…
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={props.onReplay}
            disabled={props.callState === 'recording' || props.callState === 'processing'}
          >
            {props.isSpeaking ? (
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
            onClick={props.onToggleTranslation}
          >
            <Languages className="size-3.5" aria-hidden="true" />
            {props.translation.showTranslation ? 'Ocultar español' : 'Ver en español'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={props.onToggleHint}
          >
            <Lightbulb className="size-3.5" aria-hidden="true" />
            Pista
          </Button>
        </div>

        <SpeechExtras
          showTranslation={props.translation.showTranslation}
          translationLoading={props.translation.loading}
          translationError={props.translation.error}
          currentTranslation={props.translation.value}
          showHint={props.showHint}
          hintText={props.hintText}
          latestTurn={props.latestTurn}
          onWord={props.onWord}
        />
      </CardContent>
    </Card>
  );
}

export function StartersRow() {
  return (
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
  );
}

export function MicCard({
  callState,
  recordingSeconds,
  onMic,
  onInterrupt,
}: {
  callState: CallState;
  recordingSeconds: number;
  onMic: () => void;
  onInterrupt: () => void;
}) {
  return (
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
              00:{String(recordingSeconds).padStart(2, '0')} / 00:30
            </p>
          </div>
        ) : null}

        {callState === 'speaking' ? (
          <Button type="button" size="lg" variant="outline" onClick={onInterrupt}>
            <Volume2 aria-hidden="true" />
            Interrumpir
          </Button>
        ) : (
          <button
            type="button"
            onClick={onMic}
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
  );
}

export function CallHistory({ turns }: { turns: SceneTurn[] }) {
  if (turns.length <= 1) {
    return null;
  }

  return (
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
  );
}
