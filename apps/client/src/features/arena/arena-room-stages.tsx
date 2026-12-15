import { Card, CardContent } from '@/components/ui/card';
import { ResultsStage } from '@/features/arena/arena-results';
import { RoundStage } from '@/features/arena/arena-round-stages';
import { ArenaHud } from '@/features/arena/components/arena-hud';
import { Podium } from '@/features/arena/components/podium';
import type { ArenaRoomState } from '@/features/arena/use-arena-room';

import { ArenaLobbyView } from './arena-room-lobby';

function RoundView({ state }: { state: ArenaRoomState }) {
  const { arena, players, user, connectedCount } = state;

  if (arena.phase !== 'ROUND' || !arena.round) {
    return null;
  }

  return (
    <div className="space-y-4">
      <ArenaHud
        round={arena.round}
        players={players}
        youId={user?.id}
        answered={arena.progress?.answered ?? 0}
        total={arena.progress?.total ?? connectedCount}
        onSecondChange={state.handleTick}
      />

      <Card className="border-0 bg-card py-0">
        <CardContent className="p-4 sm:p-6">
          <RoundStage
            round={arena.round}
            answerState={arena.answerState}
            onAnswer={state.handleAnswer}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function ResultsView({ state }: { state: ArenaRoomState }) {
  const { arena, user } = state;

  if (arena.phase !== 'RESULTS' || !arena.results || !arena.snapshot) {
    return null;
  }

  return (
    <Card className="border-0 bg-card py-0">
      <CardContent className="p-4 sm:p-6">
        <ResultsStage
          results={arena.results}
          standings={arena.snapshot.standings}
          youId={user?.id}
        />
      </CardContent>
    </Card>
  );
}

function PodiumView({ state }: { state: ArenaRoomState }) {
  const { arena, user, room, isHost } = state;

  if (arena.phase !== 'FINISHED' || !arena.snapshot) {
    return null;
  }

  return (
    <Podium
      roomCode={room?.code ?? ''}
      standings={arena.over?.standings ?? arena.snapshot.standings}
      youId={user?.id}
      isHost={isHost}
      onRematch={() => void state.handleRematch()}
    />
  );
}

export function ArenaPhaseContent({ state }: { state: ArenaRoomState }) {
  const { arena } = state;

  if (arena.phase === 'ROUND') {
    return <RoundView state={state} />;
  }

  if (arena.phase === 'RESULTS') {
    return <ResultsView state={state} />;
  }

  if (arena.phase === 'FINISHED') {
    return <PodiumView state={state} />;
  }

  if (arena.phase === 'LOBBY' || arena.phase === 'COUNTDOWN') {
    return <ArenaLobbyView state={state} />;
  }

  return null;
}
