import { ArrowLeft, AudioLines, Check, Headphones, Mic2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { isNativePlatform } from './platform';

const steps = [
  { icon: Headphones, label: 'Escucha con contexto' },
  { icon: Mic2, label: 'Responde en voz alta' },
  { icon: AudioLines, label: 'Corrige lo importante' },
];

export function AuthLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="paper-glow pointer-events-none absolute inset-0" />
      <div className="page-grid pointer-events-none absolute inset-0 opacity-35" />

      <header className="safe-auth-header relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pb-4 sm:px-8">
        {isNativePlatform ? (
          <Brand />
        ) : (
          <Link to="/" aria-label="Volver al inicio de LearnIt">
            <Brand />
          </Link>
        )}
        {isNativePlatform ? null : (
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Inicio
          </Link>
        )}
      </header>

      <main className="safe-auth-page relative z-10 mx-auto grid w-full max-w-6xl gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_460px] lg:items-stretch lg:gap-12 lg:py-8">
        <aside className="scene-surface relative hidden overflow-hidden rounded-[2rem] p-9 text-[oklch(0.97_0.015_92)] shadow-[0_35px_90px_-45px_rgba(40,30,90,0.55)] lg:flex lg:flex-col lg:justify-between">
          <div className="scene-noise pointer-events-none absolute inset-0" />
          <div
            className="absolute -top-28 -right-16 size-80 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div
            className="absolute -top-16 -right-6 size-56 rounded-full border border-white/10"
            aria-hidden="true"
          />

          <div className="relative">
            <Badge className="border border-white/15 bg-white/10 text-white">
              <span className="size-1.5 rounded-full bg-[var(--chart-4)]" aria-hidden="true" />
              Aprender haciendo
            </Badge>
            <p className="mt-28 max-w-sm font-display text-[2.8rem] leading-[0.98] tracking-[-0.035em]">
              Un idioma se aprende cuando te atreves a responder.
            </p>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">
              Tu progreso empieza con una cuenta. Después, cada conversación cuenta.
            </p>
          </div>

          <div className="relative space-y-3">
            {steps.map((step) => (
              <div
                key={step.label}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-4 py-3 backdrop-blur-sm"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-white/10">
                  <step.icon className="size-4 text-[var(--chart-4)]" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-white/80">{step.label}</span>
                <Check className="ml-auto size-4 text-white/25" aria-hidden="true" />
              </div>
            ))}
          </div>
        </aside>

        <section className="mx-auto w-full max-w-[460px] self-center">
          <div className="mb-6 px-1 lg:mb-7">
            <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
              {eyebrow}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
              {title}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          </div>

          <Card className="border-primary/12 bg-card/88 py-0 shadow-[0_26px_70px_-42px_rgba(40,30,90,0.3)] backdrop-blur-sm">
            <CardContent className="p-5 sm:p-7">{children}</CardContent>
          </Card>

          <p className="mt-5 px-3 text-center text-[0.7rem] leading-relaxed text-muted-foreground">
            Acceso protegido con sesiones rotatorias. No guardamos tu contraseña en texto plano.
          </p>
        </section>
      </main>
    </div>
  );
}
