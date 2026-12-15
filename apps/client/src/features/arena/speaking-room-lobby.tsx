import { ArrowLeft, Check, Copy, Gamepad2, LogOut, Mic, Share2, Users, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { SoundToggle } from '@/features/arena/components/sound-toggle';
import { spring } from '@/features/arena/motion/presets';
import { MicCheck } from '@/features/arena/speaking-mic-check';
import type { SpeakingArenaRoomState } from '@/features/arena/use-speaking-arena-room';
import { cn } from '@/lib/utils';

function speakingTitle(state: SpeakingArenaRoomState): string {
  const { arena, room } = state;

  if (arena.phase === 'FINISHED') {
    return 'Resultados';
  }
  if (arena.phase === 'ROUND' && arena.round) {
    return `Nivel ${room?.level ?? ''}`;
  }
  if (arena.phase === 'COUNTDOWN') {
    return '¡Preparados!';
  }
  return `${room?.level} · ${room?.roundCount} rondas`;
}

export function SpeakingRoomShell({ state }: { state: SpeakingArenaRoomState }) {
  const { arena, room, players } = state;
  const title = speakingTitle(state);

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="Volver a la arena"
            className="hidden sm:inline-flex"
          >
            <Link to="/app/arena">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
              <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-100 px-2 py-0.5 text-fuchsia-700">
                <Mic className="size-3" aria-hidden="true" />
                Speaking
              </span>
              Sala {room?.code}
            </p>
            <h1 className="font-display text-xl leading-none font-semibold tracking-[-0.02em] sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!arena.connected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[0.62rem] font-extrabold text-amber-700">
              <WifiOff className="size-3.5" aria-hidden="true" />
              Reconectando
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[0.62rem] font-extrabold text-secondary-foreground">
            <Users className="size-3.5" aria-hidden="true" />
            {players.length}/{room?.maxPlayers}
          </span>
          <SoundToggle />
        </div>
      </header>

      {state.feedbackError ? (
        <Alert variant="destructive">
          <AlertTitle>Algo salió mal</AlertTitle>
          <AlertDescription>{state.feedbackError}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

function SpeakingInviteCard({ state }: { state: SpeakingArenaRoomState }) {
  return (
    <Card className="border-0 bg-card py-0">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              Código de la sala
            </p>
            <p className="font-display text-3xl font-semibold tracking-[0.22em]">
              {state.room?.code}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void state.copyLink()}>
              {state.copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {state.copied ? 'Copiado' : 'Copiar link'}
            </Button>
            <Button type="button" onClick={() => void state.shareLink()}>
              <Share2 aria-hidden="true" />
              Compartir
            </Button>
          </div>
        </div>

        <p className="rounded-2xl bg-muted/70 px-3 py-2 text-xs font-semibold text-muted-foreground">
          Escucha la frase, repítela en inglés y compite por claridad y velocidad. La
          partida empieza sola cuando todos marquen “Listo”.
        </p>

        {state.arena.phase === 'LOBBY' ? <MicCheck /> : null}
      </CardContent>
    </Card>
  );
}

function SpeakingPlayerRow({
  state,
  player,
}: {
  state: SpeakingArenaRoomState;
  player: SpeakingArenaRoomState['players'][number];
}) {
  const isYou = player.userId === state.user?.id;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={spring}
      className={cn(
        'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5',
        isYou ? 'border-primary/30 bg-secondary/60' : 'border-border/60 bg-card',
        !player.connected && 'opacity-50',
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <ArenaAvatar
          userId={player.userId}
          name={player.displayName}
          size="sm"
          isHost={player.isHost}
          isYou={isYou}
          answered={player.ready}
          connected={player.connected}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold">
            {player.displayName}
            {isYou ? ' (tú)' : ''}
          </p>
          <p className="text-[0.62rem] font-bold text-muted-foreground">
            {!player.connected
              ? 'Desconectado'
              : player.ready
                ? 'Listo para jugar'
                : 'Esperando...'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <motion.span
          layout
          className={cn(
            'rounded-full px-2.5 py-1 text-[0.62rem] font-extrabold',
            player.ready
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-muted text-muted-foreground',
          )}
        >
          {player.ready ? 'Listo' : 'Esperando'}
        </motion.span>
        {state.isHost && !isYou && state.arena.phase === 'LOBBY' ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Expulsar a ${player.displayName}`}
            onClick={() => void state.arena.kick(player.userId)}
          >
            <LogOut className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </motion.div>
  );
}

function SpeakingLobbyActions({ state }: { state: SpeakingArenaRoomState }) {
  const { arena, you, isHost, readyCount, connectedCount } = state;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <motion.div layout className="flex-1">
        <Button
          size="lg"
          data-testid="speaking-ready"
          className="w-full rounded-full"
          onClick={() => void state.handleReady()}
          disabled={!arena.connected || arena.phase !== 'LOBBY'}
          variant={you?.ready ? 'secondary' : 'default'}
        >
          <Check aria-hidden="true" />
          {you?.ready ? 'Cancelar listo' : 'Estoy listo'}
        </Button>
      </motion.div>

      {isHost ? (
        <Button
          size="lg"
          variant="outline"
          className="rounded-full"
          data-testid="speaking-start"
          onClick={() => void state.handleStart()}
          disabled={
            arena.phase !== 'LOBBY' || connectedCount < 2 || readyCount === connectedCount
          }
        >
          <Gamepad2 aria-hidden="true" />
          Empezar ahora
        </Button>
      ) : (
        <span className="text-xs font-semibold text-muted-foreground">
          {connectedCount < 2
            ? 'Falta al menos otro jugador.'
            : `${readyCount}/${connectedCount} listos`}
        </span>
      )}

      <Button
        type="button"
        variant="ghost"
        size="lg"
        onClick={() => void state.handleLeave()}
        className="rounded-full text-muted-foreground"
      >
        <LogOut aria-hidden="true" />
        Salir
      </Button>
    </div>
  );
}

export function SpeakingLobbyView({ state }: { state: SpeakingArenaRoomState }) {
  return (
    <div className="space-y-4">
      <SpeakingInviteCard state={state} />
      <div className="grid gap-2">
        <AnimatePresence initial={false}>
          {state.players.map((player) => (
            <SpeakingPlayerRow key={player.userId} state={state} player={player} />
          ))}
        </AnimatePresence>
      </div>
      <SpeakingLobbyActions state={state} />
      <p className="text-center text-[0.62rem] font-semibold text-muted-foreground">
        Máximo 4 jugadores por sala. Se juega con micrófono; no hay llamada de voz entre
        jugadores.
      </p>
    </div>
  );
}
