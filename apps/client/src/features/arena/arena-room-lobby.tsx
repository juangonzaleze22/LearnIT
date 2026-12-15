import { Check, Copy, Gamepad2, LogOut, Share2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { spring } from '@/features/arena/motion/presets';
import type { ArenaRoomState } from '@/features/arena/use-arena-room';
import { cn } from '@/lib/utils';

function InviteCard({
  code,
  copied,
  onCopy,
  onShare,
}: {
  code: string | undefined;
  copied: boolean;
  onCopy: () => void;
  onShare: () => void;
}) {
  return (
    <Card className="border-0 bg-card py-0">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              Código de la sala
            </p>
            <p className="font-display text-3xl font-semibold tracking-[0.22em]">
              {code}
            </p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onCopy}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? 'Copiado' : 'Copiar link'}
            </Button>
            <Button type="button" onClick={onShare}>
              <Share2 aria-hidden="true" />
              Compartir
            </Button>
          </div>
        </div>

        <p className="rounded-2xl bg-muted/70 px-3 py-2 text-xs font-semibold text-muted-foreground">
          La partida empieza sola cuando todos marquen “Listo”.
        </p>
      </CardContent>
    </Card>
  );
}

function LobbyPlayerRow({
  player,
  state,
}: {
  player: ArenaRoomState['players'][number];
  state: ArenaRoomState;
}) {
  const { user, isHost, arena } = state;
  const isYou = player.userId === user?.id;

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
        {isHost && !isYou && arena.phase === 'LOBBY' ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Expulsar a ${player.displayName}`}
            onClick={() => void arena.kick(player.userId)}
          >
            <LogOut className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </motion.div>
  );
}

function LobbyActions({ state }: { state: ArenaRoomState }) {
  const { arena, you, isHost, readyCount, connectedCount } = state;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <motion.div layout className="flex-1">
        <Button
          size="lg"
          data-testid="arena-ready"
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
          onClick={() => void state.handleStart()}
          disabled={
            arena.phase !== 'LOBBY' ||
            connectedCount < 2 ||
            readyCount === connectedCount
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

export function ArenaLobbyView({ state }: { state: ArenaRoomState }) {
  return (
    <div className="space-y-4">
      <InviteCard
        code={state.room?.code}
        copied={state.copied}
        onCopy={() => void state.copyLink()}
        onShare={() => void state.shareLink()}
      />

      <div className="grid gap-2">
        <AnimatePresence initial={false}>
          {state.players.map((player) => (
            <LobbyPlayerRow key={player.userId} player={player} state={state} />
          ))}
        </AnimatePresence>
      </div>

      <LobbyActions state={state} />
    </div>
  );
}
