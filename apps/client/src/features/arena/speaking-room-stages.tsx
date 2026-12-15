import { Card, CardContent } from '@/components/ui/card';
import { ArenaHud } from '@/features/arena/components/arena-hud';
import { Podium } from '@/features/arena/components/podium';
import { SpeakingResultsStage } from '@/features/arena/speaking-results-stage';
import { SpeakingRoundStage } from '@/features/arena/speaking-round-stage';
import { SpeakingSummary } from '@/features/arena/speaking-summary';
import type { SpeakingArenaRoomState } from '@/features/arena/use-speaking-arena-room';

import { SpeakingLobbyView } from './speaking-room-lobby';

function RoundView({ state }: { state: SpeakingArenaRoomState }) {
  const { arena, players, user, connectedCount } = state;

  if (arena.phase !== 'ROUND' || !arena.round) {
    return null;
  }

  const answeredCount =
    arena.progress?.answered ?? players.filter((player) => player.answered).length;

  return (
    <div className="space-y-4">
      <ArenaHud
        round={arena.round}
        players={players}
        youId={user?.id}
        answered={answeredCount}
        total={connectedCount}
        onSecondChange={state.handleTick}
        answeredLabel="enviaron"
        hint="Repite rápido y con claridad para ganar bonus"
      />

      <Card className="border-0 bg-card py-0">
        <CardContent className="p-4 sm:p-6">
          <SpeakingRoundStage
            round={arena.round}
            submitState={arena.submitState}
            onSubmit={state.handleSubmit}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function ResultsView({ state }: { state: SpeakingArenaRoomState }) {
  const { arena, user } = state;

  if (arena.phase !== 'RESULTS' || !arena.results || !arena.snapshot) {
    return null;
  }

  return (
    <Card className="border-0 bg-card py-0">
      <CardContent className="p-4 sm:p-6">
        <SpeakingResultsStage
          results={arena.results}
          assessment={arena.myAssessment}
          standings={arena.snapshot.standings}
          youId={user?.id}
        />
      </CardContent>
    </Card>
  );
}

function PodiumView({ state }: { state: SpeakingArenaRoomState }) {
  const { arena, user, room, isHost } = state;

  if (arena.phase !== 'FINISHED' || !arena.snapshot) {
    return null;
  }

  return (
    <div className="space-y-4">
      <Podium
        roomCode={room?.code ?? ''}
        standings={arena.over?.standings ?? arena.snapshot.standings}
        youId={user?.id}
        isHost={isHost}
        onRematch={() => void state.handleRematch()}
        rankingHref="/app/arena/ranking?mode=speaking"
        exitHref="/app/arena"
      />
      <SpeakingSummary
        summary={arena.summary.length > 0 ? arena.summary : arena.snapshot.summary}
      />
    </div>
  );
}

export function SpeakingPhaseContent({ state }: { state: SpeakingArenaRoomState }) {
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
    return <SpeakingLobbyView state={state} />;
  }

  return null;
}
