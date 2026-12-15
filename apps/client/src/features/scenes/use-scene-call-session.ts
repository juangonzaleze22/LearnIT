import { useRef, useState } from 'react';

import {
  replayActiveSpeech,
  startSceneCall,
  stopSceneCall,
} from './scene-call-actions';
import type { CallState } from './scene-call-helpers';
import type {
  SceneSessionStart,
  SceneSessionSummary,
  SceneTurn,
  SynthesizedSpeech,
} from './types';
import { useSceneElapsed } from './use-scene-elapsed';
import type { usePcmRecorder } from './use-pcm-recorder';
import { useSpeechPlayer } from './use-speech-player';

type PcmRecorder = ReturnType<typeof usePcmRecorder>;

export function useSceneCallSession(
  sceneId: string | undefined,
  recorder: PcmRecorder,
) {
  const [session, setSession] = useState<SceneSessionStart | null>(null);
  const [turns, setTurns] = useState<SceneTurn[]>([]);
  const [latestTurn, setLatestTurn] = useState<SceneTurn | null>(null);
  const [activeSpeech, setActiveSpeech] = useState<{
    text: string;
    audio: SynthesizedSpeech | null;
  } | null>(null);
  const [callState, setCallState] = useState<CallState>('incoming');
  const [summary, setSummary] = useState<SceneSessionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<{ term: string; sentence: string } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const turnAbortRef = useRef<AbortController | null>(null);
  const { elapsed, resetElapsed } = useSceneElapsed(Boolean(session));
  const player = useSpeechPlayer(() => {
    setCallState((current) => (current === 'speaking' ? 'ready' : current));
  });

  async function handleReplay() {
    await replayActiveSpeech({
      activeSpeech,
      callState,
      player,
      setActiveSpeech,
      setCallState,
      setError,
    });
  }

  async function handleAnswerCall() {
    if (!sceneId) {
      return;
    }

    await startSceneCall({
      sceneId,
      player,
      setSession,
      setActiveSpeech,
      setCallState,
      setError,
      resetElapsed,
    });
  }

  async function handleEndCall() {
    turnAbortRef.current?.abort();
    await stopSceneCall({
      session,
      turns,
      stopRecorder: async () => {
        if (recorder.recording) {
          await recorder.stop();
        }
      },
      player,
      setSummary,
      setCallState,
    });
  }

  function resetCall() {
    turnAbortRef.current?.abort();
    setSession(null);
    setTurns([]);
    setLatestTurn(null);
    setActiveSpeech(null);
    setSummary(null);
    setError(null);
    resetElapsed();
    setShowHint(false);
    setCallState('incoming');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return {
    session,
    turns,
    latestTurn,
    activeSpeech,
    callState,
    summary,
    error,
    selectedWord,
    elapsed,
    showHint,
    player,
    turnAbortRef,
    setTurns,
    setLatestTurn,
    setActiveSpeech,
    setCallState,
    setError,
    setSelectedWord,
    setShowHint,
    handleReplay,
    handleAnswerCall,
    handleEndCall,
    resetCall,
  };
}
