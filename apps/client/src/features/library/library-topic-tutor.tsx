import { MessageCircle, Sparkles, Volume2 } from 'lucide-react';
import type { FormEvent } from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { SpokenExample } from '@/features/library/library-content';
import type { LibraryTopicPageState } from '@/features/library/use-library-topic-page';

function TutorSuggestions({
  title,
  onSelect,
}: {
  title: string;
  onSelect: (question: string) => void;
}) {
  const suggestions = [
    {
      label: 'Explícame desde cero',
      question: `Explícame «${title}» con palabras sencillas y un ejemplo.`,
    },
    {
      label: 'Dame más ejemplos',
      question: `Dame dos ejemplos nuevos de «${title}» con su pronunciación.`,
    },
    {
      label: 'Error común',
      question: `¿Cuál es el error más común al usar «${title}» y cómo lo evito?`,
    },
  ];

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {suggestions.map((suggestion) => (
        <button
          key={suggestion.label}
          type="button"
          onClick={() => onSelect(suggestion.question)}
          className="rounded-full border border-border bg-background/70 px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:border-primary/25 hover:text-foreground"
        >
          {suggestion.label}
        </button>
      ))}
    </div>
  );
}

function TutorForm({
  question,
  onChange,
  onSubmit,
  pending,
}: {
  question: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  pending: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3">
      <label htmlFor="library-tutor-question" className="sr-only">
        Tu pregunta sobre el tema
      </label>
      <textarea
        id="library-tutor-question"
        value={question}
        onChange={(event) => onChange(event.target.value)}
        maxLength={500}
        rows={3}
        placeholder="Ej.: ¿Cuándo uso did y cuándo uso was?"
        className="w-full resize-none rounded-2xl border border-input bg-background/70 px-4 py-3 text-sm font-semibold outline-none placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-muted-foreground">
          {question.length}/500
        </span>
        <Button type="submit" disabled={question.trim().length < 3 || pending}>
          {pending ? <Spinner /> : <Sparkles aria-hidden="true" />}
          Preguntar al tutor
        </Button>
      </div>
    </form>
  );
}

function TutorAnswer({
  answer,
}: {
  answer: {
    answerEs: string;
    examples: Array<{ en: string; es: string; ipa: string }>;
  };
}) {
  return (
    <div className="mt-5 space-y-3 rounded-2xl border border-primary/15 bg-secondary/40 p-4">
      <p className="text-sm leading-relaxed font-semibold whitespace-pre-line text-foreground">
        {answer.answerEs}
      </p>
      {answer.examples.length > 0 ? (
        <div className="grid gap-2.5">
          {answer.examples.map((example) => (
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
  );
}

export function LibraryTutorCard({ page, title }: { page: LibraryTopicPageState; title: string }) {
  return (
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

        <TutorSuggestions title={title} onSelect={page.setTutorQuestion} />

        <TutorForm
          question={page.tutorQuestion}
          onChange={page.setTutorQuestion}
          onSubmit={(event) => void page.handleAskTutor(event)}
          pending={page.askTutor.isPending}
        />

        {page.tutorError ? (
          <Alert variant="destructive" className="mt-4">
            <AlertTitle>No pudimos responder</AlertTitle>
            <AlertDescription>{page.tutorError}</AlertDescription>
          </Alert>
        ) : null}

        {page.askTutor.data ? (
          <TutorAnswer
            answer={{
              answerEs: page.askTutor.data.answerEs,
              examples: page.askTutor.data.examples,
            }}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
