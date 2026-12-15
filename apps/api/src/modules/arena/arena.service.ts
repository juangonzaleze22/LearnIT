import { randomInt, randomUUID } from 'node:crypto';

import {
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ArenaGameMode as PrismaArenaGameMode,
  ArenaMatchStatus as PrismaArenaMatchStatus,
  ArenaRoomStatus as PrismaArenaRoomStatus,
  type CefrLevel,
  type Prisma,
} from '@prisma/client';
import type { SynthesizedSpeech as Speech } from '../voice/voice.types';

import { PrismaService } from '../../prisma/prisma.service';
import { VoiceService } from '../voice/voice.service';
import {
  isCorrectAnswer,
  leaguePointsFor,
  normalizeAnswer,
  scoreRound,
  weekStart,
} from './arena.engine';
import {
  ArenaException,
  type ArenaBroadcaster,
  type ArenaErrorPayload,
  type ArenaHistoryEntry,
  type CreateRoomInput,
  type LeaderboardEntry,
  type LeaderboardResult,
  type MatchOverPayload,
  type OpenRoomEntry,
  type PublicPlayer,
  type PublicRound,
  type PublicStanding,
  type RoomSnapshot,
  type RoomSummary,
  type RoundAnswerRecord,
  type RoundAudio,
  type RoundDefinition,
  type RoundResults,
} from './arena.types';
import { QuestionBankService } from './question-bank.service';

type RoomPhase = RoomSnapshot['phase'];

interface ArenaPlayerState {
  userId: string;
  displayName: string;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
  socketId: string | null;
  score: number;
  correctAnswers: number;
  streak: number;
  bestStreak: number;
  totalResponseMs: number;
  placement: number | null;
  leaguePoints: number;
  joinedAt: number;
}

interface ArenaRoomState {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: 'WAITING' | 'LIVE' | 'CLOSED';
  phase: RoomPhase;
  players: Map<string, ArenaPlayerState>;
  matchId: string | null;
  matchIndex: number;
  plan: RoundDefinition[];
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  answers: Map<string, RoundAnswerRecord>;
  lastResults: RoundResults | null;
  countdownEndsAt: number | null;
  timer: NodeJS.Timeout | null;
  createdAt: number;
  updatedAt: number;
  audioCache: Map<string, Speech | null>;
  audioPromises: Map<string, Promise<Speech | null>>;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COUNTDOWN_MS = 3_000;
const RESULTS_MS = 3_500;
const AUDIO_WAIT_MS = 5_000;
const MIN_PLAYERS = 2;

function randomCode(length = 6): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function toAudio(speech: Speech): RoundAudio {
  return {
    audioBase64: speech.audioBase64,
    mimeType: speech.mimeType,
    sampleRate: speech.sampleRate,
    durationSeconds: speech.durationSeconds,
  };
}

@Injectable()
export class ArenaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ArenaService.name);
  private readonly rooms = new Map<string, ArenaRoomState>();
  private readonly ttlMs: number;
  private readonly defaultMaxPlayers: number;
  private broadcaster: ArenaBroadcaster | null = null;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly questionBank: QuestionBankService,
    private readonly voice: VoiceService,
    config: ConfigService,
  ) {
    this.ttlMs =
      Number(config.get<string>('ARENA_ROOM_TTL_MINUTES', '120')) * 60_000;
    this.defaultMaxPlayers = Number(
      config.get<string>('ARENA_MAX_PLAYERS', '8'),
    );
  }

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

    for (const room of this.rooms.values()) {
      this.clearTimer(room);
    }
  }

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.broadcaster = broadcaster;
  }

  async createRoom(userId: string, input: CreateRoomInput): Promise<RoomSummary> {
    const maxPlayers = clamp(
      Math.round(input.maxPlayers ?? this.defaultMaxPlayers),
      MIN_PLAYERS,
      this.defaultMaxPlayers,
    );
    const roundCount = clamp(Math.round(input.roundCount ?? 10), 3, 15);

    const activeMatch = [...this.rooms.values()].find(
      (room) =>
        room.hostId === userId &&
        (room.phase === 'COUNTDOWN' ||
          room.phase === 'ROUND' ||
          room.phase === 'RESULTS'),
    );

    if (activeMatch) {
      throw new ArenaException(
        'ALREADY_PLAYING',
        'Ya tienes una partida en curso. Termínala antes de crear otra sala.',
      );
    }

    for (const room of [...this.rooms.values()]) {
      if (room.hostId === userId && room.phase === 'LOBBY') {
        await this.closeRoom(room, 'replaced');
      }
    }

    await this.prisma.arenaRoom.updateMany({
      where: {
        hostId: userId,
        mode: PrismaArenaGameMode.QUIZ,
        status: PrismaArenaRoomStatus.WAITING,
      },
      data: { status: PrismaArenaRoomStatus.CLOSED, closedAt: new Date() },
    });

    let code = randomCode();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const existing =
        this.rooms.has(code) ||
        (await this.prisma.arenaRoom.findUnique({ where: { code } }));

      if (!existing) {
        break;
      }

      code = randomCode();
    }

    const saved = await this.prisma.arenaRoom.create({
      data: {
        code,
        hostId: userId,
        level: input.level,
        mode: PrismaArenaGameMode.QUIZ,
        isPublic: input.isPublic ?? true,
        maxPlayers,
        roundCount,
        status: PrismaArenaRoomStatus.WAITING,
      },
      include: { host: { select: { displayName: true } } },
    });

    const room: ArenaRoomState = {
      id: saved.id,
      code: saved.code,
      hostId: saved.hostId,
      hostName: saved.host.displayName,
      level: saved.level,
      isPublic: saved.isPublic,
      maxPlayers: saved.maxPlayers,
      roundCount: saved.roundCount,
      status: 'WAITING',
      phase: 'LOBBY',
      players: new Map(),
      matchId: null,
      matchIndex: 0,
      plan: [],
      roundIndex: -1,
      roundStartedAt: 0,
      roundEndsAt: 0,
      answers: new Map(),
      lastResults: null,
      countdownEndsAt: null,
      timer: null,
      createdAt: saved.createdAt.getTime(),
      updatedAt: Date.now(),
      audioCache: new Map(),
      audioPromises: new Map(),
    };

    this.rooms.set(room.code, room);
    this.logger.log(`Arena room ${room.code} created by ${userId}`);

    return this.roomSummary(room);
  }

  async preview(code: string): Promise<RoomSummary> {
    const room = await this.ensureRoom(code);

    if (!room) {
      throw new NotFoundException('La sala no existe o ya expiró.');
    }

    return this.roomSummary(room);
  }

  async listOpenRooms(): Promise<OpenRoomEntry[]> {
    const entries = new Map<string, OpenRoomEntry>();

    for (const room of this.rooms.values()) {
      if (
        room.isPublic &&
        room.status === 'WAITING' &&
        room.phase === 'LOBBY' &&
        room.players.size < room.maxPlayers
      ) {
        entries.set(room.code, this.openRoomEntry(room));
      }
    }

    const saved = await this.prisma.arenaRoom.findMany({
      where: {
        mode: PrismaArenaGameMode.QUIZ,
        isPublic: true,
        status: PrismaArenaRoomStatus.WAITING,
        createdAt: { gt: new Date(Date.now() - this.ttlMs) },
      },
      include: { host: { select: { displayName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    for (const room of saved) {
      if (entries.has(room.code)) {
        continue;
      }

      entries.set(room.code, {
        code: room.code,
        hostName: room.host.displayName,
        level: room.level,
        mode: 'QUIZ',
        isPublic: room.isPublic,
        maxPlayers: room.maxPlayers,
        roundCount: room.roundCount,
        playerCount: 0,
        createdAt: room.createdAt.getTime(),
      });
    }

    return [...entries.values()].sort((left, right) => right.createdAt - left.createdAt);
  }

  async join(
    code: string,
    userId: string,
    socketId: string,
  ): Promise<RoomSnapshot> {
    const room = await this.ensureRoom(code);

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
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { displayName: true },
      });

      if (!user) {
        throw new ArenaException('USER_NOT_FOUND', 'Tu cuenta no está disponible.');
      }

      player = {
        userId,
        displayName: user.displayName,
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
      this.clearTimer(room);
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
    }

    room.updatedAt = Date.now();
    this.broadcastState(room);
    this.broadcast(room, 'game:countdown', {
      endsAt: room.phase === 'COUNTDOWN' ? room.countdownEndsAt : null,
      serverNow: Date.now(),
    });

    return this.snapshot(room, userId);
  }

  async setReady(code: string, userId: string, ready: boolean): Promise<RoomSnapshot> {
    const room = await this.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.phase !== 'LOBBY') {
      throw new ArenaException(
        'INVALID_PHASE',
        'La partida ya está en marcha.',
      );
    }

    const player = room.players.get(userId);

    if (!player) {
      throw new ArenaException('NOT_IN_ROOM', 'No estás en esta sala.');
    }

    player.ready = ready;
    player.connected = true;
    room.updatedAt = Date.now();

    if (this.allReady(room)) {
      this.startCountdown(room);
    } else {
      this.broadcastState(room);
    }

    return this.snapshot(room, userId);
  }

  async start(hostId: string, code: string): Promise<RoomSnapshot> {
    const room = await this.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.hostId !== hostId) {
      throw new ArenaException('NOT_HOST', 'Solo el anfitrión puede iniciar.');
    }

    if (room.phase !== 'LOBBY') {
      throw new ArenaException('INVALID_PHASE', 'La partida ya está en marcha.');
    }

    if (this.connectedPlayers(room).length < MIN_PLAYERS) {
      throw new ArenaException(
        'NOT_ENOUGH_PLAYERS',
        'Necesitas al menos 2 jugadores para jugar.',
      );
    }

    this.startCountdown(room);
    return this.snapshot(room, hostId);
  }

  async answer(
    userId: string,
    roundId: string,
    rawAnswer: unknown,
  ): Promise<{ accepted: true; responseMs: number }> {
    const room = this.findRoomByPlayer(userId);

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

    const answer = normalizeAnswer(round.format, rawAnswer);

    if (!answer) {
      throw new ArenaException('INVALID_ANSWER', 'Respuesta inválida.');
    }

    const previous = room.answers.get(userId);
    const correct = isCorrectAnswer(round.format, answer, round.correctAnswer);
    const responseMs = clamp(now - room.roundStartedAt, 0, round.durationMs);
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

    player.score += score.points - (previous?.points ?? 0);
    player.correctAnswers +=
      (correct ? 1 : 0) - (previous?.correct ? 1 : 0);
    player.streak = score.streakAfter;
    player.bestStreak = Math.max(bestStreakBefore, score.streakAfter);
    player.totalResponseMs +=
      (correct ? responseMs : 0) - (previous?.correct ? previous.responseMs : 0);
    room.updatedAt = now;

    const connected = this.connectedPlayers(room);
    this.broadcast(room, 'game:answer_progress', {
      answered: connected.filter((item) => room.answers.has(item.userId)).length,
      total: connected.length,
      serverNow: now,
    });

    if (connected.every((item) => room.answers.has(item.userId))) {
      this.clearTimer(room);
      void this.endRound(room, round.id);
    }

    return { accepted: true, responseMs };
  }

  async leave(code: string, userId: string): Promise<void> {
    const room = await this.ensureRoom(code);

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
        const next = this.connectedPlayers(room)[0] ?? [...room.players.values()][0];

        if (next) {
          room.hostId = next.userId;
          next.isHost = true;
          await this.prisma.arenaRoom
            .update({ where: { id: room.id }, data: { hostId: next.userId } })
            .catch(() => undefined);
        }
      }

      if (room.players.size === 0) {
        await this.closeRoom(room, 'empty');
        return;
      }

      room.updatedAt = Date.now();
      this.broadcastState(room);
      return;
    }

    this.markDisconnected(room, userId);
  }

  async disconnect(socketId: string): Promise<void> {
    for (const room of [...this.rooms.values()]) {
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
        this.broadcastState(room);
        return;
      }

      if (room.phase === 'COUNTDOWN' && room.players.size < MIN_PLAYERS) {
        this.clearTimer(room);
        room.phase = 'LOBBY';
        room.countdownEndsAt = null;
        this.broadcastState(room);
        return;
      }

      this.broadcastState(room);

      if (
        room.phase !== 'LOBBY' &&
        this.connectedPlayers(room).length === 0
      ) {
        await this.cancelMatch(room, 'Todos los jugadores se desconectaron.');
      }

      return;
    }
  }

  async kick(hostId: string, code: string, targetUserId: string): Promise<void> {
    const room = await this.ensureRoom(code);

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
    this.broadcast(room, 'room:kicked', {
      userId: targetUserId,
      message: 'El anfitrión te sacó de la sala.',
    });
    this.broadcastState(room);
  }

  async rematch(hostId: string, code: string): Promise<RoomSnapshot> {
    const room = await this.ensureRoom(code);

    if (!room) {
      throw new ArenaException('ROOM_NOT_FOUND', 'La sala no existe o ya expiró.');
    }

    if (room.hostId !== hostId) {
      throw new ArenaException('NOT_HOST', 'Solo el anfitrión puede pedir revancha.');
    }

    if (room.phase !== 'FINISHED') {
      throw new ArenaException('INVALID_PHASE', 'La partida todavía no terminó.');
    }

    this.clearTimer(room);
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

    await this.prisma.arenaRoom
      .update({
        where: { id: room.id },
        data: { status: PrismaArenaRoomStatus.WAITING, closedAt: null },
      })
      .catch(() => undefined);

    room.updatedAt = Date.now();
    this.broadcastState(room);

    return this.snapshot(room, hostId);
  }

  async leaderboard(
    scope: 'all' | 'week',
    userId: string,
  ): Promise<LeaderboardResult> {
    if (scope === 'week') {
      return this.weeklyLeaderboard(userId);
    }

    const take = 50;
    const stats = await this.prisma.arenaStat.findMany({
      orderBy: [{ totalPoints: 'desc' }, { wins: 'desc' }, { updatedAt: 'asc' }],
      take,
      include: { user: { select: { id: true, displayName: true } } },
    });

    const entries: LeaderboardEntry[] = stats.map((stat, index) => ({
      rank: index + 1,
      userId: stat.userId,
      displayName: stat.user.displayName,
      totalPoints: stat.totalPoints,
      gamesPlayed: stat.gamesPlayed,
      wins: stat.wins,
      isYou: stat.userId === userId,
    }));

    const mine = await this.prisma.arenaStat.findUnique({
      where: { userId },
      include: { user: { select: { displayName: true } } },
    });

    let you: LeaderboardEntry | null = null;

    if (mine) {
      const ahead = await this.prisma.arenaStat.count({
        where: {
          OR: [
            { totalPoints: { gt: mine.totalPoints } },
            { totalPoints: mine.totalPoints, wins: { gt: mine.wins } },
          ],
        },
      });

      you = {
        rank: ahead + 1,
        userId: mine.userId,
        displayName: mine.user.displayName,
        totalPoints: mine.totalPoints,
        gamesPlayed: mine.gamesPlayed,
        wins: mine.wins,
        isYou: true,
      };
    }

    return { scope, entries, you };
  }

  async history(userId: string): Promise<ArenaHistoryEntry[]> {
    const participants = await this.prisma.arenaParticipant.findMany({
      where: { userId, match: { status: PrismaArenaMatchStatus.FINISHED } },
      orderBy: { match: { finishedAt: 'desc' } },
      take: 20,
      include: {
        match: {
          include: { room: { select: { code: true, level: true } } },
        },
      },
    });

    return participants.map((participant) => ({
      matchId: participant.matchId,
      roomCode: participant.match.room.code,
      level: participant.match.room.level,
      finishedAt:
        participant.match.finishedAt?.toISOString() ?? participant.match.startedAt.toISOString(),
      score: participant.score,
      correctAnswers: participant.correctAnswers,
      placement: participant.placement,
      leaguePoints: participant.leaguePoints,
    }));
  }

  private async weeklyLeaderboard(userId: string): Promise<LeaderboardResult> {
    const participants = await this.prisma.arenaParticipant.findMany({
      where: {
        match: {
          status: PrismaArenaMatchStatus.FINISHED,
          finishedAt: { gte: weekStart() },
        },
      },
      select: {
        userId: true,
        leaguePoints: true,
        placement: true,
        user: { select: { displayName: true } },
      },
    });

    const aggregated = new Map<
      string,
      { displayName: string; totalPoints: number; gamesPlayed: number; wins: number }
    >();

    for (const participant of participants) {
      const current = aggregated.get(participant.userId) ?? {
        displayName: participant.user.displayName,
        totalPoints: 0,
        gamesPlayed: 0,
        wins: 0,
      };
      current.totalPoints += participant.leaguePoints;
      current.gamesPlayed += 1;
      current.wins += participant.placement === 1 ? 1 : 0;
      aggregated.set(participant.userId, current);
    }

    const sorted = [...aggregated.entries()]
      .sort((left, right) => right[1].totalPoints - left[1].totalPoints)
      .slice(0, 50);

    const entries: LeaderboardEntry[] = sorted.map(([id, value], index) => ({
      rank: index + 1,
      userId: id,
      displayName: value.displayName,
      totalPoints: value.totalPoints,
      gamesPlayed: value.gamesPlayed,
      wins: value.wins,
      isYou: id === userId,
    }));

    const mine = aggregated.get(userId);
    let you: LeaderboardEntry | null = null;

    if (mine) {
      const ahead = [...aggregated.entries()].filter(
        ([id, value]) =>
          id !== userId && value.totalPoints > mine.totalPoints,
      ).length;

      you = {
        rank: ahead + 1,
        userId,
        displayName: mine.displayName,
        totalPoints: mine.totalPoints,
        gamesPlayed: mine.gamesPlayed,
        wins: mine.wins,
        isYou: true,
      };
    }

    return { scope: 'week', entries, you };
  }

  private async startCountdown(room: ArenaRoomState): Promise<void> {
    this.clearTimer(room);
    room.phase = 'COUNTDOWN';
    room.countdownEndsAt = Date.now() + COUNTDOWN_MS;
    room.updatedAt = Date.now();
    this.broadcastState(room);
    this.broadcast(room, 'game:countdown', {
      endsAt: room.countdownEndsAt,
      serverNow: Date.now(),
    });
    room.timer = setTimeout(() => {
      void this.beginMatch(room);
    }, COUNTDOWN_MS);
  }

  private async beginMatch(room: ArenaRoomState): Promise<void> {
    if (room.phase !== 'COUNTDOWN') {
      return;
    }

    const connected = this.connectedPlayers(room);

    if (connected.length < MIN_PLAYERS) {
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
      this.broadcastState(room);
      this.broadcast(room, 'arena:error', {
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

    const matchKey = randomUUID();

    try {
      const excludeQuestionIds = await this.recentQuestionIds(room.id);
      const plan = await this.questionBank.buildPlan({
        level: room.level,
        roundCount: room.roundCount,
        matchKey,
        excludeQuestionIds,
      });

      const match = await this.prisma.arenaMatch.create({
        data: {
          roomId: room.id,
          index: room.matchIndex + 1,
          roundCount: room.roundCount,
          plan: plan as unknown as Prisma.InputJsonValue,
          status: PrismaArenaMatchStatus.LIVE,
        },
      });

      await this.prisma.arenaParticipant.createMany({
        data: this.connectedPlayers(room).map((player) => ({
          matchId: match.id,
          userId: player.userId,
        })),
        skipDuplicates: true,
      });

      await this.prisma.arenaRoom
        .update({
          where: { id: room.id },
          data: { status: PrismaArenaRoomStatus.LIVE },
        })
        .catch(() => undefined);

      room.matchId = match.id;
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

      for (const round of plan) {
        void this.prewarmAudio(room, round);
      }

      void this.startRound(room, 0);
    } catch (error) {
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
      room.status = 'WAITING';
      this.clearTimer(room);
      this.broadcastState(room);
      this.broadcast(room, 'arena:error', {
        code: error instanceof ArenaException ? error.code : 'MATCH_FAILED',
        message:
          error instanceof ArenaException
            ? error.message
            : 'No pudimos iniciar la partida. Inténtalo de nuevo.',
      } satisfies ArenaErrorPayload);
      this.logger.error('Failed to start arena match', error as Error);
    }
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

    const audio = await this.resolveAudio(room, round);

    if (this.rooms.get(room.code) !== room || room.status === 'CLOSED') {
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

    this.broadcastState(room);
    this.broadcast(room, 'game:round', publicRound);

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
    this.broadcast(room, 'game:round_end', results);
    this.broadcastState(room);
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
    if (room.phase === 'FINISHED' || this.rooms.get(room.code) !== room) {
      return;
    }

    this.clearTimer(room);
    room.phase = 'FINISHED';
    room.status = 'WAITING';
    room.updatedAt = Date.now();

    const standings = this.computeStandings(room, true);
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

    this.broadcast(room, 'game:over', payload);
    this.broadcastState(room);
  }

  private async recentQuestionIds(roomId: string): Promise<string[]> {
    const matches = await this.prisma.arenaMatch.findMany({
      where: { roomId },
      orderBy: { index: 'desc' },
      take: 3,
      select: { plan: true },
    });
    const questionIds = new Set<string>();

    for (const match of matches) {
      if (!Array.isArray(match.plan)) {
        continue;
      }

      for (const round of match.plan) {
        if (!round || typeof round !== 'object' || Array.isArray(round)) {
          continue;
        }

        const questionId = (round as Record<string, unknown>).questionId;

        if (typeof questionId === 'string') {
          questionIds.add(questionId);
        }
      }
    }

    return [...questionIds];
  }

  private async persistMatchResult(
    room: ArenaRoomState,
    standings: PublicStanding[],
  ): Promise<void> {
    if (!room.matchId) {
      return;
    }

    const matchId = room.matchId;

    await this.prisma.$transaction(async (tx) => {
      await tx.arenaMatch.update({
        where: { id: matchId },
        data: {
          status: PrismaArenaMatchStatus.FINISHED,
          finishedAt: new Date(),
        },
      });

      for (const standing of standings) {
        const placement = standing.placement ?? 1;
        const leaguePoints = standing.leaguePoints ?? 0;
        const player = room.players.get(standing.userId);
        const correctAnswers = standing.correctAnswers;
        const totalResponseMs = player?.totalResponseMs ?? 0;

        await tx.arenaParticipant.update({
          where: { matchId_userId: { matchId, userId: standing.userId } },
          data: {
            score: standing.score,
            correctAnswers,
            totalResponseMs,
            placement,
            leaguePoints,
          },
        });

        const current = await tx.arenaStat.findUnique({
          where: { userId: standing.userId },
          select: { bestScore: true },
        });

        await tx.arenaStat.upsert({
          where: { userId: standing.userId },
          create: {
            userId: standing.userId,
            totalPoints: leaguePoints,
            gamesPlayed: 1,
            wins: placement === 1 ? 1 : 0,
            podiums: placement <= 3 ? 1 : 0,
            bestScore: standing.score,
          },
          update: {
            totalPoints: { increment: leaguePoints },
            gamesPlayed: { increment: 1 },
            wins: { increment: placement === 1 ? 1 : 0 },
            podiums: { increment: placement <= 3 ? 1 : 0 },
            bestScore: { set: Math.max(current?.bestScore ?? 0, standing.score) },
          },
        });
      }

      await tx.arenaRoom.update({
        where: { id: room.id },
        data: { status: PrismaArenaRoomStatus.WAITING },
      });
    });
  }

  private async cancelMatch(room: ArenaRoomState, reason: string): Promise<void> {
    this.clearTimer(room);

    if (room.matchId) {
      await this.prisma.arenaMatch
        .update({
          where: { id: room.matchId },
          data: {
            status: PrismaArenaMatchStatus.CANCELLED,
            finishedAt: new Date(),
          },
        })
        .catch(() => undefined);
    }

    this.broadcast(room, 'game:cancelled', {
      code: 'MATCH_CANCELLED',
      message: reason,
    } satisfies ArenaErrorPayload);

    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.rooms.delete(room.code);

    await this.prisma.arenaRoom
      .update({
        where: { id: room.id },
        data: {
          status: PrismaArenaRoomStatus.CLOSED,
          closedAt: new Date(),
        },
      })
      .catch(() => undefined);
  }

  private async closeRoom(room: ArenaRoomState, reason: string): Promise<void> {
    this.clearTimer(room);
    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.rooms.delete(room.code);
    this.logger.log(`Arena room ${room.code} closed (${reason})`);

    await this.prisma.arenaRoom
      .update({
        where: { id: room.id },
        data: {
          status: PrismaArenaRoomStatus.CLOSED,
          closedAt: new Date(),
        },
      })
      .catch(() => undefined);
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
    this.broadcastState(room);

    if (room.phase !== 'LOBBY' && this.connectedPlayers(room).length === 0) {
      void this.cancelMatch(room, 'Todos los jugadores salieron de la partida.');
    }
  }

  private async ensureRoom(code: string): Promise<ArenaRoomState | null> {
    const normalized = code.trim().toUpperCase();

    if (!normalized) {
      return null;
    }

    const inMemory = this.rooms.get(normalized);

    if (inMemory) {
      return inMemory;
    }

    const saved = await this.prisma.arenaRoom.findUnique({
      where: { code: normalized },
      include: { host: { select: { displayName: true } } },
    });

    if (
      !saved ||
      saved.mode !== PrismaArenaGameMode.QUIZ ||
      saved.status === PrismaArenaRoomStatus.CLOSED
    ) {
      return null;
    }

    if (Date.now() - saved.createdAt.getTime() > this.ttlMs) {
      return null;
    }

    if (saved.status === PrismaArenaRoomStatus.LIVE) {
      return null;
    }

    const lastMatch = await this.prisma.arenaMatch.findFirst({
      where: { roomId: saved.id },
      orderBy: { index: 'desc' },
      select: { index: true },
    });

    const room: ArenaRoomState = {
      id: saved.id,
      code: saved.code,
      hostId: saved.hostId,
      hostName: saved.host.displayName,
      level: saved.level,
      isPublic: saved.isPublic,
      maxPlayers: saved.maxPlayers,
      roundCount: saved.roundCount,
      status: 'WAITING',
      phase: 'LOBBY',
      players: new Map(),
      matchId: null,
      matchIndex: lastMatch?.index ?? 0,
      plan: [],
      roundIndex: -1,
      roundStartedAt: 0,
      roundEndsAt: 0,
      answers: new Map(),
      lastResults: null,
      countdownEndsAt: null,
      timer: null,
      createdAt: saved.createdAt.getTime(),
      updatedAt: Date.now(),
      audioCache: new Map(),
      audioPromises: new Map(),
    };

    this.rooms.set(room.code, room);
    return room;
  }

  private findRoomByPlayer(userId: string): ArenaRoomState | null {
    for (const room of this.rooms.values()) {
      if (room.players.has(userId)) {
        return room;
      }
    }
    return null;
  }

  private allReady(room: ArenaRoomState): boolean {
    const connected = this.connectedPlayers(room);

    return (
      connected.length >= MIN_PLAYERS && connected.every((player) => player.ready)
    );
  }

  private connectedPlayers(room: ArenaRoomState): ArenaPlayerState[] {
    return [...room.players.values()].filter((player) => player.connected);
  }

  private computeStandings(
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

  private roomSummary(room: ArenaRoomState): RoomSummary {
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

  private openRoomEntry(room: ArenaRoomState): OpenRoomEntry {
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

  private snapshot(room: ArenaRoomState, userId: string): RoomSnapshot {
    const round = room.plan[room.roundIndex] ?? null;
    const audio = round ? room.audioCache.get(round.questionId) ?? null : null;

    const publicRound: PublicRound | null =
      room.phase === 'ROUND' && round
        ? {
            id: round.id,
            index: round.index,
            totalRounds: room.plan.length,
            format: round.format,
            content: round.content,
            durationMs: round.durationMs,
            startedAt: room.roundStartedAt,
            endsAt: room.roundEndsAt,
            ...(audio
              ? { audio: toAudio(audio) }
              : round.audioText
                ? { fallbackText: round.audioText }
                : {}),
            serverNow: Date.now(),
          }
        : null;

    const players = this.publicPlayers(room);
    const you = players.find((player) => player.userId === userId) ?? null;

    return {
      room: this.roomSummary(room),
      you,
      players,
      phase: room.phase,
      countdownEndsAt: room.countdownEndsAt,
      round: publicRound,
      results: room.lastResults,
      standings: this.computeStandings(room, room.phase === 'FINISHED'),
      matchIndex: room.matchIndex,
      serverNow: Date.now(),
    };
  }

  private publicPlayers(room: ArenaRoomState): PublicPlayer[] {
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

  private broadcastState(room: ArenaRoomState): void {
    this.broadcast(room, 'room:state', this.snapshot(room, ''));
  }

  private broadcast(room: ArenaRoomState, event: string, payload: unknown): void {
    this.broadcaster?.toRoom(room.code, event, payload);
  }

  private clearTimer(room: ArenaRoomState): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  private prewarmAudio(
    room: ArenaRoomState,
    round: RoundDefinition,
  ): Promise<Speech | null> {
    if (!round.audioText) {
      return Promise.resolve(null);
    }

    const cached = room.audioCache.get(round.questionId);

    if (cached) {
      return Promise.resolve(cached);
    }

    const existing = room.audioPromises.get(round.questionId);

    if (existing) {
      return existing;
    }

    const promise = this.voice
      .synthesize(round.audioText, 'en')
      .then((speech) => {
        room.audioCache.set(round.questionId, speech);
        return speech;
      })
      .catch((error: unknown) => {
        this.logger.warn(
          `Arena TTS failed for "${round.audioText}": ${(error as Error).message}`,
        );
        room.audioCache.set(round.questionId, null);
        return null;
      })
      .finally(() => {
        room.audioPromises.delete(round.questionId);
      });

    room.audioPromises.set(round.questionId, promise);
    return promise;
  }

  private async resolveAudio(
    room: ArenaRoomState,
    round: RoundDefinition,
  ): Promise<RoundAudio | null> {
    if (!round.audioText) {
      return null;
    }

    const cached = room.audioCache.get(round.questionId);

    if (cached) {
      return toAudio(cached);
    }

    const promise = this.prewarmAudio(room, round);
    const result = await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), AUDIO_WAIT_MS).unref();
      }),
    ]);

    return result ? toAudio(result) : null;
  }

  private async cleanupStale(): Promise<void> {
    const now = Date.now();

    for (const room of [...this.rooms.values()]) {
      if (
        now - room.updatedAt > this.ttlMs &&
        this.connectedPlayers(room).length === 0
      ) {
        await this.closeRoom(room, 'expired');
      }
    }

    await this.prisma.arenaRoom
      .updateMany({
        where: {
          status: PrismaArenaRoomStatus.WAITING,
          createdAt: { lt: new Date(now - this.ttlMs) },
        },
        data: {
          status: PrismaArenaRoomStatus.CLOSED,
          closedAt: new Date(),
        },
      })
      .catch(() => undefined);

    await this.prisma.arenaMatch
      .updateMany({
        where: {
          status: PrismaArenaMatchStatus.LIVE,
          startedAt: { lt: new Date(now - 30 * 60_000) },
        },
        data: {
          status: PrismaArenaMatchStatus.CANCELLED,
          finishedAt: new Date(),
        },
      })
      .catch(() => undefined);
  }
}
