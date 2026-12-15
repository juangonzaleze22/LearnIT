import { Sparkles, Volume2 } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { cleanWord } from './scene-call-helpers';
import type { SceneTurn, SynthesizedSpeech } from './types';

export function WordButtons({
  text,
  onWord,
  tone = 'light',
}: {
  text: string;
  onWord: (term: string, sentence: string) => void;
  tone?: 'light' | 'dark';
}) {
  return (
    <span>
      {text.split(/(\s+)/).map((token, index) => {
        const clean = cleanWord(token);

        if (!clean) {
          return <span key={`${token}-${index}`}>{token}</span>;
        }

        return (
          <button
            key={`${token}-${index}`}
            type="button"
            onClick={() => onWord(clean, text)}
            className={
              tone === 'dark'
                ? 'rounded px-0.5 underline decoration-transparent underline-offset-2 transition-colors hover:bg-white/10 hover:decoration-white/30'
                : 'rounded px-0.5 underline decoration-transparent underline-offset-2 transition-colors hover:bg-primary/8 hover:decoration-primary/40'
            }
          >
            {token}
          </button>
        );
      })}
    </span>
  );
}

export function AgentSubtitles({
  text,
  speech,
  activeWord,
  focusTerms = [],
  onWord,
}: {
  text: string;
  speech: SynthesizedSpeech | null;
  activeWord: number;
  focusTerms?: string[];
  onWord: (term: string, sentence: string) => void;
}) {
  const timestamps = speech?.wordTimestamps ?? [];
  const words =
    timestamps.length > 0
      ? timestamps
      : text
          .split(/\s+/)
          .filter(Boolean)
          .map((word, index) => ({ word, start: index, end: index + 1 }));
  const focusWords = new Set(
    focusTerms
      .flatMap((term) => term.toLowerCase().match(/[a-z']+/g) ?? [])
      .filter((word) => word.length > 3),
  );

  return (
    <span
      className="inline text-lg leading-relaxed font-semibold text-pretty text-foreground sm:text-xl"
      aria-label={text}
    >
      {words.map((timestamp, index) => {
        const clean = cleanWord(timestamp.word);
        const isFocus = clean.length > 0 && focusWords.has(clean.toLowerCase());

        return (
          <button
            key={`${timestamp.word}-${index}`}
            type="button"
            onClick={() => clean && onWord(clean, text)}
            className={cn(
              'rounded-md px-0.5 transition-colors',
              activeWord === index
                ? 'bg-primary/10 text-primary'
                : isFocus
                  ? 'font-bold text-primary hover:bg-secondary'
                  : 'hover:bg-secondary',
            )}
          >
            {timestamp.word}
          </button>
        );
      })}
    </span>
  );
}

function CorrectionCard({
  correction,
  onWord,
}: {
  correction: {
    original: string;
    better: string;
    explanationEs: string;
  };
  onWord: (term: string, sentence: string) => void;
}) {
  return (
    <div className="rounded-xl border bg-background px-3 py-2.5">
      <p className="text-xs text-muted-foreground line-through">{correction.original}</p>
      <p className="mt-1 text-sm font-semibold text-foreground">
        <WordButtons text={correction.better} onWord={onWord} />
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {correction.explanationEs}
      </p>
    </div>
  );
}

export function FeedbackPanel({
  turn,
  onWord,
}: {
  turn: SceneTurn;
  onWord: (term: string, sentence: string) => void;
}) {
  const { feedback } = turn;

  return (
    <Card className="border-primary/15 py-0">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[0.65rem] font-bold tracking-[0.13em] text-muted-foreground uppercase">
              Feedback de este turno
            </p>
            <p className="mt-1 text-sm leading-relaxed text-foreground">
              {feedback.overallEs}
            </p>
          </div>
        </div>

        {feedback.naturalVersion ? (
          <div className="rounded-xl border bg-background p-3">
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Una versión más natural
            </p>
            <p className="mt-1 text-sm leading-relaxed">
              <WordButtons text={feedback.naturalVersion} onWord={onWord} />
            </p>
          </div>
        ) : null}

        {feedback.corrections.length > 0 ? (
          <div className="space-y-2">
            {feedback.corrections.map((correction) => (
              <CorrectionCard
                key={`${correction.original}-${correction.better}`}
                correction={correction}
                onWord={onWord}
              />
            ))}
          </div>
        ) : null}

        {feedback.pronunciationNotes.length > 0 ? (
          <div>
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Pronunciación
            </p>
            <div className="mt-2 space-y-2">
              {feedback.pronunciationNotes.map((note) => (
                <div
                  key={`${note.word}-${note.observationEs}`}
                  className="rounded-xl bg-muted px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onWord(cleanWord(note.word), turn.userTranscript)}
                    className="text-sm font-semibold text-foreground underline decoration-transparent underline-offset-2 transition-colors hover:decoration-primary/40"
                  >
                    {note.word}
                  </button>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {note.observationEs} {note.practiceTipEs}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {feedback.wordsToReview.length > 0 ? (
          <div>
            <p className="text-[0.6rem] font-bold tracking-wider text-muted-foreground uppercase">
              Para repasar
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {feedback.wordsToReview.map((word) => (
                <button
                  key={word.term}
                  type="button"
                  onClick={() => onWord(word.term, turn.userTranscript)}
                  className="flex items-center gap-2 rounded-full border bg-secondary/60 px-3 py-1.5 text-left transition-colors hover:border-primary/30 hover:bg-secondary"
                >
                  <span className="text-xs font-bold text-foreground">{word.term}</span>
                  <span className="text-[0.68rem] text-muted-foreground">
                    {word.translationEs}
                  </span>
                  <Volume2 className="size-3.5 text-primary" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
