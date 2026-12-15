import type { PublicPlayer, PublicStanding, RoomSnapshot, RoomSummary } from './arena.types';
import { leaguePointsFor } from './arena.engine';
import {
  toRoundAudio,
  type ArenaPlayerState,
  type ArenaRoomState,
} from './arena.state';
import type { OpenRoomEntry, PublicRound } from './arena.types';

export function computeArenaStandings(
  room: ArenaRoomState,
  award: boolean,
): PublicStanding[] {
  const sorted = [...room.players.values()].sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    if (left.totalResponseMs !== right.totalResponseMs) {
      return left.totalResponseMs - right.totalResponseMs;
    }

    return left.joinedAt - right.joinedAt;
  });

  return sorted.map((player, index) => {
    const placement = index + 1;
    return {
      userId: player.userId,
      displayName: player.displayName,
      score: player.score,
      correctAnswers: player.correctAnswers,
      streak: player.streak,
      bestStreak: player.bestStreak,
      ...(award
        ? {
            placement,
            leaguePoints: leaguePointsFor(placement, player.correctAnswers),
          }
        : {}),
    };
  });
}

export function arenaRoomSummary(room: ArenaRoomState): RoomSummary {
  return {
    code: room.code,
    hostId: room.hostId,
    hostName: room.hostName,
    level: room.level,
    mode: 'QUIZ',
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    roundCount: room.roundCount,
    status: room.status,
    phase: room.phase,
    playerCount: room.players.size,
    createdAt: room.createdAt,
  };
}

export function arenaOpenRoomEntry(room: ArenaRoomState): OpenRoomEntry {
  return {
    code: room.code,
    hostName: room.hostName,
    level: room.level,
    mode: 'QUIZ',
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    roundCount: room.roundCount,
    playerCount: room.players.size,
    createdAt: room.createdAt,
  };
}

export function arenaPublicPlayers(room: ArenaRoomState): PublicPlayer[] {
  const currentRound = room.plan[room.roundIndex];

  return [...room.players.values()]
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return left.joinedAt - right.joinedAt;
    })
    .map((player) => ({
      userId: player.userId,
      displayName: player.displayName,
      isHost: player.userId === room.hostId,
      ready: player.ready,
      connected: player.connected,
      score: player.score,
      correctAnswers: player.correctAnswers,
      streak: player.streak,
      answered:
        room.phase === 'ROUND' &&
        Boolean(currentRound) &&
        room.answers.has(player.userId),
      ...(player.placement !== null ? { placement: player.placement } : {}),
    }));
}

function activePublicRound(room: ArenaRoomState): PublicRound | null {
  if (room.phase !== 'ROUND') {
    return null;
  }

  const round = room.plan[room.roundIndex];

  if (!round) {
    return null;
  }

  const audio = room.audioCache.get(round.questionId) ?? null;

  return {
    id: round.id,
    index: round.index,
    totalRounds: room.plan.length,
    format: round.format,
    content: round.content,
    durationMs: round.durationMs,
    startedAt: room.roundStartedAt,
    endsAt: room.roundEndsAt,
    ...(audio
      ? { audio: toRoundAudio(audio) }
      : round.audioText
        ? { fallbackText: round.audioText }
        : {}),
    serverNow: Date.now(),
  };
}

export function arenaSnapshot(room: ArenaRoomState, userId: string): RoomSnapshot {
  const players = arenaPublicPlayers(room);
  const you = players.find((player) => player.userId === userId) ?? null;

  return {
    room: arenaRoomSummary(room),
    you,
    players,
    phase: room.phase,
    countdownEndsAt: room.countdownEndsAt,
    round: activePublicRound(room),
    results: room.lastResults,
    standings: computeArenaStandings(room, room.phase === 'FINISHED'),
    matchIndex: room.matchIndex,
    serverNow: Date.now(),
  };
}

export function connectedArenaPlayers(room: ArenaRoomState): ArenaPlayerState[] {
  return [...room.players.values()].filter((player) => player.connected);
}
