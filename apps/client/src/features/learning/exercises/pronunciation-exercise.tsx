import { Mic, Volume2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { PronunciationContent } from '../types';
import { assessPronunciation } from '../pronunciation';
import { useSpeech } from '../use-speech';
import { useSpeechRecognition } from '../use-speech-recognition';

export function PronunciationExercise({
  content,
  disabled,
  onResult,
  onSkip,
}: {
  content: PronunciationContent;
  disabled: boolean;
  onResult: (result: {
    isCorrect: boolean;
    transcript: string;
    tip: string;
  }) => void;
  onSkip: () => void;
}) {
  const speech = useSpeech();
  const recognition = useSpeechRecognition();
  const audioText = content.audioText ?? content.targetPhrase;

  async function handleSpeak() {
    const transcript = await recognition.transcribe('en-US');

    if (!transcript) {
      return;
    }

    onResult(assessPronunciation(content.targetPhrase, transcript));
  }

  return (
    <div className="text-center">
      <div className="rounded-2xl border border-border bg-background/60 p-5 sm:p-7">
        <p className="text-xs font-bold tracking-[0.14em] text-primary uppercase">
          Di esta frase en inglés
        </p>
        <p className="mt-3 font-display text-2xl leading-snug font-semibold tracking-[-0.02em] text-balance sm:text-3xl">
          {content.targetPhrase}
        </p>
        {content.translationEs ? (
          <p className="mt-2 text-xs font-semibold text-muted-foreground">
            {content.translationEs}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => speech.speak(audioText)}
            disabled={!speech.supported || disabled}
          >
            <Volume2 aria-hidden="true" />
            {speech.speaking ? 'Reproduciendo…' : 'Escuchar'}
          </Button>
          <Button
            type="button"
            onClick={() => void handleSpeak()}
            disabled={!recognition.supported || recognition.listening || disabled}
          >
            {recognition.listening ? <Spinner /> : <Mic aria-hidden="true" />}
            {recognition.listening ? 'Escuchando…' : 'Decir frase'}
          </Button>
        </div>

        {!recognition.supported ? (
          <p className="mt-4 text-xs leading-relaxed font-semibold text-muted-foreground">
            Este navegador no permite evaluar la voz. Puedes omitir esta práctica y seguir.
          </p>
        ) : null}

        {recognition.error ? (
          <p className="mt-4 text-xs font-semibold text-destructive">{recognition.error}</p>
        ) : null}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-3"
        onClick={onSkip}
        disabled={disabled}
      >
        No puedo hablar ahora
      </Button>
    </div>
  );
}
