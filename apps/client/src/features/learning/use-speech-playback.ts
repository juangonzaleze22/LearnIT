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
  if (isNativePlatform || !text?.trim()) {
    return;
  }

  if (speechCache.has(text) || pendingSpeech.has(text)) {
    return;
  }

  void requestSpeech(text).catch(() => undefined);
}

type SetText = (value: string | null) => void;

interface SpeakContext {
  requestId: number;
  requestIdRef: { current: number };
  play: (speech: SynthesizedSpeech) => Promise<boolean>;
  stopLocal: () => void;
  stopPlayer: () => void;
  setActiveText: SetText;
  setError: SetText;
  setLoadingText: SetText;
}

async function tryNativeSpeech(
  text: string,
  speakLocalAsync: (text: string) => Promise<boolean>,
  context: SpeakContext,
): Promise<boolean> {
  context.stopPlayer();
  context.setActiveText(text);
  const started = await speakLocalAsync(text);

  if (context.requestId !== context.requestIdRef.current || started) {
    return true;
  }

  context.setActiveText(null);
  return false;
}

async function playCloudSpeech(text: string, context: SpeakContext): Promise<void> {
  let speech = speechCache.get(text);

  if (!speech) {
    context.setLoadingText(text);
    speech = await requestSpeech(text);
  }

  if (context.requestId !== context.requestIdRef.current) {
    return;
  }

  context.setLoadingText(null);
  context.stopLocal();
  context.setActiveText(text);
  const played = await context.play(speech);

  if (context.requestId !== context.requestIdRef.current) {
    return;
  }

  if (!played) {
    throw new Error('No pudimos reproducir el audio.');
  }
}

function recoverWithLocalSpeech(
  text: string,
  speechError: unknown,
  speakLocal: (text: string) => boolean,
  localSupported: boolean,
  context: SpeakContext,
): void {
  if (!localSupported || isNativePlatform) {
    context.setError(
      speechError instanceof ApiError
        ? speechError.message
        : 'No pudimos reproducir el audio.',
    );
    return;
  }

  if (speakLocal(text)) {
    context.setActiveText(text);
    return;
  }

  context.setError('No pudimos reproducir el audio.');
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
    speak: speakLocal,
    speakAsync: speakLocalAsync,
    stop: stopLocal,
    speaking: localSpeaking,
    supported: localSupported,
  } = useSpeech();
  const isSpeaking = isPlayingAudio || localSpeaking;

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    stopPlayer();
    stopLocal();
    setLoadingText(null);
    setActiveText(null);
  }, [stopLocal, stopPlayer]);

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
      const context: SpeakContext = {
        requestId,
        requestIdRef,
        play,
        stopLocal,
        stopPlayer,
        setActiveText,
        setError,
        setLoadingText,
      };

      if (isNativePlatform && localSupported) {
        const handled = await tryNativeSpeech(text, speakLocalAsync, context);

        if (handled) {
          return;
        }
      }

      try {
        await playCloudSpeech(text, context);
      } catch (speechError) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setActiveText(null);
        recoverWithLocalSpeech(
          text,
          speechError,
          speakLocal,
          localSupported,
          context,
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setLoadingText(null);
        }
      }
    },
    [
      activeText,
      isSpeaking,
      localSupported,
      play,
      speakLocal,
      speakLocalAsync,
      stop,
      stopLocal,
      stopPlayer,
    ],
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
