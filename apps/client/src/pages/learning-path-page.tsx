import {
  ArrowRight,
  Briefcase,
  Bus,
  CalendarClock,
  Check,
  Clapperboard,
  CloudSun,
  Compass,
  Dumbbell,
  FileText,
  GraduationCap,
  HeartPulse,
  Home,
  House,
  Leaf,
  LockKeyhole,
  MessageCircle,
  MessagesSquare,
  Plane,
  Play,
  RefreshCw,
  RotateCcw,
  Scale,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  UtensilsCrossed,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Fragment, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useCurriculumPath } from '@/features/learning/learning-api';
import type { PathLesson, PathSection, PathUnit } from '@/features/learning/types';
import { cn } from '@/lib/utils';

const TRAIL_WIDTH = 360;
const TRAIL_STEP = 112;
const UNIT_GAP = 74;
const SECTION_GAP = 104;
const START_Y = 170;
const NODE_SIZE = 68;
const CHECKPOINT_OFFSET = 128;
const UNIT_OFFSET = 70;

type NodeState = 'completed' | 'current' | 'available' | 'locked';

interface JourneyNode {
  lesson: PathLesson;
  unit: PathUnit;
  section: PathSection;
  isUnitStart: boolean;
  isSectionStart: boolean;
}

const LEVEL_STYLES: Record<string, string> = {
  A1: 'border-[#5b4bd6] bg-[#6c5ce7]',
  A2: 'border-[#1f9e80] bg-[#2fbf9b]',
  B1: 'border-[#e0703f] bg-[#ff8a5b]',
  B2: 'border-[#d9a92e] bg-[#ffc94a]',
  C1: 'border-[#7a3ea8] bg-[#9b59d0]',
};

const UNIT_ICONS: Record<string, LucideIcon> = {
  MessageCircle,
  CalendarClock,
  MessagesSquare,
  Scale,
  Home,
  House,
  UtensilsCrossed,
  ShoppingBag,
  Bus,
  HeartPulse,
  Briefcase,
  Dumbbell,
  GraduationCap,
  Plane,
  Users,
  Smartphone,
  Clapperboard,
  CloudSun,
  Leaf,
  FileText,
};

function nodeState(lesson: PathLesson, currentLessonId: string | undefined): NodeState {
  if (lesson.status === 'COMPLETED') {
    return 'completed';
  }

  if (lesson.id === currentLessonId) {
    return 'current';
  }

  if (lesson.status === 'LOCKED') {
    return 'locked';
  }

  return 'available';
}

function trailPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) {
    return '';
  }

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const next = points[index];
    const midY = (previous.y + next.y) / 2;
    path += ` C ${previous.x} ${midY}, ${next.x} ${midY}, ${next.x} ${next.y}`;
  }

  return path;
}

function buildJourneyNodes(sections: PathSection[]): JourneyNode[] {
  const nodes: JourneyNode[] = [];

  for (const section of sections) {
    const firstUnitWithLessons = section.units.find(
      (unit) => unit.lessons.length > 0,
    );

    for (const unit of section.units) {
      unit.lessons.forEach((lesson, index) => {
        nodes.push({
          lesson,
          unit,
          section,
          isUnitStart: index === 0,
          isSectionStart: index === 0 && firstUnitWithLessons?.id === unit.id,
        });
      });
    }
  }

  return nodes;
}

function journeyPositions(nodes: JourneyNode[]) {
  const center = TRAIL_WIDTH / 2;
  const lanes = [center, center - 84, center + 84];
  let y = START_Y;

  return nodes.map((node, index) => {
    if (index > 0) {
      if (node.isSectionStart) {
        y += SECTION_GAP;
      } else if (node.isUnitStart) {
        y += UNIT_GAP;
      }
    }

    const point = { x: lanes[index % lanes.length], y };
    y += TRAIL_STEP;
    return point;
  });
}

function TrailNode({ lesson, state }: { lesson: PathLesson; state: NodeState }) {
  const locked = state === 'locked';
  const isCurrent = state === 'current';
  const reducedMotion = useReducedMotion();

  const circle = (
    <span
      className={cn(
        'trail-node relative flex size-[68px] items-center justify-center rounded-full border-b-[7px] text-white transition-transform',
        state === 'completed' && 'border-[#5b4bd6] bg-[#6c5ce7]',
        state === 'current' &&
          'border-[#e0703f] bg-[var(--accent)] ring-4 ring-[var(--accent)]/25',
        state === 'available' && 'border-[#1f9e80] bg-[#2fbf9b]',
        locked && 'border-border bg-muted text-muted-foreground',
        !locked && 'group-hover:-translate-y-0.5',
      )}
    >
      {isCurrent && !reducedMotion ? (
        <motion.span
          className="absolute inset-0 rounded-full ring-4 ring-[var(--accent)]/40"
          animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0, 0.7] }}
          transition={{
            duration: 2.2,
            repeat: Number.POSITIVE_INFINITY,
            ease: 'easeInOut',
          }}
          aria-hidden="true"
        />
      ) : null}
      {state === 'completed' ? (
        <Check className="size-7" strokeWidth={3} aria-hidden="true" />
      ) : locked ? (
        <LockKeyhole className="size-6" aria-hidden="true" />
      ) : (
        <Play className="size-6 fill-current" aria-hidden="true" />
      )}
      {isCurrent && (
        <span className="absolute -top-2 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-background bg-[var(--chart-4)] text-foreground">
          <Star className="size-3 fill-current" aria-hidden="true" />
        </span>
      )}
    </span>
  );

  const label = (
    <>
      <span
        className={cn(
          'mt-2 w-28 rounded-xl border bg-card/95 px-2 py-1 text-center text-[0.72rem] leading-tight font-bold shadow-sm',
          isCurrent && 'border-[var(--accent)]/45',
          locked && 'text-muted-foreground',
        )}
      >
        {lesson.title}
      </span>
      <span className="mt-1 text-[0.6rem] font-semibold text-muted-foreground">
        {state === 'completed' && lesson.bestScore !== null
          ? `${lesson.bestScore}%`
          : locked
            ? 'Bloqueada'
            : `${lesson.estimatedMinutes} min`}
      </span>
    </>
  );

  if (locked) {
    return (
      <div className="group flex w-28 flex-col items-center">
        {circle}
        {label}
      </div>
    );
  }

  return (
    <Link
      to={`/app/lessons/${lesson.id}`}
      className="group flex w-28 flex-col items-center rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
    >
      {circle}
      {label}
    </Link>
  );
}

function UnitMarker({ unit, top }: { unit: PathUnit; top: number }) {
  const Icon = UNIT_ICONS[unit.icon ?? ''] ?? Sparkles;

  return (
    <div
      className="absolute left-1/2 flex max-w-[300px] -translate-x-1/2 items-center gap-2 rounded-full border border-border bg-card/95 px-3 py-1.5 shadow-sm"
      style={{ top }}
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <span className="truncate text-[0.65rem] font-bold tracking-[0.08em] text-foreground uppercase">
        {unit.title}
      </span>
    </div>
  );
}

function LevelCheckpoint({ section, top }: { section: PathSection; top: number }) {
  return (
    <div
      className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1"
      style={{ top }}
    >
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl border-b-4 font-display text-sm font-semibold text-white shadow-sm',
          LEVEL_STYLES[section.cefrLevel] ?? LEVEL_STYLES.A1,
        )}
      >
        {section.cefrLevel}
      </span>
      <span className="max-w-[220px] text-center text-[0.58rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
        {section.subtitle}
      </span>
    </div>
  );
}

function JourneyMap({
  sections,
  currentLessonId,
}: {
  sections: PathSection[];
  currentLessonId: string | undefined;
}) {
  const reducedMotion = useReducedMotion();
  const currentRef = useRef<HTMLDivElement>(null);
  const hasScrolledRef = useRef(false);
  const nodes = buildJourneyNodes(sections);
  const hasNodes = nodes.length > 0;

  useEffect(() => {
    if (hasScrolledRef.current || !currentLessonId || !hasNodes) {
      return;
    }

    const target = currentRef.current;

    if (!target) {
      return;
    }

    hasScrolledRef.current = true;
    const timer = window.setTimeout(() => {
      target.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [currentLessonId, hasNodes, reducedMotion]);

  if (!hasNodes) {
    return null;
  }

  const points = journeyPositions(nodes);
  const last = points[points.length - 1];
  const height = last.y + 140;
  const path = trailPath(points);

  return (
    <div className="relative mx-auto w-full max-w-[380px]" style={{ height }}>
      {path && (
        <motion.svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${TRAIL_WIDTH} ${height}`}
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        >
          <path d={path} stroke="var(--trail-base)" strokeWidth={30} strokeLinecap="round" />
          <path
            d={path}
            stroke="var(--trail-dash)"
            strokeWidth={5}
            strokeDasharray="1 15"
            strokeLinecap="round"
          />
        </motion.svg>
      )}

      {nodes.map((node, index) => {
        const point = points[index];

        return (
          <Fragment key={node.lesson.id}>
            {node.isSectionStart ? (
              <LevelCheckpoint
                section={node.section}
                top={point.y - CHECKPOINT_OFFSET}
              />
            ) : null}
            {node.isUnitStart ? (
              <UnitMarker unit={node.unit} top={point.y - UNIT_OFFSET} />
            ) : null}
            <motion.div
              ref={node.lesson.id === currentLessonId ? currentRef : undefined}
              className="absolute -translate-x-1/2"
              style={{
                left: `${(point.x / TRAIL_WIDTH) * 100}%`,
                top: point.y - NODE_SIZE / 2,
              }}
              initial={{ opacity: 0, scale: 0.75, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                delay: Math.min(index * 0.025, 0.55),
                type: 'spring',
                stiffness: 280,
                damping: 24,
              }}
            >
              <TrailNode
                lesson={node.lesson}
                state={nodeState(node.lesson, currentLessonId)}
              />
            </motion.div>
          </Fragment>
        );
      })}
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={cn('size-2.5 rounded-full', className)} aria-hidden="true" />
      {label}
    </li>
  );
}

export function LearningPathPage() {
  const path = useCurriculumPath();
  const reducedMotion = useReducedMotion();

  if (path.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Preparando tu ruta
      </div>
    );
  }

  if (path.isError) {
    return (
      <ErrorState
        title="No pudimos cargar tu ruta"
        description="Revisa tu conexión e inténtalo de nuevo."
        action={
          <Button type="button" onClick={() => void path.refetch()}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        }
      />
    );
  }

  const sections = path.data.sections;
  const hasSections = sections.length > 0;
  const totalLessons = sections.reduce((sum, section) => sum + section.totalLessons, 0);
  const completedLessons = sections.reduce(
    (sum, section) => sum + section.completedLessons,
    0,
  );
  const progress = totalLessons
    ? Math.round((completedLessons / totalLessons) * 100)
    : 0;
  const allLessons = sections.flatMap((section) =>
    section.units.flatMap((unit) => unit.lessons),
  );
  const currentLesson =
    allLessons.find((lesson) => lesson.status === 'IN_PROGRESS') ??
    allLessons.find((lesson) => lesson.status === 'UNLOCKED');

  return (
    <motion.div
      className="space-y-5"
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Aprende inglés
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-display text-4xl leading-none font-semibold tracking-[-0.045em] sm:text-6xl">
              Tu camino.
            </h1>
            {path.data.estimatedCefr ? (
              <Badge>
                <Compass aria-hidden="true" />
                Nivel {path.data.estimatedCefr}
              </Badge>
            ) : (
              <Badge variant="outline">Nivel por descubrir</Badge>
            )}
          </div>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Un solo sendero: avanza por situaciones, completa cada lección y desbloquea la
            siguiente. Los niveles aparecen como checkpoints del camino.
          </p>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[0.68rem] font-semibold text-muted-foreground">
            <LegendDot className="bg-[var(--chart-1)]" label="Completada" />
            <LegendDot className="bg-[var(--accent)]" label="Ahora" />
            <LegendDot className="bg-muted-foreground/40" label="Bloqueada" />
          </ul>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/app/placement">
              {path.data.estimatedCefr ? (
                <RefreshCw aria-hidden="true" />
              ) : (
                <Compass aria-hidden="true" />
              )}
              {path.data.estimatedCefr ? 'Repetir diagnóstico' : 'Hacer diagnóstico'}
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/app/review">
              <RotateCcw aria-hidden="true" />
              Repaso
            </Link>
          </Button>
        </div>
      </div>

      {!hasSections ? (
        <Alert>
          <AlertTitle>La ruta todavía está vacía</AlertTitle>
          <AlertDescription>
            Ejecuta el seed del contenido para cargar las secciones y lecciones.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <Card className="py-0">
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
                  <Compass className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    Progreso total
                  </p>
                  <p className="font-display text-xl font-semibold">
                    {completedLessons} / {totalLessons} lecciones
                  </p>
                </div>
              </div>
              <div className="flex-1">
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
              {currentLesson ? (
                <Button asChild>
                  <Link to={`/app/lessons/${currentLesson.id}`}>
                    Continuar
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card className="overflow-hidden py-0">
            <CardContent className="trail-surface p-2 sm:p-4">
              <JourneyMap sections={sections} currentLessonId={currentLesson?.id} />
            </CardContent>
          </Card>

          <div className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-muted-foreground">
            <Sparkles className="size-4 text-[var(--chart-1)]" aria-hidden="true" />
            El sendero sigue creciendo contigo.
          </div>
        </>
      )}
    </motion.div>
  );
}
