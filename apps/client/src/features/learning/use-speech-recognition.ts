import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechAlternative {
  transcript: string;
}

interface SpeechResult {
  0: SpeechAlternative;
  length: number;
}

interface SpeechResultList {
  0: SpeechResult;
  length: number;
}

interface SpeechEvent extends Event {
  results: SpeechResultList;
}

interface SpeechErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return (
    (window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    }).SpeechRecognition ??
    (window as typeof window & {
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    }).webkitSpeechRecognition ??
    null
  );
}

export function useSpeechRecognition() {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const constructor = getRecognitionConstructor();
  const supported = Boolean(constructor);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const transcribe = useCallback(
    (lang = 'en-US') =>
      new Promise<string | null>((resolve) => {
        if (!constructor) {
          setError('Tu navegador no permite reconocer voz.');
          resolve(null);
          return;
        }

        recognitionRef.current?.abort();
        setError(null);
        setListening(true);

        const recognition = new constructor();
        recognitionRef.current = recognition;
        recognition.lang = lang;
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        let settled = false;
        const finish = (value: string | null) => {
          if (settled) {
            return;
          }

          settled = true;
          recognitionRef.current = null;
          setListening(false);
          resolve(value);
        };

        recognition.onresult = (event) => {
          const transcript = event.results[0]?.[0]?.transcript?.trim() ?? '';
          finish(transcript || null);
        };
        recognition.onerror = (event) => {
          setError(
            event.error === 'not-allowed'
              ? 'Necesitamos permiso para usar el micrófono.'
              : 'No pudimos escuchar. Inténtalo otra vez.',
          );
          finish(null);
        };
        recognition.onend = () => finish(null);

        try {
          recognition.start();
        } catch {
          setError('No pudimos activar el micrófono.');
          finish(null);
        }
      }),
    [constructor],
  );

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  return { transcribe, stop, listening, error, supported };
}
