import {
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Clock3,
  Languages,
  MessageCircle,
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
import { WordDialog } from '@/features/scenes/word-dialog';
import { YouTubeScenePlayer } from '@/features/scenes/youtube-player';
import type { SceneLine } from '@/features/scenes/types';
import { cn } from '@/lib/utils';

function cleanWord(value: string): string {
  return value.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
}

function TappableLine({
  line,
  active,
  showTranslation,
  onWord,
}: {
  line: SceneLine;
  active: boolean;
  showTranslation: boolean;
  onWord: (term: string, sentence: string) => void;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border px-3.5 py-3 transition-colors',
        active
          ? 'border-primary/20 bg-secondary/45'
          : 'border-transparent hover:bg-muted/50',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[0.62rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
          {line.speaker}
        </span>
        <span className="font-mono text-[0.6rem] text-muted-foreground/70">
          {String(Math.floor(line.startMs / 60000)).padStart(2, '0')}:
          {String(Math.floor((line.startMs % 60000) / 1000)).padStart(2, '0')}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed font-semibold">
        {line.text.split(/\s+/).map((word, index) => {
          const clean = cleanWord(word);

          return clean ? (
            <button
              key={`${word}-${index}`}
              type="button"
              className="rounded px-0.5 underline decoration-transparent underline-offset-2 transition-colors hover:bg-primary/8 hover:decoration-primary/40"
              onClick={() => onWord(clean, line.text)}
            >
              {word}{' '}
            </button>
          ) : (
            <span key={`${word}-${index}`}>{word} </span>
          );
        })}
      </p>
      {showTranslation ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          {line.translationEs}
        </p>
      ) : null}
    </div>
  );
}

export function SceneDetailPage() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const scene = useScene(sceneId);
  const [showTranslation, setShowTranslation] = useState(false);
  const [videoSeconds, setVideoSeconds] = useState(0);
  const [readyToPractice, setReadyToPractice] = useState(false);
  const [selectedWord, setSelectedWord] = useState<{
    term: string;
    sentence: string;
  } | null>(null);

  if (scene.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Abriendo la escena
      </div>
    );
  }

  if (scene.isError) {
    return (
      <ErrorState
        title="No pudimos abrir esta escena"
        description={
          scene.error instanceof ApiError
            ? scene.error.message
            : 'Revisa tu conexión o vuelve a la lista de escenas.'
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
              Volver a escenas
            </Link>
          </Button>
        }
      />
    );
  }

  const data = scene.data;
  const relativeSeconds = videoSeconds - data.startSeconds;
  const activeLine = data.lines.find(
    (line) =>
      relativeSeconds * 1000 >= line.startMs - 400 &&
      relativeSeconds * 1000 <= line.endMs + 400,
  );

  return (
    <div className="space-y-6">
      <MobileBackButton to="/app/scenes" label="Volver a todas las escenas" />
      <div>
        <Link
          to="/app/scenes"
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Todas las escenas
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge>
            {data.cefrMin}–{data.cefrMax}
          </Badge>
          <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            <Clock3 className="size-3.5" aria-hidden="true" />
            {Math.ceil(data.durationSeconds / 60)} min
          </span>
          <span className="text-xs font-semibold text-muted-foreground">
            {data.seriesTitle}
          </span>
        </div>
        <h1 className="mt-3 font-display text-4xl leading-none font-semibold tracking-[-0.045em] sm:text-6xl">
          {data.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {data.contextEs}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.25fr_0.75fr]">
        <div>
          <YouTubeScenePlayer
            videoId={data.youtubeVideoId}
            startSeconds={data.startSeconds}
            endSeconds={data.endSeconds}
            onPauseOrEnd={() => setReadyToPractice(true)}
            onProgress={setVideoSeconds}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={showTranslation ? 'secondary' : 'outline'}
                size="sm"
                onClick={() => setShowTranslation((visible) => !visible)}
              >
                <Languages aria-hidden="true" />
                {showTranslation ? 'Ocultar español' : 'Ver traducción'}
              </Button>
              <span className="text-[0.68rem] text-muted-foreground">
                Toca cualquier palabra del guion.
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <Card className="scene-surface border-white/10 py-0 text-[oklch(0.97_0.015_92)]">
            <CardContent className="p-5 sm:p-6">
              <Badge className="border border-white/15 bg-white/10 text-white">
                <MessageCircle aria-hidden="true" />
                Llamada con {data.agentName}
              </Badge>
              <h2 className="mt-4 font-display text-3xl leading-[1] font-semibold tracking-[-0.025em]">
                {readyToPractice
                  ? 'Ya viste la escena. Ahora responde.'
                  : 'Convierte la escena en conversación.'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/60">
                {data.agentRole}. Te hará preguntas sobre la entrevista y te dará feedback
                breve al terminar cada turno.
              </p>
              <Button
                asChild
                size="lg"
                className="mt-5 w-full bg-white text-primary hover:bg-white/90"
              >
                <Link to={`/app/scenes/${data.id}/call`}>
                  Entrar a la llamada
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              {!readyToPractice ? (
                <p className="mt-3 text-center text-[0.68rem] text-white/45">
                  Puedes entrar sin terminar el vídeo.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="p-5">
              <div className="flex items-center gap-2">
                <BookOpenText className="size-4 text-primary" aria-hidden="true" />
                <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Palabras clave
                </p>
              </div>
              <div className="mt-4 space-y-3">
                {data.terms.map((term) => (
                  <button
                    key={term.id}
                    type="button"
                    className="block w-full rounded-xl border px-3.5 py-3 text-left transition-colors hover:border-primary/25 hover:bg-muted/50"
                    onClick={() => setSelectedWord({ term: term.term, sentence: '' })}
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
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="size-4 text-[var(--chart-1)]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Lo que dicen
          </h2>
        </div>
        <div className="grid gap-1.5">
          {data.lines.map((line) => (
            <TappableLine
              key={line.id}
              line={line}
              active={activeLine?.id === line.id}
              showTranslation={showTranslation}
              onWord={(term, sentence) => setSelectedWord({ term, sentence })}
            />
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-muted/65 p-4 text-xs leading-relaxed text-muted-foreground">
        Escena educativa oficial de BBC Learning English. El video se reproduce desde
        YouTube; no se descarga ni se vuelve a alojar.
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
