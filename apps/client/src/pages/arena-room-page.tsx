import { AnimatePresence, motion } from 'motion/react';
import { useParams } from 'react-router-dom';

import { useArenaRoomPreview } from '@/features/arena/arena-api';
import {
  ArenaAllReadyNote,
  ArenaConnectingView,
  ArenaCountdownOverlay,
  ArenaKickedView,
  ArenaRoomGateError,
  ArenaRoomGateLoading,
  ArenaRoomShell,
} from '@/features/arena/arena-room-chrome';
import { ArenaPhaseContent } from '@/features/arena/arena-room-stages';
import { screenVariants } from '@/features/arena/motion/presets';
import { useArenaRoom, type ArenaRoomState } from '@/features/arena/use-arena-room';
import { SpeakingArenaRoomPage } from './arena-speaking-room-page';

export function ArenaRoomPage() {
  const { code } = useParams<{ code: string }>();

  if (!code) {
    return null;
  }

  return <ArenaRoomGate key={code} code={code} />;
}

function ArenaRoomGate({ code }: { code: string }) {
  const preview = useArenaRoomPreview(code);

  if (preview.isPending) {
    return <ArenaRoomGateLoading code={code} />;
  }

  if (preview.isError) {
    return (
      <ArenaRoomGateError
        message={(preview.error as Error).message}
        onRetry={() => void preview.refetch()}
      />
    );
  }

  if (preview.data?.mode === 'SPEAK_REPEAT') {
    return <SpeakingArenaRoomPage code={code} />;
  }

  return <ArenaRoomSession key={code} code={code} />;
}

function arenaPhaseKey(state: ArenaRoomState): string {
  const { arena } = state;

  if (arena.phase === 'ROUND' && arena.round) {
    return `round-${arena.round.id}`;
  }
  if (arena.phase === 'RESULTS' && arena.results) {
    return `results-${arena.results.roundId}`;
  }
  if (arena.phase === 'COUNTDOWN') {
    return 'lobby';
  }
  return arena.phase.toLowerCase();
}

function ArenaRoomSession({ code }: { code: string }) {
  const state = useArenaRoom(code);

  if (state.arena.kicked) {
    return <ArenaKickedView message={state.arena.kicked} />;
  }

  if (!state.arena.snapshot) {
    return (
      <ArenaConnectingView
        code={code}
        error={state.feedbackError}
        onRetry={() => window.location.reload()}
      />
    );
  }

  return (
    <div className="relative mx-auto max-w-3xl space-y-4">
      <ArenaRoomShell state={state} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={arenaPhaseKey(state)}
          variants={screenVariants}
          initial={state.reducedMotion ? false : 'initial'}
          animate="animate"
          exit={state.reducedMotion ? undefined : 'exit'}
        >
          <ArenaPhaseContent state={state} />
        </motion.div>
      </AnimatePresence>

      <ArenaCountdownOverlay
        phase={state.arena.phase}
        seconds={state.countdownSeconds}
        players={state.players}
      />
      <ArenaAllReadyNote
        visible={
          state.arena.phase === 'LOBBY' &&
          state.readyCount > 0 &&
          state.readyCount === state.connectedCount
        }
      />
    </div>
  );
}
