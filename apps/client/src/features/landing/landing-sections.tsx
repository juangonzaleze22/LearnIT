import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Gamepad2,
  Headphones,
  Mic2,
  RotateCcw,
  Route,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { ProductLoop } from './product-loop';

const methodSteps = [
  {
    icon: Compass,
    number: '01',
    title: 'Descubre tu nivel',
    description:
      'Un diagnóstico adaptativo estima tu punto de partida entre A1 y C1 y coloca cada lección donde corresponde.',
    tone: 'module-lavender',
    tag: 'Diagnóstico',
  },
  {
    icon: Route,
    number: '02',
    title: 'Sigue tu ruta',
    description:
      'Lecciones ordenadas por nivel y checkpoints que te muestran lo que ya dominas y lo que viene después.',
    tone: 'module-sky',
    tag: 'Ruta personalizada',
  },
  {
    icon: Mic2,
    number: '03',
    title: 'Habla y recibe corrección',
    description:
      'Escenarios reales por llamada, con voz y un feedback concreto que puedes aplicar en el siguiente intento.',
    tone: 'module-mint',
    tag: 'Práctica con voz',
  },
  {
    icon: RotateCcw,
    number: '04',
    title: 'Repasa lo que cuesta',
    description:
      'Los errores y las palabras guardadas vuelven en el momento justo para convertirse en memoria.',
    tone: 'module-peach',
    tag: 'Repaso inteligente',
  },
];

const sceneFeatures = [
  'Llamada de voz con Maya, tu coach de conversación.',
  'Transcripción, versión más natural y correcciones explicadas en español.',
  'Notas de pronunciación y palabras guardadas para tu repaso.',
];

const libraryFeatures = [
  'Temas de gramática, tiempos verbales, verbos frasales, vocabulario y listening.',
  'Ejemplos con pronunciación para escuchar antes de repetir.',
  'Cuestionarios al final de cada tema que alimentan tu repaso.',
  'Tutor con IA para pedir explicaciones, ejemplos o el error más común.',
];

const arenaHighlights = [
  'Sala privada con código o sala pública',
  '10 rondas por partida',
  'Liga global y semanal',
];

function FeatureList({ items }: { items: string[] }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-foreground/80">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--chart-2)]/15 text-[var(--chart-2)]">
            <Check className="size-3" strokeWidth={3} aria-hidden="true" />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function SectionEyebrow({ children }: { children: string }) {
  return (
    <p className="text-xs font-extrabold tracking-[0.16em] text-[var(--chart-1)] uppercase">
      {children}
    </p>
  );
}

export function LandingMethod() {
  return (
    <section
      id="como-funciona"
      className="relative scroll-mt-24 border-y border-border/60 bg-card/45"
    >
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow>Cómo funciona</SectionEyebrow>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
              De entender inglés a hablarlo, sin saltarte pasos.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Todo conectado por una misma ruta: lo que estudias aparece en tu repaso y lo que
            practicas se convierte en conversación.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {methodSteps.map((step) => (
            <li
              key={step.number}
              className="pop-card flex h-full flex-col rounded-[1.75rem] border border-border/70 bg-card p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={cn(
                    'flex size-12 items-center justify-center rounded-2xl ring-1 ring-white/50 dark:ring-white/10',
                    step.tone,
                  )}
                >
                  <step.icon className="size-5" aria-hidden="true" />
                </span>
                <span className="font-mono text-[0.7rem] tracking-[0.18em] text-muted-foreground">
                  {step.number}
                </span>
              </div>
              <h3 className="mt-7 font-display text-[1.55rem] leading-[1.08] font-semibold tracking-[-0.025em]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
              <p className="mt-auto pt-6 text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
                {step.tag}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LandingScenes({ authenticated }: { authenticated: boolean }) {
  return (
    <section id="funciones" className="scroll-mt-24 pt-20 sm:pt-24 lg:pt-28">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:px-10">
        <div>
          <SectionEyebrow>Escenarios · Conversación con voz</SectionEyebrow>
          <h2 className="mt-3 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
            Elige una situación. Después, háblala.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            No es un quiz de opciones: entras a un escenario cotidiano, hablas con tu coach por
            llamada y recibes una devolución que puedes aplicar en el siguiente intento.
          </p>
          <FeatureList items={sceneFeatures} />

          <div className="mt-6 inline-flex items-center gap-2.5 rounded-2xl border border-border/70 bg-card/70 px-4 py-3 text-xs font-bold text-muted-foreground">
            <ShieldCheck className="size-4 text-[var(--chart-2)]" aria-hidden="true" />
            Tu grabación no se guarda. El micrófono solo se usa para procesar tu respuesta.
          </div>

          <div className="mt-7">
            <Button asChild variant="outline" size="lg">
              <Link to={authenticated ? '/app/scenes' : '/register'}>
                Probar un escenario
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative">
          <div
            className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-[var(--chart-2)]/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="pop-card overflow-hidden rounded-[2rem] border border-border/70 bg-card p-2.5">
            <div className="flex items-center justify-between gap-3 px-2 pt-1.5 pb-3">
              <p className="text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
                Captura real · feedback de un turno
              </p>
              <Badge variant="secondary">Escenarios</Badge>
            </div>
            <img
              src="/landing/scene-call.webp"
              alt="Pantalla real de LearnIt con la corrección de una llamada: versión más natural, pronunciación y palabras para repasar"
              width={1280}
              height={800}
              loading="lazy"
              className="aspect-[16/10] w-full rounded-[1.4rem] border border-border/70 object-cover"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                <Headphones className="size-3.5 text-[var(--chart-1)]" aria-hidden="true" />
                Escucha, responde y compara
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                <Sparkles className="size-3.5 text-[var(--chart-3)]" aria-hidden="true" />
                Corrección en español
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingLibrary({ authenticated }: { authenticated: boolean }) {
  return (
    <section className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:px-10">
        <div className="relative order-2 lg:order-1">
          <div
            className="absolute -inset-4 -z-10 rounded-[2.5rem] bg-[var(--chart-1)]/10 blur-2xl"
            aria-hidden="true"
          />
          <div className="pop-card overflow-hidden rounded-[2rem] border border-border/70 bg-card p-2.5">
            <div className="flex items-center justify-between gap-3 px-2 pt-1.5 pb-3">
              <p className="text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
                Captura real · biblioteca + tutor
              </p>
              <Badge variant="secondary">Biblioteca</Badge>
            </div>
            <ProductLoop
              slug="library-tutor"
              label="Biblioteca real: eliges un tema, pides más ejemplos al tutor y recibes explicación con pronunciación"
              className="aspect-[16/10] rounded-[1.4rem] border border-border/70 bg-muted"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1.5">
              <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                <BookOpen className="size-3.5 text-[var(--chart-1)]" aria-hidden="true" />
                Explicaciones que se entienden
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                <Sparkles className="size-3.5 text-[var(--chart-3)]" aria-hidden="true" />
                Ejemplos con pronunciación
              </span>
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2">
          <SectionEyebrow>Biblioteca · Estudio guiado</SectionEyebrow>
          <h2 className="mt-3 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
            Tu guía de inglés, tema por tema.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
            Cuando una regla no te queda clara, la biblioteca te la explica con ejemplos, te deja
            escuchar cómo suena y te propone practicarla.
          </p>
          <FeatureList items={libraryFeatures} />

          <div className="mt-7">
            <Button asChild variant="outline" size="lg">
              <Link to={authenticated ? '/app/library' : '/register'}>
                Explorar la biblioteca
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingArena({ authenticated }: { authenticated: boolean }) {
  return (
    <section id="arena" className="scroll-mt-24 py-8 sm:py-10 lg:py-12">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="module-peach pop-card relative overflow-hidden rounded-[2.5rem] p-6 ring-1 ring-white/50 sm:p-10 lg:p-12 dark:ring-white/10">
          <div
            className="pointer-events-none absolute -top-24 right-1/4 size-80 rounded-full bg-white/45 blur-3xl dark:bg-white/5"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-28 -left-10 size-72 rounded-full bg-[#ffb38a]/40 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid items-center gap-10 lg:grid-cols-[0.88fr_1.12fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3 py-1.5 text-xs font-extrabold tracking-[0.14em] text-foreground/70 uppercase dark:bg-white/10">
                <Gamepad2 className="size-3.5 text-[var(--chart-1)]" aria-hidden="true" />
                Arena · Multijugador en tiempo real
              </p>
              <h2 className="mt-5 font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
                Aprende compitiendo. Sube en la liga.
              </h2>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-foreground/70">
                Crea una sala privada, comparte el código o entra a una pública. En 10 rondas de
                vocabulario, listening, spelling y gramática, la velocidad y la precisión suman
                puntos para la liga.
              </p>

              <ul className="mt-6 flex flex-wrap gap-2">
                {arenaHighlights.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 text-xs font-extrabold text-foreground/75 shadow-sm dark:bg-white/10"
                  >
                    <Trophy className="size-3.5 text-[var(--chart-3)]" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <Button asChild size="lg">
                  <Link to={authenticated ? '/app/arena' : '/register'}>
                    <Gamepad2 aria-hidden="true" />
                    Jugar una partida
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative">
              <div className="pop-card overflow-hidden rounded-[2rem] border border-white/70 bg-card p-2.5">
                <div className="flex items-center justify-between gap-3 px-2 pt-1.5 pb-3">
                  <p className="text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
                    Partida real · Andrea vs. Luis
                  </p>
                  <Badge variant="secondary">En vivo</Badge>
                </div>
                <ProductLoop
                  slug="arena-match"
                  label="Partida real de Arena entre dos jugadores: sala, cuenta regresiva, preguntas y tabla en vivo"
                  className="aspect-[16/10] rounded-[1.4rem] border border-border/70 bg-muted"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1.5">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                    <CheckCircle2 className="size-3.5 text-[var(--chart-2)]" aria-hidden="true" />
                    Preguntas de varios formatos
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                    <Trophy className="size-3.5 text-[var(--chart-3)]" aria-hidden="true" />
                    Puntos para la liga
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const ACTIVE_DAYS = new Set([0, 1, 2, 4]);
const TODAY_INDEX = 3;

export function LandingBento() {
  return (
    <section className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <SectionEyebrow>Tu progreso</SectionEyebrow>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
              Todo lo que avanzas, a la vista.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Tu ruta, tus repasos y tu constancia trabajando juntos. Nada de estudiar a ciegas.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          <article className="module-lavender pop-card relative flex flex-col overflow-hidden rounded-[1.9rem] p-6 ring-1 ring-white/50 sm:p-7 lg:col-span-5 lg:row-span-2 dark:ring-white/10">
            <div className="flex items-start justify-between gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/70 text-foreground shadow-sm dark:bg-white/10">
                <Route className="size-5" aria-hidden="true" />
              </span>
              <img
                src="/art/hero/route.png"
                alt=""
                className="size-24 -translate-y-2 object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.14)] sm:size-28"
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-4 font-display text-3xl leading-none font-semibold tracking-[-0.03em]">
              Una ruta clara de A1 a C1
            </h3>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-foreground/70">
              Tu diagnóstico coloca cada lección en el nivel correcto. Avanzas con checkpoints y
              siempre sabes cuál es el siguiente paso.
            </p>

            <ul className="mt-5 space-y-2.5 text-sm font-bold text-foreground/75">
              {[
                'Lecciones ordenadas por nivel',
                'Checkpoints que marcan tu avance',
                'Siguiente paso siempre visible',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2
                    className="size-4 shrink-0 text-[var(--chart-1)]"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-8">
              <div className="rounded-[1.5rem] bg-white/60 p-4 ring-1 ring-white/50 backdrop-blur-sm dark:bg-white/5 dark:ring-white/10">
                <div className="flex items-center">
                  {['A1', 'A2', 'B1', 'B2', 'C1'].map((level, index) => (
                    <div key={level} className="flex flex-1 items-center last:flex-none">
                      <span
                        className={cn(
                          'flex size-8 shrink-0 items-center justify-center rounded-full font-display text-xs font-semibold sm:size-9 sm:text-sm',
                          index < 2
                            ? 'bg-primary text-primary-foreground'
                            : index === 2
                              ? 'bg-white text-primary ring-4 ring-primary/20 dark:bg-white/15 dark:text-foreground'
                              : 'bg-white/70 text-muted-foreground dark:bg-white/5',
                        )}
                      >
                        {level}
                      </span>
                      {index < 4 ? (
                        <span
                          className={cn(
                            'mx-1.5 h-0.5 flex-1 rounded-full sm:mx-2',
                            index < 2 ? 'bg-primary' : 'bg-foreground/10',
                          )}
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[0.65rem] font-extrabold tracking-[0.12em] text-muted-foreground uppercase">
                  Checkpoints por nivel · vista ilustrativa
                </p>
              </div>
            </div>
          </article>

          <article className="module-sky pop-card relative overflow-hidden rounded-[1.9rem] p-6 ring-1 ring-white/50 sm:p-7 lg:col-span-7 dark:ring-white/10">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white/70 text-foreground shadow-sm dark:bg-white/10">
                  <RotateCcw className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl leading-none font-semibold tracking-[-0.03em]">
                  Repaso inteligente
                </h3>
              </div>
              <img
                src="/art/hero/review.png"
                alt=""
                className="hidden size-24 object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.14)] sm:block"
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-foreground/70">
              Lo que fallas y las palabras que guardas vuelven a aparecer en el momento justo,
              hasta que se quedan contigo.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                ['busy', 'ocupado'],
                ['makes sense', 'tiene sentido'],
                ['luggage', 'equipaje'],
              ].map(([term, translation]) => (
                <span
                  key={term}
                  className="inline-flex items-baseline gap-1.5 rounded-full bg-white/70 px-3 py-2 text-xs font-extrabold text-foreground shadow-sm dark:bg-white/10"
                >
                  {term}
                  <span className="font-semibold text-foreground/55">{translation}</span>
                </span>
              ))}
            </div>
          </article>

          <article className="module-butter pop-card relative overflow-hidden rounded-[1.9rem] p-6 ring-1 ring-white/50 lg:col-span-4 dark:ring-white/10">
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/70 text-foreground shadow-sm dark:bg-white/10">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <img
                src="/art/emoji/fire_3d.png"
                alt=""
                className="emoji-bob size-14 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.14)]"
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-4 font-display text-2xl leading-none font-semibold tracking-[-0.03em]">
              Racha y logros
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground/70">
              Sesiones cortas que suman. Mantén tu racha y desbloquea logros mientras avanzas.
            </p>
            <div className="mt-5 flex items-center gap-1.5">
              {WEEK_DAYS.map((day, index) => {
                const isActive = ACTIVE_DAYS.has(index);
                const isToday = index === TODAY_INDEX;

                return (
                  <span
                    key={`${day}-${index}`}
                    className={cn(
                      'flex size-8 items-center justify-center rounded-full text-[0.7rem] font-extrabold',
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : isToday
                          ? 'bg-white text-primary ring-4 ring-primary/20 dark:bg-white/10 dark:text-foreground'
                          : 'bg-white/60 text-muted-foreground dark:bg-white/5',
                    )}
                  >
                    {day}
                  </span>
                );
              })}
            </div>
          </article>

          <article className="module-mint pop-card relative overflow-hidden rounded-[1.9rem] p-6 ring-1 ring-white/50 lg:col-span-3 dark:ring-white/10">
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white/70 text-foreground shadow-sm dark:bg-white/10">
                <Compass className="size-5" aria-hidden="true" />
              </span>
              <img
                src="/art/hero/level.png"
                alt=""
                className="size-16 -translate-y-1 object-contain drop-shadow-[0_8px_12px_rgba(0,0,0,0.14)]"
                loading="lazy"
                draggable={false}
                aria-hidden="true"
              />
            </div>
            <h3 className="mt-4 font-display text-2xl leading-none font-semibold tracking-[-0.03em]">
              Tu nivel, medido
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground/70">
              Vuelve a medirte cuando quieras y mira cómo cambia tu punto de partida.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {['A1', 'A2', 'B1', 'B2', 'C1'].map((level) => (
                <span
                  key={level}
                  className="rounded-full bg-white/70 px-2.5 py-1 text-[0.68rem] font-extrabold text-foreground/75 dark:bg-white/10"
                >
                  {level}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
