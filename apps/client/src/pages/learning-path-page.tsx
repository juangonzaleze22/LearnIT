import {
  Check,
  Compass,
  LockKeyhole,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { useCurriculumPath } from '@/features/learning/learning-api';
import type { PathLesson, PathSection } from '@/features/learning/types';
import { cn } from '@/lib/utils';

const TRAIL_WIDTH = 360;
const TRAIL_STEP = 138;
const NODE_SIZE = 68;

type NodeState = 'completed' | 'current' | 'available' | 'locked';

const LEVEL_STYLES: Record<string, string> = {
  A1: 'border-[#5b4bd6] bg-[#6c5ce7]',
  A2: 'border-[#1f9e80] bg-[#2fbf9b]',
  B1: 'border-[#e0703f] bg-[#ff8a5b]',
  B2: 'border-[#d9a92e] bg-[#ffc94a]',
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

function trailPositions(count: number) {
  const center = TRAIL_WIDTH / 2;
  const lanes = [center, center - 84, center + 84];

  return Array.from({ length: count }, (_, index) => ({
    x: lanes[index % lanes.length],
    y: 52 + index * TRAIL_STEP,
  }));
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

function TrailNode({ lesson, state }: { lesson: PathLesson; state: NodeState }) {
  const locked = state === 'locked';
  const isCurrent = state === 'current';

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

function LessonTrail({
  lessons,
  currentLessonId,
}: {
  lessons: PathLesson[];
  currentLessonId: string | undefined;
}) {
  if (lessons.length === 0) {
    return null;
  }

  const points = trailPositions(lessons.length);
  const last = points[points.length - 1];
  const height = last.y + 100;
  const path = trailPath(points);

  return (
    <div className="relative mx-auto w-full max-w-[380px]" style={{ height }}>
      {path && (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox={`0 0 ${TRAIL_WIDTH} ${height}`}
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path d={path} stroke="var(--trail-base)" strokeWidth={30} strokeLinecap="round" />
          <path
            d={path}
            stroke="var(--trail-dash)"
            strokeWidth={5}
            strokeDasharray="1 15"
            strokeLinecap="round"
          />
        </svg>
      )}

      {lessons.map((lesson, index) => {
        const point = points[index];

        return (
          <div
            key={lesson.id}
            className="absolute -translate-x-1/2"
            style={{
              left: `${(point.x / TRAIL_WIDTH) * 100}%`,
              top: point.y - NODE_SIZE / 2,
            }}
          >
            <TrailNode lesson={lesson} state={nodeState(lesson, currentLessonId)} />
          </div>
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

function SectionCard({ section }: { section: PathSection }) {
  const progress = section.totalLessons
    ? Math.round((section.completedLessons / section.totalLessons) * 100)
    : 0;
  const lessons = section.units.flatMap((unit) => unit.lessons);
  const currentLesson = lessons.find(
    (lesson) => lesson.status === 'IN_PROGRESS' || lesson.status === 'UNLOCKED',
  );

  return (
    <Card className="overflow-hidden py-0">
      <CardContent className="trail-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl border-b-4 font-display text-lg font-semibold text-white shadow-sm',
                LEVEL_STYLES[section.cefrLevel] ?? LEVEL_STYLES.A1,
              )}
            >
              {section.cefrLevel}
            </span>
            <div>
              <p className="text-[0.65rem] font-bold tracking-[0.14em] text-[var(--chart-1)] uppercase">
                {section.subtitle}
              </p>
              <h2 className="mt-1 font-display text-2xl leading-none font-semibold tracking-[-0.025em] sm:text-3xl">
                {section.title}
              </h2>
            </div>
          </div>
          <Badge variant={progress === 100 ? 'default' : 'outline'}>
            {section.completedLessons}/{section.totalLessons} completadas
          </Badge>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {section.description}
        </p>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-7 space-y-6">
          {section.units.map((unit) => (
            <div key={unit.id}>
              <div className="mx-auto flex max-w-[380px] items-center gap-3">
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
                <span className="text-[0.62rem] font-bold tracking-[0.13em] text-muted-foreground uppercase">
                  {unit.title}
                </span>
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              </div>
              <LessonTrail lessons={unit.lessons} currentLessonId={currentLesson?.id} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function LearningPathPage() {
  const path = useCurriculumPath();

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
      <Alert variant="destructive">
        <AlertTitle>No pudimos cargar tu ruta</AlertTitle>
        <AlertDescription>Revisa tu conexión e inténtalo de nuevo.</AlertDescription>
      </Alert>
    );
  }

  const hasSections = path.data.sections.length > 0;

  return (
    <div className="space-y-7">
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
            Sigue el sendero: cada lección desbloquea la siguiente y los repasos aparecen
            cuando una respuesta necesita otra pasada.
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
        <div className="space-y-4">
          {path.data.sections.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
          <div className="flex items-center justify-center gap-2 py-4 text-xs font-semibold text-muted-foreground">
            <Sparkles className="size-4 text-[var(--chart-1)]" aria-hidden="true" />
            El sendero sigue creciendo contigo.
          </div>
        </div>
      )}
    </div>
  );
}
