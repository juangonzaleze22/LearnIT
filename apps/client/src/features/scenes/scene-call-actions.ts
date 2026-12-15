import type { Dispatch, SetStateAction } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import {
  endSceneSession,
  startSceneSession,
  streamSceneTurn,
  synthesizeSpeech,
  translateToSpanish,
} from './scene-api';
import {
  buildSessionSummaryFallback,
  decodeBase64,
  encodeBase64,
  type CallState,
} from './scene-call-helpers';
import type {
  SceneSessionStart,
  SceneSessionSummary,
  SceneTurn,
  SynthesizedSpeech,
} from './types';
import type { useSpeechPlayer } from './use-speech-player';

type SpeechPlayer = ReturnType<typeof useSpeechPlayer>;

export interface SceneTurnSetters {
  setTurns: Dispatch<SetStateAction<SceneTurn[]>>;
  setLatestTurn: Dispatch<SetStateAction<SceneTurn | null>>;
  setActiveSpeech: Dispatch<
    SetStateAction<{ text: string; audio: SynthesizedSpeech | null } | null>
  >;
  setCallState: Dispatch<SetStateAction<CallState>>;
  setError: Dispatch<SetStateAction<string | null>>;
}

export async function playAgentSpeech(
  speech: SynthesizedSpeech | null,
  player: SpeechPlayer,
  setCallState: Dispatch<SetStateAction<CallState>>,
  setError: Dispatch<SetStateAction<string | null>>,
): Promise<void> {
  if (!speech) {
    setCallState('ready');
    return;
  }

  setCallState('speaking');
  const started = await player.play(speech);

  if (!started) {
    setCallState('ready');
    setError('El navegador no pudo reproducir el audio. Puedes leer la respuesta.');
  }
}

export async function replayActiveSpeech(input: {
  activeSpeech: { text: string; audio: SynthesizedSpeech | null } | null;
  callState: CallState;
  player: SpeechPlayer;
  setActiveSpeech: SceneTurnSetters['setActiveSpeech'];
  setCallState: SceneTurnSetters['setCallState'];
  setError: SceneTurnSetters['setError'];
}): Promise<void> {
  const { activeSpeech, callState, player } = input;

  if (!activeSpeech || callState === 'recording' || callState === 'processing') {
    return;
  }

  if (activeSpeech.audio) {
    await playAgentSpeech(activeSpeech.audio, player, input.setCallState, input.setError);
    return;
  }

  input.setError(null);
  input.setCallState('speaking');

  try {
    const speech = await synthesizeSpeech(activeSpeech.text);
    input.setActiveSpeech({ text: activeSpeech.text, audio: speech });
    await playAgentSpeech(speech, player, input.setCallState, input.setError);
  } catch {
    input.setCallState('ready');
    input.setError('No pudimos repetir el audio. Inténtalo otra vez.');
  }
}

export async function startSceneCall(input: {
  sceneId: string;
  player: SpeechPlayer;
  setSession: Dispatch<SetStateAction<SceneSessionStart | null>>;
  setActiveSpeech: SceneTurnSetters['setActiveSpeech'];
  setCallState: SceneTurnSetters['setCallState'];
  setError: SceneTurnSetters['setError'];
  resetElapsed: () => void;
}): Promise<void> {
  input.setError(null);
  input.setCallState('connecting');
  input.resetElapsed();

  try {
    const nextSession = await startSceneSession(input.sceneId);
    input.setSession(nextSession);
    input.setActiveSpeech({
      text: nextSession.greeting.text,
      audio: nextSession.greeting.audio,
    });
    await playAgentSpeech(
      nextSession.greeting.audio,
      input.player,
      input.setCallState,
      input.setError,
    );
  } catch (startError) {
    input.setError(
      startError instanceof ApiError
        ? startError.message
        : 'No pudimos iniciar la llamada.',
    );
    input.setCallState('incoming');
  }
}

export async function stopSceneCall(input: {
  session: SceneSessionStart | null;
  turns: SceneTurn[];
  stopRecorder: () => Promise<unknown>;
  player: SpeechPlayer;
  setSummary: Dispatch<SetStateAction<SceneSessionSummary | null>>;
  setCallState: SceneTurnSetters['setCallState'];
}): Promise<void> {
  const { session, turns, player } = input;

  await input.stopRecorder();
  player.stop();

  if (!session) {
    input.setCallState('ended');
    return;
  }

  try {
    input.setSummary(await endSceneSession(session.sessionId));
  } catch {
    input.setSummary(buildSessionSummaryFallback(session.sessionId, turns));
  }

  input.setCallState('ended');
}

export async function streamRecordedTurn(input: {
  sessionId: string;
  audio: Blob;
  signal: AbortSignal;
  player: SpeechPlayer;
  setters: SceneTurnSetters;
}): Promise<void> {
  const { player, setters } = input;
  const stream = player.startStream();
  const audioParts: Uint8Array[] = [];
  let sampleRate = 24000;

  try {
    await streamSceneTurn(
      input.sessionId,
      input.audio,
      {
        onTurn: (turn) => {
          const nextTurn = { ...turn, audio: null };
          setters.setTurns((current) => [...current, nextTurn]);
          setters.setLatestTurn(nextTurn);
          setters.setActiveSpeech({
            text: turn.spokenText ?? turn.agentReply,
            audio: null,
          });
          setters.setCallState('speaking');
        },
        onAudio: (chunk) => {
          sampleRate = chunk.sampleRate;
          audioParts.push(decodeBase64(chunk.data));
          stream.push(chunk.data, chunk.sampleRate);
        },
        onDone: (info) => {
          const speech: SynthesizedSpeech = {
            audioBase64: encodeBase64(audioParts),
            mimeType: `audio/pcm;rate=${sampleRate}`,
            sampleRate,
            durationSeconds: info.durationSeconds,
            wordTimestamps: info.wordTimestamps,
          };
          setters.setActiveSpeech((current) =>
            current ? { ...current, audio: speech } : current,
          );
          stream.setTimestamps(info.wordTimestamps);
        },
        onError: (message) => setters.setError(message),
      },
      input.signal,
    );

    stream.end();
  } catch (turnError) {
    player.stop();

    if (!input.signal.aborted) {
      setters.setError(
        turnError instanceof ApiError
          ? turnError.message
          : 'No pudimos procesar tu respuesta.',
      );
      setters.setCallState('ready');
    }
  }
}

export async function translateSceneText(
  text: string,
  cache: Map<string, string>,
): Promise<string> {
  return translateToSpanish(text).then((response) => {
    cache.set(text, response.translationEs);
    return response.translationEs;
  });
}
