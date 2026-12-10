import {
  ArrowRight,
  CalendarDays,
  CheckCheck,
  Compass,
  RotateCcw,
  Route,
  Sparkles,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '@/features/auth/auth-provider';
import { useLearningSummary } from '@/features/learning/learning-api';

export function AppHomePage() {
  const { user } = useAuth();
  const summary = useLearningSummary();

  if (!user) {
    return null;
  }

  const membershipDate = new Intl.DateTimeFormat('es', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(user.createdAt));
  const hasEstimate = Boolean(summary.data?.estimatedCefr);
  const progressPercent = summary.data?.totalLessons
    ? Math.round((summary.data.completedLessons / summary.data.totalLessons) * 100)
    : 0;

  return (
    <div className="space-y-9">
      <section className="animate-rise">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Tu espacio
          </p>
          <Badge variant="outline" className="bg-background/65">
            <span className="size-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
            Fase 2
          </Badge>
        </div>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="max-w-[16ch] font-display text-[2.8rem] leading-[0.96] font-medium tracking-[-0.045em] sm:text-6xl">
              Hola, {user.displayName}.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Tu nivel, tu ruta y tus repasos ya trabajan juntos. El siguiente paso siempre
              está a la vista.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <CalendarDays className="size-4" aria-hidden="true" />
            Miembro desde {membershipDate}
          </div>
        </div>
      </section>

      <section className="animate-rise-delayed">
        <Card className="scene-surface relative overflow-hidden border-white/10 py-0 text-[oklch(0.97_0.015_92)] shadow-[0_30px_80px_-42px_rgba(10,40,72,0.65)]">
          <div className="scene-noise pointer-events-none absolute inset-0" />
          <div
            className="absolute -top-24 -right-16 size-72 rounded-full border border-white/10"
            aria-hidden="true"
          />

          <CardContent className="relative flex flex-col gap-8 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-9">
            <div className="max-w-xl">
              <Badge className="border border-white/15 bg-white/10 text-white">
                <Target aria-hidden="true" />
                {hasEstimate ? 'Tu siguiente paso' : 'Empieza por tu nivel'}
              </Badge>
              <h2 className="mt-5 font-display text-3xl leading-[1.02] font-medium tracking-[-0.03em] text-balance sm:text-5xl">
                {hasEstimate
                  ? (summary.data?.currentLesson?.title ?? 'Tu ruta está lista.')
                  : 'Descubre desde dónde empiezas a hablar.'}
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/60">
                {hasEstimate
                  ? summary.data?.currentLesson
                    ? `${summary.data.currentLesson.sectionTitle} · Nivel ${summary.data.currentLesson.cefrLevel}. Una lección corta y seguimos.`
                    : 'Has completado el contenido disponible. Refuerza con tus repasos.'
                  : 'Ocho preguntas adaptativas estimarán tu nivel entre A1 y B2 y colocarán tu ruta en el punto adecuado.'}
              </p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto">
              {summary.isPending ? (
                <div className="flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 text-sm font-semibold text-white/70">
                  <Spinner />
                  Cargando ruta
                </div>
              ) : hasEstimate && summary.data?.currentLesson ? (
                <Button
                  asChild
                  size="lg"
                  className="border border-white/15 bg-white text-primary hover:bg-white/90"
                >
                  <Link to={`/app/lessons/${summary.data.currentLesson.id}`}>
                    Continuar lección
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button
                  asChild
                  size="lg"
                  className="border border-white/15 bg-white text-primary hover:bg-white/90"
                >
                  <Link to={hasEstimate ? '/app/learn' : '/app/placement'}>
                    {hasEstimate ? 'Ver mi ruta' : 'Hacer diagnóstico'}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              )}
              {hasEstimate ? (
                <Button
                  asChild
                  variant="ghost"
                  className="text-white/65 hover:bg-white/10 hover:text-white"
                >
                  <Link to="/app/placement">
                    <RotateCcw aria-hidden="true" />
                    Repetir diagnóstico
                  </Link>
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
              Tu progreso
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-[-0.03em]">
              Números que ya cuentan.
            </h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/app/learn">
              Ver ruta
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="py-0">
            <CardContent className="p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <CheckCheck className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-6 text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Lecciones
              </p>
              <p className="mt-1 font-display text-3xl leading-none font-medium tracking-[-0.025em]">
                {summary.data?.completedLessons ?? 0}
                <span className="text-lg text-muted-foreground">
                  /{summary.data?.totalLessons ?? 0}
                </span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <RotateCcw className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-6 text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Repasos pendientes
              </p>
              <p className="mt-1 font-display text-3xl leading-none font-medium tracking-[-0.025em]">
                {summary.data?.dueReviews ?? 0}
              </p>
              <Button asChild variant="link" className="mt-2 h-auto justify-start p-0 text-xs">
                <Link to="/app/review">
                  {summary.data?.dueReviews ? 'Repasar ahora' : 'Ver repaso'}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="p-5">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Compass className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-6 text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Nivel estimado
              </p>
              <p className="mt-1 font-display text-3xl leading-none font-medium tracking-[-0.025em]">
                {summary.data?.estimatedCefr ?? '—'}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {summary.data?.estimatedCefr
                  ? 'Basado en tu diagnóstico adaptativo.'
                  : 'Haz el diagnóstico para descubrirlo.'}
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="py-0">
          <CardContent className="flex h-full flex-col justify-between gap-6 p-5 sm:flex-row sm:items-center sm:p-7">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-secondary text-lg font-extrabold text-secondary-foreground">
                {user.displayName.trim().charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Cuenta
                </p>
                <p className="mt-1 font-bold">{user.displayName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{user.email}</p>
                <p className="mt-3 text-xs font-semibold text-muted-foreground">
                  Inglés {user.targetLocale} · {summary.data?.estimatedCefr ?? 'Nivel por descubrir'}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="w-full shrink-0 sm:w-auto">
              <Link to="/app/profile">
                Editar perfil
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-primary/15 bg-card/70 py-0">
          <CardContent className="flex h-full items-start gap-4 p-5 sm:p-7">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
              {summary.data?.dueReviews ? (
                <Route className="size-4" aria-hidden="true" />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="font-bold">
                {summary.data?.dueReviews ? 'Toca reforzar' : 'Una base segura'}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {summary.data?.dueReviews
                  ? 'Tus errores vuelven en el momento justo para convertirse en memoria.'
                  : 'Sesión cifrada, progreso guardado y repasos que aparecen solos.'}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
