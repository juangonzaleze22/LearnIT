import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import {
  ArenaException,
  type ArenaErrorPayload,
} from '../arena/arena.types';
import { VoiceService } from '../voice/voice.service';
import { SpeakingAudioService } from './speaking-audio.service';
import {
  assessSpeaking,
  failedSpeakingAssessment,
  scoreSpeakingRound,
  SPEAKING_ASSESSMENT_GRACE_MS,
  SPEAKING_AUDIO_WAIT_MS,
  SPEAKING_RESULTS_MS,
  type SpeakingAssessment,
} from './speaking-arena.engine';
import { SpeakingArenaEvents } from './speaking-arena.events';
import {
  buildPublicRound,
  computeStandings,
  connectedPlayers,
} from './speaking-arena.mapper';
import {
  SpeakingArenaPersistence,
  type MatchResultEntry,
} from './speaking-arena.persistence';
import {
  appendRoundSummaries,
  applyScore,
  buildRoundResults,
  finalizePendingAttempts,
} from './speaking-arena.round-results';
import {
  MIN_SPEAKING_PLAYERS,
  type SpeakingAttemptState,
  type SpeakingRoomState,
} from './speaking-arena.state';
import type {
  PublicSpeakingRound,
  SpeakingRoundDefinition,
  SpeakingSummaryPayload,
} from './speaking-arena.types';
import { SpeakingPromptBankService } from './speaking-prompt-bank.service';
import { SpeakingArenaStore } from './speaking-arena.store';

const COUNTDOWN_MS = 3_000;

@Injectable()
export class SpeakingArenaRoundController {
  private readonly logger = new Logger(SpeakingArenaRoundController.name);

  constructor(
    private readonly store: SpeakingArenaStore,
    private readonly persistence: SpeakingArenaPersistence,
    private readonly events: SpeakingArenaEvents,
    private readonly prompts: SpeakingPromptBankService,
    private readonly audio: SpeakingAudioService,
    private readonly voice: VoiceService,
  ) {}

  startCountdown(room: SpeakingRoomState): void {
    this.clearTimers(room);
    room.phase = 'COUNTDOWN';
    room.countdownEndsAt = Date.now() + COUNTDOWN_MS;
    room.updatedAt = Date.now();
    this.events.broadcastState(room);
    this.events.broadcast(room, 'game:countdown', {
      endsAt: room.countdownEndsAt,
      serverNow: Date.now(),
    });
    room.timer = setTimeout(() => {
      void this.beginMatch(room);
    }, COUNTDOWN_MS);
  }

  clearAnswerTimer(room: SpeakingRoomState): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  clearTimers(room: SpeakingRoomState): void {
    this.clearAnswerTimer(room);

    if (room.resultsTimer) {
      clearTimeout(room.resultsTimer);
      room.resultsTimer = null;
    }

    if (room.graceTimer) {
      clearTimeout(room.graceTimer);
      room.graceTimer = null;
    }
  }

  async closeRoom(room: SpeakingRoomState, reason: string): Promise<void> {
    this.clearTimers(room);
    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.store.remove(room.code);
    this.logger.log(`Speaking arena room ${room.code} closed (${reason})`);
    await this.persistence.closeRoom(room.id);
  }

  async cancelMatch(room: SpeakingRoomState, reason: string): Promise<void> {
    this.clearTimers(room);
    await this.persistence.cancelMatch(room.id, room.matchId);

    this.events.broadcast(room, 'game:cancelled', {
      code: 'MATCH_CANCELLED',
      message: reason,
    } satisfies ArenaErrorPayload);

    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.store.remove(room.code);
    await this.persistence.closeRoom(room.id);
  }

  closeRound(room: SpeakingRoomState, roundId: string): void {
    if (room.phase !== 'ROUND') {
      return;
    }

    const round = room.plan[room.roundIndex];

    if (!round || round.id !== roundId || room.roundClosed) {
      return;
    }

    room.roundClosed = true;
    this.clearAnswerTimer(room);
    this.events.broadcastProgress(room);

    const pending = [...room.attempts.values()].some((attempt) => !attempt.evaluated);

    if (!pending) {
      void this.finalizeRound(room, round.id);
      return;
    }

    room.graceTimer = setTimeout(() => {
      void this.finalizeRound(room, round.id);
    }, SPEAKING_ASSESSMENT_GRACE_MS);
    room.graceTimer.unref();
  }

  async assessAttempt(
    room: SpeakingRoomState,
    round: SpeakingRoundDefinition,
    userId: string,
    audio: Buffer,
    mimeType: string,
  ): Promise<void> {
    const attempt = room.attempts.get(userId);
    const player = room.players.get(userId);

    if (!attempt || !player) {
      return;
    }

    let assessment: SpeakingAssessment;

    try {
      const transcript = await this.voice.transcribe(
        audio,
        mimeType,
        round.content.targetEn,
        userId,
      );
      assessment = assessSpeaking(round.content.targetEn, transcript);
    } catch (error) {
      this.logger.warn(
        `Speaking assessment failed for round ${round.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      assessment = failedSpeakingAssessment();
    }

    if (this.isStaleAttempt(room, round, userId, attempt)) {
      return;
    }

    const score = scoreSpeakingRound({
      assessment,
      remainingMs: round.durationMs - attempt.responseMs,
      durationMs: round.durationMs,
      streakBefore: player.streak,
    });

    attempt.assessment = assessment;
    attempt.status = assessment.status === 'failed' ? 'failed' : 'done';
    attempt.evaluated = true;
    attempt.final = {
      answered: true,
      correct: score.correct,
      failed: score.failed,
      points: score.points,
      responseMs: attempt.responseMs,
      quality: score.quality,
      accuracy: score.accuracy,
    };

    applyScore(player, score, attempt.responseMs);
    room.updatedAt = Date.now();
    this.events.broadcastProgress(room);

    if (room.roundClosed) {
      this.maybeFinalizeRound(room, round.id);
    }
  }

  private async beginMatch(room: SpeakingRoomState): Promise<void> {
    if (room.phase !== 'COUNTDOWN') {
      return;
    }

    if (connectedPlayers(room).length < MIN_SPEAKING_PLAYERS) {
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
      this.events.broadcastState(room);
      this.events.broadcast(room, 'arena:error', {
        code: 'NOT_ENOUGH_PLAYERS',
        message: 'La partida se canceló: falta al menos un jugador.',
      } satisfies ArenaErrorPayload);
      return;
    }

    for (const player of [...room.players.values()]) {
      if (!player.connected) {
        room.players.delete(player.userId);
      }
    }

    try {
      const { plan, matchId } = await this.createMatch(room);
      this.resetRoomForMatch(room, plan, matchId);
      void this.prewarmPlan(room, plan);
      void this.startRound(room, 0);
    } catch (error) {
      this.failMatchStart(room, error);
    }
  }

  private async createMatch(
    room: SpeakingRoomState,
  ): Promise<{ plan: SpeakingRoundDefinition[]; matchId: string }> {
    const excludePromptIds = await this.persistence.recentPromptIds(room.id);
    const plan = await this.prompts.buildPlan({
      level: room.level,
      roundCount: room.roundCount,
      matchKey: randomUUID(),
      excludePromptIds,
    });
    const matchId = await this.persistence.createMatchWithParticipants({
      roomId: room.id,
      index: room.matchIndex + 1,
      roundCount: room.roundCount,
      plan,
      playerIds: connectedPlayers(room).map((player) => player.userId),
    });
    return { plan, matchId };
  }

  private resetRoomForMatch(
    room: SpeakingRoomState,
    plan: SpeakingRoundDefinition[],
    matchId: string,
  ): void {
    room.matchId = matchId;
    room.matchIndex += 1;
    room.plan = plan;
    room.roundIndex = -1;
    room.roundClosed = false;
    room.finalizedRoundId = null;
    room.attempts.clear();
    room.lastResults = null;
    room.lastAssessments.clear();
    room.lastRoundAudio = null;
    room.summaries = new Map();
    room.countdownEndsAt = null;
    room.status = 'LIVE';

    for (const player of room.players.values()) {
      player.score = 0;
      player.correctAnswers = 0;
      player.streak = 0;
      player.bestStreak = 0;
      player.totalResponseMs = 0;
      player.placement = null;
      player.leaguePoints = 0;
      player.ready = false;
    }
  }

  private failMatchStart(room: SpeakingRoomState, error: unknown): void {
    room.phase = 'LOBBY';
    room.countdownEndsAt = null;
    room.status = 'WAITING';
    this.clearTimers(room);
    this.events.broadcastState(room);
    this.events.broadcast(room, 'arena:error', {
      code: error instanceof ArenaException ? error.code : 'MATCH_FAILED',
      message:
        error instanceof ArenaException
          ? error.message
          : 'No pudimos iniciar la partida. Inténtalo de nuevo.',
    } satisfies ArenaErrorPayload);
    this.logger.error('Failed to start speaking arena match', error as Error);
  }

  private async prewarmPlan(
    room: SpeakingRoomState,
    plan: SpeakingRoundDefinition[],
  ): Promise<void> {
    for (const round of plan) {
      if (this.store.get(room.code) !== room || room.status === 'CLOSED') {
        return;
      }

      await this.audio.resolve(round);
    }
  }

  private async startRound(room: SpeakingRoomState, index: number): Promise<void> {
    const round = room.plan[index];

    if (!round) {
      await this.finishMatch(room);
      return;
    }

    this.clearTimers(room);
    room.phase = 'ROUND';
    room.roundIndex = index;
    room.roundClosed = false;
    room.finalizedRoundId = null;
    room.attempts.clear();
    room.lastResults = null;
    room.lastAssessments.clear();
    room.lastRoundAudio = null;
    room.updatedAt = Date.now();

    for (const player of room.players.values()) {
      player.ready = false;
    }

    const audio = await Promise.race([
      this.audio.resolve(round),
      new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), SPEAKING_AUDIO_WAIT_MS).unref();
      }),
    ]);

    if (
      this.store.get(room.code) !== room ||
      room.status === 'CLOSED' ||
      room.phase !== 'ROUND' ||
      room.roundIndex !== index
    ) {
      return;
    }

    const now = Date.now();
    room.roundStartedAt = now;
    room.roundEndsAt = now + round.durationMs;
    room.lastRoundAudio = audio;
    room.updatedAt = now;

    const publicRound: PublicSpeakingRound = buildPublicRound(
      room,
      index,
      room.roundStartedAt,
      room.roundEndsAt,
      audio,
      now,
    ) as PublicSpeakingRound;

    this.events.broadcastState(room);
    this.events.broadcast(room, 'game:round', publicRound);

    room.timer = setTimeout(() => {
      this.closeRound(room, round.id);
    }, round.durationMs);
  }

  private isStaleAttempt(
    room: SpeakingRoomState,
    round: SpeakingRoundDefinition,
    userId: string,
    attempt: SpeakingAttemptState,
  ): boolean {
    return (
      this.store.get(room.code) !== room ||
      room.phase !== 'ROUND' ||
      room.roundIndex !== round.index - 1 ||
      room.finalizedRoundId === round.id ||
      room.attempts.get(userId) !== attempt ||
      attempt.evaluated
    );
  }

  private maybeFinalizeRound(room: SpeakingRoomState, roundId: string): void {
    if (
      room.phase !== 'ROUND' ||
      !room.roundClosed ||
      room.finalizedRoundId === roundId
    ) {
      return;
    }

    const pending = [...room.attempts.values()].some((attempt) => !attempt.evaluated);

    if (!pending) {
      void this.finalizeRound(room, roundId);
    }
  }

  private async finalizeRound(
    room: SpeakingRoomState,
    roundId: string,
  ): Promise<void> {
    if (room.phase !== 'ROUND' || room.finalizedRoundId === roundId) {
      return;
    }

    const round = room.plan[room.roundIndex];

    if (!round || round.id !== roundId) {
      return;
    }

    room.finalizedRoundId = roundId;
    this.clearTimers(room);
    finalizePendingAttempts(room, round);

    const results = buildRoundResults(room, round);
    room.lastResults = results;
    room.lastAssessments = new Map(
      [...room.players.values()].map((player) => {
        const attempt = room.attempts.get(player.userId);
        return [player.userId, attempt?.assessment ?? null] as const;
      }),
    );
    appendRoundSummaries(room, round);

    room.phase = 'RESULTS';
    room.updatedAt = Date.now();
    this.events.broadcast(room, 'game:round_end', results);
    this.events.broadcastState(room);

    for (const player of connectedPlayers(room)) {
      this.events.toUser(player.userId, 'speaking:assessment', {
        roundId: round.id,
        assessment: room.lastAssessments.get(player.userId) ?? null,
        serverNow: Date.now(),
      });
    }

    const isLast = room.roundIndex + 1 >= room.plan.length;
    room.resultsTimer = setTimeout(() => {
      if (isLast) {
        void this.finishMatch(room);
      } else {
        void this.startRound(room, room.roundIndex + 1);
      }
    }, SPEAKING_RESULTS_MS);
  }

  private async finishMatch(room: SpeakingRoomState): Promise<void> {
    if (room.phase === 'FINISHED' || this.store.get(room.code) !== room) {
      return;
    }

    this.clearTimers(room);
    room.phase = 'FINISHED';
    room.status = 'WAITING';
    room.updatedAt = Date.now();

    const standings = computeStandings(room, true);
    const finishedAt = Date.now();

    for (const standing of standings) {
      const player = room.players.get(standing.userId);

      if (player) {
        player.placement = standing.placement ?? null;
        player.leaguePoints = standing.leaguePoints ?? 0;
      }
    }

    await this.persistMatchResult(room, standings).catch((error: unknown) => {
      this.logger.error('Failed to persist speaking arena match result', error as Error);
    });

    this.events.broadcast(room, 'game:over', {
      roomCode: room.code,
      standings,
      totalRounds: room.plan.length,
      finishedAt,
      serverNow: finishedAt,
    });

    this.events.broadcastState(room);
    this.sendSummaries(room);
  }

  private async persistMatchResult(
    room: SpeakingRoomState,
    standings: ReturnType<typeof computeStandings>,
  ): Promise<void> {
    if (!room.matchId) {
      return;
    }

    const results: MatchResultEntry[] = standings.map((standing) => ({
      userId: standing.userId,
      score: standing.score,
      correctAnswers: standing.correctAnswers,
      totalResponseMs: room.players.get(standing.userId)?.totalResponseMs ?? 0,
      placement: standing.placement ?? 1,
      leaguePoints: standing.leaguePoints ?? 0,
    }));

    await this.persistence.persistMatchResult({
      roomId: room.id,
      matchId: room.matchId,
      results,
    });
  }

  private sendSummaries(room: SpeakingRoomState): void {
    for (const player of connectedPlayers(room)) {
      const payload: SpeakingSummaryPayload = {
        roomCode: room.code,
        rounds: [...(room.summaries.get(player.userId) ?? [])].sort(
          (left, right) => left.roundIndex - right.roundIndex,
        ),
        serverNow: Date.now(),
      };
      this.events.toUser(player.userId, 'speaking:summary', payload);
    }
  }
}
