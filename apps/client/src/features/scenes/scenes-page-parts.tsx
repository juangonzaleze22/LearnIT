import {
  ArrowRight,
  Briefcase,
  GraduationCap,
  type LucideIcon,
  MessageCircle,
  PhoneCall,
  Smartphone,
  Sparkles,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  isLevelInRange,
  SCENARIO_CATEGORY_LABELS,
  SCENARIO_CATEGORY_TONES,
} from '@/features/scenes/scenario-categories';
import type { useScenesPage } from '@/features/scenes/use-scenes-page';
import type { SceneSummary, ScenarioCategory } from '@/features/scenes/types';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS: Record<ScenarioCategory, LucideIcon> = {
  GREETINGS: PhoneCall,
  DAILY_LIFE: Sun,
  SCHOOL: GraduationCap,
  FOOD: UtensilsCrossed,
  WORK: Briefcase,
  TECHNOLOGY: Smartphone,
};

const HIGHLIGHTS = [
  {
    icon: PhoneCall,
    title: 'Elige tu situación',
    text: 'Saludos, comida, trabajo, estudios o tecnología según tu nivel.',
    tone: 'module-mint',
  },
  {
    icon: MessageCircle,
    title: 'Habla por llamada',
    text: 'Maya abre la llamada y sigue la conversación como en la vida real.',
    tone: 'module-peach',
  },
  {
    icon: Sparkles,
    title: 'Escucha la corrección',
    text: 'Cada turno: qué mejorar, versión natural y la respuesta en inglés.',
    tone: 'module-lavender',
  },
];

function ScenarioCard({
  scene,
  highlighted,
}: {
  scene: SceneSummary;
  highlighted: boolean;
}) {
  const Icon = CATEGORY_ICONS[scene.category];

  return (
    <Link
      to={`/app/scenes/${scene.id}`}
      className="pop-card group flex flex-col rounded-[1.6rem] border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-xl text-foreground',
            SCENARIO_CATEGORY_TONES[scene.category],
          )}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-wrap justify-end gap-1.5">
          {highlighted ? <Badge>Para tu nivel</Badge> : null}
          <Badge variant="outline">
            {scene.cefrMin}–{scene.cefrMax}
          </Badge>
        </div>
      </div>
      <p className="mt-4 text-[0.65rem] font-bold tracking-[0.13em] text-[var(--chart-1)] uppercase">
        {SCENARIO_CATEGORY_LABELS[scene.category]}
      </p>
      <h2 className="mt-1.5 font-display text-3xl leading-none font-semibold tracking-[-0.03em]">
        {scene.title}
      </h2>
      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {scene.contextEs}
      </p>
      <div className="mt-5 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>
          {scene.focusWordCount} expresiones · llamada con {scene.agentName}
        </span>
        <ArrowRight
          className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

export function ScenesHeader() {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
          Escenarios para hablar
        </p>
        <Badge variant="outline">Llamadas reales</Badge>
      </div>
      <h1 className="mt-2.5 max-w-[18ch] font-display text-[2rem] leading-[0.98] font-semibold tracking-[-0.045em] text-balance sm:mt-3 sm:text-6xl">
        Practica situaciones reales por llamada.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
        Elige un escenario de tu día a día, contesta la llamada de Maya y
        conversa según tu nivel. En cada turno escucharás cómo decirlo mejor.
      </p>
    </div>
  );
}

export function ScenesHighlights() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {HIGHLIGHTS.map((item) => (
        <Card key={item.title} className="pop-card gap-0 py-0">
          <CardContent className="flex flex-col items-center gap-1.5 p-3 text-center sm:block sm:p-5 sm:text-left">
            <span
              className={cn(
                'flex size-8 items-center justify-center rounded-lg text-foreground sm:size-10 sm:rounded-xl',
                item.tone,
              )}
            >
              <item.icon className="size-3.5 sm:size-4" aria-hidden="true" />
            </span>
            <p className="text-[0.7rem] leading-tight font-bold sm:mt-5 sm:text-base sm:leading-normal">
              {item.title}
            </p>
            <p className="hidden text-xs leading-relaxed text-muted-foreground sm:mt-1.5 sm:block">
              {item.text}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CategorySection({
  category,
  scenes,
  userLevel,
}: {
  category: ScenarioCategory;
  scenes: SceneSummary[];
  userLevel: ReturnType<typeof useScenesPage>['userLevel'];
}) {
  return (
    <section>
      <div className="mb-4 flex items-center gap-3">
        <h2 className="font-display text-2xl font-semibold tracking-[-0.03em]">
          {SCENARIO_CATEGORY_LABELS[category]}
        </h2>
        <p className="text-sm text-muted-foreground">
          {scenes.length} {scenes.length === 1 ? 'escenario' : 'escenarios'}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {scenes.map((scene) => (
          <ScenarioCard
            key={scene.id}
            scene={scene}
            highlighted={isLevelInRange(
              userLevel,
              scene.cefrMin,
              scene.cefrMax,
            )}
          />
        ))}
      </div>
    </section>
  );
}

export function ScenesGroups({
  page,
}: {
  page: ReturnType<typeof useScenesPage>;
}) {
  if (page.grouped.length === 0) {
    return (
      <Alert className="order-5">
        <AlertTitle>No hay escenarios con esos filtros</AlertTitle>
        <AlertDescription>
          Prueba con otra búsqueda, nivel o categoría para ver más escenarios.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="order-5 space-y-8">
      {page.grouped.map((group) => (
        <CategorySection
          key={group.category}
          category={group.category}
          scenes={group.scenes}
          userLevel={page.userLevel}
        />
      ))}
    </div>
  );
}
