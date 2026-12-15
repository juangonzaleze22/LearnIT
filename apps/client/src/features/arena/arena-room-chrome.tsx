import { ArrowLeft, Users, WifiOff } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { SoundToggle } from '@/features/arena/components/sound-toggle';
import { easeOut } from '@/features/arena/motion/presets';
import type { ArenaRoomState } from '@/features/arena/use-arena-room';

export function ArenaRoomGateLoading({ code }: { code: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <Spinner />
      <p className="text-sm font-semibold text-muted-foreground">
        Cargando la sala {code}...
      </p>
    </div>
  );
}

export function ArenaRoomGateError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <ErrorState
        title="No pudimos entrar"
        description={message}
        action={
          <Button type="button" onClick={onRetry}>
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link to="/app/arena">Volver a la arena</Link>
          </Button>
        }
      />
    </div>
  );
}

export function ArenaKickedView({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-10">
      <Alert variant="destructive">
        <AlertTitle>Te sacaron de la sala</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </Alert>
      <Button asChild className="w-full rounded-full">
        <Link to="/app/arena">Volver a la arena</Link>
      </Button>
    </div>
  );
}

export function ArenaConnectingView({
  code,
  error,
  onRetry,
}: {
  code: string;
  error: string | null;
  onRetry: () => void;
}) {
  if (error) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <ErrorState
          title="No pudimos entrar"
          description={error}
          action={
            <Button type="button" onClick={onRetry}>
              Reintentar
            </Button>
          }
          secondaryAction={
            <Button asChild variant="outline">
              <Link to="/app/arena">Volver a la arena</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <Spinner />
      <p className="text-sm font-semibold text-muted-foreground">
        Conectando con la sala {code}...
      </p>
    </div>
  );
}

function headerTitle(state: ArenaRoomState): string {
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

export function ArenaRoomHeader({ state }: { state: ArenaRoomState }) {
  const { arena, room, players } = state;

  return (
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
          <p className="text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
            Sala {room?.code}
          </p>
          <h1 className="font-display text-xl leading-none font-semibold tracking-[-0.02em] sm:text-2xl">
            {headerTitle(state)}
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
  );
}

export function ArenaRoomShell({ state }: { state: ArenaRoomState }) {
  return (
    <>
      <MobileBackButton to="/app/arena" label="Volver a la arena" />
      <ArenaRoomHeader state={state} />
      {state.feedbackError ? (
        <Alert variant="destructive">
          <AlertTitle>Algo salió mal</AlertTitle>
          <AlertDescription>{state.feedbackError}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

export function ArenaCountdownOverlay({
  phase,
  seconds,
  players,
}: {
  phase: string;
  seconds: number;
  players: ArenaRoomState['players'];
}) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {phase === 'COUNTDOWN' ? (
        <motion.div
          key="countdown"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md"
        >
          <div className="text-center">
            <motion.p
              key={seconds}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.4 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="font-display text-[7rem] leading-none font-semibold text-primary drop-shadow-[0_10px_30px_rgba(108,92,231,0.35)]"
            >
              {seconds > 0 ? seconds : '¡Ya!'}
            </motion.p>
            <p className="mt-2 text-sm font-extrabold tracking-[0.18em] text-muted-foreground uppercase">
              La partida comienza
            </p>
            <div className="mt-5 flex items-center justify-center gap-2">
              {players.map((player) => (
                <ArenaAvatar
                  key={player.userId}
                  userId={player.userId}
                  name={player.displayName}
                  size="sm"
                  isHost={player.isHost}
                  answered={player.ready}
                />
              ))}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function ArenaAllReadyNote({
  visible,
}: {
  visible: boolean;
}) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: easeOut }}
          className="text-center text-xs font-bold text-muted-foreground"
        >
          Todos listos. Preparando la partida...
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}
