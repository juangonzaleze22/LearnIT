import type { PublicPlayer, PublicStanding } from '../arena/arena.types';
import { speakingLeaguePointsFor } from './speaking-arena.engine';
import {
  MIN_SPEAKING_PLAYERS,
  type SpeakingPlayerState,
  type SpeakingRoomState,
} from './speaking-arena.state';
import type {
  PublicSpeakingRound,
  SpeakingRoomSnapshot,
  SpeakingRoomSummary,
} from './speaking-arena.types';

export function computeStandings(
  room: SpeakingRoomState,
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
            leaguePoints: speakingLeaguePointsFor(placement, player.correctAnswers),
          }
        : {}),
    };
  });
}

export function roomSummary(room: SpeakingRoomState): SpeakingRoomSummary {
  return {
    code: room.code,
    hostId: room.hostId,
    hostName: room.hostName,
    level: room.level,
    mode: 'SPEAK_REPEAT',
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    roundCount: room.roundCount,
    status: room.status,
    phase: room.phase,
    playerCount: room.players.size,
    createdAt: room.createdAt,
  };
}

export function publicPlayers(room: SpeakingRoomState): PublicPlayer[] {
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
      answered: room.phase === 'ROUND' && room.attempts.has(player.userId),
      ...(player.placement !== null ? { placement: player.placement } : {}),
    }));
}

function activePublicRound(room: SpeakingRoomState): PublicSpeakingRound | null {
  if (room.phase !== 'ROUND') {
    return null;
  }

  return buildPublicRound(
    room,
    room.roundIndex,
    room.roundStartedAt,
    room.roundEndsAt,
    room.lastRoundAudio,
    Date.now(),
  );
}

function roundAssessment(
  room: SpeakingRoomState,
  userId: string,
  round: SpeakingRoomState['plan'][number] | null,
): { myAssessment: SpeakingRoomSnapshot['myAssessment']; assessmentRoundId: string | null } {
  const attempt = room.attempts.get(userId);

  if (!attempt || !attempt.evaluated) {
    return { myAssessment: null, assessmentRoundId: null };
  }

  return {
    myAssessment: attempt.assessment,
    assessmentRoundId: round?.id ?? null,
  };
}

function resolveAssessment(
  room: SpeakingRoomState,
  userId: string,
  round: SpeakingRoomState['plan'][number] | null,
): { myAssessment: SpeakingRoomSnapshot['myAssessment']; assessmentRoundId: string | null } {
  if (!userId) {
    return { myAssessment: null, assessmentRoundId: null };
  }

  if (room.phase === 'ROUND') {
    return roundAssessment(room, userId, round);
  }

  if (room.phase !== 'RESULTS' && room.phase !== 'FINISHED') {
    return { myAssessment: null, assessmentRoundId: null };
  }

  return {
    myAssessment: room.lastAssessments.get(userId) ?? null,
    assessmentRoundId: room.lastResults?.roundId ?? null,
  };
}

export function buildSnapshot(
  room: SpeakingRoomState,
  userId: string,
): SpeakingRoomSnapshot {
  const round = room.plan[room.roundIndex] ?? null;
  const players = publicPlayers(room);
  const you = players.find((player) => player.userId === userId) ?? null;
  const assessment = resolveAssessment(room, userId, round);

  return {
    room: roomSummary(room),
    you,
    players,
    phase: room.phase,
    countdownEndsAt: room.countdownEndsAt,
    round: activePublicRound(room),
    results: room.lastResults,
    myAssessment: assessment.myAssessment,
    assessmentRoundId: assessment.assessmentRoundId,
    summary: userId ? room.summaries.get(userId) ?? [] : [],
    standings: computeStandings(room, room.phase === 'FINISHED'),
    matchIndex: room.matchIndex,
    serverNow: Date.now(),
  };
}

export function connectedPlayers(room: SpeakingRoomState): SpeakingPlayerState[] {
  return [...room.players.values()].filter((player) => player.connected);
}

export function allPlayersReady(room: SpeakingRoomState): boolean {
  const connected = connectedPlayers(room);
  return (
    connected.length >= MIN_SPEAKING_PLAYERS &&
    connected.every((player) => player.ready)
  );
}

export function buildPublicRound(
  room: SpeakingRoomState,
  index: number,
  startedAt: number,
  endsAt: number,
  audio: SpeakingRoomState['lastRoundAudio'],
  now: number,
): PublicSpeakingRound | null {
  const round = room.plan[index];
  if (!round) {
    return null;
  }

  return {
    id: round.id,
    index: round.index,
    totalRounds: room.plan.length,
    format: 'SPEAK_REPEAT',
    content: round.content,
    durationMs: round.durationMs,
    startedAt,
    endsAt,
    ...(audio ? { audio } : { fallbackText: round.audioText }),
    serverNow: now,
  };
}
