import { useCallback, useState } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import { synthesizeSpeech } from '@/features/scenes/scene-api';
import type { SynthesizedSpeech } from '@/features/scenes/types';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';

import { useSpeech } from './use-speech';

const speechCache = new Map<string, SynthesizedSpeech>();

export function useSpeechPlayback() {
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [activeText, setActiveText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    stopPlayer();
    stopBrowser();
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

      setError(null);

      try {
        let speech = speechCache.get(text);

        if (!speech) {
          setLoadingText(text);
          speech = await synthesizeSpeech(text);
          speechCache.set(text, speech);
        }

        stopBrowser();
        setActiveText(text);
        const played = await play(speech);

        if (!played) {
          throw new Error('No pudimos reproducir el audio.');
        }
      } catch (speechError) {
        setActiveText(null);

        if (browserSupported) {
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
        setLoadingText(null);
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
