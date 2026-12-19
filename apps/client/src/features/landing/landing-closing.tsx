import { ArrowRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

const faqs = [
  {
    question: '¿Necesito saber inglés para empezar?',
    answer:
      'No. El diagnóstico adaptativo estima tu nivel entre A1 y C1 y tu ruta se adapta desde ese punto. Si ya tienes bases, empiezas más arriba.',
  },
  {
    question: '¿Cómo funciona la práctica de conversación?',
    answer:
      'Eliges un escenario cotidiano según tu nivel y hablas con Maya por llamada. La app transcribe lo que dices, te muestra una versión más natural, explica correcciones y pronunciación en español y te deja guardar palabras para repasar.',
  },
  {
    question: '¿Se guardan mis grabaciones?',
    answer:
      'No. El micrófono se usa para procesar tu respuesta; la grabación no se almacena. En la pantalla de la llamada lo indicamos antes de empezar.',
  },
  {
    question: '¿Puedo practicar con otras personas?',
    answer:
      'Sí. En Arena puedes crear una sala privada, compartir el código o entrar a una sala pública. Cada partida tiene 10 rondas y los puntos suman a la liga global y semanal.',
  },
  {
    question: '¿LearnIt funciona en el celular?',
    answer:
      'Sí, desde el navegador. La app nativa para Android está en preparación y todavía no está publicada; cuando esté disponible añadiremos el enlace de descarga aquí.',
  },
  {
    question: '¿Qué incluye la biblioteca?',
    answer:
      'Temas de gramática, tiempos verbales, verbos frasales, vocabulario y listening. Cada tema incluye ejemplos con pronunciación, un cuestionario y un tutor para resolver dudas.',
  },
];

const footerSections = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#funciones', label: 'Funciones' },
  { href: '#arena', label: 'Arena' },
  { href: '#app', label: 'App' },
  { href: '#preguntas', label: 'Preguntas frecuentes' },
];

export function LandingFaq() {
  return (
    <section id="preguntas" className="scroll-mt-24">
      <div className="mx-auto w-full max-w-4xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="text-center">
          <p className="text-xs font-extrabold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Preguntas frecuentes
          </p>
          <h2 className="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
            Lo que quieres saber antes de empezar.
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((faq) => (
            <details
              key={faq.question}
              className="pop-card group rounded-[1.4rem] border border-border/70 bg-card px-5 sm:px-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-lg leading-snug font-semibold tracking-[-0.015em] outline-none marker:hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-transform duration-200 group-open:rotate-45">
                  <Plus className="size-4" aria-hidden="true" />
                </span>
              </summary>
              <p className="max-w-3xl pr-10 pb-5 text-sm leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingFinalCta({ authenticated }: { authenticated: boolean }) {
  return (
    <section className="px-5 pb-20 sm:px-8 lg:px-10 lg:pb-28">
      <div className="scene-surface relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] px-6 py-14 text-center text-white shadow-[0_35px_90px_-35px_rgba(40,30,90,0.55)] sm:px-12 sm:py-20">
        <div className="scene-noise pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 -right-12 size-72 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-12 -right-4 size-52 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-[var(--chart-5)]/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-3xl">
          <p className="text-xs font-extrabold tracking-[0.16em] text-white/65 uppercase">
            Empieza por donde estás
          </p>
          <h2 className="mt-4 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-6xl">
            Tu próxima conversación en inglés empieza aquí.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/72">
            Haz el diagnóstico, sigue tu ruta y practica con voz desde el primer día.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button
              asChild
              size="lg"
              className="bg-white text-[#241e4e] hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-[#3a2d8c]"
            >
              <Link to={authenticated ? '/app' : '/register'}>
                {authenticated ? 'Ir a mi espacio' : 'Crear mi cuenta'}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            {authenticated ? (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/15"
              >
                <Link to="/app/placement">Repetir mi diagnóstico</Link>
              </Button>
            ) : (
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/10 text-white hover:border-white/40 hover:bg-white/15"
              >
                <Link to="/login">Ya tengo cuenta</Link>
              </Button>
            )}
          </div>

          <p className="mt-6 text-xs font-bold text-white/55">Web hoy · Android próximamente</p>
        </div>
      </div>
    </section>
  );
}

export function LandingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 border-t border-border/60 bg-background/60">
      <div className="safe-home-footer mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 pt-10 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Inglés para hispanohablantes: conversación, listening y pronunciación con una ruta
              que se adapta a ti.
            </p>
          </div>

          <nav
            aria-label="Secciones del sitio"
            className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm font-bold text-muted-foreground sm:grid-cols-1"
          >
            {footerSections.map((section) => (
              <a
                key={section.href}
                href={section.href}
                className="w-fit rounded-full transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none"
              >
                {section.label}
              </a>
            ))}
          </nav>
        </div>

        <Separator />

        <div className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} LearnIt. Todos los derechos reservados.</p>
          <p className="font-semibold">Conversación · Listening · Pronunciación</p>
        </div>
      </div>
    </footer>
  );
}
