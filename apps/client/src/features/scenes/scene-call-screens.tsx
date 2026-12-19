import {
  ArrowLeft,
  CheckCircle2,
  PhoneCall,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import type { CallState } from './scene-call-helpers';
import type {
  SceneDetail,
  SceneSessionStart,
  SceneSessionSummary,
  SceneTurn,
} from './types';

export function SceneCallLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
      <Spinner />
      Preparando la llamada
    </div>
  );
}

export function SceneCallErrorView({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorState
      title="No pudimos abrir este escenario"
      description="Revisa tu conexión o vuelve a la lista de escenarios e inténtalo de nuevo."
      action={
        <Button type="button" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Reintentar
        </Button>
      }
      secondaryAction={
        <Button asChild variant="outline">
          <Link to="/app/scenes">Volver a escenarios</Link>
        </Button>
      }
    />
  );
}

export function IncomingCallCard({
  scene,
  error,
  callState,
  onAnswer,
}: {
  scene: SceneDetail;
  error: string | null;
  callState: CallState;
  onAnswer: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg">
      <MobileBackButton to={`/app/scenes/${scene.id}`} label="Volver al escenario" />
      <Link
        to={`/app/scenes/${scene.id}`}
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver al escenario
      </Link>

      <Card className="scene-surface mt-6 overflow-hidden border-white/10 py-0 text-center text-white">
        <CardContent className="p-8 sm:p-10">
          <div className="relative mx-auto size-24">
            <span className="absolute inset-0 animate-pulse rounded-full border border-white/15" />
            <span className="absolute inset-3 rounded-full border border-white/15" />
            <span className="absolute inset-0 flex items-center justify-center font-display text-3xl text-[var(--chart-4)]">
              {scene.agentName.charAt(0)}
            </span>
          </div>
          <p className="mt-6 text-[0.65rem] font-bold tracking-[0.16em] text-white/45 uppercase">
            Llamada de práctica
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.035em]">
            {scene.agentName}
          </h1>
          <p className="mt-2 text-sm text-white/55">{scene.agentRole}</p>
          <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-white/65">
            Vas a conversar sobre “{scene.title}”. {scene.agentName} te responde en inglés y
            te explica tus correcciones y la pronunciación en español. Puedes repetir su voz
            cuando quieras.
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
            onClick={onAnswer}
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

function SummaryStats({
  summary,
  wordsCount,
}: {
  summary: SceneSessionSummary | null;
  wordsCount: number;
}) {
  return (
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
        <p className="font-display text-2xl">{wordsCount}</p>
        <p className="text-[0.6rem] text-muted-foreground">palabras</p>
      </div>
    </div>
  );
}

function EndCallCorrections({ turns }: { turns: SceneTurn[] }) {
  const corrections = turns.flatMap((turn) => turn.feedback.corrections);

  if (corrections.length === 0) {
    return null;
  }

  return (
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
  );
}

export function EndCallSummary({
  session,
  turns,
  summary,
  onRestart,
}: {
  session: SceneSessionStart;
  turns: SceneTurn[];
  summary: SceneSessionSummary | null;
  onRestart: () => void;
}) {
  const words = turns.flatMap((turn) => turn.feedback.wordsToReview);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <MobileBackButton to={`/app/scenes/${session.sceneId}`} label="Volver al escenario" />
      <Link
        to={`/app/scenes/${session.sceneId}`}
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver al escenario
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
          <SummaryStats summary={summary} wordsCount={words.length} />
        </CardContent>
      </Card>

      <EndCallCorrections turns={turns} />

      <div className="flex flex-col justify-center gap-2 sm:flex-row">
        <Button type="button" size="lg" onClick={onRestart}>
          <RotateCcw aria-hidden="true" />
          Repetir llamada
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/app/scenes">Explorar escenarios</Link>
        </Button>
      </div>
    </div>
  );
}
