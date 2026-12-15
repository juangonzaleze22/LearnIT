import { motion } from 'motion/react';

import {
  ArenaHero,
  CreateRoomCard,
  JoinRoomCard,
  OpenRoomsSection,
} from '@/features/arena/arena-page-parts';
import { staggerChild, staggerParent } from '@/features/arena/motion/presets';
import { useArenaPage } from '@/features/arena/use-arena-page';

export function ArenaPage() {
  const state = useArenaPage();

  return (
    <div className="space-y-6">
      <ArenaHero reducedMotion={state.reducedMotion} />

      <motion.div
        variants={staggerParent}
        initial={state.reducedMotion ? false : 'initial'}
        animate="animate"
        className="grid items-start gap-4 lg:grid-cols-[1.05fr_0.95fr]"
      >
        <motion.div variants={staggerChild}>
          <CreateRoomCard state={state} />
        </motion.div>
        <motion.div variants={staggerChild}>
          <JoinRoomCard state={state} />
        </motion.div>
      </motion.div>

      <OpenRoomsSection rooms={state.rooms} />
    </div>
  );
}
