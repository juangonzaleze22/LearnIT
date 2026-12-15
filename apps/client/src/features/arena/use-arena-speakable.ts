import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useSpeech } from '@/features/learning/use-speech';
import {
  prefetchSpeech,
  useSpeechPlayback,
} from '@/features/learning/use-speech-playback';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';

import type { PublicRound } from './game-types';

type PlaySpeech = ReturnType<typeof useSpeechPlayer>['play'];
type SpeakText = ReturnType<typeof useSpeechPlayback>['speak'];
type SpeakBrowser = ReturnType<typeof useSpeech>['speak'];

function playRoundAudio(
  audio: PublicRound['audio'],
  play: PlaySpeech,
): Promise<boolean> | null {
  if (!audio) {
    return null;
  }

  return play({
    audioBase64: audio.audioBase64,
    mimeType: audio.mimeType,
    sampleRate: audio.sampleRate,
    durationSeconds: audio.durationSeconds,
    wordTimestamps: [],
  });
}

function replayRoundAudio(input: {
  round: PublicRound;
  play: PlaySpeech;
  speakTts: SpeakText;
  speakBrowser: SpeakBrowser;
  usesTtsFallback: boolean;
  onResult: (ok: boolean) => void;
}): void {
  const played = playRoundAudio(input.round.audio, input.play);

  if (played) {
    void played.then((ok) => input.onResult(ok));
    return;
  }

  if (!input.round.fallbackText) {
    return;
  }

  if (input.usesTtsFallback) {
    input.onResult(true);
    void input.speakTts(input.round.fallbackText);
  } else {
    input.onResult(input.speakBrowser(input.round.fallbackText, 'en-US'));
  }
}

export function useArenaSpeakable(round: PublicRound, enabled: boolean) {
  const { play, isSpeaking } = useSpeechPlayer();
  const {
    speak: speakBrowser,
    speaking: browserSpeaking,
    supported: browserSupported,
  } = useSpeech();
  const {
    speak: speakTts,
    activeText: ttsActiveText,
    isSpeaking: ttsSpeaking,
    error: ttsError,
  } = useSpeechPlayback();
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const usesTtsFallback = !browserSupported;
  const canPlay = Boolean(round.audio) || Boolean(round.fallbackText);
  const speakTtsRef = useRef(speakTts);
  const speakBrowserRef = useRef(speakBrowser);

  useEffect(() => {
    speakTtsRef.current = speakTts;
    speakBrowserRef.current = speakBrowser;
  });

  useEffect(() => {
    if (enabled && !round.audio && round.fallbackText && usesTtsFallback) {
      prefetchSpeech(round.fallbackText);
    }
  }, [enabled, round.audio, round.fallbackText, round.id, usesTtsFallback]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const played = playRoundAudio(round.audio, play);

    if (played) {
      void played;
    } else if (round.fallbackText) {
      if (usesTtsFallback) {
        void speakTtsRef.current(round.fallbackText);
      } else {
        speakBrowserRef.current(round.fallbackText, 'en-US');
      }
    }
  }, [enabled, round.audio, round.fallbackText, round.id, play, usesTtsFallback]);

  function replay() {
    replayRoundAudio({
      round,
      play,
      speakTts,
      speakBrowser,
      usesTtsFallback,
      onResult: (ok) => setFailed(!ok),
    });
  }

  const audioError = failed ? 'Toca el botón para escuchar la pista.' : ttsError;
  const listening =
    isSpeaking ||
    browserSpeaking ||
    (usesTtsFallback &&
      ttsSpeaking &&
      ttsActiveText === (round.fallbackText ?? null));

  return { canPlay, listening, audioError, replay, reducedMotion };
}
