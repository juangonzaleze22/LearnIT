import { useEffect, useRef } from 'react';

import { hapticError, hapticSuccess, hapticTap } from './arena-haptics';
import { playArenaSound } from './arena-sound';

interface ArenaEffectsSocket {
  phase: string;
  results: {
    roundId: string;
    players: Array<{
      userId: string;
      correct: boolean;
      answered?: boolean;
      failed?: boolean;
    }>;
  } | null;
  round: { id: string } | null;
}

export function useArenaRoomEffects(
  arena: ArenaEffectsSocket,
  userId: string | undefined,
  countdownSeconds: number,
  mode: 'quiz' | 'speaking' = 'quiz',
): void {
  const resultSoundRef = useRef<string | null>(null);
  const tickRef = useRef<number | null>(null);

  useEffect(() => {
    if (arena.phase !== 'RESULTS' || !arena.results) {
      return;
    }

    if (resultSoundRef.current === arena.results.roundId) {
      return;
    }

    resultSoundRef.current = arena.results.roundId;
    const mine = arena.results.players.find((player) => player.userId === userId);

    if (mine?.correct) {
      playArenaSound('correct');
      hapticSuccess();
    } else if (mode === 'quiz' || (mine?.answered && !mine.failed)) {
      playArenaSound('incorrect');
      hapticError();
    }
  }, [arena.phase, arena.results, userId, mode]);

  useEffect(() => {
    if (arena.phase !== 'COUNTDOWN' || countdownSeconds > 3 || countdownSeconds < 1) {
      return;
    }

    if (tickRef.current === countdownSeconds) {
      return;
    }

    tickRef.current = countdownSeconds;
    playArenaSound('countdown', countdownSeconds);
    hapticTap();
  }, [arena.phase, countdownSeconds]);

  useEffect(() => {
    if (arena.phase === 'ROUND') {
      playArenaSound('round');
    }
  }, [arena.phase, arena.round?.id]);

  useEffect(() => {
    if (arena.phase !== 'COUNTDOWN') {
      tickRef.current = null;
    }
  }, [arena.phase]);
}
