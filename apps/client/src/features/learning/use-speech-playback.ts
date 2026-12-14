import { useCallback, useRef, useState } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import { isNativePlatform } from '@/features/auth/platform';
import { synthesizeSpeech } from '@/features/scenes/scene-api';
import type { SynthesizedSpeech } from '@/features/scenes/types';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';

import { useSpeech } from './use-speech';

const speechCache = new Map<string, SynthesizedSpeech>();
const pendingSpeech = new Map<string, Promise<SynthesizedSpeech>>();

function requestSpeech(text: string): Promise<SynthesizedSpeech> {
  const cached = speechCache.get(text);

  if (cached) {
    return Promise.resolve(cached);
  }

  const pending = pendingSpeech.get(text);

  if (pending) {
    return pending;
  }

  const request = synthesizeSpeech(text)
    .then((speech) => {
      speechCache.set(text, speech);
      return speech;
    })
    .finally(() => {
      pendingSpeech.delete(text);
    });

  pendingSpeech.set(text, request);
  return request;
}

export function prefetchSpeech(text: string | null | undefined): void {
  if (!text?.trim()) {
    return;
  }

  if (speechCache.has(text) || pendingSpeech.has(text)) {
    return;
  }

  void requestSpeech(text).catch(() => undefined);
}

export function useSpeechPlayback() {
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [activeText, setActiveText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const {
    play,
    stop: stopPlayer,
    isSpeaking: isPlayingAudio,
  } = useSpeechPlayer(() => setActiveText(null));
  const {
    speak: speakWithBrowser,
    stop: stopBrowser,
    speaking: browserSpeaking,
    supported: browserSupported,
  } = useSpeech();
  const isSpeaking = isPlayingAudio || browserSpeaking;

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    stopPlayer();
    stopBrowser();
    setLoadingText(null);
    setActiveText(null);
  }, [stopBrowser, stopPlayer]);

  const speak = useCallback(
    async (text: string) => {
      if (!text.trim()) {
        return;
      }

      if (activeText === text && isSpeaking) {
        stop();
        return;
      }

      const requestId = ++requestIdRef.current;
      setError(null);
      setLoadingText(null);

      try {
        let speech = speechCache.get(text);

        if (!speech) {
          setLoadingText(text);
          speech = await requestSpeech(text);
        }

        if (requestId !== requestIdRef.current) {
          return;
        }

        setLoadingText(null);
        stopBrowser();
        setActiveText(text);
        const played = await play(speech);

        if (requestId !== requestIdRef.current) {
          return;
        }

        if (!played) {
          throw new Error('No pudimos reproducir el audio.');
        }
      } catch (speechError) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setActiveText(null);

        if (browserSupported && !isNativePlatform) {
          const started = speakWithBrowser(text);

          if (started) {
            setActiveText(text);
          } else {
            setError('No pudimos reproducir el audio.');
          }
        } else {
          setError(
            speechError instanceof ApiError
              ? speechError.message
              : 'No pudimos reproducir el audio.',
          );
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoadingText(null);
        }
      }
    },
    [activeText, browserSupported, isSpeaking, play, speakWithBrowser, stop, stopBrowser],
  );

  return {
    speak,
    stop,
    loadingText,
    activeText,
    isSpeaking,
    error,
  };
}
