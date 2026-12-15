import { useParams } from 'react-router-dom';

import { useScene } from '@/features/scenes/scene-api';
import { SceneCallActive } from '@/features/scenes/scene-call-active';
import {
  EndCallSummary,
  IncomingCallCard,
  SceneCallErrorView,
  SceneCallLoading,
} from '@/features/scenes/scene-call-screens';
import { useSceneCallSession } from '@/features/scenes/use-scene-call-session';
import { useSceneCallTranslation } from '@/features/scenes/use-scene-translation';
import { useSceneCallTurn } from '@/features/scenes/use-scene-call-turn';
import { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';

const DEFAULT_HINT = 'Responde con una frase corta y añade un ejemplo concreto.';

export function SceneCallPage() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const scene = useScene(sceneId);
  const recorder = usePcmRecorder();
  const call = useSceneCallSession(sceneId, recorder);
  const translation = useSceneCallTranslation(call.activeSpeech?.text ?? '');
  const turn = useSceneCallTurn({ recorder, call });

  if (scene.isPending) {
    return <SceneCallLoading />;
  }

  if (scene.isError) {
    return <SceneCallErrorView onRetry={() => void scene.refetch()} />;
  }

  if (call.callState === 'ended' && call.session) {
    return (
      <EndCallSummary
        session={call.session}
        turns={call.turns}
        summary={call.summary}
        onRestart={() => {
          call.resetCall();
          translation.resetTranslation();
        }}
      />
    );
  }

  if (!call.session || call.callState === 'incoming' || call.callState === 'connecting') {
    return (
      <IncomingCallCard
        scene={scene.data}
        error={call.error}
        callState={call.callState}
        onAnswer={() => void call.handleAnswerCall()}
      />
    );
  }

  return (
    <SceneCallActive
      call={call}
      translation={translation}
      turn={turn}
      recorder={recorder}
      hintText={scene.data.learningGoals[0] ?? DEFAULT_HINT}
    />
  );
}
