import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useSpeech } from '@/features/learning/use-speech';
import { useSpeechPlayback } from '@/features/learning/use-speech-playback';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';

import type { PublicRound, RoundAudio } from './game-types';

type SpeechPlayer = ReturnType<typeof useSpeechPlayer>;
type SpeechPlayback = ReturnType<typeof useSpeechPlayback>;
type SpeechBrowser = ReturnType<typeof useSpeech>;

function replaySpeakingRound(input: {
  audio: RoundAudio | undefined;
  fallbackText: string | undefined;
  usesTtsFallback: boolean;
  player: SpeechPlayer;
  tts: SpeechPlayback;
  browser: SpeechBrowser;
  onFailed: (failed: boolean) => void;
}): void {
  input.onFailed(false);

  if (input.audio) {
    input.browser.stop();
    input.tts.stop();
    void input.player
      .play({
        audioBase64: input.audio.audioBase64,
        mimeType: input.audio.mimeType,
        sampleRate: input.audio.sampleRate,
        durationSeconds: input.audio.durationSeconds,
        wordTimestamps: [],
      })
      .then((played) => input.onFailed(!played));
    return;
  }

  const text = input.fallbackText;

  if (!text) {
    return;
  }

  input.player.stop();
  input.tts.stop();

  if (input.usesTtsFallback) {
    void input.tts.speak(text);
    return;
  }

  input.onFailed(!input.browser.speak(text, 'en-US'));
}

export function useSpeakingSpeakButton(round: PublicRound, stopPlayback: boolean) {
  const player = useSpeechPlayer();
  const tts = useSpeechPlayback();
  const browser = useSpeech();
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const autoplayedRef = useRef<string | null>(null);
  const audio = round.audio;
  const canPlay = Boolean(audio) || Boolean(round.fallbackText);
  const usesTtsFallback = !browser.supported;
  const listening =
    player.isSpeaking ||
    browser.speaking ||
    (usesTtsFallback && tts.isSpeaking && tts.activeText === round.fallbackText);
  const loading = usesTtsFallback && tts.loadingText === round.fallbackText;
  const playerRef = useRef(player);
  const browserRef = useRef(browser);
  const ttsRef = useRef(tts);

  useEffect(() => {
    playerRef.current = player;
    browserRef.current = browser;
    ttsRef.current = tts;
  });

  const replay = useCallback(() => {
    replaySpeakingRound({
      audio,
      fallbackText: round.fallbackText,
      usesTtsFallback,
      player: playerRef.current,
      tts: ttsRef.current,
      browser: browserRef.current,
      onFailed: setFailed,
    });
  }, [audio, round.fallbackText, usesTtsFallback]);
  const replayRef = useRef(replay);

  useEffect(() => {
    replayRef.current = replay;
  });

  useEffect(() => {
    if (autoplayedRef.current === round.id) {
      return;
    }

    autoplayedRef.current = round.id;
    replayRef.current();

    return () => {
      autoplayedRef.current = null;
    };
  }, [round.id]);

  useEffect(() => {
    if (!stopPlayback) {
      return;
    }

    playerRef.current.stop();
    browserRef.current.stop();
    ttsRef.current.stop();
  }, [stopPlayback]);

  return {
    reducedMotion,
    audio,
    canPlay,
    listening,
    loading,
    failed,
    ttsError: tts.error,
    replay,
  };
}
