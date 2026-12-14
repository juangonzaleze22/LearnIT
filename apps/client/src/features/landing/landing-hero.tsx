import { ArrowDownRight, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import { ProductLoop } from './product-loop';

const signals = [
  'Diagnóstico A1–C1',
  'Conversación con voz',
  'Repaso inteligente',
  'Web hoy · Android pronto',
];

const loopSteps = [
  { number: '01', label: 'Habla', tone: 'bg-secondary text-secondary-foreground' },
  { number: '02', label: 'Recibe corrección', tone: 'bg-accent text-accent-foreground' },
  { number: '03', label: 'Repite mejor', tone: 'bg-[var(--chart-2)] text-white' },
];

export function LandingHero({ authenticated }: { authenticated: boolean }) {
  return (
    <section className="relative pt-10 pb-16 sm:pt-14 lg:pt-16 lg:pb-24">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-10 lg:px-10">
        <div className="animate-rise">
          <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/70 px-3 py-1.5 text-xs font-bold tracking-wide text-muted-foreground shadow-sm backdrop-blur-sm">
            <Sparkles className="size-3.5 text-[var(--chart-3)]" aria-hidden="true" />
            Inglés que se habla, no solo se estudia
          </div>

          <h1 className="mt-7 max-w-[12ch] font-display text-[clamp(3.2rem,7vw,5.9rem)] leading-[0.9] font-semibold tracking-[-0.055em] text-balance">
            Habla inglés como si lo{' '}
            <span className="relative inline-block whitespace-nowrap text-[var(--chart-1)] italic">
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
            Diagnóstico, ruta, conversación con voz, biblioteca y Arena. Todo lo que necesitas
            para pasar de entender inglés a usarlo de verdad.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to={authenticated ? '/app' : '/register'}>
                {authenticated ? 'Ir a mi espacio' : 'Crear mi cuenta'}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#como-funciona">
                Ver cómo funciona
                <ArrowDownRight aria-hidden="true" />
              </a>
            </Button>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-xs font-bold text-muted-foreground">
            {signals.map((signal) => (
              <li key={signal} className="inline-flex items-center gap-1.5">
                <span className="flex size-4 items-center justify-center rounded-full bg-[var(--chart-2)]/15 text-[var(--chart-2)]">
                  <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {signal}
              </li>
            ))}
          </ul>
        </div>

        <div className="animate-rise-delayed relative mx-auto w-full max-w-[680px] lg:mr-0">
          <div
            className="absolute -inset-5 -z-10 rounded-[3rem] bg-[var(--chart-2)]/10 blur-2xl"
            aria-hidden="true"
          />
          <div
            className="absolute -top-8 -right-6 -z-10 size-44 rounded-full bg-[var(--chart-4)]/25 blur-2xl"
            aria-hidden="true"
          />

          <Card className="pop-card gap-0 overflow-hidden rounded-[2rem] border-white/70 bg-card/90 p-2.5 py-0 backdrop-blur sm:p-3">
            <div className="flex items-center justify-between gap-3 px-1.5 pt-2 pb-3 sm:px-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-[var(--chart-3)]" />
                <span className="size-2.5 rounded-full bg-[var(--chart-4)]" />
                <span className="size-2.5 rounded-full bg-[var(--chart-2)]" />
              </div>
              <p className="text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
                Así se ve una llamada real
              </p>
              <Badge variant="secondary" className="hidden sm:inline-flex">
                Sin sonido
              </Badge>
            </div>

            <ProductLoop
              slug="scene-call"
              label="Llamada de práctica real: hablas con Maya, recibes corrección y una versión más natural"
              priority
              className="aspect-[16/10] rounded-[1.4rem] border border-border/70 bg-muted"
            />

            <div className="grid gap-2 px-0.5 py-3 sm:grid-cols-3 sm:px-1">
              {loopSteps.map((step) => (
                <div
                  key={step.number}
                  className="flex items-center gap-2.5 rounded-2xl bg-muted/65 px-3 py-2.5"
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-extrabold ${step.tone}`}
                  >
                    {step.number}
                  </span>
                  <span className="text-xs font-extrabold text-foreground/80">{step.label}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
