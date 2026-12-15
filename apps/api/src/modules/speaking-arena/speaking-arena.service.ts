import {
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

import {
  ArenaException,
  type ArenaBroadcaster,
  type ArenaHistoryEntry,
  type LeaderboardResult,
} from '../arena/arena.types';
import { parseSpeakingAudio } from './speaking-arena.audio';
import { SpeakingArenaEvents } from './speaking-arena.events';
import {
  allPlayersReady,
  buildSnapshot,
  connectedPlayers,
  roomSummary,
} from './speaking-arena.mapper';
import { SpeakingArenaPersistence } from './speaking-arena.persistence';
import { SpeakingArenaRoundController } from './speaking-arena.round-controller';
import {
  clamp,
  createSpeakingRoomState,
  MIN_SPEAKING_PLAYERS,
  type SpeakingRoomState,
} from './speaking-arena.state';
import type {
  CreateSpeakingRoomInput,
  SpeakingRoomSnapshot,
  SpeakingRoomSummary,
  SpeakingRoundDefinition,
} from './speaking-arena.types';
import { SpeakingArenaStore } from './speaking-arena.store';

@Injectable()
export class SpeakingArenaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SpeakingArenaService.name);
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly store: SpeakingArenaStore,
    private readonly persistence: SpeakingArenaPersistence,
    private readonly events: SpeakingArenaEvents,
    private readonly rounds: SpeakingArenaRoundController,
  ) {}

  onModuleInit(): void {
    this.cleanupTimer = setInterval(() => {
      void this.cleanupStale();
    }, 10 * 60_000);
    this.cleanupTimer.unref();
    void this.cleanupStale();
  }

  onModuleDestroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    for (const room of this.store.values()) {
      this.rounds.clearTimers(room);
    }
  }

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.events.setBroadcaster(broadcaster);
  }

  async createRoom(
    userId: string,
    input: CreateSpeakingRoomInput,
  ): Promise<SpeakingRoomSummary> {
    const maxPlayers = clamp(
      Math.round(input.maxPlayers ?? this.store.defaultMaxPlayers),
      MIN_SPEAKING_PLAYERS,
      this.store.defaultMaxPlayers,
    );
    const roundCount = clamp(Math.round(input.roundCount ?? 10), 3, 15);

    if (this.store.findActiveMatchForHost(userId)) {
      throw new ArenaException(
        'ALREADY_PLAYING',
        'Ya tienes una partida en curso. Termínala antes de crear otra sala.',
      );
    }

    for (const room of this.store.lobbyRoomsForHost(userId)) {
      await this.rounds.closeRoom(room, 'replaced');
    }

    await this.persistence.closeWaitingRoomsForHost(userId);

    const code = await this.store.nextFreeCode();
    const saved = await this.persistence.createRoom({
      code,
      hostId: userId,
      level: input.level,
      isPublic: input.isPublic ?? true,
      maxPlayers,
      roundCount,
    });

    const room = createSpeakingRoomState({
      id: saved.id,
      code: saved.code,
      hostId: saved.hostId,
      hostName: saved.hostName,
      level: saved.level,
      isPublic: saved.isPublic,
      maxPlayers: saved.maxPlayers,
      roundCount: saved.roundCount,
      createdAt: saved.createdAt.getTime(),
    });

    this.store.add(room);
    this.logger.log(`Speaking arena room ${room.code} created by ${userId}`);

    return roomSummary(room);
  }

  async preview(code: string): Promise<SpeakingRoomSummary> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new NotFoundException('La sala no existe o ya expiró.');
    }

    return roomSummary(room);
  }

  async listOpenRooms(): Promise<SpeakingRoomSummary[]> {
    const entries = new Map<string, SpeakingRoomSummary>();

    for (const room of this.store.values()) {
      if (
        room.isPublic &&
        room.status === 'WAITING' &&
        room.phase === 'LOBBY' &&
        room.players.size < room.maxPlayers
      ) {
        entries.set(room.code, roomSummary(room));
      }
    }

    const saved = await this.persistence.listOpenRooms(this.store.ttlMs);

    for (const room of saved) {
      if (!entries.has(room.code)) {
        entries.set(room.code, room);
      }
    }

    return [...entries.values()].sort((left, right) => right.createdAt - left.createdAt);
  }

  async join(
    code: string,
    userId: string,
    socketId: string,
  ): Promise<SpeakingRoomSnapshot> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    let player = room.players.get(userId);
    const isNew = !player;

    if (!player && room.phase !== 'LOBBY') {
      throw new ArenaException(
        'MATCH_IN_PROGRESS',
        'La partida ya comenzó. Pide una revancha al anfitrión.',
      );
    }

    if (!player && room.players.size >= room.maxPlayers) {
      throw new ArenaException('ROOM_FULL', 'La sala está llena.');
    }

    if (!player) {
      const displayName = await this.persistence.findUserDisplayName(userId);

      if (!displayName) {
        throw new ArenaException('USER_NOT_FOUND', 'Tu cuenta no está disponible.');
      }

      player = {
        userId,
        displayName,
        isHost: userId === room.hostId,
        ready: false,
        connected: true,
        socketId,
        score: 0,
        correctAnswers: 0,
        streak: 0,
        bestStreak: 0,
        totalResponseMs: 0,
        placement: null,
        leaguePoints: 0,
        joinedAt: Date.now(),
      };
      room.players.set(userId, player);
    } else {
      player.connected = true;
      player.socketId = socketId;
    }

    if (room.phase === 'COUNTDOWN' && isNew) {
      this.rounds.clearAnswerTimer(room);
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
    }

    room.updatedAt = Date.now();
    this.events.broadcastState(room);
    this.events.broadcast(room, 'game:countdown', {
      endsAt: room.phase === 'COUNTDOWN' ? room.countdownEndsAt : null,
      serverNow: Date.now(),
    });

    return this.snapshot(room, userId);
  }

  async setReady(
    code: string,
    userId: string,
    ready: boolean,
  ): Promise<SpeakingRoomSnapshot> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.phase !== 'LOBBY') {
      throw new ArenaException('INVALID_PHASE', 'La partida ya está en marcha.');
    }

    const player = room.players.get(userId);

    if (!player) {
      throw new ArenaException('NOT_IN_ROOM', 'No estás en esta sala.');
    }

    player.ready = ready;
    player.connected = true;
    room.updatedAt = Date.now();

    if (allPlayersReady(room)) {
      this.rounds.startCountdown(room);
    } else {
      this.events.broadcastState(room);
    }

    return this.snapshot(room, userId);
  }

  async start(hostId: string, code: string): Promise<SpeakingRoomSnapshot> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.hostId !== hostId) {
      throw new ArenaException('NOT_HOST', 'Solo el anfitrión puede iniciar.');
    }

    if (room.phase !== 'LOBBY') {
      throw new ArenaException('INVALID_PHASE', 'La partida ya está en marcha.');
    }

    if (connectedPlayers(room).length < MIN_SPEAKING_PLAYERS) {
      throw new ArenaException(
        'NOT_ENOUGH_PLAYERS',
        'Necesitas al menos 2 jugadores para jugar.',
      );
    }

    this.rounds.startCountdown(room);
    return this.snapshot(room, hostId);
  }

  async submitAudio(
    userId: string,
    roundId: string,
    audioBase64: unknown,
    mimeType: unknown,
    durationMs?: unknown,
  ): Promise<{ accepted: true; responseMs: number }> {
    const room = this.store.findRoomByPlayer(userId);

    if (!room) {
      throw new ArenaException('NOT_IN_ROOM', 'No estás en una partida activa.');
    }

    if (room.phase !== 'ROUND') {
      throw new ArenaException('INVALID_PHASE', 'La ronda ya terminó.');
    }

    const round = room.plan[room.roundIndex];

    if (!round || round.id !== roundId) {
      throw new ArenaException('ROUND_MISMATCH', 'Esa ronda ya no está activa.');
    }

    if (!room.players.has(userId)) {
      throw new ArenaException('NOT_IN_ROOM', 'No estás en esta partida.');
    }

    const now = Date.now();

    if (room.roundClosed || now >= room.roundEndsAt) {
      throw new ArenaException('ROUND_CLOSED', 'Se acabó el tiempo.');
    }

    if (room.attempts.has(userId)) {
      throw new ArenaException('ALREADY_ANSWERED', 'Ya enviaste tu frase en esta ronda.');
    }

    const { audioBuffer, normalizedMime } = parseSpeakingAudio(
      audioBase64,
      mimeType,
      durationMs,
    );
    const responseMs = clamp(now - room.roundStartedAt, 0, round.durationMs);

    room.attempts.set(userId, {
      userId,
      responseMs,
      receivedAt: now,
      status: 'pending',
      evaluated: false,
      assessment: null,
      final: null,
    });
    room.updatedAt = now;
    this.events.broadcastProgress(room);
    void this.rounds.assessAttempt(room, round, userId, audioBuffer, normalizedMime);
    this.closeRoundIfAllAnswered(room, round);

    return { accepted: true, responseMs };
  }

  async leave(code: string, userId: string): Promise<void> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      return;
    }

    const player = room.players.get(userId);

    if (!player) {
      return;
    }

    if (room.phase === 'LOBBY') {
      room.players.delete(userId);

      if (player.isHost) {
        const next = connectedPlayers(room)[0] ?? [...room.players.values()][0];

        if (next) {
          room.hostId = next.userId;
          next.isHost = true;
          await this.persistence.updateHost(room.id, next.userId);
        }
      }

      if (room.players.size === 0) {
        await this.rounds.closeRoom(room, 'empty');
        return;
      }

      room.updatedAt = Date.now();
      this.events.broadcastState(room);
      return;
    }

    this.markDisconnected(room, userId);
  }

  async disconnect(socketId: string): Promise<void> {
    for (const room of this.store.values()) {
      const player = [...room.players.values()].find(
        (item) => item.socketId === socketId,
      );

      if (!player) {
        continue;
      }

      player.socketId = null;
      player.connected = false;
      room.updatedAt = Date.now();

      if (room.phase === 'LOBBY' && !player.isHost) {
        room.players.delete(player.userId);
        this.events.broadcastState(room);
        return;
      }

      if (
        room.phase === 'COUNTDOWN' &&
        connectedPlayers(room).length < MIN_SPEAKING_PLAYERS
      ) {
        this.rounds.clearAnswerTimer(room);
        room.phase = 'LOBBY';
        room.countdownEndsAt = null;
        this.events.broadcastState(room);
        return;
      }

      this.events.broadcastState(room);

      if (room.phase !== 'LOBBY' && connectedPlayers(room).length === 0) {
        await this.rounds.cancelMatch(room, 'Todos los jugadores se desconectaron.');
      }

      return;
    }
  }

  async kick(hostId: string, code: string, targetUserId: string): Promise<void> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.hostId !== hostId) {
      throw new ArenaException('NOT_HOST', 'Solo el anfitrión puede expulsar.');
    }

    if (room.phase !== 'LOBBY') {
      throw new ArenaException(
        'INVALID_PHASE',
        'Solo puedes expulsar en la sala de espera.',
      );
    }

    if (targetUserId === hostId) {
      throw new ArenaException('INVALID_TARGET', 'No puedes expulsarte a ti mismo.');
    }

    const target = room.players.get(targetUserId);

    if (!target) {
      return;
    }

    room.players.delete(targetUserId);
    this.events.broadcast(room, 'room:kicked', {
      userId: targetUserId,
      message: 'El anfitrión te sacó de la sala.',
    });
    this.events.broadcastState(room);
  }

  async rematch(hostId: string, code: string): Promise<SpeakingRoomSnapshot> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.hostId !== hostId) {
      throw new ArenaException('NOT_HOST', 'Solo el anfitrión puede pedir revancha.');
    }

    if (room.phase !== 'FINISHED') {
      throw new ArenaException('INVALID_PHASE', 'La partida todavía no terminó.');
    }

    this.rounds.clearTimers(room);
    this.resetRoomForRematch(room);
    await this.persistence.reopenRoom(room.id);
    room.updatedAt = Date.now();
    this.events.broadcastState(room);

    return this.snapshot(room, hostId);
  }

  async leaderboard(
    scope: 'all' | 'week',
    userId: string,
  ): Promise<LeaderboardResult> {
    return scope === 'week'
      ? this.persistence.weeklyLeaderboard(userId)
      : this.persistence.globalLeaderboard(userId);
  }

  async history(userId: string): Promise<ArenaHistoryEntry[]> {
    return this.persistence.history(userId);
  }

  private closeRoundIfAllAnswered(
    room: SpeakingRoomState,
    round: SpeakingRoundDefinition,
  ): void {
    const connected = connectedPlayers(room);

    if (connected.every((player) => room.attempts.has(player.userId))) {
      this.rounds.closeRound(room, round.id);
    }
  }

  private resetRoomForRematch(room: SpeakingRoomState): void {
    room.phase = 'LOBBY';
    room.status = 'WAITING';
    room.matchId = null;
    room.plan = [];
    room.roundIndex = -1;
    room.roundClosed = false;
    room.finalizedRoundId = null;
    room.attempts.clear();
    room.lastResults = null;
    room.lastAssessments.clear();
    room.lastRoundAudio = null;
    room.summaries = new Map();
    room.countdownEndsAt = null;

    for (const player of room.players.values()) {
      player.ready = false;
      player.score = 0;
      player.correctAnswers = 0;
      player.streak = 0;
      player.bestStreak = 0;
      player.totalResponseMs = 0;
      player.placement = null;
      player.leaguePoints = 0;
    }
  }

  private markDisconnected(room: SpeakingRoomState, userId: string): void {
    const player = room.players.get(userId);

    if (!player) {
      return;
    }

    player.connected = false;
    player.socketId = null;
    player.ready = false;
    room.updatedAt = Date.now();
    this.events.broadcastState(room);

    if (room.phase !== 'LOBBY' && connectedPlayers(room).length === 0) {
      void this.rounds.cancelMatch(room, 'Todos los jugadores salieron de la partida.');
    }
  }

  private snapshot(room: SpeakingRoomState, userId: string): SpeakingRoomSnapshot {
    return buildSnapshot(room, userId);
  }


  private async cleanupStale(): Promise<void> {
    const now = Date.now();

    for (const room of this.store.values()) {
      if (
        now - room.updatedAt > this.store.ttlMs &&
        connectedPlayers(room).length === 0
      ) {
        await this.rounds.closeRoom(room, 'ttl');
        continue;
      }

      if (
        room.phase === 'LOBBY' &&
        room.players.size === 0 &&
        now - room.createdAt > 10 * 60_000
      ) {
        await this.rounds.closeRoom(room, 'empty');
        continue;
      }

      const connected = connectedPlayers(room);

      if (
        room.phase !== 'LOBBY' &&
        room.phase !== 'FINISHED' &&
        connected.length === 0
      ) {
        await this.rounds.cancelMatch(room, 'La sala quedó vacía.');
      }
    }
  }
}
