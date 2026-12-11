import { ArrowRight, Clock3, Headphones, MessageCircle, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useScenes } from '@/features/scenes/scene-api';
import type { SceneSummary } from '@/features/scenes/types';
import { cn } from '@/lib/utils';

const LEVEL_ORDER: SceneSummary['cefrMin'][] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const LEVEL_LABELS: Record<SceneSummary['cefrMin'], string> = {
  A1: 'Primeros pasos',
  A2: 'Vida cotidiana',
  B1: 'Conversaciones reales',
  B2: 'Matices y opinión',
  C1: 'Avanzado',
};

function SceneCard({ scene }: { scene: SceneSummary }) {
  return (
    <Link
      to={`/app/scenes/${scene.id}`}
      className="pop-card group overflow-hidden rounded-[1.6rem] border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg"
    >
      <div className="relative aspect-video overflow-hidden bg-primary">
        <img
          src={scene.thumbnailUrl}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
        <Badge className="absolute top-3 left-3 border border-white/15 bg-black/45 text-white backdrop-blur-sm">
          {scene.cefrMin}–{scene.cefrMax}
        </Badge>
        <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[0.65rem] font-bold text-white backdrop-blur-sm">
          <Clock3 className="size-3" aria-hidden="true" />
          {Math.ceil(scene.durationSeconds / 60)} min
        </span>
      </div>
      <div className="p-5">
        <p className="text-[0.65rem] font-bold tracking-[0.13em] text-[var(--chart-1)] uppercase">
          {scene.seriesTitle}
        </p>
        <h2 className="mt-2 font-display text-3xl leading-none font-semibold tracking-[-0.03em]">
          {scene.title}
        </h2>
        <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            {scene.focusWordCount} expresiones · llamada con {scene.agentName}
          </span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </Link>
  );
}

export function ScenesPage() {
  const scenes = useScenes();
  const groupedScenes = LEVEL_ORDER.map((level) => ({
    level,
    scenes: (scenes.data ?? []).filter((scene) => scene.cefrMin === level),
  })).filter((group) => group.scenes.length > 0);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Escenas para hablar
          </p>
          <Badge variant="outline">Fase 3</Badge>
        </div>
        <h1 className="mt-3 max-w-[15ch] font-display text-4xl leading-[0.96] font-semibold tracking-[-0.045em] text-balance sm:text-6xl">
          Mira una escena. Después, háblala.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Un fragmento corto, las palabras que importan y una llamada con Maya para
          convertir lo que entendiste en una conversación real.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: Headphones,
            title: 'Escucha con contexto',
            text: 'Subtítulos, vocabulario y una situación que se entiende.',
            tone: 'module-mint',
          },
          {
            icon: MessageCircle,
            title: 'Habla con Maya',
            text: 'Una llamada guiada sobre lo que acabas de ver.',
            tone: 'module-peach',
          },
          {
            icon: Sparkles,
            title: 'Fíjate en la letra',
            text: 'Las palabras se iluminan mientras Maya habla.',
            tone: 'module-lavender',
          },
        ].map((item) => (
          <Card key={item.title} className="pop-card gap-0 py-0">
            <CardContent className="p-5">
              <span
                className={cn(
                  'flex size-10 items-center justify-center rounded-xl text-foreground',
                  item.tone,
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
              </span>
              <p className="mt-5 font-bold">{item.title}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {item.text}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {scenes.isPending ? (
        <div className="flex min-h-[24vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
          <Spinner />
          Cargando escenas
        </div>
      ) : scenes.isError ? (
        <Alert variant="destructive">
          <AlertTitle>No pudimos cargar las escenas</AlertTitle>
          <AlertDescription>Revisa tu conexión e inténtalo de nuevo.</AlertDescription>
        </Alert>
      ) : scenes.data.length === 0 ? (
        <Alert>
          <AlertTitle>No hay escenas publicadas</AlertTitle>
          <AlertDescription>Ejecuta el seed para cargar la escena inicial.</AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-8">
          {groupedScenes.map((group) => (
            <section key={group.level}>
              <div className="mb-4 flex items-baseline gap-3">
                <h2 className="font-display text-2xl font-semibold tracking-[-0.03em]">
                  {group.level}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {LEVEL_LABELS[group.level]}
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {group.scenes.map((scene) => (
                  <SceneCard key={scene.id} scene={scene} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
