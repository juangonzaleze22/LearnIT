import { useCallback, useEffect, useRef, useState } from 'react';

import { createWavFromChunks } from '@/lib/audio/wav';

interface ActiveRecording {
  stream: MediaStream;
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  processor: AudioNode;
  cleanup: () => void;
  chunks: Float32Array[];
  sourceRate: number;
  timer: ReturnType<typeof setInterval>;
  timeout: ReturnType<typeof setTimeout>;
}

interface StartRecordingResult {
  started: boolean;
  error: string | null;
}

async function createInputProcessor(
  context: AudioContext,
  onChunk: (chunk: Float32Array) => void,
): Promise<{ node: AudioNode; cleanup: () => void }> {
  if (context.audioWorklet && typeof AudioWorkletNode !== 'undefined') {
    try {
      await context.audioWorklet.addModule('/audio/pcm-recorder.js');
      const worklet = new AudioWorkletNode(context, 'pcm-recorder');
      worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
        onChunk(event.data);
      };

      return {
        node: worklet,
        cleanup: () => {
          worklet.port.onmessage = null;
        },
      };
    } catch {
      // Older WebViews fall back to ScriptProcessorNode.
    }
  }

  const processor = context.createScriptProcessor(4096, 1, 1);
  processor.onaudioprocess = (event) => {
    onChunk(new Float32Array(event.inputBuffer.getChannelData(0)));
  };

  return {
    node: processor,
    cleanup: () => {
      processor.onaudioprocess = null;
    },
  };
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
    active.cleanup();
    active.source.disconnect();
    active.processor.disconnect();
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

  const start = useCallback(async (): Promise<StartRecordingResult> => {
    setError(null);

    if (recordingRef.current) {
      return { started: true, error: null };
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
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const chunks: Float32Array[] = [];
      const { node: processor, cleanup } = await createInputProcessor(
        context,
        (chunk) => {
          chunks.push(chunk);
        },
      );

      source.connect(processor);
      processor.connect(context.destination);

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
        processor,
        cleanup,
        chunks,
        sourceRate: context.sampleRate,
        timer,
        timeout,
      };
      setSeconds(0);
      setRecording(true);
      return { started: true, error: null };
    } catch {
      const message =
        typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia
          ? 'Este dispositivo no permite grabar audio.'
          : 'No pudimos acceder al micrófono. Revisa los permisos e inténtalo de nuevo.';
      setError(message);
      return { started: false, error: message };
    }
  }, []);

  useEffect(() => {
    return () => {
      const active = recordingRef.current;

      if (active) {
        clearInterval(active.timer);
        clearTimeout(active.timeout);
        active.cleanup();
        active.source.disconnect();
        active.processor.disconnect();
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
