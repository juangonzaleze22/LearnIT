import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  MessageCircle,
  PhoneCall,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { useScene } from '@/features/scenes/scene-api';
import {
  SCENARIO_CATEGORY_LABELS,
  SCENARIO_CATEGORY_TONES,
} from '@/features/scenes/scenario-categories';
import type { SceneDetail, SceneTerm } from '@/features/scenes/types';
import { WordDialog } from '@/features/scenes/word-dialog';
import { cn } from '@/lib/utils';

type SelectWord = (term: string, sentence: string) => void;

function ScenarioHeader({ scenario }: { scenario: SceneDetail }) {
  return (
    <div>
      <Link
        to="/app/scenes"
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Todos los escenarios
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge
          className={cn(
            'border-transparent text-foreground',
            SCENARIO_CATEGORY_TONES[scenario.category],
          )}
        >
          {SCENARIO_CATEGORY_LABELS[scenario.category]}
        </Badge>
        <Badge variant="outline">
          {scenario.cefrMin}–{scenario.cefrMax}
        </Badge>
        <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <PhoneCall className="size-3.5" aria-hidden="true" />
          Llamada con {scenario.agentName}
        </span>
      </div>
      <h1 className="mt-3 font-display text-4xl leading-none font-semibold tracking-[-0.045em] sm:text-6xl">
        {scenario.title}
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        {scenario.contextEs}
      </p>
    </div>
  );
}

function ScenarioCallCard({ scenario }: { scenario: SceneDetail }) {
  return (
    <Card className="scene-surface h-fit border-white/10 py-0 text-[oklch(0.97_0.015_92)]">
      <CardContent className="p-5 sm:p-7">
        <Badge className="border border-white/15 bg-white/10 text-white">
          <MessageCircle aria-hidden="true" />
          Llamada con {scenario.agentName}
        </Badge>
        <h2 className="mt-4 font-display text-3xl leading-[1] font-semibold tracking-[-0.025em] sm:text-4xl">
          Convierte este escenario en una llamada.
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/65">
          {scenario.agentName} es tu {scenario.agentRole.toLowerCase()}. Te abre
          la llamada y sigue la conversación según tu nivel, como pasaría en la
          vida real.
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/10 p-4">
          <p className="flex items-center gap-2 text-[0.62rem] font-bold tracking-[0.14em] text-white/50 uppercase">
            <PhoneCall className="size-3.5" aria-hidden="true" />
            Así empieza la llamada
          </p>
          <p className="mt-2 text-base leading-relaxed font-semibold sm:text-lg">
            “{scenario.openingLine}”
          </p>
        </div>

        <Button
          asChild
          size="lg"
          className="mt-5 w-full bg-white text-primary hover:bg-white/90"
        >
          <Link to={`/app/scenes/${scenario.id}/call`}>
            Entrar a la llamada
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <p className="mt-3 text-center text-[0.68rem] text-white/45">
          Tu micrófono solo se usa durante la llamada. La grabación no se
          guarda.
        </p>
      </CardContent>
    </Card>
  );
}

function LearningGoalsCard({ goals }: { goals: string[] }) {
  return (
    <Card className="py-0">
      <CardContent className="p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Lo que practicarás
          </p>
        </div>
        <ul className="mt-4 space-y-2.5">
          {goals.map((goal) => (
            <li key={goal} className="flex items-start gap-2.5 text-sm">
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0 text-[var(--chart-1)]"
                aria-hidden="true"
              />
              <span className="leading-relaxed">{goal}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function UsefulPhrasesCard({
  terms,
  onWord,
}: {
  terms: SceneTerm[];
  onWord: SelectWord;
}) {
  return (
    <Card className="py-0">
      <CardContent className="p-5">
        <div className="flex items-center gap-2">
          <BookOpenText className="size-4 text-primary" aria-hidden="true" />
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Expresiones útiles
          </p>
        </div>
        {terms.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Maya te irá proponiendo expresiones durante la llamada.
          </p>
        ) : (
          <div className="mt-4 space-y-2">
            {terms.map((term) => (
              <button
                key={term.id}
                type="button"
                className="block w-full rounded-xl border px-3.5 py-3 text-left transition-colors hover:border-primary/25 hover:bg-muted/50"
                onClick={() => onWord(term.term, '')}
              >
                <span className="flex flex-wrap items-baseline gap-2">
                  <span className="font-bold">{term.term}</span>
                  {term.ipa ? (
                    <span className="font-mono text-[0.65rem] text-muted-foreground">
                      {term.ipa}
                    </span>
                  ) : null}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {term.translationEs}
                </span>
                {term.noteEs ? (
                  <span className="mt-1 block text-[0.68rem] leading-relaxed text-muted-foreground/80">
                    {term.noteEs}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SceneDetailPage() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const scene = useScene(sceneId);
  const [selectedWord, setSelectedWord] = useState<{
    term: string;
    sentence: string;
  } | null>(null);

  if (scene.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Abriendo el escenario
      </div>
    );
  }

  if (scene.isError) {
    return (
      <ErrorState
        title="No pudimos abrir este escenario"
        description={
          scene.error instanceof ApiError
            ? scene.error.message
            : 'Revisa tu conexión o vuelve a la lista de escenarios.'
        }
        action={
          <Button type="button" onClick={() => void scene.refetch()}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        }
        secondaryAction={
          <Button asChild variant="outline">
            <Link to="/app/scenes">
              <ArrowLeft aria-hidden="true" />
              Volver a escenarios
            </Link>
          </Button>
        }
      />
    );
  }

  const data = scene.data;

  return (
    <div className="space-y-6">
      <MobileBackButton to="/app/scenes" label="Volver a todos los escenarios" />
      <ScenarioHeader scenario={data} />

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <ScenarioCallCard scenario={data} />
        <div className="space-y-3">
          <LearningGoalsCard goals={data.learningGoals} />
          <UsefulPhrasesCard
            terms={data.terms}
            onWord={(term, sentence) => setSelectedWord({ term, sentence })}
          />
        </div>
      </div>

      <div className="rounded-2xl bg-muted/65 p-4 text-xs leading-relaxed text-muted-foreground">
        Practica en voz alta las veces que quieras. Maya adapta la conversación a
        tu nivel y te ayuda a corregir palabras, gramática y pronunciación en
        cada turno.
      </div>

      {selectedWord ? (
        <WordDialog
          key={`${selectedWord.term}-${selectedWord.sentence}`}
          open
          onOpenChange={(open) => {
            if (!open) {
              setSelectedWord(null);
            }
          }}
          term={selectedWord.term}
          sentence={selectedWord.sentence}
          sceneId={data.id}
        />
      ) : null}
    </div>
  );
}
