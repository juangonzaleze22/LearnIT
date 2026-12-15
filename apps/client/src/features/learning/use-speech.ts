import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

import { isNativePlatform } from '@/features/auth/platform';

const SPEECH_LANG = 'en-US';
const SPEECH_RATE = 0.9;
const SPEECH_PITCH = 1;

export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const nativeRequestRef = useRef(0);
  const webSupported =
    typeof window !== 'undefined' &&
    !isNativePlatform &&
    'speechSynthesis' in window;
  const supported = isNativePlatform || webSupported;

  useEffect(() => {
    return () => {
      if (webSupported) {
        window.speechSynthesis.cancel();
      }

      if (isNativePlatform) {
        void TextToSpeech.stop().catch(() => undefined);
      }
    };
  }, [webSupported]);

  const stop = useCallback(() => {
    nativeRequestRef.current += 1;

    if (isNativePlatform) {
      void TextToSpeech.stop().catch(() => undefined);
      setSpeaking(false);
      return;
    }

    if (!webSupported) {
      return;
    }

    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, [webSupported]);

  const speakNative = useCallback(async (text: string, lang: string) => {
    if (!text.trim()) {
      return false;
    }

    const requestId = ++nativeRequestRef.current;
    setSpeaking(true);

    try {
      await TextToSpeech.speak({
        text,
        lang,
        rate: SPEECH_RATE,
        pitch: SPEECH_PITCH,
        volume: 1,
        queueStrategy: QueueStrategy.Flush,
      });
      return true;
    } catch {
      return false;
    } finally {
      if (nativeRequestRef.current === requestId) {
        setSpeaking(false);
      }
    }
  }, []);

  const speak = useCallback(
    (text: string, lang = SPEECH_LANG) => {
      if (!text.trim()) {
        return false;
      }

      if (isNativePlatform) {
        void speakNative(text, lang);
        return true;
      }

      if (!webSupported) {
        return false;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = SPEECH_RATE;
      utterance.pitch = SPEECH_PITCH;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      utteranceRef.current = utterance;
      setSpeaking(true);
      window.speechSynthesis.speak(utterance);

      return true;
    },
    [speakNative, webSupported],
  );

  const speakAsync = useCallback(
    async (text: string, lang = SPEECH_LANG) => {
      if (isNativePlatform) {
        return speakNative(text, lang);
      }

      return speak(text, lang);
    },
    [speak, speakNative],
  );

  return { speak, speakAsync, stop, speaking, supported };
}
