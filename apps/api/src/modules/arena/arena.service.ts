import {
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';

import { recordRoundAnswer } from './arena.answers';
import { ArenaEvents } from './arena.events';
import {
  arenaOpenRoomEntry,
  arenaRoomSummary,
  arenaSnapshot,
  connectedArenaPlayers,
} from './arena.mapper';
import { ArenaPersistence } from './arena.persistence';
import { ArenaRoundController } from './arena.round-controller';
import {
  clampArenaValue,
  createArenaRoomState,
  MIN_ARENA_PLAYERS,
  type ArenaRoomState,
} from './arena.state';
import {
  ArenaException,
  type ArenaBroadcaster,
  type ArenaHistoryEntry,
  type CreateRoomInput,
  type LeaderboardResult,
  type OpenRoomEntry,
  type RoomSnapshot,
  type RoomSummary,
} from './arena.types';
import { ArenaStore } from './arena.store';

@Injectable()
export class ArenaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ArenaService.name);
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly store: ArenaStore,
    private readonly persistence: ArenaPersistence,
    private readonly events: ArenaEvents,
    private readonly rounds: ArenaRoundController,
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
      this.rounds.clearTimer(room);
    }
  }

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.events.setBroadcaster(broadcaster);
  }

  async createRoom(userId: string, input: CreateRoomInput): Promise<RoomSummary> {
    const maxPlayers = clampArenaValue(
      Math.round(input.maxPlayers ?? this.store.defaultMaxPlayers),
      MIN_ARENA_PLAYERS,
      this.store.defaultMaxPlayers,
    );
    const roundCount = clampArenaValue(Math.round(input.roundCount ?? 10), 3, 15);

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

    const room = createArenaRoomState({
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
    this.logger.log(`Arena room ${room.code} created by ${userId}`);

    return arenaRoomSummary(room);
  }

  async preview(code: string): Promise<RoomSummary> {
    const room = await this.store.ensureRoom(code);

    if (!room) {
      throw new NotFoundException('La sala no existe o ya expiró.');
    }

    return arenaRoomSummary(room);
  }

  async listOpenRooms(): Promise<OpenRoomEntry[]> {
    const entries = new Map<string, OpenRoomEntry>();

    for (const room of this.store.values()) {
      if (
        room.isPublic &&
        room.status === 'WAITING' &&
        room.phase === 'LOBBY' &&
        room.players.size < room.maxPlayers
      ) {
        entries.set(room.code, arenaOpenRoomEntry(room));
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
  ): Promise<RoomSnapshot> {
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
      this.rounds.clearTimer(room);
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

  async setReady(code: string, userId: string, ready: boolean): Promise<RoomSnapshot> {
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

    if (this.allReady(room)) {
      this.rounds.startCountdown(room);
    } else {
      this.events.broadcastState(room);
    }

    return this.snapshot(room, userId);
  }

  async start(hostId: string, code: string): Promise<RoomSnapshot> {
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

    if (connectedArenaPlayers(room).length < MIN_ARENA_PLAYERS) {
      throw new ArenaException(
        'NOT_ENOUGH_PLAYERS',
        'Necesitas al menos 2 jugadores para jugar.',
      );
    }

    this.rounds.startCountdown(room);
    return this.snapshot(room, hostId);
  }

  async answer(
    userId: string,
    roundId: string,
    rawAnswer: unknown,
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

    const player = room.players.get(userId);

    if (!player) {
      throw new ArenaException('NOT_IN_ROOM', 'No estás en esta partida.');
    }

    const now = Date.now();

    if (now >= room.roundEndsAt) {
      throw new ArenaException('ROUND_CLOSED', 'Se acabó el tiempo.');
    }

    const responseMs = recordRoundAnswer(
      room,
      player,
      round,
      userId,
      rawAnswer,
      now,
    );
    this.events.broadcastAnswerProgress(room, now);

    if (
      connectedArenaPlayers(room).every((item) => room.answers.has(item.userId))
    ) {
      this.rounds.closeRound(room, round.id);
    }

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
        const next = connectedArenaPlayers(room)[0] ?? [...room.players.values()][0];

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

      if (room.phase === 'COUNTDOWN' && room.players.size < MIN_ARENA_PLAYERS) {
        this.rounds.clearTimer(room);
        room.phase = 'LOBBY';
        room.countdownEndsAt = null;
        this.events.broadcastState(room);
        return;
      }

      this.events.broadcastState(room);

      if (room.phase !== 'LOBBY' && connectedArenaPlayers(room).length === 0) {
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
      throw new ArenaException('INVALID_PHASE', 'Solo puedes expulsar en la sala de espera.');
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

  async rematch(hostId: string, code: string): Promise<RoomSnapshot> {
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

    this.rounds.clearTimer(room);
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

  private resetRoomForRematch(room: ArenaRoomState): void {
    room.phase = 'LOBBY';
    room.status = 'WAITING';
    room.matchId = null;
    room.plan = [];
    room.roundIndex = -1;
    room.answers.clear();
    room.lastResults = null;
    room.countdownEndsAt = null;
    room.audioCache.clear();
    room.audioPromises.clear();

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

  private markDisconnected(room: ArenaRoomState, userId: string): void {
    const player = room.players.get(userId);

    if (!player) {
      return;
    }

    player.connected = false;
    player.socketId = null;
    player.ready = false;
    room.updatedAt = Date.now();
    this.events.broadcastState(room);

    if (room.phase !== 'LOBBY' && connectedArenaPlayers(room).length === 0) {
      void this.rounds.cancelMatch(room, 'Todos los jugadores salieron de la partida.');
    }
  }

  private allReady(room: ArenaRoomState): boolean {
    const connected = connectedArenaPlayers(room);
    return (
      connected.length >= MIN_ARENA_PLAYERS &&
      connected.every((player) => player.ready)
    );
  }

  private snapshot(room: ArenaRoomState, userId: string): RoomSnapshot {
    return arenaSnapshot(room, userId);
  }

  private async cleanupStale(): Promise<void> {
    const now = Date.now();

    for (const room of this.store.values()) {
      if (
        now - room.updatedAt > this.store.ttlMs &&
        connectedArenaPlayers(room).length === 0
      ) {
        await this.rounds.closeRoom(room, 'expired');
      }
    }

    await this.persistence.cleanupStaleRecords(this.store.ttlMs);
  }
}
