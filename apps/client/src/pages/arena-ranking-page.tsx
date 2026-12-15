import { ArenaRankingContent } from '@/features/arena/arena-ranking-parts';
import { useArenaRanking } from '@/features/arena/use-arena-ranking';

export function ArenaRankingPage() {
  const state = useArenaRanking();

  return <ArenaRankingContent state={state} />;
}
