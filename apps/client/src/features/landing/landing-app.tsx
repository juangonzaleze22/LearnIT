import { ArrowRight, Check, Monitor, Smartphone } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';

import { ProductLoop } from './product-loop';

const appBenefits = [
  'Misma cuenta y progreso en el navegador y en tu teléfono.',
  'Sesiones cortas para practicar un escenario, un tema o una partida.',
  'Diseñada para funcionar con el pulgar: navegación inferior y gestos táctiles.',
];

export function LandingApp({ authenticated }: { authenticated: boolean }) {
  return (
    <section
      id="app"
      className="relative scroll-mt-24 overflow-hidden border-y border-border/60 bg-secondary/45"
    >
      <div
        className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full bg-[var(--chart-4)]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 bottom-0 size-96 rounded-full bg-[var(--chart-2)]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_0.82fr] lg:gap-10 lg:px-10 lg:py-28">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] text-muted-foreground uppercase backdrop-blur-sm">
            <Smartphone className="size-3.5 text-[var(--chart-1)]" aria-hidden="true" />
            App Android · Próximamente
          </p>
          <h2 className="mt-5 max-w-[12ch] font-display text-4xl leading-[0.96] font-semibold tracking-[-0.04em] text-balance sm:text-5xl lg:text-6xl">
            Tu inglés también va contigo.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            La app para Android está en preparación. Mientras tanto, LearnIt funciona completo
            desde el navegador de tu teléfono o computadora.
          </p>

          <ul className="mt-7 space-y-3">
            {appBenefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-3 text-sm leading-relaxed text-foreground/80"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--chart-2)]/15 text-[var(--chart-2)]">
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button asChild size="lg">
              <Link to={authenticated ? '/app' : '/register'}>
                {authenticated ? 'Abrir mi espacio' : 'Usar LearnIt en el navegador'}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <span className="inline-flex items-center justify-center gap-2 rounded-full border border-dashed border-border bg-background/50 px-4 py-2.5 text-xs font-extrabold text-muted-foreground">
              <Smartphone className="size-3.5" aria-hidden="true" />
              Android · Muy pronto
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[340px]">
          <div
            className="absolute -inset-10 -z-10 rounded-full bg-[var(--chart-4)]/25 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto w-[270px] sm:w-[300px]">
            <div className="absolute top-24 -right-20 z-20 hidden items-center gap-2 rounded-2xl border border-border/70 bg-card/95 px-3.5 py-2.5 text-xs font-extrabold text-foreground shadow-xl backdrop-blur sm:flex">
              <Monitor className="size-4 text-[var(--chart-1)]" aria-hidden="true" />
              Web + Android
            </div>
            <div className="emoji-bob absolute bottom-24 -left-24 z-20 hidden items-center gap-2 rounded-2xl border border-border/70 bg-card/95 px-3.5 py-2.5 text-xs font-extrabold text-foreground shadow-xl backdrop-blur sm:flex">
              <Smartphone className="size-4 text-[var(--chart-2)]" aria-hidden="true" />
              Un solo progreso
            </div>

            <div className="relative rounded-[3rem] border-[10px] border-[#241e4e] bg-[#241e4e] shadow-[0_40px_90px_-30px_rgba(36,30,78,0.65)] dark:border-[#0f0c22] dark:bg-[#0f0c22]">
              <div className="overflow-hidden rounded-[2.25rem] bg-background">
                <ProductLoop
                  slug="app-mobile"
                  label="Recorrido real por LearnIt en el móvil: inicio, biblioteca y Arena"
                  className="aspect-[390/844] w-full"
                />
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
            Captura real de la experiencia móvil
          </p>
        </div>
      </div>
    </section>
  );
}
