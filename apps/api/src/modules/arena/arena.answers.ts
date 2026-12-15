import {
  isCorrectAnswer,
  normalizeAnswer,
  scoreRound,
} from './arena.engine';
import {
  clampArenaValue,
  type ArenaPlayerState,
  type ArenaRoomState,
} from './arena.state';
import {
  ArenaException,
  type RoundAnswerRecord,
  type RoundDefinition,
} from './arena.types';

function applyAnswerToPlayer(
  player: ArenaPlayerState,
  score: ReturnType<typeof scoreRound>,
  correct: boolean,
  responseMs: number,
  bestStreakBefore: number,
  previous: RoundAnswerRecord | undefined,
): void {
  player.score += score.points - (previous?.points ?? 0);
  player.correctAnswers += (correct ? 1 : 0) - (previous?.correct ? 1 : 0);
  player.streak = score.streakAfter;
  player.bestStreak = Math.max(bestStreakBefore, score.streakAfter);
  player.totalResponseMs +=
    (correct ? responseMs : 0) - (previous?.correct ? previous.responseMs : 0);
}

export function recordRoundAnswer(
  room: ArenaRoomState,
  player: ArenaPlayerState,
  round: RoundDefinition,
  userId: string,
  rawAnswer: unknown,
  now: number,
): number {
  const answer = normalizeAnswer(round.format, rawAnswer);

  if (!answer) {
    throw new ArenaException('INVALID_ANSWER', 'Respuesta inválida.');
  }

  const previous = room.answers.get(userId);
  const correct = isCorrectAnswer(round.format, answer, round.correctAnswer);
  const responseMs = clampArenaValue(now - room.roundStartedAt, 0, round.durationMs);
  const streakBefore = previous?.streakBefore ?? player.streak;
  const bestStreakBefore = previous?.bestStreakBefore ?? player.bestStreak;
  const score = scoreRound({
    format: round.format,
    correct,
    remainingMs: room.roundEndsAt - now,
    durationMs: round.durationMs,
    streakBefore,
  });

  const record: RoundAnswerRecord = {
    userId,
    answer,
    receivedAt: now,
    responseMs,
    correct,
    points: score.points,
    speedBonus: score.speedBonus,
    streakBonus: score.streakBonus,
    streakBefore,
    bestStreakBefore,
  };
  room.answers.set(userId, record);
  applyAnswerToPlayer(player, score, correct, responseMs, bestStreakBefore, previous);
  room.updatedAt = now;

  return responseMs;
}
