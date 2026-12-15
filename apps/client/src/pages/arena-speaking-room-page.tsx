import { AnimatePresence, motion } from 'motion/react';

import { MobileBackButton } from '@/components/mobile-back-button';
import {
  ArenaAllReadyNote,
  ArenaConnectingView,
  ArenaCountdownOverlay,
  ArenaKickedView,
} from '@/features/arena/arena-room-chrome';
import { screenVariants } from '@/features/arena/motion/presets';
import { SpeakingPhaseContent } from '@/features/arena/speaking-room-stages';
import { SpeakingRoomShell } from '@/features/arena/speaking-room-lobby';
import {
  useSpeakingArenaRoom,
  type SpeakingArenaRoomState,
} from '@/features/arena/use-speaking-arena-room';

export function SpeakingArenaRoomPage({ code }: { code: string }) {
  return <SpeakingArenaRoomSession key={code} code={code} />;
}

function phaseKey(state: SpeakingArenaRoomState): string {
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

function SpeakingArenaRoomSession({ code }: { code: string }) {
  const state = useSpeakingArenaRoom(code);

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
      <MobileBackButton to="/app/arena" label="Volver a la arena" />
      <SpeakingRoomShell state={state} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={phaseKey(state)}
          variants={screenVariants}
          initial={state.reducedMotion ? false : 'initial'}
          animate="animate"
          exit={state.reducedMotion ? undefined : 'exit'}
        >
          <SpeakingPhaseContent state={state} />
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
