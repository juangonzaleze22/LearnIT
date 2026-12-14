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

interface PlaybackState {
  active: boolean;
  startedAt: number;
  timestamps: WordTimestamp[];
}

interface StreamState {
  active: boolean;
  context: AudioContext;
  sampleRate: number;
  nextStartTime: number;
  startedAt: number | null;
  sources: Set<AudioBufferSourceNode>;
  ended: boolean;
  timestamps: WordTimestamp[];
  frame: number | null;
  previousIndex: number;
}

export interface SpeechStream {
  push: (base64: string, sampleRate: number) => void;
  setTimestamps: (timestamps: WordTimestamp[]) => void;
  end: () => void;
  stop: () => void;
}

export function useSpeechPlayer(onPlaybackEnd?: () => void) {
  const onPlaybackEndRef = useRef(onPlaybackEnd);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const frameRef = useRef<number | null>(null);
  const playbackRef = useRef<PlaybackState | null>(null);
  const streamRef = useRef<StreamState | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);

  useEffect(() => {
    onPlaybackEndRef.current = onPlaybackEnd;
  }, [onPlaybackEnd]);

  const ensureContext = useCallback(() => {
    let context = contextRef.current;

    if (!context || context.state === 'closed') {
      context = new AudioContext();
      contextRef.current = context;
    }

    void context.resume().catch(() => undefined);
    return context;
  }, []);

  const stopStream = useCallback(() => {
    const stream = streamRef.current;

    if (!stream) {
      return;
    }

    stream.active = false;
    stream.ended = true;

    for (const source of stream.sources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // The source may have already ended.
      }
    }

    stream.sources.clear();

    if (stream.frame !== null) {
      cancelAnimationFrame(stream.frame);
      stream.frame = null;
    }

    streamRef.current = null;
  }, []);

  const stop = useCallback(() => {
    const playback = playbackRef.current;

    if (playback) {
      playback.active = false;
    }

    playbackRef.current = null;

    try {
      sourceRef.current?.stop();
    } catch {
      // The source may have already finished.
    }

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

    stopStream();

    setIsSpeaking(false);
    setCurrentWordIndex(-1);
  }, [stopStream]);

  const play = useCallback(
    async (speech: SynthesizedSpeech) => {
      stop();

      try {
        const context = ensureContext();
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
    },
    [ensureContext, stop],
  );

  const startStream = useCallback((): SpeechStream => {
    stop();

    const context = ensureContext();
    const state: StreamState = {
      active: true,
      context,
      sampleRate: 24000,
      nextStartTime: context.currentTime + 0.15,
      startedAt: null,
      sources: new Set(),
      ended: false,
      timestamps: [],
      frame: null,
      previousIndex: -1,
    };
    streamRef.current = state;

    const tick = () => {
      if (!state.active) {
        return;
      }

      if (state.startedAt !== null) {
        const elapsed = context.currentTime - state.startedAt;
        const nextIndex = state.timestamps.findIndex(
          (timestamp) => elapsed >= timestamp.start && elapsed < timestamp.end,
        );

        if (nextIndex !== state.previousIndex) {
          state.previousIndex = nextIndex;
          setCurrentWordIndex(nextIndex);
        }
      }

      state.frame = requestAnimationFrame(tick);
    };

    const finish = () => {
      if (!state.active) {
        return;
      }

      state.active = false;

      if (state.frame !== null) {
        cancelAnimationFrame(state.frame);
        state.frame = null;
      }

      if (streamRef.current === state) {
        streamRef.current = null;
      }

      setIsSpeaking(false);
      setCurrentWordIndex(-1);
      onPlaybackEndRef.current?.();
    };

    return {
      push(base64: string, sampleRate: number) {
        if (!state.active) {
          return;
        }

        if (sampleRate && sampleRate !== state.sampleRate) {
          state.sampleRate = sampleRate;
        }

        const samples = decodePcm(base64);

        if (samples.length === 0) {
          return;
        }

        const buffer = context.createBuffer(1, samples.length, state.sampleRate);
        buffer.copyToChannel(samples, 0);
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        const startAt = Math.max(context.currentTime + 0.03, state.nextStartTime);

        if (state.startedAt === null) {
          state.startedAt = startAt;
          state.frame = requestAnimationFrame(tick);
        }

        source.start(startAt);
        state.nextStartTime = startAt + buffer.duration;
        state.sources.add(source);
        setIsSpeaking(true);
        source.onended = () => {
          state.sources.delete(source);

          try {
            source.disconnect();
          } catch {
            // The source may have already ended.
          }

          if (state.sources.size === 0 && state.ended) {
            finish();
          }
        };
      },
      setTimestamps(timestamps: WordTimestamp[]) {
        state.timestamps = timestamps;
      },
      end() {
        state.ended = true;

        if (state.startedAt === null || state.sources.size === 0) {
          finish();
        }
      },
      stop() {
        stopStream();
        setIsSpeaking(false);
        setCurrentWordIndex(-1);
      },
    };
  }, [ensureContext, stop, stopStream]);

  useEffect(() => {
    return () => {
      stop();
      const context = contextRef.current;
      contextRef.current = null;
      void context?.close().catch(() => undefined);
    };
  }, [stop]);

  return {
    play,
    startStream,
    stop,
    isSpeaking,
    currentWordIndex,
  };
}
