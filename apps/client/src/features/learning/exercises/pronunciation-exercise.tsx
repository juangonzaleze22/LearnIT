import { Mic, Square, Volume2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';

import type { PronunciationContent } from '../types';
import { assessPronunciation } from '../pronunciation';
import { transcribePronunciation } from '../pronunciation-api';
import type { PronunciationAssessment } from '../pronunciation';
import { useSpeech } from '../use-speech';

export function PronunciationExercise({
  content,
  disabled,
  onResult,
  onSkip,
}: {
  content: PronunciationContent;
  disabled: boolean;
  onResult: (result: PronunciationAssessment) => void;
  onSkip: () => void;
}) {
  const speech = useSpeech();
  const recorder = usePcmRecorder();
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const audioText = content.audioText ?? content.targetPhrase;
  const busy = processing || recorder.recording;

  async function handleRecord() {
    if (disabled || processing) {
      return;
    }

    setLocalError(null);

    if (!recorder.recording) {
      await recorder.start();
      return;
    }

    const audio = await recorder.stop();

    if (!audio) {
      setLocalError('No se grabó audio. Inténtalo otra vez.');
      return;
    }

    setProcessing(true);

    try {
      const { transcript } = await transcribePronunciation(
        audio,
        content.targetPhrase,
      );
      onResult(assessPronunciation(content.targetPhrase, transcript));
    } catch (error) {
      setLocalError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos evaluar tu pronunciación. Inténtalo otra vez.',
      );
    } finally {
      setProcessing(false);
    }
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
            disabled={!speech.supported || disabled || busy}
          >
            <Volume2 aria-hidden="true" />
            {speech.speaking ? 'Reproduciendo…' : 'Escuchar'}
          </Button>
          <Button
            type="button"
            onClick={() => void handleRecord()}
            disabled={disabled || processing}
          >
            {processing ? (
              <Spinner />
            ) : recorder.recording ? (
              <Square aria-hidden="true" />
            ) : (
              <Mic aria-hidden="true" />
            )}
            {processing
              ? 'Evaluando…'
              : recorder.recording
                ? 'Detener'
                : 'Decir frase'}
          </Button>
        </div>

        {recorder.recording ? (
          <p className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-destructive">
            <span className="size-2 animate-pulse rounded-full bg-destructive" />
            Grabando… {recorder.seconds}s
          </p>
        ) : null}

        {localError ?? recorder.error ? (
          <p className="mt-4 text-xs font-semibold text-destructive">
            {localError ?? recorder.error}
          </p>
        ) : null}

        <p className="mt-4 text-[0.68rem] leading-relaxed text-muted-foreground">
          Habla claro y toca Detener al terminar. No guardamos tu grabación.
        </p>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-3"
        onClick={onSkip}
        disabled={disabled || busy}
      >
        No puedo hablar ahora
      </Button>
    </div>
  );
}
