import { useCallback, useEffect, useRef, useState } from 'react';

import type { SynthesizedSpeech, WordTimestamp } from './types';

function decodePcm(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(Math.floor(bytes.byteLength / 2));

  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = view.getInt16(index * 2, true) / 0x8000;
  }

  return samples;
}

export function useSpeechPlayer(onPlaybackEnd?: () => void) {
  const onPlaybackEndRef = useRef(onPlaybackEnd);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const frameRef = useRef<number | null>(null);
  const playbackRef = useRef<{
    active: boolean;
    startedAt: number;
    timestamps: WordTimestamp[];
  } | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);

  useEffect(() => {
    onPlaybackEndRef.current = onPlaybackEnd;
  }, [onPlaybackEnd]);

  const stop = useCallback(() => {
    const playback = playbackRef.current;

    if (playback) {
      playback.active = false;
    }

    playbackRef.current = null;
    sourceRef.current?.stop();

    try {
      sourceRef.current?.disconnect();
    } catch {
      // The source may have already finished.
    }

    sourceRef.current = null;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    setIsSpeaking(false);
    setCurrentWordIndex(-1);
  }, []);

  const play = useCallback(async (speech: SynthesizedSpeech) => {
    stop();

    try {
      const context = contextRef.current ?? new AudioContext();
      contextRef.current = context;
      await context.resume();
      const samples = decodePcm(speech.audioBase64);
      const buffer = context.createBuffer(1, samples.length, speech.sampleRate);
      buffer.copyToChannel(samples, 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      sourceRef.current = source;
      const startedAt = context.currentTime + 0.2;
      const playback = {
        active: true,
        startedAt,
        timestamps: speech.wordTimestamps,
      };
      playbackRef.current = playback;
      let previousIndex = -1;
      setIsSpeaking(true);
      setCurrentWordIndex(-1);

      const tick = () => {
        if (!playback.active) {
          return;
        }

        const elapsed = context.currentTime - startedAt;
        const nextIndex = playback.timestamps.findIndex(
          (timestamp) => elapsed >= timestamp.start && elapsed < timestamp.end,
        );

        if (nextIndex !== previousIndex) {
          previousIndex = nextIndex;
          setCurrentWordIndex(nextIndex);
        }

        frameRef.current = requestAnimationFrame(tick);
      };
      frameRef.current = requestAnimationFrame(tick);
      source.onended = () => {
        if (!playback.active) {
          return;
        }

        playback.active = false;
        sourceRef.current = null;

        if (frameRef.current !== null) {
          cancelAnimationFrame(frameRef.current);
          frameRef.current = null;
        }

        setIsSpeaking(false);
        setCurrentWordIndex(-1);
        onPlaybackEndRef.current?.();
      };
      source.start(startedAt);
      return true;
    } catch {
      stop();
      return false;
    }
  }, [stop]);

  useEffect(() => {
    return () => {
      stop();
      void contextRef.current?.close().catch(() => undefined);
    };
  }, [stop]);

  return {
    play,
    stop,
    isSpeaking,
    currentWordIndex,
  };
}
