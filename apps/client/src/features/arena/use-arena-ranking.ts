import { useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  useArenaHistory,
  useArenaLeaderboard,
  useSpeakingHistory,
  useSpeakingLeaderboard,
} from '@/features/arena/arena-api';
import type { LeaderboardEntry } from '@/features/arena/game-types';

export function useArenaRanking(initialScope: 'all' | 'week' = 'all') {
  const [searchParams, setSearchParams] = useSearchParams();
  const speaking = searchParams.get('mode') === 'speaking';
  const [scope, setScope] = useState<'all' | 'week'>(initialScope);
  const quizLeaderboard = useArenaLeaderboard(scope, !speaking);
  const speakingLeaderboard = useSpeakingLeaderboard(scope, speaking);
  const quizHistory = useArenaHistory(!speaking);
  const speakingHistory = useSpeakingHistory(speaking);
  const leaderboard = speaking ? speakingLeaderboard : quizLeaderboard;
  const history = speaking ? speakingHistory : quizHistory;
  const reducedMotion = useReducedMotion();
  const entries = leaderboard.data?.entries ?? [];
  const you = leaderboard.data?.you;
  const youInList = entries.some((entry) => entry.isYou);
  const podium = [entries[1], entries[0], entries[2]].filter(
    (entry): entry is LeaderboardEntry => Boolean(entry),
  );

  function handleModeChange(nextMode: string) {
    const next = new URLSearchParams(searchParams);

    if (nextMode === 'SPEAK_REPEAT') {
      next.set('mode', 'speaking');
    } else {
      next.delete('mode');
    }

    setSearchParams(next, { replace: true });
  }

  return {
    speaking,
    scope,
    setScope,
    leaderboard,
    history,
    reducedMotion,
    entries,
    you,
    youInList,
    podium,
    handleModeChange,
  };
}

export type ArenaRankingState = ReturnType<typeof useArenaRanking>;
