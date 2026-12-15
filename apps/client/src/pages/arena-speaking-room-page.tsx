import {
  ArrowLeft,
  Check,
  Copy,
  Gamepad2,
  LogOut,
  Mic,
  Share2,
  Users,
  WifiOff,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-provider';
import { hapticError, hapticSuccess, hapticTap } from '@/features/arena/arena-haptics';
import { shareUrlForRoom } from '@/features/arena/arena-share';
import { playArenaSound } from '@/features/arena/arena-sound';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { ArenaHud } from '@/features/arena/components/arena-hud';
import { Podium } from '@/features/arena/components/podium';
import { SoundToggle } from '@/features/arena/components/sound-toggle';
import { MicCheck, SpeakingResultsStage, SpeakingRoundStage, SpeakingSummary } from '@/features/arena/speaking-ui';
import { useCountdown } from '@/features/arena/use-countdown';
import { useSpeakingArenaSocket } from '@/features/arena/use-speaking-arena-socket';
import { easeOut, screenVariants, spring } from '@/features/arena/motion/presets';
import { cn } from '@/lib/utils';

export function SpeakingArenaRoomPage({ code }: { code: string }) {
  return <SpeakingArenaRoomSession key={code} code={code} />;
}

function SpeakingArenaRoomSession({ code }: { code: string }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const arena = useSpeakingArenaSocket(code);
  const reducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const resultSoundRef = useRef<string | null>(null);
  const tickRef = useRef<number | null>(null);

  const room = arena.snapshot?.room;
  const players = arena.snapshot?.players ?? [];
  const you = players.find((player) => player.userId === user?.id);
  const isHost = Boolean(you?.isHost);
  const readyCount = players.filter((player) => player.ready && player.connected).length;
  const connectedCount = players.filter((player) => player.connected).length;
  const shareUrl = room ? shareUrlForRoom(room.code) : '';
  const feedbackError = actionError ?? arena.error?.message ?? null;
  const countdownRemaining = useCountdown(
    arena.phase === 'COUNTDOWN' ? arena.countdownEndsAt : null,
  );
  const countdownSeconds = Math.max(0, Math.ceil(countdownRemaining / 1000));

  useEffect(() => {
    if (arena.phase !== 'RESULTS' || !arena.results) {
      return;
    }

    if (resultSoundRef.current === arena.results.roundId) {
      return;
    }

    resultSoundRef.current = arena.results.roundId;
    const mine = arena.results.players.find((player) => player.userId === user?.id);

    if (mine?.correct) {
      playArenaSound('correct');
      hapticSuccess();
    } else if (mine?.answered && !mine.failed) {
      playArenaSound('incorrect');
      hapticError();
    }
  }, [arena.phase, arena.results, user?.id]);

  useEffect(() => {
    if (arena.phase !== 'COUNTDOWN' || countdownSeconds > 3 || countdownSeconds < 1) {
      return;
    }

    if (tickRef.current === countdownSeconds) {
      return;
    }

    tickRef.current = countdownSeconds;
    playArenaSound('countdown', countdownSeconds);
    hapticTap();
  }, [arena.phase, countdownSeconds]);

  useEffect(() => {
    if (arena.phase === 'ROUND') {
      playArenaSound('round');
    }
  }, [arena.phase, arena.round?.id]);

  useEffect(() => {
    if (arena.phase !== 'COUNTDOWN') {
      tickRef.current = null;
    }
  }, [arena.phase]);

  async function copyLink() {
    if (!shareUrl) {
      return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setActionError('No pudimos copiar el link. Compártelo manualmente.');
    }
  }

  async function shareLink() {
    if (!shareUrl || !room) {
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Arena Speaking LearnIt · ${room.code}`,
          text: `Únete a mi partida de speaking en LearnIt: ${room.code}`,
          url: shareUrl,
        });
        return;
      } catch {
        return;
      }
    }

    await copyLink();
  }

  async function handleReady() {
    hapticTap();
    const ack = await arena.ready(!you?.ready);

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos actualizar tu estado.');
    }
  }

  async function handleStart() {
    const ack = await arena.start();

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos iniciar la partida.');
    }
  }

  async function handleLeave() {
    await arena.leave();
    navigate('/app/arena');
  }

  async function handleRematch() {
    const ack = await arena.rematch();

    if (!ack.ok) {
      setActionError(ack.message ?? 'No pudimos iniciar la revancha.');
    }
  }

  function handleSubmit(audio: Blob) {
    if (!arena.round) {
      return;
    }

    playArenaSound('answer');
    hapticTap();
    return arena.submitAudio(arena.round.id, audio);
  }

  function handleTick(seconds: number) {
    if (seconds <= 5 && seconds > 0) {
      playArenaSound('urgentTick');
    } else if (seconds === 10) {
      playArenaSound('tick');
    }
  }

  if (arena.kicked) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-10">
        <Alert variant="destructive">
          <AlertTitle>Te sacaron de la sala</AlertTitle>
          <AlertDescription>{arena.kicked}</AlertDescription>
        </Alert>
        <Button asChild className="w-full rounded-full">
          <Link to="/app/arena">Volver a la arena</Link>
        </Button>
      </div>
    );
  }

  if (!arena.snapshot) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        {feedbackError ? (
          <ErrorState
            title="No pudimos entrar"
            description={feedbackError}
            action={
              <Button type="button" onClick={() => window.location.reload()}>
                Reintentar
              </Button>
            }
            secondaryAction={
              <Button asChild variant="outline">
                <Link to="/app/arena">Volver a la arena</Link>
              </Button>
            }
          />
        ) : (
          <>
            <Spinner />
            <p className="text-sm font-semibold text-muted-foreground">
              Conectando con la sala {code}...
            </p>
          </>
        )}
      </div>
    );
  }

  const phaseKey =
    arena.phase === 'ROUND' && arena.round
      ? `round-${arena.round.id}`
      : arena.phase === 'RESULTS' && arena.results
        ? `results-${arena.results.roundId}`
        : arena.phase === 'COUNTDOWN'
          ? 'lobby'
          : arena.phase.toLowerCase();
  const answeredCount =
    arena.progress?.answered ??
    players.filter((player) => player.answered).length;

  return (
    <div className="relative mx-auto max-w-3xl space-y-4">
      <MobileBackButton to="/app/arena" label="Volver a la arena" />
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
              {arena.phase === 'FINISHED'
                ? 'Resultados'
                : arena.phase === 'ROUND' && arena.round
                  ? `Nivel ${room?.level ?? ''}`
                  : arena.phase === 'COUNTDOWN'
                    ? '¡Preparados!'
                    : `${room?.level} · ${room?.roundCount} rondas`}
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

      {feedbackError ? (
        <Alert variant="destructive">
          <AlertTitle>Algo salió mal</AlertTitle>
          <AlertDescription>{feedbackError}</AlertDescription>
        </Alert>
      ) : null}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={phaseKey}
          variants={screenVariants}
          initial={reducedMotion ? false : 'initial'}
          animate="animate"
          exit={reducedMotion ? undefined : 'exit'}
        >
          {arena.phase === 'ROUND' && arena.round ? (
            <div className="space-y-4">
              <ArenaHud
                round={arena.round}
                players={players}
                youId={user?.id}
                answered={answeredCount}
                total={connectedCount}
                onSecondChange={handleTick}
                answeredLabel="enviaron"
                hint="Repite rápido y con claridad para ganar bonus"
              />

              <Card className="border-0 bg-card py-0">
                <CardContent className="p-4 sm:p-6">
                  <SpeakingRoundStage
                    round={arena.round}
                    submitState={arena.submitState}
                    onSubmit={handleSubmit}
                  />
                </CardContent>
              </Card>
            </div>
          ) : null}

          {arena.phase === 'RESULTS' && arena.results ? (
            <Card className="border-0 bg-card py-0">
              <CardContent className="p-4 sm:p-6">
                <SpeakingResultsStage
                  results={arena.results}
                  assessment={arena.myAssessment}
                  standings={arena.snapshot.standings}
                  youId={user?.id}
                />
              </CardContent>
            </Card>
          ) : null}

          {arena.phase === 'FINISHED' ? (
            <div className="space-y-4">
              <Podium
                roomCode={room?.code ?? ''}
                standings={arena.over?.standings ?? arena.snapshot.standings}
                youId={user?.id}
                isHost={isHost}
                onRematch={() => void handleRematch()}
                rankingHref="/app/arena/ranking?mode=speaking"
                exitHref="/app/arena"
              />
              <SpeakingSummary
                summary={
                  arena.summary.length > 0
                    ? arena.summary
                    : arena.snapshot.summary
                }
              />
            </div>
          ) : null}

          {arena.phase === 'LOBBY' || arena.phase === 'COUNTDOWN' ? (
            <div className="space-y-4">
              <Card className="border-0 bg-card py-0">
                <CardContent className="space-y-4 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        Código de la sala
                      </p>
                      <p className="font-display text-3xl font-semibold tracking-[0.22em]">
                        {room?.code}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" onClick={() => void copyLink()}>
                        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                        {copied ? 'Copiado' : 'Copiar link'}
                      </Button>
                      <Button type="button" onClick={() => void shareLink()}>
                        <Share2 aria-hidden="true" />
                        Compartir
                      </Button>
                    </div>
                  </div>

                  <p className="rounded-2xl bg-muted/70 px-3 py-2 text-xs font-semibold text-muted-foreground">
                    Escucha la frase, repítela en inglés y compite por claridad y
                    velocidad. La partida empieza sola cuando todos marquen “Listo”.
                  </p>

                  {arena.phase === 'LOBBY' ? <MicCheck /> : null}
                </CardContent>
              </Card>

              <div className="grid gap-2">
                <AnimatePresence initial={false}>
                  {players.map((player) => (
                    <motion.div
                      key={player.userId}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={spring}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5',
                        player.userId === user?.id
                          ? 'border-primary/30 bg-secondary/60'
                          : 'border-border/60 bg-card',
                        !player.connected && 'opacity-50',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ArenaAvatar
                          userId={player.userId}
                          name={player.displayName}
                          size="sm"
                          isHost={player.isHost}
                          isYou={player.userId === user?.id}
                          answered={player.ready}
                          connected={player.connected}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold">
                            {player.displayName}
                            {player.userId === user?.id ? ' (tú)' : ''}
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
                        {isHost &&
                        player.userId !== user?.id &&
                        arena.phase === 'LOBBY' ? (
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
                  ))}
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <motion.div layout className="flex-1">
                  <Button
                    size="lg"
                    data-testid="speaking-ready"
                    className="w-full rounded-full"
                    onClick={() => void handleReady()}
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
                    onClick={() => void handleStart()}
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
                  onClick={() => void handleLeave()}
                  className="rounded-full text-muted-foreground"
                >
                  <LogOut aria-hidden="true" />
                  Salir
                </Button>
              </div>

              <p className="text-center text-[0.62rem] font-semibold text-muted-foreground">
                Máximo 4 jugadores por sala. Se juega con micrófono; no hay llamada
                de voz entre jugadores.
              </p>
            </div>
          ) : null}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {arena.phase === 'COUNTDOWN' ? (
          <motion.div
            key="countdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md"
          >
            <div className="text-center">
              <motion.p
                key={countdownSeconds}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.4 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                className="font-display text-[7rem] leading-none font-semibold text-primary drop-shadow-[0_10px_30px_rgba(108,92,231,0.35)]"
              >
                {countdownSeconds > 0 ? countdownSeconds : '¡Ya!'}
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

      <AnimatePresence>
        {arena.phase === 'LOBBY' && readyCount > 0 && readyCount === connectedCount ? (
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
    </div>
  );
}
