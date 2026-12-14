import {
  ArrowRight,
  Clapperboard,
  Compass,
  Gamepad2,
  RotateCcw,
  Route,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-provider';
import { useLearningSummary } from '@/features/learning/learning-api';
import { cn } from '@/lib/utils';

const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const TODAY_INDEX = (new Date().getDay() + 6) % 7;

type ModuleTone = 'lavender' | 'mint' | 'peach' | 'butter';

function WeekStreak({ current, week }: { current: number; week: boolean[] }) {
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
          {WEEK_DAYS.map((day, index) => {
            const isToday = index === TODAY_INDEX;
            const isActive = week[index] ?? false;

            return (
              <div key={`${day}-${index}`} className="flex flex-col items-center gap-1.5">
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
                    isActive
                      ? 'bg-primary'
                      : isToday
                        ? 'bg-[var(--chart-4)]'
                        : 'bg-border',
                  )}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function ModuleCard({
  to,
  title,
  subtitle,
  meta,
  tone,
  icon: Icon,
}: {
  to: string;
  title: string;
  subtitle: string;
  meta: string;
  tone: ModuleTone;
  icon: LucideIcon;
}) {
  return (
    <Link
      to={to}
      className={cn(
        `module-${tone}`,
        'pop-card group relative flex min-h-[10.5rem] flex-col justify-between overflow-hidden rounded-[1.6rem] p-4 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/30',
      )}
    >
      <span className="flex size-11 items-center justify-center rounded-2xl bg-white/75 text-foreground shadow-sm dark:bg-white/10">
        <Icon className="size-5" aria-hidden="true" />
      </span>

      <span className="absolute top-4 right-4 flex size-8 items-center justify-center rounded-full bg-white/70 text-foreground transition-transform group-hover:translate-x-0.5 dark:bg-white/10">
        <ArrowRight className="size-4" aria-hidden="true" />
      </span>

      <div className="mt-6">
        <p className="font-display text-lg leading-none font-semibold tracking-[-0.02em]">
          {title}
        </p>
        <p className="mt-1.5 text-xs leading-snug font-semibold text-foreground/60">{subtitle}</p>
        <span className="mt-3 inline-flex w-fit rounded-full bg-white/70 px-2.5 py-1 text-[0.65rem] font-extrabold text-foreground/70 dark:bg-white/10">
          {meta}
        </span>
      </div>
    </Link>
  );
}

export function AppHomePage() {
  const { user } = useAuth();
  const summary = useLearningSummary();

  if (!user) {
    return null;
  }

  const data = summary.data;
  const hasEstimate = Boolean(data?.estimatedCefr);
  const completed = data?.completedLessons ?? 0;
  const total = data?.totalLessons ?? 0;
  const due = data?.dueReviews ?? 0;
  const progressPercent = total ? Math.round((completed / total) * 100) : 0;

  const streak = data?.streak;
  const currentStreak = streak?.current ?? 0;
  const achievements = [
    {
      label: 'Primera lección',
      art: '/art/emoji/check_mark_button_3d.png',
      tone: 'module-mint',
      unlocked: completed >= 1,
    },
    {
      label: 'Racha 5',
      art: '/art/emoji/fire_3d.png',
      tone: 'module-peach',
      unlocked: currentStreak >= 5,
    },
    {
      label: 'Repaso al día',
      art: '/art/emoji/glowing_star_3d.png',
      tone: 'module-butter',
      unlocked: completed > 0 && due === 0,
    },
    {
      label: 'Nivel listo',
      art: '/art/emoji/1st_place_medal_3d.png',
      tone: 'module-lavender',
      unlocked: hasEstimate,
    },
  ] as const;

  return (
    <div className="space-y-8">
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

      {summary.isError ? (
        <Alert variant="destructive">
          <AlertTitle>No pudimos cargar tu progreso</AlertTitle>
          <AlertDescription>Revisa tu conexión e inténtalo de nuevo.</AlertDescription>
        </Alert>
      ) : null}

      <div className="animate-rise">
        <WeekStreak current={currentStreak} week={streak?.week ?? []} />
      </div>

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

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <ModuleCard
            to="/app/learn"
            title="Mi ruta"
            subtitle="Sigue tu camino"
            meta={`${completed}/${total} lecciones`}
            tone="lavender"
            icon={Route}
          />
          <ModuleCard
            to="/app/scenes"
            title="Escenas"
            subtitle="Habla sin miedo"
            meta="Conversación con voz"
            tone="mint"
            icon={Clapperboard}
          />
          <ModuleCard
            to="/app/review"
            title="Repaso"
            subtitle="Fija lo aprendido"
            meta={due ? `${due} por repasar` : 'Al día'}
            tone="peach"
            icon={RotateCcw}
          />
          <ModuleCard
            to="/app/placement"
            title="Mi nivel"
            subtitle="Mide tu progreso"
            meta={data?.estimatedCefr ?? 'Por descubrir'}
            tone="butter"
            icon={Star}
          />
        </div>
      </section>

      <section className="animate-rise-delayed">
        <Link
          to="/app/arena"
          className="module-peach pop-card group flex flex-col justify-between gap-4 overflow-hidden rounded-[1.6rem] p-5 outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-ring/30 sm:flex-row sm:items-center sm:p-6"
        >
          <div className="flex items-start gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/75 text-foreground shadow-sm dark:bg-white/10">
              <Gamepad2 className="size-7" aria-hidden="true" />
            </span>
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

          <span className="flex items-center gap-2 self-end rounded-full bg-white/80 px-4 py-2 text-xs font-extrabold text-foreground sm:self-auto dark:bg-white/10">
            <Trophy className="size-4" aria-hidden="true" />
            Entrar a la arena
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </Link>
      </section>

      <section className="animate-rise-delayed grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
        <Card className="pop-card gap-0 border-0 bg-card py-0">
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-4">
              <span className="module-sky flex size-14 shrink-0 items-center justify-center rounded-2xl text-primary shadow-sm">
                {hasEstimate && data?.currentLesson ? (
                  <Route className="size-7" aria-hidden="true" />
                ) : (
                  <Compass className="size-7" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Continuar aprendiendo
                </p>
                <p className="mt-1 truncate font-display text-xl font-semibold tracking-[-0.02em]">
                  {hasEstimate && data?.currentLesson
                    ? data.currentLesson.title
                    : hasEstimate
                      ? 'Tu ruta está lista'
                      : 'Descubre desde dónde empiezas'}
                </p>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {hasEstimate && data?.currentLesson
                    ? `${data.currentLesson.sectionTitle} · Nivel ${data.currentLesson.cefrLevel}`
                    : hasEstimate
                      ? 'Has completado el contenido disponible.'
                      : 'Ocho preguntas adaptativas para colocar tu ruta.'}
                </p>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-2 w-full max-w-52 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-[width]"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="text-[0.7rem] font-extrabold text-muted-foreground">
                    {progressPercent}%
                  </span>
                </div>
              </div>
            </div>

            {summary.isPending ? (
              <span className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-muted px-5 text-sm font-bold text-muted-foreground">
                <Spinner />
                Cargando
              </span>
            ) : hasEstimate && data?.currentLesson ? (
              <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
                <Link to={`/app/lessons/${data.currentLesson.id}`}>
                  Continuar
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="w-full shrink-0 sm:w-auto">
                <Link to={hasEstimate ? '/app/learn' : '/app/placement'}>
                  {hasEstimate ? 'Ver mi ruta' : 'Hacer diagnóstico'}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>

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
      </section>

      <section className="animate-rise-delayed space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold tracking-[-0.02em]">Logros</h2>
          <span className="text-xs font-bold text-muted-foreground">
            {achievements.filter((item) => item.unlocked).length}/{achievements.length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {achievements.map((achievement) => (
            <div
              key={achievement.label}
              className={cn(
                'pop-card flex flex-col items-center gap-2 rounded-2xl border border-border/60 p-4 text-center transition-opacity',
                achievement.unlocked ? 'bg-card' : 'bg-card/60 opacity-60',
              )}
            >
              <span
                className={cn(
                  'flex size-12 items-center justify-center rounded-full',
                  achievement.unlocked ? achievement.tone : 'bg-muted',
                )}
              >
                <img
                  src={achievement.art}
                  alt=""
                  className={cn(
                    'size-8',
                    !achievement.unlocked && 'opacity-40 grayscale',
                  )}
                  loading="lazy"
                  draggable={false}
                  aria-hidden="true"
                />
              </span>
              <span className="text-[0.7rem] leading-tight font-extrabold text-foreground/75">
                {achievement.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
