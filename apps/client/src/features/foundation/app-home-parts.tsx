import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AppHomeState } from '@/features/foundation/use-app-home';
import { cn } from '@/lib/utils';

const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const TODAY_INDEX = (new Date().getDay() + 6) % 7;

type ModuleTone = 'lavender' | 'mint' | 'peach' | 'butter' | 'sky';

export function WeekStreak({ current, week }: { current: number; week: boolean[] }) {
  return (
    <Card className="pop-card gap-0 border-0 bg-card py-0">
      <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="relative flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent shadow-sm">
            <img
              src="/art/emoji/fire_3d.png"
              alt=""
              className="emoji-bob size-7"
              loading="lazy"
              draggable={false}
              aria-hidden="true"
            />
            {current > 0 ? (
              <span className="absolute -top-1.5 -right-1.5 flex min-w-6 items-center justify-center rounded-full border-2 border-card bg-primary px-1.5 text-[0.62rem] font-extrabold text-primary-foreground">
                {current}
              </span>
            ) : null}
          </span>
          <div>
            <p className="font-display text-xl leading-none font-semibold tracking-[-0.02em]">
              Tu racha
            </p>
            <p className="mt-1.5 text-xs font-semibold text-muted-foreground">
              {current > 0
                ? `${current} ${current === 1 ? 'día seguido' : 'días seguidos'}. ¡No la rompas!`
                : 'Completa una lección hoy para encenderla.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {WEEK_DAYS.map((day, index) => (
            <WeekDay key={`${day}-${index}`} day={day} index={index} week={week} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function WeekDay({
  day,
  index,
  week,
}: {
  day: string;
  index: number;
  week: boolean[];
}) {
  const isToday = index === TODAY_INDEX;
  const isActive = week[index] ?? false;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full text-[0.72rem] font-extrabold transition-colors',
          isActive
            ? 'bg-primary text-primary-foreground'
            : isToday
              ? 'bg-secondary text-primary'
              : 'bg-muted text-muted-foreground',
          isToday && 'ring-4 ring-primary/20',
        )}
      >
        {day}
      </span>
      <span
        className={cn(
          'size-1.5 rounded-full',
          isActive ? 'bg-primary' : isToday ? 'bg-[var(--chart-4)]' : 'bg-border',
        )}
        aria-hidden="true"
      />
    </div>
  );
}

function ModuleCard({
  to,
  title,
  subtitle,
  meta,
  tone,
  art,
}: {
  to: string;
  title: string;
  subtitle: string;
  meta: string;
  tone: ModuleTone;
  art: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        `module-${tone}`,
        'pop-card group relative flex min-h-[11.5rem] flex-col justify-between overflow-hidden rounded-[1.6rem] p-4 ring-1 ring-white/45 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/30 dark:ring-white/10',
      )}
    >
      <span
        className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-white/45 blur-2xl dark:bg-white/5"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-12 -left-8 size-28 rounded-full bg-white/30 blur-2xl dark:bg-white/5"
        aria-hidden="true"
      />

      <div className="relative flex items-start justify-between">
        <img
          src={art}
          alt=""
          className="size-[4.5rem] -translate-x-1 -translate-y-1 object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.16)] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105"
          loading="lazy"
          draggable={false}
          aria-hidden="true"
        />
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/75 text-foreground shadow-sm backdrop-blur transition-transform group-hover:translate-x-0.5 dark:bg-white/10">
          <ArrowRight className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="relative mt-4">
        <p className="font-display text-lg leading-none font-semibold tracking-[-0.02em]">
          {title}
        </p>
        <p className="mt-1.5 text-xs leading-snug font-semibold text-foreground/60">{subtitle}</p>
        <span className="mt-3 inline-flex w-fit rounded-full bg-white/75 px-2.5 py-1 text-[0.65rem] font-extrabold text-foreground/70 shadow-sm dark:bg-white/10">
          {meta}
        </span>
      </div>
    </Link>
  );
}

export function HomeHeader({ state }: { state: AppHomeState }) {
  const { user, data, hasEstimate } = state;

  return (
    <header className="animate-rise flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Link
          to="/app/profile"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary font-display text-lg font-semibold text-secondary-foreground shadow-sm"
          aria-label="Abrir perfil"
        >
          {user.displayName.trim().charAt(0).toUpperCase()}
        </Link>
        <div>
          <h1 className="font-display text-3xl leading-none font-semibold tracking-[-0.03em] sm:text-4xl">
            Hola, {user.displayName}.
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-muted-foreground">
            ¿Listo para aprender algo nuevo hoy?
          </p>
        </div>
      </div>

      {hasEstimate ? (
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary/70 px-3 py-1.5 text-xs font-extrabold text-secondary-foreground">
          <img
            src="/art/emoji/compass_3d.png"
            alt=""
            className="size-5"
            loading="lazy"
            draggable={false}
            aria-hidden="true"
          />
          Nivel {data?.estimatedCefr}
        </span>
      ) : (
        <Button asChild size="sm" className="rounded-full">
          <Link to="/app/placement">
            <Sparkles aria-hidden="true" />
            Descubrir mi nivel
          </Link>
        </Button>
      )}
    </header>
  );
}

export function ModulesSection({ state }: { state: AppHomeState }) {
  const { completed, total, due, data } = state;

  return (
    <section className="animate-rise space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Tus módulos
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.02em]">
            ¿Por dónde seguimos?
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <ModuleCard
          to="/app/learn"
          title="Mi ruta"
          subtitle="Sigue tu camino"
          meta={`${completed}/${total} lecciones`}
          tone="lavender"
          art="/art/hero/route.png"
        />
        <ModuleCard
          to="/app/library"
          title="Biblioteca"
          subtitle="Material de apoyo"
          meta="Temas + cuestionarios"
          tone="sky"
          art="/art/hero/library.png"
        />
        <ModuleCard
          to="/app/scenes"
          title="Escenarios"
          subtitle="Habla sin miedo"
          meta="Llamadas por nivel"
          tone="mint"
          art="/art/hero/scenes.png"
        />
        <ModuleCard
          to="/app/review"
          title="Repaso"
          subtitle="Fija lo aprendido"
          meta={due ? `${due} por repasar` : 'Al día'}
          tone="peach"
          art="/art/hero/review.png"
        />
        <ModuleCard
          to="/app/placement"
          title="Mi nivel"
          subtitle="Mide tu progreso"
          meta={data?.estimatedCefr ?? 'Por descubrir'}
          tone="butter"
          art="/art/hero/level.png"
        />
      </div>
    </section>
  );
}
