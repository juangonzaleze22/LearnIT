import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';

import { MAX_RECORDING_SECONDS, type SubmitState } from './speaking-format';
import { useCountdown } from './use-countdown';

export function useSpeakingRecorder(input: {
  endsAt: number;
  submitState: SubmitState;
  onSubmit: (audio: Blob) => void | Promise<unknown>;
}) {
  const { endsAt, submitState, onSubmit } = input;
  const recorder = usePcmRecorder();
  const remaining = useCountdown(endsAt);
  const reducedMotion = useReducedMotion();
  const [localError, setLocalError] = useState<string | null>(null);
  const finishingRef = useRef(false);
  const submittedRef = useRef(false);
  const busy = submitState !== 'idle' || recorder.recording;

  const finishRecording = useCallback(async () => {
    if (finishingRef.current || submittedRef.current || !recorder.recording) {
      return;
    }

    finishingRef.current = true;
    setLocalError(null);
    const blob = await recorder.stop();

    if (!blob || blob.size <= 44) {
      finishingRef.current = false;
      setLocalError('No se grabó audio. Inténtalo otra vez.');
      return;
    }

    submittedRef.current = true;

    try {
      await onSubmit(blob);
    } finally {
      finishingRef.current = false;
    }
  }, [onSubmit, recorder]);

  useEffect(() => {
    if (!recorder.recording) {
      return;
    }

    if (remaining <= 800 || recorder.seconds >= MAX_RECORDING_SECONDS) {
      const timer = window.setTimeout(() => {
        void finishRecording();
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [finishRecording, recorder.recording, recorder.seconds, remaining]);

  useEffect(() => {
    if (submitState === 'idle' && !recorder.recording) {
      submittedRef.current = false;
    }
  }, [recorder.recording, submitState]);

  async function handleMic() {
    if (submitState !== 'idle') {
      return;
    }

    if (recorder.recording) {
      await finishRecording();
      return;
    }

    if (busy || remaining <= 0) {
      return;
    }

    setLocalError(null);
    const started = await recorder.start();

    if (!started.started) {
      setLocalError(started.error ?? 'No pudimos acceder al micrófono.');
    }
  }

  const recordingSeconds = Math.min(
    MAX_RECORDING_SECONDS,
    Math.max(0, Math.floor(recorder.seconds)),
  );

  return {
    recorder,
    remaining,
    reducedMotion,
    localError,
    busy,
    recordingSeconds,
    handleMic,
  };
}
