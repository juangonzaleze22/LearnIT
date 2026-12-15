import { randomUUID } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';

import { QuestionBankService } from './question-bank.service';
import { ArenaAudioService } from './arena-audio.service';
import { ArenaEvents } from './arena.events';
import { computeArenaStandings, connectedArenaPlayers } from './arena.mapper';
import { ArenaPersistence, type ArenaMatchResultEntry } from './arena.persistence';
import {
  MIN_ARENA_PLAYERS,
  type ArenaRoomState,
} from './arena.state';
import {
  ArenaException,
  type ArenaErrorPayload,
  type MatchOverPayload,
  type PublicRound,
  type RoundDefinition,
  type RoundResults,
} from './arena.types';
import { ArenaStore } from './arena.store';

const COUNTDOWN_MS = 3_000;
const RESULTS_MS = 3_500;

@Injectable()
export class ArenaRoundController {
  private readonly logger = new Logger(ArenaRoundController.name);

  constructor(
    private readonly store: ArenaStore,
    private readonly persistence: ArenaPersistence,
    private readonly events: ArenaEvents,
    private readonly questionBank: QuestionBankService,
    private readonly audio: ArenaAudioService,
  ) {}

  startCountdown(room: ArenaRoomState): void {
    this.clearTimer(room);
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

  clearTimer(room: ArenaRoomState): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  closeRound(room: ArenaRoomState, roundId: string): void {
    this.clearTimer(room);
    void this.endRound(room, roundId);
  }

  async closeRoom(room: ArenaRoomState, reason: string): Promise<void> {
    this.clearTimer(room);
    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.store.remove(room.code);
    this.logger.log(`Arena room ${room.code} closed (${reason})`);
    await this.persistence.closeRoom(room.id);
  }

  async cancelMatch(room: ArenaRoomState, reason: string): Promise<void> {
    this.clearTimer(room);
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

  private async beginMatch(room: ArenaRoomState): Promise<void> {
    if (room.phase !== 'COUNTDOWN') {
      return;
    }

    if (connectedArenaPlayers(room).length < MIN_ARENA_PLAYERS) {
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

      for (const round of plan) {
        void this.audio.prewarm(room, round);
      }

      void this.startRound(room, 0);
    } catch (error) {
      this.failMatchStart(room, error);
    }
  }

  private async createMatch(
    room: ArenaRoomState,
  ): Promise<{ plan: RoundDefinition[]; matchId: string }> {
    const excludeQuestionIds = await this.persistence.recentQuestionIds(room.id);
    const plan = await this.questionBank.buildPlan({
      level: room.level,
      roundCount: room.roundCount,
      matchKey: randomUUID(),
      excludeQuestionIds,
    });
    const matchId = await this.persistence.createMatchWithParticipants({
      roomId: room.id,
      index: room.matchIndex + 1,
      roundCount: room.roundCount,
      plan,
      playerIds: connectedArenaPlayers(room).map((player) => player.userId),
    });
    return { plan, matchId };
  }

  private resetRoomForMatch(
    room: ArenaRoomState,
    plan: RoundDefinition[],
    matchId: string,
  ): void {
    room.matchId = matchId;
    room.matchIndex += 1;
    room.plan = plan;
    room.roundIndex = -1;
    room.answers.clear();
    room.lastResults = null;
    room.countdownEndsAt = null;
    room.status = 'LIVE';
    room.audioCache.clear();
    room.audioPromises.clear();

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

  private failMatchStart(room: ArenaRoomState, error: unknown): void {
    room.phase = 'LOBBY';
    room.countdownEndsAt = null;
    room.status = 'WAITING';
    this.clearTimer(room);
    this.events.broadcastState(room);
    this.events.broadcast(room, 'arena:error', {
      code: error instanceof ArenaException ? error.code : 'MATCH_FAILED',
      message:
        error instanceof ArenaException
          ? error.message
          : 'No pudimos iniciar la partida. Inténtalo de nuevo.',
    } satisfies ArenaErrorPayload);
    this.logger.error('Failed to start arena match', error as Error);
  }

  private async startRound(room: ArenaRoomState, index: number): Promise<void> {
    const round = room.plan[index];

    if (!round) {
      await this.finishMatch(room);
      return;
    }

    this.clearTimer(room);
    room.phase = 'ROUND';
    room.roundIndex = index;
    room.answers.clear();
    room.lastResults = null;
    room.updatedAt = Date.now();

    for (const player of room.players.values()) {
      player.ready = false;
    }

    const audio = await this.audio.resolve(room, round);

    if (this.store.get(room.code) !== room || room.status === 'CLOSED') {
      return;
    }

    const now = Date.now();
    room.roundStartedAt = now;
    room.roundEndsAt = now + round.durationMs;

    const publicRound: PublicRound = {
      id: round.id,
      index: round.index,
      totalRounds: room.plan.length,
      format: round.format,
      content: round.content,
      durationMs: round.durationMs,
      startedAt: room.roundStartedAt,
      endsAt: room.roundEndsAt,
      ...(audio ? { audio } : round.audioText ? { fallbackText: round.audioText } : {}),
      serverNow: now,
    };

    this.events.broadcastState(room);
    this.events.broadcast(room, 'game:round', publicRound);

    room.timer = setTimeout(() => {
      void this.endRound(room, round.id);
    }, round.durationMs);
  }

  private async endRound(room: ArenaRoomState, roundId: string): Promise<void> {
    if (room.phase !== 'ROUND') {
      return;
    }

    const round = room.plan[room.roundIndex];

    if (!round || round.id !== roundId) {
      return;
    }

    this.clearTimer(room);

    for (const player of room.players.values()) {
      if (!room.answers.has(player.userId)) {
        player.streak = 0;
      }
    }

    const results: RoundResults = {
      roundId: round.id,
      index: round.index,
      totalRounds: room.plan.length,
      format: round.format,
      content: round.content,
      correctAnswer: round.correctAnswer,
      explanation: round.explanation,
      players: [...room.players.values()].map((player) => {
        const record = room.answers.get(player.userId);
        return {
          userId: player.userId,
          displayName: player.displayName,
          correct: record?.correct ?? false,
          points: record?.points ?? 0,
          responseMs: record?.responseMs ?? round.durationMs,
          answer: record?.answer ?? null,
        };
      }),
      serverNow: Date.now(),
    };

    room.lastResults = results;
    room.phase = 'RESULTS';
    room.updatedAt = Date.now();
    this.events.broadcast(room, 'game:round_end', results);
    this.events.broadcastState(room);

    const isLast = room.roundIndex + 1 >= room.plan.length;
    room.timer = setTimeout(() => {
      if (isLast) {
        void this.finishMatch(room);
      } else {
        void this.startRound(room, room.roundIndex + 1);
      }
    }, RESULTS_MS);
  }

  private async finishMatch(room: ArenaRoomState): Promise<void> {
    if (room.phase === 'FINISHED' || this.store.get(room.code) !== room) {
      return;
    }

    this.clearTimer(room);
    room.phase = 'FINISHED';
    room.status = 'WAITING';
    room.updatedAt = Date.now();

    const standings = computeArenaStandings(room, true);
    const finishedAt = Date.now();

    for (const standing of standings) {
      const player = room.players.get(standing.userId);
      if (player) {
        player.placement = standing.placement ?? null;
        player.leaguePoints = standing.leaguePoints ?? 0;
      }
    }

    const payload: MatchOverPayload = {
      roomCode: room.code,
      standings,
      totalRounds: room.plan.length,
      finishedAt,
      serverNow: finishedAt,
    };

    await this.persistMatchResult(room, standings).catch((error: unknown) => {
      this.logger.error('Failed to persist arena match result', error as Error);
    });

    this.events.broadcast(room, 'game:over', payload);
    this.events.broadcastState(room);
  }

  private async persistMatchResult(
    room: ArenaRoomState,
    standings: ReturnType<typeof computeArenaStandings>,
  ): Promise<void> {
    if (!room.matchId) {
      return;
    }

    const results: ArenaMatchResultEntry[] = standings.map((standing) => ({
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
}
