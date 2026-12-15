import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { FeedbackPanel } from '@/features/scenes/scene-call-messages';
import {
  CallHeader,
  CallHistory,
  MicCard,
  SpeechCard,
  StartersRow,
} from '@/features/scenes/scene-call-panels';
import type { useSceneCallSession } from '@/features/scenes/use-scene-call-session';
import type { useSceneCallTranslation } from '@/features/scenes/use-scene-translation';
import type { useSceneCallTurn } from '@/features/scenes/use-scene-call-turn';
import type { usePcmRecorder } from '@/features/scenes/use-pcm-recorder';
import { WordDialog } from '@/features/scenes/word-dialog';

export function SceneCallActive({
  call,
  translation,
  turn,
  recorder,
  hintText,
}: {
  call: ReturnType<typeof useSceneCallSession>;
  translation: ReturnType<typeof useSceneCallTranslation>;
  turn: ReturnType<typeof useSceneCallTurn>;
  recorder: ReturnType<typeof usePcmRecorder>;
  hintText: string;
}) {
  if (!call.session) {
    return null;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <CallHeader
        session={call.session}
        elapsed={call.elapsed}
        callState={call.callState}
        onEnd={() => void call.handleEndCall()}
      />

      <SpeechCard
        activeSpeech={call.activeSpeech}
        agentName={call.session.agentName}
        currentWordIndex={call.player.currentWordIndex}
        focusTerms={call.session.focusTerms.map((term) => term.term)}
        callState={call.callState}
        isSpeaking={call.player.isSpeaking}
        translation={{
          showTranslation: translation.showTranslation,
          loading: translation.translationLoading,
          error: translation.translationError,
          value: translation.currentTranslation,
        }}
        showHint={call.showHint}
        hintText={hintText}
        latestTurn={call.latestTurn}
        onReplay={() => void call.handleReplay()}
        onToggleTranslation={translation.toggleTranslation}
        onToggleHint={() => call.setShowHint((value) => !value)}
        onWord={(term, sentence) => call.setSelectedWord({ term, sentence })}
      />

      <StartersRow />

      <MicCard
        callState={call.callState}
        recordingSeconds={recorder.seconds}
        onMic={() => void turn.handleMic()}
        onInterrupt={turn.interruptAgent}
      />

      {call.error ? (
        <Alert variant="destructive">
          <AlertTitle>La llamada necesita atención</AlertTitle>
          <AlertDescription>{call.error}</AlertDescription>
        </Alert>
      ) : null}

      {call.latestTurn ? (
        <FeedbackPanel
          turn={call.latestTurn}
          onWord={(term, sentence) => call.setSelectedWord({ term, sentence })}
        />
      ) : null}

      <CallHistory turns={call.turns} />

      {call.selectedWord ? (
        <WordDialog
          key={`${call.selectedWord.term}-${call.selectedWord.sentence}`}
          open
          onOpenChange={(open) => {
            if (!open) {
              call.setSelectedWord(null);
            }
          }}
          term={call.selectedWord.term}
          sentence={call.selectedWord.sentence}
          sceneId={call.session.sceneId}
        />
      ) : null}
    </div>
  );
}
