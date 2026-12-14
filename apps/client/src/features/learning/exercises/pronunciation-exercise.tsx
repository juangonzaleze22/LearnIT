import { Mic, Square, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/features/auth/auth-api';
import { isNativePlatform } from '@/features/auth/platform';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';

import type { PronunciationContent } from '../types';
import { assessPronunciation } from '../pronunciation';
import { transcribePronunciation } from '../pronunciation-api';
import type { PronunciationAssessment } from '../pronunciation';
import { useSpeech } from '../use-speech';
import { prefetchSpeech, useSpeechPlayback } from '../use-speech-playback';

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
  const browserSpeech = useSpeech();
  const ttsSpeech = useSpeechPlayback();
  const recorder = usePcmRecorder();
  const [processing, setProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const audioText = content.audioText ?? content.targetPhrase;
  const usesTts = !browserSpeech.supported;
  const speaking = usesTts
    ? ttsSpeech.isSpeaking && ttsSpeech.activeText === audioText
    : browserSpeech.speaking;
  const loadingAudio = usesTts && ttsSpeech.loadingText === audioText;
  const audioSupported = usesTts ? true : browserSpeech.supported;
  const speechError = usesTts ? ttsSpeech.error : null;
  const busy = processing || recorder.recording;

  useEffect(() => {
    if (isNativePlatform) {
      prefetchSpeech(audioText);
    }
  }, [audioText]);

  function handleListen() {
    if (usesTts) {
      void ttsSpeech.speak(audioText);
      return;
    }

    browserSpeech.speak(audioText);
  }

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
            onClick={handleListen}
            disabled={!audioSupported || disabled || busy || loadingAudio}
          >
            {loadingAudio ? <Spinner /> : <Volume2 aria-hidden="true" />}
            {loadingAudio
              ? 'Cargando audio…'
              : speaking
                ? 'Reproduciendo…'
                : 'Escuchar'}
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

        {localError ?? recorder.error ?? speechError ? (
          <p className="mt-4 text-xs font-semibold text-destructive">
            {localError ?? recorder.error ?? speechError}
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
