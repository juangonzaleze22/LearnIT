import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  ListChecks,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { categoryLabel } from '@/features/library/library-categories';
import { LibraryContentSections } from '@/features/library/library-content';
import { LibraryTutorCard } from '@/features/library/library-topic-tutor';
import { LibraryQuizRunner } from '@/features/library/quiz-runner';
import type { LibraryTopicDetail } from '@/features/library/types';
import type { LibraryTopicPageState } from '@/features/library/use-library-topic-page';
import { cn } from '@/lib/utils';

export function LibraryTopicLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
      <Spinner />
      Abriendo el tema
    </div>
  );
}

export function LibraryTopicError({ onRetry }: { onRetry: () => void }) {
  return (
    <ErrorState
      title="No pudimos abrir este tema"
      description="Puede que ya no esté disponible o que haya un problema de conexión."
      action={
        <Button asChild>
          <Link to="/app/library">
            <ArrowLeft aria-hidden="true" />
            Volver a la biblioteca
          </Link>
        </Button>
      }
      secondaryAction={
        <Button type="button" variant="outline" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Reintentar
        </Button>
      }
    />
  );
}

function TopicModeHeader({ onBack, meta }: { onBack: () => void; meta: string }) {
  return (
    <>
      <MobileBackButton onClick={onBack} label="Volver al tema" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Volver al tema
        </button>
        <span className="text-xs font-semibold text-muted-foreground">{meta}</span>
      </div>
    </>
  );
}

export function QuizModeView({
  page,
  detail,
}: {
  page: LibraryTopicPageState;
  detail: LibraryTopicDetail;
}) {
  return (
    <div className="space-y-5">
      <TopicModeHeader
        onBack={() => page.setMode('read')}
        meta={`${detail.title} · ${detail.cefrLevel}`}
      />
      <LibraryQuizRunner
        questions={detail.questions}
        checkAnswer={page.handleCheckAnswer}
        checkPending={page.checkAnswer.isPending}
        complete={page.handleCompleteTopic}
        completePending={page.completeTopic.isPending}
        heading="Cuestionario"
        renderSummaryActions={() => (
          <>
            {page.nextTopic ? (
              <Button asChild size="lg">
                <Link to={`/app/library/${page.nextTopic.slug}`}>
                  Siguiente tema
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => void page.startAiQuiz()}
            >
              <Sparkles aria-hidden="true" />
              Practicar más con IA
            </Button>
            <Button
              type="button"
              size="lg"
              variant="ghost"
              onClick={() => page.setMode('read')}
            >
              Volver al tema
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link to="/app/library">Volver a la biblioteca</Link>
            </Button>
          </>
        )}
      />
    </div>
  );
}

function AiErrorCard({ page }: { page: LibraryTopicPageState }) {
  return (
    <Card className="mx-auto max-w-xl py-0">
      <CardContent className="p-6 text-center">
        <Alert variant="destructive" className="text-left">
          <AlertTitle>No pudimos generar la práctica extra</AlertTitle>
          <AlertDescription>{page.aiError}</AlertDescription>
        </Alert>
        <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={() => void page.startAiQuiz()}>
            <RotateCcw aria-hidden="true" />
            Intentar de nuevo
          </Button>
          <Button type="button" variant="ghost" onClick={() => page.setMode('read')}>
            Volver al tema
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function AiModeView({
  page,
  detail,
}: {
  page: LibraryTopicPageState;
  detail: LibraryTopicDetail;
}) {
  return (
    <div className="space-y-5">
      <TopicModeHeader
        onBack={page.backToRead}
        meta={`${detail.title} · Práctica extra`}
      />

      {page.generateQuiz.isPending && !page.aiQuiz ? (
        <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 text-sm font-semibold text-muted-foreground">
          <Spinner />
          Preparando preguntas nuevas para ti…
        </div>
      ) : null}

      {page.aiError ? <AiErrorCard page={page} /> : null}

      {page.aiQuiz ? (
        <LibraryQuizRunner
          key={page.aiQuiz.quizId}
          questions={page.aiQuiz.questions}
          checkAnswer={(answer) => page.checkAi.mutateAsync(answer)}
          checkPending={page.checkAi.isPending}
          complete={(payload) => page.completeAi.mutateAsync(payload)}
          completePending={page.completeAi.isPending}
          heading="Práctica extra"
          allowRetry={false}
          renderSummaryActions={() => (
            <>
              <Button
                type="button"
                size="lg"
                onClick={() => void page.startAiQuiz()}
                disabled={page.generateQuiz.isPending}
              >
                <Sparkles aria-hidden="true" />
                Pedir otra práctica
              </Button>
              <Button
                type="button"
                size="lg"
                variant="ghost"
                onClick={page.backToRead}
              >
                Volver al tema
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/app/library">Volver a la biblioteca</Link>
              </Button>
            </>
          )}
        />
      ) : null}
    </div>
  );
}

function TopicHeader({
  detail,
  completed,
  page,
}: {
  detail: LibraryTopicDetail;
  completed: boolean;
  page: LibraryTopicPageState;
}) {
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{detail.cefrLevel}</Badge>
        <Badge variant="secondary">{categoryLabel(detail.category)}</Badge>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <Clock3 className="size-3.5" aria-hidden="true" />
          {detail.estimatedMinutes} min
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <ListChecks className="size-3.5" aria-hidden="true" />
          {detail.questions.length} preguntas
        </span>
        {completed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/10 px-2.5 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            Dominado · {detail.progress.bestScore ?? 100}%
          </span>
        ) : detail.progress.status === 'IN_PROGRESS' ? (
          <span className="text-xs font-bold text-muted-foreground">
            {detail.progress.bestScore !== null
              ? `En curso · mejor ${detail.progress.bestScore}%`
              : 'En curso'}
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => page.toggleFavorite.mutate(detail.slug)}
          disabled={page.toggleFavorite.isPending}
          aria-pressed={detail.favorite}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors disabled:opacity-50',
            detail.favorite
              ? 'border-transparent bg-[var(--chart-4)]/25 text-foreground'
              : 'border-border bg-background/70 text-muted-foreground hover:border-primary/25 hover:text-foreground',
          )}
        >
          <Star
            className={cn(
              'size-3.5',
              detail.favorite && 'fill-[var(--chart-4)] text-[var(--chart-4)]',
            )}
            aria-hidden="true"
          />
          {detail.favorite ? 'En favoritos' : 'Guardar en favoritos'}
        </button>
      </div>
      <div>
        <h1 className="max-w-[22ch] font-display text-4xl leading-[0.98] font-semibold tracking-[-0.04em] text-balance sm:text-5xl">
          {detail.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {detail.description}
        </p>
      </div>
    </header>
  );
}

function StudyCard({ detail }: { detail: LibraryTopicDetail }) {
  return (
    <Card className="pop-card overflow-hidden py-0">
      <CardContent className="p-5 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="module-lavender flex size-11 items-center justify-center rounded-2xl text-foreground">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold tracking-[0.14em] text-[var(--chart-1)] uppercase">
              Material de estudio
            </p>
            <p className="text-sm font-semibold text-muted-foreground">
              Lee con calma y escucha cada ejemplo.
            </p>
          </div>
        </div>

        <LibraryContentSections content={detail.content} />
      </CardContent>
    </Card>
  );
}

function PracticeCtaCard({
  detail,
  onQuiz,
  onAi,
}: {
  detail: LibraryTopicDetail;
  onQuiz: () => void;
  onAi: () => void;
}) {
  return (
    <Card className="pop-card border-primary/20 bg-secondary/40 py-0">
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="font-display text-2xl leading-none font-semibold tracking-[-0.02em]">
            ¿Listo para practicar?
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Responde {detail.questions.length} preguntas basadas en este tema. Si fallas,
            las guardamos en Repaso.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            size="lg"
            disabled={detail.questions.length === 0}
            onClick={onQuiz}
          >
            Empezar cuestionario
            <ArrowRight aria-hidden="true" />
          </Button>
          <Button type="button" size="lg" variant="outline" onClick={onAi}>
            <Sparkles aria-hidden="true" />
            Práctica con IA
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function ReadModeView({
  page,
  detail,
}: {
  page: LibraryTopicPageState;
  detail: LibraryTopicDetail;
}) {
  const completed = detail.progress.status === 'COMPLETED';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <MobileBackButton to="/app/library" label="Volver a la biblioteca" />
      <Link
        to="/app/library"
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a la biblioteca
      </Link>

      <TopicHeader detail={detail} completed={completed} page={page} />
      <StudyCard detail={detail} />
      <PracticeCtaCard
        detail={detail}
        onQuiz={() => page.setMode('quiz')}
        onAi={() => void page.startAiQuiz()}
      />
      <LibraryTutorCard page={page} title={detail.title} />
    </div>
  );
}
