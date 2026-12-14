import {
  ArrowDownRight,
  ArrowRight,
  AudioLines,
  Compass,
  Headphones,
  MessageCircleMore,
  Mic2,
  Sparkles,
  Video,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/features/auth/auth-provider';
import { FoundationStatus } from '@/features/foundation/foundation-status';

const methodSteps = [
  {
    icon: Compass,
    number: '01',
    title: 'Encuentra tu punto de partida',
    description:
      'Un diagnóstico adaptativo estima tu nivel A1–C1 y coloca cada lección en el lugar correcto.',
    accent: 'bg-secondary text-secondary-foreground',
  },
  {
    icon: Headphones,
    number: '02',
    title: 'Entrena el oído real',
    description:
      'Escucha intención, tono y respuestas naturales. Después practica lo que acabas de entender.',
    accent: 'bg-accent text-accent-foreground',
  },
  {
    icon: Mic2,
    number: '03',
    title: 'Convierte lo aprendido en voz',
    description:
      'Conversa con un coach, recibe una corrección concreta y repite justo lo que necesitas.',
    accent: 'bg-primary text-primary-foreground',
  },
];

export function HomePage() {
  const { status } = useAuth();
  const authenticated = status === 'authenticated';

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="paper-glow pointer-events-none absolute inset-x-0 top-0 h-[720px]" />
      <div className="page-grid pointer-events-none absolute inset-x-0 top-0 h-[620px] opacity-50" />

      <header className="safe-page-header relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between px-5 pb-5 sm:px-8 lg:px-10">
        <Brand />
        <nav className="hidden items-center gap-7 text-sm font-semibold text-muted-foreground md:flex">
          <a className="transition-colors hover:text-foreground" href="#metodo">
            El método
          </a>
          <a className="transition-colors hover:text-foreground" href="#escena">
            Escenas
          </a>
          <a className="transition-colors hover:text-foreground" href="#estado">
            Estado
          </a>
        </nav>
        <div className="flex items-center gap-2">
          {authenticated ? (
            <Button asChild size="sm">
              <Link to="/app">Mi espacio</Link>
            </Button>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost">
                <Link to="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register">Empezar</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8 lg:px-10">
        <section className="grid items-center gap-14 pt-12 pb-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:pt-20 lg:pb-28">
          <div className="animate-rise">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1.5 text-xs font-bold tracking-wide text-muted-foreground backdrop-blur-sm">
              <Sparkles className="size-3.5 text-[var(--chart-1)]" aria-hidden="true" />
              Inglés que se habla, no solo se estudia
            </div>

            <h1 className="max-w-[12ch] font-display text-[clamp(3.4rem,8vw,6.4rem)] leading-[0.88] font-semibold tracking-[-0.055em] text-balance">
              Habla inglés como si lo{' '}
              <span className="relative whitespace-nowrap text-[var(--chart-1)] italic">
                vivieras.
                <svg
                  className="absolute -bottom-2 left-0 h-3 w-full text-[var(--chart-1)]/35"
                  viewBox="0 0 300 12"
                  fill="none"
                  aria-hidden="true"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M2 8.5C64 3 167 3 298 7"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Listening, conversación y pronunciación trabajando juntos. Aprende con escenas que
              dan ganas de entender y practica la respuesta que de verdad usarías.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link to={authenticated ? '/app' : '/register'}>
                  {authenticated ? 'Ir a mi espacio' : 'Crear mi cuenta'}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              {authenticated ? (
                <Button asChild size="lg" variant="outline">
                  <Link to="/app/profile">
                    Revisar mi perfil
                    <ArrowDownRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg" variant="outline">
                  <a href="#metodo">
                    Ver cómo funciona
                    <ArrowDownRight aria-hidden="true" />
                  </a>
                </Button>
              )}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground">
              <span>Listening real</span>
              <span className="size-1 rounded-full bg-border" aria-hidden="true" />
              <span>Conversación guiada</span>
              <span className="size-1 rounded-full bg-border" aria-hidden="true" />
              <span>Pronunciación accionable</span>
            </div>
          </div>

          <div className="animate-rise-delayed relative mx-auto w-full max-w-[560px] lg:ml-auto">
            <div className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-[var(--chart-2)]/8 blur-2xl" />
            <Card
              id="escena"
              className="scene-surface overflow-hidden border-white/10 py-0 text-[oklch(0.97_0.015_92)] shadow-[0_35px_90px_-35px_rgba(40,30,90,0.55)]"
            >
              <div className="relative min-h-[455px] overflow-hidden p-6 sm:aspect-[4/3] sm:min-h-0 sm:p-7">
                <div className="scene-noise pointer-events-none absolute inset-0" />
                <div
                  className="absolute -right-16 -top-20 size-72 rounded-full border border-white/10"
                  aria-hidden="true"
                />
                <div
                  className="absolute -right-8 -top-12 size-52 rounded-full border border-white/10"
                  aria-hidden="true"
                />
                <div className="relative flex items-start justify-between">
                  <Badge className="border border-white/15 bg-white/10 text-white backdrop-blur-sm">
                    Vista previa
                  </Badge>
                  <span className="font-mono text-[0.65rem] tracking-[0.16em] text-white/55 uppercase">
                    Scene 01 · B1
                  </span>
                </div>

                <div className="relative mt-14 max-w-[22rem] sm:mt-16">
                  <p className="font-display text-3xl leading-[1.05] tracking-[-0.025em] text-balance sm:text-[2.5rem]">
                    “I was gonna call you, but then I thought…”
                  </p>
                  <p className="mt-4 text-sm leading-relaxed text-white/60">
                    Una pausa que lo dice todo. Escucha el tono antes de leer la frase.
                  </p>
                </div>

                <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-6 sm:inset-x-7">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-white text-primary">
                      <AudioLines className="size-4" strokeWidth={2.4} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[0.65rem] font-bold tracking-[0.14em] text-white/55 uppercase">
                        Clip de práctica
                      </p>
                      <p className="text-sm font-semibold">00:58 · con contexto</p>
                    </div>
                  </div>
                  <div className="flex h-7 items-end gap-1" aria-hidden="true">
                    {[38, 60, 28, 72, 48, 84, 36, 64, 42].map((height, index) => (
                      <span
                        key={`${height}-${index}`}
                        className="w-1 rounded-full bg-[var(--chart-4)]/80"
                        style={{ height: `${height}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative border-t border-white/10 bg-[#201a3d]/90 p-5 sm:p-6">
                <div className="flex gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--chart-1)] text-white">
                    <MessageCircleMore className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold tracking-wide uppercase">Coach IA</p>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[0.6rem] font-bold text-white/60">
                        en inglés
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-white/78">
                      “Were you actually going to call, or was that just an excuse? Tell me what
                      happened.”
                    </p>
                  </div>
                </div>
              </div>
            </Card>

          </div>
        </section>

        <section id="metodo" className="scroll-mt-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
                Un método con intención
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] font-semibold tracking-[-0.035em] sm:text-5xl">
                Entiende, responde y corrige. En ese orden.
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              Cada bloque conecta lo que escuchas con lo que dices y con la corrección que te
              ayuda a avanzar.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {methodSteps.map((step) => (
              <Card key={step.number} className="group py-0 transition-transform duration-300 hover:-translate-y-1">
                <CardContent className="flex h-full flex-col p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex size-11 items-center justify-center rounded-2xl ${step.accent}`}
                    >
                      <step.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[0.7rem] tracking-[0.15em] text-muted-foreground">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-8 font-display text-[1.65rem] leading-[1.1] font-semibold tracking-[-0.025em]">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                  <div className="mt-auto pt-8">
                    <Separator />
                    <div className="pt-4 text-xs font-bold text-muted-foreground">
                      {step.number === '01'
                        ? 'Diagnóstico adaptativo'
                        : step.number === '02'
                          ? 'Listening en contexto'
                          : 'Feedback de pronunciación'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section id="estado" className="scroll-mt-8 pt-20 sm:pt-28">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
                Fase 2 · Ruta y diagnóstico
              </p>
              <h2 className="mt-3 font-display text-4xl leading-none font-semibold tracking-[-0.035em] sm:text-5xl">
                La base ya está en pie.
              </h2>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Video className="size-4" aria-hidden="true" />
              Verificada con Playwright
            </div>
          </div>

          <FoundationStatus />

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Frontend', 'Ionic React + Vite'],
              ['Diseño', 'shadcn/ui + Radix'],
              ['Backend', 'NestJS + OpenAPI'],
              ['Datos', 'PostgreSQL + Prisma'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border bg-background/55 px-5 py-4">
                <p className="text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  {label}
                </p>
                <p className="mt-1.5 text-sm font-bold">{value}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t bg-background/50">
        <div className="safe-home-footer mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 pt-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <Brand className="scale-90 origin-left" />
          <p>Tu ruta y tus repasos ya están activos. Las voces llegan en la Fase 3.</p>
          <p className="font-mono tracking-wide">v0.2.0 · Fase 2</p>
        </div>
      </footer>
    </div>
  );
}
