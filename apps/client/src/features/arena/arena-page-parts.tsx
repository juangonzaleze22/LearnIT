import {
  ArrowRight,
  Gamepad2,
  Globe,
  Lock,
  Mic,
  Plus,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';

import { InlineError } from '@/components/inline-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Spinner } from '@/components/ui/spinner';
import type { CefrLevel } from '@/features/auth/auth.types';
import type { ArenaPageState } from '@/features/arena/use-arena-page';
import type { ArenaGameMode } from '@/features/arena/game-types';
import { ArenaAvatar } from '@/features/arena/components/arena-avatar';
import { ArenaCodeInput } from '@/features/arena/components/arena-code-input';
import { easeOut, spring } from '@/features/arena/motion/presets';
import { cn } from '@/lib/utils';

const LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function ArenaHero({ reducedMotion }: { reducedMotion: boolean | null }) {
  return (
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
          10 rondas en dos modos: preguntas de vocabulario, listening y gramática, o
          Speaking para escuchar, repetir y mejorar tu pronunciación. Elige el tipo al
          crear la sala.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline" className="rounded-full bg-card/80">
            <Link to="/app/arena/ranking">
              <Trophy aria-hidden="true" />
              Ver ranking
            </Link>
          </Button>
        </div>
      </div>
    </motion.header>
  );
}

function RoomModeField({ state }: { state: ArenaPageState }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="arena-mode">Tipo de partida</Label>
      <NativeSelect
        id="arena-mode"
        value={state.mode}
        onChange={(event) => state.handleModeChange(event.target.value as ArenaGameMode)}
      >
        <option value="QUIZ">Arena normal · preguntas</option>
        <option value="SPEAK_REPEAT">Arena Speaking · escucha y repite</option>
      </NativeSelect>
      <p className="text-[0.68rem] font-semibold text-muted-foreground">
        {state.isSpeaking
          ? 'Frases de conversación en inglés y español, con micrófono y feedback por palabra. Máximo 4 jugadores.'
          : 'Vocabulario, listening, spelling y gramática. Hasta 8 jugadores.'}
      </p>
    </div>
  );
}

function RoomLevelPicker({ state }: { state: ArenaPageState }) {
  return (
    <div className="space-y-2">
      <Label>
        {state.isSpeaking ? 'Nivel de las frases' : 'Nivel de las preguntas'}
      </Label>
      <div className="flex gap-1.5" role="group" aria-label="Nivel">
        {LEVELS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => state.setLevel(item)}
            aria-pressed={state.level === item}
            className={cn(
              'relative h-10 flex-1 rounded-xl text-sm font-extrabold transition-colors',
              state.level === item
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:bg-secondary',
            )}
          >
            {state.level === item ? (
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
  );
}

function RoomPlayersVisibility({ state }: { state: ArenaPageState }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="arena-players">Jugadores</Label>
        <NativeSelect
          id="arena-players"
          value={state.maxPlayers}
          onChange={(event) => state.setMaxPlayers(Number(event.target.value))}
        >
          {state.playerOptions.map((value) => (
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
          onClick={() => state.setIsPublic((current) => !current)}
          className={cn(
            'flex h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 text-sm font-extrabold transition-colors',
            state.isPublic
              ? 'border-primary/30 bg-secondary text-secondary-foreground'
              : 'border-border bg-background text-muted-foreground',
          )}
          aria-pressed={state.isPublic}
        >
          <span className="inline-flex items-center gap-1.5">
            {state.isPublic ? (
              <Globe className="size-4" aria-hidden="true" />
            ) : (
              <Lock className="size-4" aria-hidden="true" />
            )}
            {state.isPublic ? 'Pública' : 'Privada'}
          </span>
          <span
            className={cn(
              'relative h-5 w-9 rounded-full transition-colors',
              state.isPublic ? 'bg-primary' : 'bg-border',
            )}
          >
            <motion.span
              layout
              animate={{ x: state.isPublic ? 16 : 0 }}
              transition={spring}
              className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm"
            />
          </span>
        </button>
      </div>
    </div>
  );
}

export function CreateRoomCard({ state }: { state: ArenaPageState }) {
  return (
    <Card className="border-0 bg-card py-0">
      <CardContent className="space-y-5 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
            <Plus className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-lg leading-none font-semibold">Crear sala</p>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">
              Comparte el link y jueguen cuando todos estén listos.
            </p>
          </div>
        </div>

        <RoomModeField state={state} />
        <RoomLevelPicker state={state} />
        <RoomPlayersVisibility state={state} />

        {state.createError ? (
          <Alert variant="destructive">
            <AlertTitle>No pudimos crear la sala</AlertTitle>
            <AlertDescription>{(state.createError as Error).message}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          size="lg"
          className="w-full rounded-full"
          onClick={() => void state.handleCreate()}
          disabled={state.creating}
        >
          {state.creating ? (
            <Spinner />
          ) : state.isSpeaking ? (
            <Mic aria-hidden="true" />
          ) : (
            <Gamepad2 aria-hidden="true" />
          )}
          Crear sala y compartir
        </Button>
      </CardContent>
    </Card>
  );
}

export function JoinRoomCard({ state }: { state: ArenaPageState }) {
  return (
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

        <form className="space-y-3" onSubmit={state.handleJoin}>
          <ArenaCodeInput
            value={state.joinCode}
            onChange={state.setJoinCode}
            onComplete={() => state.handleJoin()}
          />

          {state.joinError ? (
            <p className="text-xs font-bold text-destructive">{state.joinError}</p>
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
              <span
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
                aria-hidden="true"
              />
              {tip}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function OpenRoomRow({
  room,
}: {
  room: NonNullable<ArenaPageState['rooms']['data']>[number];
}) {
  return (
    <motion.div layout>
      <Link
        to={`/app/arena/room/${room.code}`}
        className="pop-card flex items-center justify-between gap-3 rounded-2xl border border-border/60 bg-card p-4 transition-transform hover:-translate-y-0.5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <ArenaAvatar userId={room.code} name={room.hostName} size="sm" />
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
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5',
                  room.mode === 'SPEAK_REPEAT'
                    ? 'bg-fuchsia-100 text-fuchsia-700'
                    : 'bg-sky-100 text-sky-700',
                )}
              >
                {room.mode === 'SPEAK_REPEAT' ? (
                  <Mic className="size-2.5" aria-hidden="true" />
                ) : (
                  <Gamepad2 className="size-2.5" aria-hidden="true" />
                )}
                {room.mode === 'SPEAK_REPEAT' ? 'Speaking' : 'Normal'}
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
  );
}

export function OpenRoomsSection({ rooms }: { rooms: ArenaPageState['rooms'] }) {
  return (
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
        <InlineError
          title="No pudimos cargar las salas"
          error={rooms.error}
          onRetry={() => void rooms.refetch()}
          retrying={rooms.isFetching}
        />
      ) : rooms.data?.length ? (
        <motion.div layout className="grid gap-3 sm:grid-cols-2">
          {rooms.data.map((room) => (
            <OpenRoomRow key={room.code} room={room} />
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
  );
}
