import {
  ArrowRight,
  Gamepad2,
  Globe,
  Lock,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-provider';
import type { CefrLevel } from '@/features/auth/auth.types';
import { useCreateArenaRoom, useOpenRooms } from '@/features/arena/arena-api';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { easeOut, spring, staggerChild, staggerParent } from '@/features/arena/motion/presets';
import { cn } from '@/lib/utils';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

function ArenaCodeInput({
  value,
  onChange,
  onComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: () => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? '');

  function setDigit(index: number, char: string) {
    const clean = char.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-1);
    const next = digits.slice();
    next[index] = clean;
    onChange(next.join('').replace(/\s/g, ''));

    if (clean && index < 5) {
      refs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }

    if (event.key === 'Enter') {
      onComplete();
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6);

    if (!pasted) {
      return;
    }

    event.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, 6) - 1]?.focus();
  }

  return (
    <div className="flex justify-between gap-1.5" role="group" aria-label="Código de sala">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          inputMode="text"
          autoComplete="off"
          aria-label={`Dígito ${index + 1}`}
          className={cn(
            'h-12 w-full min-w-0 rounded-xl border-2 bg-background/80 text-center font-display text-lg font-semibold tracking-[0.1em] uppercase shadow-xs outline-none transition-colors',
            digit ? 'border-primary/40 bg-secondary/40' : 'border-border',
            'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20',
          )}
          maxLength={1}
        />
      ))}
    </div>
  );
}

export function ArenaPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const rooms = useOpenRooms();
  const createRoom = useCreateArenaRoom();
  const reducedMotion = useReducedMotion();
  const [level, setLevel] = useState<CefrLevel>(user?.estimatedCefr ?? 'A2');
  const [isPublic, setIsPublic] = useState(true);
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);

  async function handleCreate() {
    try {
      const room = await createRoom.mutateAsync({
        level,
        isPublic,
        maxPlayers,
        roundCount: 10,
      });
      navigate(`/app/arena/room/${room.code}`);
    } catch {
      // The mutation error is surfaced below.
    }
  }

  function handleJoin(event?: React.FormEvent) {
    event?.preventDefault();

    if (joinCode.length !== 6) {
      setJoinError('Escribe el código completo de 6 caracteres.');
      return;
    }

    setJoinError(null);
    navigate(`/app/arena/room/${joinCode}`);
  }

  return (
    <div className="space-y-6">
      <motion.header
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: easeOut }}
        className="relative overflow-hidden rounded-[1.75rem] border border-border/60 bg-gradient-to-br from-secondary/80 via-card to-amber-50 px-5 py-6 sm:px-7 sm:py-7"
      >
        <motion.img
          src="/art/emoji/1st_place_medal_3d.png"
          alt=""
          className="pointer-events-none absolute -top-3 right-4 size-20 opacity-90 sm:right-10 sm:size-24"
          animate={reducedMotion ? undefined : { y: [0, -8, 0], rotate: [-6, 4, -6] }}
          transition={{ duration: 5, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          draggable={false}
          aria-hidden="true"
        />
        <motion.img
          src="/art/emoji/fire_3d.png"
          alt=""
          className="pointer-events-none absolute right-24 bottom-2 hidden size-12 opacity-80 sm:block"
          animate={reducedMotion ? undefined : { y: [0, 6, 0], rotate: [4, -4, 4] }}
          transition={{ duration: 4, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }}
          draggable={false}
          aria-hidden="true"
        />

        <div className="relative max-w-lg">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-2.5 py-1 text-[0.62rem] font-extrabold tracking-[0.16em] text-primary uppercase">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Arena en vivo
          </p>
          <h1 className="mt-3 font-display text-3xl leading-none font-semibold tracking-[-0.03em] sm:text-4xl">
            Compite en inglés.
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed font-semibold text-muted-foreground">
            10 rondas de vocabulario, listening, spelling y gramática. El más rápido y
            preciso gana puntos para la liga.
          </p>
          <Button asChild variant="outline" className="mt-4 rounded-full bg-card/80">
            <Link to="/app/arena/ranking">
              <Trophy aria-hidden="true" />
              Ver ranking
            </Link>
          </Button>
        </div>
      </motion.header>

      <motion.div
        variants={staggerParent}
        initial={reducedMotion ? false : 'initial'}
        animate="animate"
        className="grid items-start gap-4 lg:grid-cols-[1.05fr_0.95fr]"
      >
        <motion.div variants={staggerChild}>
          <Card className="border-0 bg-card py-0">
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <Plus className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-lg leading-none font-semibold">
                    Crear sala
                  </p>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">
                    Comparte el link y jueguen cuando todos estén listos.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Nivel de las preguntas</Label>
                <div className="flex gap-1.5" role="group" aria-label="Nivel">
                  {LEVELS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setLevel(item)}
                      aria-pressed={level === item}
                      className={cn(
                        'relative h-10 flex-1 rounded-xl text-sm font-extrabold transition-colors',
                        level === item
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-muted text-muted-foreground hover:bg-secondary',
                      )}
                    >
                      {level === item ? (
                        <motion.span
                          layoutId="arena-level-pill"
                          className="absolute inset-0 rounded-xl bg-primary"
                          transition={spring}
                        />
                      ) : null}
                      <span className="relative">{item}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="arena-players">Jugadores</Label>
                  <NativeSelect
                    id="arena-players"
                    value={maxPlayers}
                    onChange={(event) => setMaxPlayers(Number(event.target.value))}
                  >
                    {[2, 3, 4, 5, 6, 7, 8].map((value) => (
                      <option key={value} value={value}>
                        Hasta {value}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label>Visibilidad</Label>
                  <button
                    type="button"
                    onClick={() => setIsPublic((current) => !current)}
                    className={cn(
                      'flex h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-extrabold transition-colors',
                      isPublic
                        ? 'border-primary/30 bg-secondary text-secondary-foreground'
                        : 'border-border bg-background text-muted-foreground',
                    )}
                    aria-pressed={isPublic}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {isPublic ? (
                        <Globe className="size-4" aria-hidden="true" />
                      ) : (
                        <Lock className="size-4" aria-hidden="true" />
                      )}
                      {isPublic ? 'Pública' : 'Privada'}
                    </span>
                    <span
                      className={cn(
                        'relative h-5 w-9 rounded-full transition-colors',
                        isPublic ? 'bg-primary' : 'bg-border',
                      )}
                    >
                      <motion.span
                        layout
                        animate={{ x: isPublic ? 16 : 0 }}
                        transition={spring}
                        className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm"
                      />
                    </span>
                  </button>
                </div>
              </div>

              {createRoom.isError ? (
                <Alert variant="destructive">
                  <AlertTitle>No pudimos crear la sala</AlertTitle>
                  <AlertDescription>{(createRoom.error as Error).message}</AlertDescription>
                </Alert>
              ) : null}

              <Button
                size="lg"
                className="w-full rounded-full"
                onClick={() => void handleCreate()}
                disabled={createRoom.isPending}
              >
                {createRoom.isPending ? <Spinner /> : <Gamepad2 aria-hidden="true" />}
                Crear sala y compartir
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerChild}>
          <Card className="border-0 bg-card py-0">
            <CardContent className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
              <div>
                <p className="font-display text-lg leading-none font-semibold">
                  Unirme con código
                </p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  ¿Te compartieron un link? También puedes escribir el código.
                </p>
              </div>

              <form className="space-y-3" onSubmit={handleJoin}>
                <ArenaCodeInput
                  value={joinCode}
                  onChange={setJoinCode}
                  onComplete={() => handleJoin()}
                />

                {joinError ? (
                  <p className="text-xs font-bold text-destructive">{joinError}</p>
                ) : null}

                <Button type="submit" variant="secondary" className="w-full rounded-full">
                  Entrar a la sala
                  <ArrowRight aria-hidden="true" />
                </Button>
              </form>

              <ul className="space-y-2 rounded-2xl bg-muted/60 p-3 text-[0.68rem] font-semibold text-muted-foreground">
                {[
                  'Entra con el link o el código de 6 caracteres.',
                  'Cada jugador marca “Listo” y la partida arranca sola.',
                  'Gana rondas para sumar puntos a la liga.',
                ].map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    {tip}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">
              Salas abiertas
            </h2>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              Entra a una partida pública y marca “Listo”.
            </p>
          </div>
          {rooms.isFetching ? <Spinner /> : null}
        </div>

        {rooms.isError ? (
          <Alert variant="destructive">
            <AlertTitle>No pudimos cargar las salas</AlertTitle>
            <AlertDescription>Revisa tu conexión e inténtalo de nuevo.</AlertDescription>
          </Alert>
        ) : rooms.data?.length ? (
          <motion.div
            layout
            className="grid gap-3 sm:grid-cols-2"
          >
            {rooms.data.map((room) => (
              <motion.div key={room.code} layout>
                <Link
                  to={`/app/arena/room/${room.code}`}
                  className="pop-card flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card p-4 transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ArenaAvatar
                      userId={room.code}
                      name={room.hostName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-display text-base leading-none font-semibold">
                        {room.hostName}
                      </p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[0.62rem] font-extrabold text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Users className="size-3" aria-hidden="true" />
                          {room.playerCount}/{room.maxPlayers}
                        </span>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">
                          {room.level}
                        </span>
                        <span>{room.roundCount} rondas</span>
                      </p>
                    </div>
                  </div>
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <Card className="border-0 bg-card py-0">
            <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                <Gamepad2 className="size-6" aria-hidden="true" />
              </span>
              <p className="font-display text-lg font-semibold">No hay salas abiertas</p>
              <p className="max-w-sm text-xs font-semibold text-muted-foreground">
                Crea la primera y comparte el link con tus amigos.
              </p>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
