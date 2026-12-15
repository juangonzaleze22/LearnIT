import { ArrowRight, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import type { AppHomeState } from '@/features/foundation/use-app-home';
import { cn } from '@/lib/utils';

export function ArenaBanner() {
  return (
    <section className="animate-rise-delayed">
      <Link
        to="/app/arena"
        className="module-peach pop-card group relative flex flex-col justify-between gap-4 overflow-hidden rounded-[1.6rem] p-5 ring-1 ring-white/45 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/30 sm:flex-row sm:items-center sm:p-6 dark:ring-white/10"
      >
        <span
          className="pointer-events-none absolute -top-20 right-32 size-56 rounded-full bg-white/40 blur-3xl dark:bg-white/5"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-16 -left-6 size-40 rounded-full bg-[#ffb38a]/40 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-start gap-4">
          <img
            src="/art/hero/arena.png"
            alt=""
            className="emoji-bob size-[4.5rem] shrink-0 object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.16)] sm:size-20"
            loading="lazy"
            draggable={false}
            aria-hidden="true"
          />
          <div>
            <p className="text-[0.65rem] font-bold tracking-[0.14em] text-foreground/60 uppercase">
              Nuevo · Arena
            </p>
            <p className="mt-1 font-display text-xl leading-none font-semibold tracking-[-0.02em]">
              Reta a tus amigos en inglés
            </p>
            <p className="mt-1.5 text-xs leading-snug font-semibold text-foreground/60">
              10 rondas de vocabulario, listening y gramática. Gana puntos para la liga.
            </p>
          </div>
        </div>

        <span className="relative flex items-center gap-2 self-end rounded-full bg-white/80 px-4 py-2 text-xs font-extrabold text-foreground shadow-sm sm:self-auto dark:bg-white/10">
          <Trophy className="size-4" aria-hidden="true" />
          Entrar a la arena
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>
    </section>
  );
}

function ContinueCopy({ state }: { state: AppHomeState }) {
  const { data, hasEstimate } = state;

  if (hasEstimate && data?.currentLesson) {
    return (
      <p className="mt-1 text-xs font-semibold text-muted-foreground">
        {data.currentLesson.sectionTitle} · Nivel {data.currentLesson.cefrLevel}
      </p>
    );
  }

  return (
    <p className="mt-1 text-xs font-semibold text-muted-foreground">
      {hasEstimate
        ? 'Has completado el contenido disponible.'
        : 'Ocho preguntas adaptativas para colocar tu ruta.'}
    </p>
  );
}

function ContinueTitle({ state }: { state: AppHomeState }) {
  const { data, hasEstimate } = state;

  if (hasEstimate && data?.currentLesson) {
    return data.currentLesson.title;
  }
  return hasEstimate ? 'Tu ruta está lista' : 'Descubre desde dónde empiezas';
}

function ContinueAction({ state }: { state: AppHomeState }) {
  const { summary, data, hasEstimate } = state;

  if (summary.isPending) {
    return (
      <span className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-muted px-5 text-sm font-bold text-muted-foreground">
        <Spinner />
        Cargando
      </span>
    );
  }

  if (hasEstimate && data?.currentLesson) {
    return (
      <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
        <Link to={`/app/lessons/${data.currentLesson.id}`}>
          Continuar
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    );
  }

  return (
    <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
      <Link to={hasEstimate ? '/app/learn' : '/app/placement'}>
        {hasEstimate ? 'Ver mi ruta' : 'Hacer diagnóstico'}
        <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
  );
}

export function ContinueCard({ state }: { state: AppHomeState }) {
  return (
    <Card className="pop-card group gap-0 border-0 bg-card py-0">
      <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-4">
          <span className="module-sky relative flex size-[4.5rem] shrink-0 items-center justify-center rounded-2xl ring-1 ring-white/50 dark:ring-white/10">
            <img
              src="/art/hero/continue.png"
              alt=""
              className="size-20 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)] transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              draggable={false}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <p className="text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              Continuar aprendiendo
            </p>
            <p className="mt-1 truncate font-display text-xl font-semibold tracking-[-0.02em]">
              <ContinueTitle state={state} />
            </p>
            <ContinueCopy state={state} />

            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 w-full max-w-52 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${state.progressPercent}%` }}
                />
              </div>
              <span className="text-[0.7rem] font-extrabold text-muted-foreground">
                {state.progressPercent}%
              </span>
            </div>
          </div>
        </div>

        <ContinueAction state={state} />
      </CardContent>
    </Card>
  );
}

export function SummaryCard({ state }: { state: AppHomeState }) {
  const { completed, total, due } = state;

  return (
    <Card className="pop-card gap-0 border-0 bg-card py-0">
      <CardContent className="p-5 sm:p-6">
        <p className="text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
          Resumen
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-muted/70 p-3">
            <p className="font-display text-2xl leading-none font-semibold">
              {completed}
              <span className="text-sm text-muted-foreground">/{total}</span>
            </p>
            <p className="mt-1 text-[0.65rem] font-bold text-muted-foreground uppercase">
              Lecciones
            </p>
          </div>
          <div className="rounded-2xl bg-muted/70 p-3">
            <p className="font-display text-2xl leading-none font-semibold">{due}</p>
            <p className="mt-1 text-[0.65rem] font-bold text-muted-foreground uppercase">
              Repasos
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed font-semibold text-muted-foreground">
          {due
            ? 'Tus errores vuelven en el momento justo para convertirse en memoria.'
            : 'Progreso guardado y repasos que aparecen solos.'}
        </p>
      </CardContent>
    </Card>
  );
}

function AchievementBadge({
  item,
}: {
  item: AppHomeState['achievements'][number];
}) {
  return (
    <div
      className={cn(
        'pop-card flex flex-col items-center gap-2 rounded-2xl border border-border/60 p-4 text-center transition-opacity',
        item.unlocked ? 'bg-card' : 'bg-card/60 opacity-60',
      )}
    >
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-full',
          item.unlocked ? item.tone : 'bg-muted',
        )}
      >
        <img
          src={item.art}
          alt=""
          className={cn('size-8', !item.unlocked && 'opacity-40 grayscale')}
          loading="lazy"
          draggable={false}
          aria-hidden="true"
        />
      </span>
      <span className="text-[0.7rem] leading-tight font-extrabold text-foreground/75">
        {item.label}
      </span>
    </div>
  );
}

export function AchievementsSection({ state }: { state: AppHomeState }) {
  const { achievements } = state;

  return (
    <section className="animate-rise-delayed space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">Logros</h2>
        <span className="text-xs font-bold text-muted-foreground">
          {achievements.filter((item) => item.unlocked).length}/{achievements.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {achievements.map((achievement) => (
          <AchievementBadge key={achievement.label} item={achievement} />
        ))}
      </div>
    </section>
  );
}

export { Button };
