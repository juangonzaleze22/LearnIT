import { useEffect } from 'react';

import { streamRecordedTurn } from './scene-call-actions';
import type { useSceneCallSession } from './use-scene-call-session';
import type { usePcmRecorder } from './use-pcm-recorder';

type PcmRecorder = ReturnType<typeof usePcmRecorder>;

export function useSceneCallTurn(input: {
  recorder: PcmRecorder;
  call: ReturnType<typeof useSceneCallSession>;
}) {
  const { recorder, call } = input;
  const { session, callState, player, turnAbortRef } = call;

  useEffect(() => {
    return () => {
      turnAbortRef.current?.abort();
    };
  }, [turnAbortRef]);

  async function handleMic() {
    call.setError(null);

    if (callState === 'recording') {
      await finishRecording();
      return;
    }

    const result = await recorder.start();

    if (result.started) {
      call.setCallState('recording');
    } else if (result.error) {
      call.setError(result.error);
    }
  }

  async function finishRecording() {
    const audio = await recorder.stop();

    if (!audio) {
      call.setCallState('ready');
      call.setError('No se grabó audio. Inténtalo otra vez.');
      return;
    }

    call.setCallState('processing');

    if (!session) {
      call.setCallState('ready');
      call.setError('La llamada no está activa.');
      return;
    }

    const controller = new AbortController();
    turnAbortRef.current = controller;

    try {
      await streamRecordedTurn({
        sessionId: session.sessionId,
        audio,
        signal: controller.signal,
        player,
        setters: {
          setTurns: call.setTurns,
          setLatestTurn: call.setLatestTurn,
          setActiveSpeech: call.setActiveSpeech,
          setCallState: call.setCallState,
          setError: call.setError,
        },
      });
    } finally {
      turnAbortRef.current = null;
    }
  }

  function interruptAgent() {
    turnAbortRef.current?.abort();
    player.stop();
    call.setCallState('ready');
  }

  return { handleMic, interruptAgent };
}
