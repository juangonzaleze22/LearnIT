import { useCallback, useEffect, useRef, useState } from 'react';

import { createWavFromChunks } from '@/lib/audio/wav';

interface ActiveRecording {
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  worklet: AudioWorkletNode;
  chunks: Float32Array[];
  sourceRate: number;
  timer: ReturnType<typeof setInterval>;
  timeout: ReturnType<typeof setTimeout>;
}

export function usePcmRecorder() {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recordingRef = useRef<ActiveRecording | null>(null);
  const stopRef = useRef<(() => Promise<Blob | null>) | null>(null);

  const stop = useCallback(async (): Promise<Blob | null> => {
    const active = recordingRef.current;

    if (!active) {
      return null;
    }

    recordingRef.current = null;
    clearInterval(active.timer);
    clearTimeout(active.timeout);
    active.worklet.port.onmessage = null;
    active.source.disconnect();
    active.worklet.disconnect();
    active.stream.getTracks().forEach((track) => track.stop());
    await active.context.close().catch(() => undefined);
    setRecording(false);

    if (active.chunks.length === 0) {
      return null;
    }

    return createWavFromChunks(active.chunks, active.sourceRate);
  }, []);

  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  const start = useCallback(async (): Promise<boolean> => {
    setError(null);

    if (recordingRef.current) {
      return true;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const context = new AudioContext();
      await context.audioWorklet.addModule('/audio/pcm-recorder.js');
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const worklet = new AudioWorkletNode(context, 'pcm-recorder');
      const chunks: Float32Array[] = [];

      worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
        chunks.push(event.data);
      };
      source.connect(worklet);
      worklet.connect(context.destination);

      const timer = setInterval(() => {
        const active = recordingRef.current;

        if (active) {
          setSeconds(Math.min(30, Math.floor((context.currentTime - 0) / 1)));
        }
      }, 250);
      const timeout = setTimeout(() => {
        void stopRef.current?.();
      }, 30_000);

      recordingRef.current = {
        stream,
        context,
        source,
        worklet,
        chunks,
        sourceRate: context.sampleRate,
        timer,
        timeout,
      };
      setSeconds(0);
      setRecording(true);
      return true;
    } catch {
      setError(
        'No pudimos acceder al micrófono. Revisa los permisos e inténtalo de nuevo.',
      );
      return false;
    }
  }, []);

  useEffect(() => {
    return () => {
      const active = recordingRef.current;

      if (active) {
        active.stream.getTracks().forEach((track) => track.stop());
        void active.context.close().catch(() => undefined);
      }
    };
  }, []);

  return {
    recording,
    seconds,
    error,
    start,
    stop,
  };
}
