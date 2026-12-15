import {
  assessSpeaking,
  failedSpeakingAssessment,
  scoreSpeakingRound,
  type SpeakingAssessment,
  type SpeakingScoreResult,
} from './speaking-arena.engine';
import {
  emptyAttemptResult,
  type SpeakingAttemptFinal,
  type SpeakingPlayerState,
  type SpeakingRoomState,
} from './speaking-arena.state';
import type {
  SpeakingPlayerResult,
  SpeakingRoundDefinition,
  SpeakingRoundResults,
} from './speaking-arena.types';

export function applyScore(
  player: SpeakingPlayerState,
  score: SpeakingScoreResult,
  responseMs: number,
): void {
  player.score += score.points;
  player.correctAnswers += score.correct ? 1 : 0;
  player.streak = score.streakAfter;
  player.bestStreak = Math.max(player.bestStreak, score.streakAfter);
  player.totalResponseMs += score.correct ? responseMs : 0;
}

export function finalizePendingAttempts(
  room: SpeakingRoomState,
  round: SpeakingRoundDefinition,
): void {
  for (const player of room.players.values()) {
    const attempt = room.attempts.get(player.userId);

    if (!attempt) {
      player.streak = 0;
      continue;
    }

    if (attempt.evaluated) {
      continue;
    }

    const assessment = failedSpeakingAssessment(
      'La evaluación tardó demasiado. Esta ronda no cuenta para tu racha.',
    );
    const score = scoreSpeakingRound({
      assessment,
      remainingMs: 0,
      durationMs: round.durationMs,
      streakBefore: player.streak,
    });
    attempt.assessment = assessment;
    attempt.status = 'failed';
    attempt.evaluated = true;
    attempt.final = {
      answered: true,
      correct: false,
      failed: true,
      points: 0,
      responseMs: attempt.responseMs,
      quality: 0,
      accuracy: 0,
    };
    applyScore(player, score, attempt.responseMs);
  }
}

export function buildRoundResults(
  room: SpeakingRoomState,
  round: SpeakingRoundDefinition,
): SpeakingRoundResults {
  return {
    roundId: round.id,
    index: round.index,
    totalRounds: room.plan.length,
    format: 'SPEAK_REPEAT',
    content: round.content,
    ...(room.lastRoundAudio ? { audio: room.lastRoundAudio } : {}),
    players: [...room.players.values()].map((player) => {
      const attempt = room.attempts.get(player.userId);
      const final: SpeakingAttemptFinal = attempt?.final ?? emptyAttemptResult(round);
      return {
        userId: player.userId,
        displayName: player.displayName,
        answered: final.answered,
        correct: final.correct,
        failed: final.failed,
        points: final.points,
        responseMs: final.responseMs,
        quality: final.quality,
        accuracy: final.accuracy,
      } satisfies SpeakingPlayerResult;
    }),
    serverNow: Date.now(),
  };
}

function resolveMissedWords(
  assessment: SpeakingAssessment | null,
  final: SpeakingAttemptFinal,
  targetWords: string[],
): string[] {
  if (assessment?.status === 'ok') {
    return assessment.missedWords;
  }

  if (final.answered && final.failed) {
    return [];
  }

  return targetWords;
}

export function appendRoundSummaries(
  room: SpeakingRoomState,
  round: SpeakingRoundDefinition,
): void {
  const emptyAssessment = assessSpeaking(round.content.targetEn, '');
  const targetWords = emptyAssessment.missedWords;

  for (const player of room.players.values()) {
    const attempt = room.attempts.get(player.userId);
    const final = attempt?.final ?? emptyAttemptResult(round);
    const assessment = attempt?.assessment ?? null;
    const list = room.summaries.get(player.userId) ?? [];
    list.push({
      roundId: round.id,
      roundIndex: round.index,
      promptId: round.promptId,
      targetEn: round.content.targetEn,
      translationEs: round.content.translationEs,
      quality: final.quality,
      accuracy: final.accuracy,
      correct: final.correct,
      failed: final.failed,
      answered: final.answered,
      points: final.points,
      missedWords: resolveMissedWords(assessment, final, targetWords),
      transcript: assessment?.transcript ?? '',
    });
    room.summaries.set(player.userId, list);
  }
}
