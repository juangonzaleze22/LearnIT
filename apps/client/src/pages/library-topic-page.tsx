import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  ListChecks,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import {
  useAskLibraryTutor,
  useCheckAiQuizAnswer,
  useCheckLibraryAnswer,
  useCompleteAiQuiz,
  useCompleteLibraryTopic,
  useGenerateLibraryQuiz,
  useLibraryTopic,
  useToggleLibraryFavorite,
} from '@/features/library/library-api';
import { categoryLabel } from '@/features/library/library-categories';
import {
  LibraryContentSections,
  SpokenExample,
} from '@/features/library/library-content';
import { LibraryQuizRunner } from '@/features/library/quiz-runner';
import type { AiQuiz } from '@/features/library/types';
import { cn } from '@/lib/utils';

export function LibraryTopicPage() {
  const { slug } = useParams<{ slug: string }>();

  return <LibraryTopicContent key={slug ?? 'missing'} slug={slug} />;
}

function LibraryTopicContent({ slug }: { slug: string | undefined }) {
  const topic = useLibraryTopic(slug);
  const checkAnswer = useCheckLibraryAnswer(slug);
  const completeTopic = useCompleteLibraryTopic(slug);
  const askTutor = useAskLibraryTutor(slug);
  const generateQuiz = useGenerateLibraryQuiz(slug);
  const toggleFavorite = useToggleLibraryFavorite();
  const [mode, setMode] = useState<'read' | 'quiz' | 'ai'>('read');
  const [nextTopic, setNextTopic] = useState<{
    slug: string;
    title: string;
  } | null>(null);
  const [aiQuiz, setAiQuiz] = useState<AiQuiz | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorError, setTutorError] = useState<string | null>(null);
  const checkAi = useCheckAiQuizAnswer(aiQuiz?.quizId);
  const completeAi = useCompleteAiQuiz(aiQuiz?.quizId);

  async function handleCheckAnswer(payload: {
    questionId: string;
    optionId?: string;
    words?: string[];
    matches?: Array<{ leftId: string; rightId: string }>;
  }) {
    return checkAnswer.mutateAsync(payload);
  }

  async function handleCompleteTopic(payload: {
    answers: Parameters<typeof completeTopic.mutateAsync>[0]['answers'];
    firstAnswers: Parameters<typeof completeTopic.mutateAsync>[0]['firstAnswers'];
  }) {
    const response = await completeTopic.mutateAsync(payload);
    setNextTopic(response.nextTopic);
    return response;
  }

  async function startAiQuiz() {
    setAiError(null);
    setAiQuiz(null);
    setMode('ai');

    try {
      const quiz = await generateQuiz.mutateAsync();
      setAiQuiz(quiz);
    } catch (error) {
      setAiError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos preparar la práctica extra.',
      );
    }
  }

  async function handleAskTutor(event: FormEvent) {
    event.preventDefault();

    if (tutorQuestion.trim().length < 3 || askTutor.isPending) {
      return;
    }

    setTutorError(null);

    try {
      await askTutor.mutateAsync(tutorQuestion.trim());
    } catch (error) {
      setTutorError(
        error instanceof ApiError ? error.message : 'No pudimos contactar al tutor.',
      );
    }
  }

  if (topic.isPending) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        Abriendo el tema
      </div>
    );
  }

  if (topic.isError) {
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
          <Button type="button" variant="outline" onClick={() => void topic.refetch()}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        }
      />
    );
  }

  if (!topic.data) {
    return null;
  }

  const detail = topic.data;
  const completed = detail.progress.status === 'COMPLETED';

  if (mode === 'quiz') {
    return (
      <div className="space-y-5">
        <MobileBackButton onClick={() => setMode('read')} label="Volver al tema" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMode('read')}
            className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Volver al tema
          </button>
          <span className="text-xs font-semibold text-muted-foreground">
            {detail.title} · {detail.cefrLevel}
          </span>
        </div>

        <LibraryQuizRunner
          questions={detail.questions}
          checkAnswer={handleCheckAnswer}
          checkPending={checkAnswer.isPending}
          complete={handleCompleteTopic}
          completePending={completeTopic.isPending}
          heading="Cuestionario"
          renderSummaryActions={() => (
            <>
              {nextTopic ? (
                <Button asChild size="lg">
                  <Link to={`/app/library/${nextTopic.slug}`}>
                    Siguiente tema
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              ) : null}
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => void startAiQuiz()}
              >
                <Sparkles aria-hidden="true" />
                Practicar más con IA
              </Button>
              <Button
                type="button"
                size="lg"
                variant="ghost"
                onClick={() => setMode('read')}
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

  if (mode === 'ai') {
    return (
      <div className="space-y-5">
        <MobileBackButton
          onClick={() => {
            setMode('read');
            setAiQuiz(null);
          }}
          label="Volver al tema"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setMode('read');
              setAiQuiz(null);
            }}
            className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Volver al tema
          </button>
          <span className="text-xs font-semibold text-muted-foreground">
            {detail.title} · Práctica extra
          </span>
        </div>

        {generateQuiz.isPending && !aiQuiz ? (
          <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3 text-sm font-semibold text-muted-foreground">
            <Spinner />
            Preparando preguntas nuevas para ti…
          </div>
        ) : null}

        {aiError ? (
          <Card className="mx-auto max-w-xl py-0">
            <CardContent className="p-6 text-center">
              <Alert variant="destructive" className="text-left">
                <AlertTitle>No pudimos generar la práctica extra</AlertTitle>
                <AlertDescription>{aiError}</AlertDescription>
              </Alert>
              <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                <Button type="button" onClick={() => void startAiQuiz()}>
                  <RotateCcw aria-hidden="true" />
                  Intentar de nuevo
                </Button>
                <Button type="button" variant="ghost" onClick={() => setMode('read')}>
                  Volver al tema
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        {aiQuiz ? (
          <LibraryQuizRunner
            key={aiQuiz.quizId}
            questions={aiQuiz.questions}
            checkAnswer={(answer) => checkAi.mutateAsync(answer)}
            checkPending={checkAi.isPending}
            complete={(payload) => completeAi.mutateAsync(payload)}
            completePending={completeAi.isPending}
            heading="Práctica extra"
            allowRetry={false}
            renderSummaryActions={() => (
              <>
                <Button
                  type="button"
                  size="lg"
                  onClick={() => void startAiQuiz()}
                  disabled={generateQuiz.isPending}
                >
                  <Sparkles aria-hidden="true" />
                  Pedir otra práctica
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="ghost"
                  onClick={() => {
                    setMode('read');
                    setAiQuiz(null);
                  }}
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
            onClick={() => toggleFavorite.mutate(detail.slug)}
            disabled={toggleFavorite.isPending}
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
              onClick={() => setMode('quiz')}
            >
              Empezar cuestionario
              <ArrowRight aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => void startAiQuiz()}
            >
              <Sparkles aria-hidden="true" />
              Práctica con IA
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="pop-card py-0">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="module-mint flex size-11 shrink-0 items-center justify-center rounded-2xl text-foreground">
              <MessageCircle className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-xl leading-none font-semibold tracking-[-0.02em]">
                ¿Te quedó una duda?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Pregúntale al tutor sobre este tema y te responde con ejemplos y su
                pronunciación.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[
              {
                label: 'Explícame desde cero',
                question: `Explícame «${detail.title}» con palabras sencillas y un ejemplo.`,
              },
              {
                label: 'Dame más ejemplos',
                question: `Dame dos ejemplos nuevos de «${detail.title}» con su pronunciación.`,
              },
              {
                label: 'Error común',
                question: `¿Cuál es el error más común al usar «${detail.title}» y cómo lo evito?`,
              },
            ].map((suggestion) => (
              <button
                key={suggestion.label}
                type="button"
                onClick={() => setTutorQuestion(suggestion.question)}
                className="rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/25 hover:text-foreground"
              >
                {suggestion.label}
              </button>
            ))}
          </div>

          <form onSubmit={(event) => void handleAskTutor(event)} className="mt-4 space-y-3">
            <label htmlFor="library-tutor-question" className="sr-only">
              Tu pregunta sobre el tema
            </label>
            <textarea
              id="library-tutor-question"
              value={tutorQuestion}
              onChange={(event) => setTutorQuestion(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Ej.: ¿Cuándo uso did y cuándo uso was?"
              className="w-full resize-none rounded-2xl border border-input bg-background/70 px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">
                {tutorQuestion.length}/500
              </span>
              <Button
                type="submit"
                disabled={tutorQuestion.trim().length < 3 || askTutor.isPending}
              >
                {askTutor.isPending ? <Spinner /> : <Sparkles aria-hidden="true" />}
                Preguntar al tutor
              </Button>
            </div>
          </form>

          {tutorError ? (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>No pudimos responder</AlertTitle>
              <AlertDescription>{tutorError}</AlertDescription>
            </Alert>
          ) : null}

          {askTutor.data ? (
            <div className="mt-5 space-y-3 rounded-2xl border border-primary/15 bg-secondary/40 p-4">
              <p className="text-sm leading-relaxed font-semibold whitespace-pre-line text-foreground">
                {askTutor.data.answerEs}
              </p>
              {askTutor.data.examples.length > 0 ? (
                <div className="grid gap-2.5">
                  {askTutor.data.examples.map((example) => (
                    <SpokenExample
                      key={`${example.en}-${example.es}`}
                      example={{
                        en: example.en,
                        es: example.es,
                        ipa: example.ipa || '—',
                      }}
                    />
                  ))}
                </div>
              ) : null}
              <div className="flex items-center gap-2 pt-1 text-xs font-semibold text-muted-foreground">
                <Volume2 className="size-3.5" aria-hidden="true" />
                Toca el botón de cada ejemplo para escuchar la pronunciación.
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
