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

import { PrismaService } from '../../prisma/prisma.service';
import { weekStart } from '../arena/arena.engine';
import {
  ArenaException,
  type ArenaBroadcaster,
  type ArenaErrorPayload,
  type ArenaHistoryEntry,
  type LeaderboardEntry,
  type LeaderboardResult,
  type PublicPlayer,
  type PublicStanding,
  type RoundAudio,
} from '../arena/arena.types';
import { VoiceService } from '../voice/voice.service';
import { SpeakingAudioService } from './speaking-audio.service';
import {
  assessSpeaking,
  failedSpeakingAssessment,
  scoreSpeakingRound,
  SPEAKING_ASSESSMENT_GRACE_MS,
  SPEAKING_AUDIO_WAIT_MS,
  SPEAKING_MAX_AUDIO_BYTES,
  SPEAKING_MAX_AUDIO_MS,
  SPEAKING_MAX_PLAYERS,
  SPEAKING_RESULTS_MS,
  speakingLeaguePointsFor,
  type SpeakingAssessment,
  type SpeakingScoreResult,
} from './speaking-arena.engine';
import type {
  CreateSpeakingRoomInput,
  PublicSpeakingRound,
  SpeakingPlayerResult,
  SpeakingRoomSnapshot,
  SpeakingRoomSummary,
  SpeakingRoundDefinition,
  SpeakingRoundResults,
  SpeakingRoundSummary,
  SpeakingSummaryPayload,
} from './speaking-arena.types';
import { SpeakingPromptBankService } from './speaking-prompt-bank.service';

type SpeakingPhase = SpeakingRoomSummary['phase'];

interface SpeakingPlayerState {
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

interface SpeakingAttemptFinal {
  answered: boolean;
  correct: boolean;
  failed: boolean;
  points: number;
  responseMs: number;
  quality: number;
  accuracy: number;
}

interface SpeakingAttemptState {
  userId: string;
  responseMs: number;
  receivedAt: number;
  status: 'pending' | 'done' | 'failed';
  evaluated: boolean;
  assessment: SpeakingAssessment | null;
  final: SpeakingAttemptFinal | null;
}

interface SpeakingRoomState {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  status: 'WAITING' | 'LIVE' | 'CLOSED';
  phase: SpeakingPhase;
  players: Map<string, SpeakingPlayerState>;
  matchId: string | null;
  matchIndex: number;
  plan: SpeakingRoundDefinition[];
  roundIndex: number;
  roundStartedAt: number;
  roundEndsAt: number;
  roundClosed: boolean;
  finalizedRoundId: string | null;
  attempts: Map<string, SpeakingAttemptState>;
  lastResults: SpeakingRoundResults | null;
  lastAssessments: Map<string, SpeakingAssessment | null>;
  lastRoundAudio: RoundAudio | null;
  summaries: Map<string, SpeakingRoundSummary[]>;
  countdownEndsAt: number | null;
  timer: NodeJS.Timeout | null;
  resultsTimer: NodeJS.Timeout | null;
  graceTimer: NodeJS.Timeout | null;
  createdAt: number;
  updatedAt: number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COUNTDOWN_MS = 3_000;
const MIN_PLAYERS = 2;
const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);
const MAX_BASE64_CHARS = Math.ceil((SPEAKING_MAX_AUDIO_BYTES * 4) / 3) + 16;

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

function emptyAttemptResult(round: SpeakingRoundDefinition): SpeakingAttemptFinal {
  return {
    answered: false,
    correct: false,
    failed: false,
    points: 0,
    responseMs: round.durationMs,
    quality: 0,
    accuracy: 0,
  };
}

@Injectable()
export class SpeakingArenaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SpeakingArenaService.name);
  private readonly rooms = new Map<string, SpeakingRoomState>();
  private readonly ttlMs: number;
  private readonly defaultMaxPlayers: number;
  private broadcaster: ArenaBroadcaster | null = null;
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly prompts: SpeakingPromptBankService,
    private readonly audio: SpeakingAudioService,
    private readonly voice: VoiceService,
    private readonly config: ConfigService,
  ) {
    const ttlMinutes = Number(config.get<string>('ARENA_ROOM_TTL_MINUTES', '120'));
    this.ttlMs = (Number.isFinite(ttlMinutes) ? ttlMinutes : 120) * 60_000;
    const configuredMax = Number(config.get<string>('SPEAKING_ARENA_MAX_PLAYERS', '4'));
    this.defaultMaxPlayers = clamp(
      Number.isFinite(configuredMax) ? Math.round(configuredMax) : SPEAKING_MAX_PLAYERS,
      MIN_PLAYERS,
      SPEAKING_MAX_PLAYERS,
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
      this.clearTimers(room);
    }
  }

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.broadcaster = broadcaster;
  }

  async createRoom(
    userId: string,
    input: CreateSpeakingRoomInput,
  ): Promise<SpeakingRoomSummary> {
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
        mode: PrismaArenaGameMode.SPEAK_REPEAT,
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
        mode: PrismaArenaGameMode.SPEAK_REPEAT,
        isPublic: input.isPublic ?? true,
        maxPlayers,
        roundCount,
        status: PrismaArenaRoomStatus.WAITING,
      },
      include: { host: { select: { displayName: true } } },
    });

    const room: SpeakingRoomState = {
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
      roundClosed: false,
      finalizedRoundId: null,
      attempts: new Map(),
      lastResults: null,
      lastAssessments: new Map(),
      lastRoundAudio: null,
      summaries: new Map(),
      countdownEndsAt: null,
      timer: null,
      resultsTimer: null,
      graceTimer: null,
      createdAt: saved.createdAt.getTime(),
      updatedAt: Date.now(),
    };

    this.rooms.set(room.code, room);
    this.logger.log(`Speaking arena room ${room.code} created by ${userId}`);

    return this.roomSummary(room);
  }

  async preview(code: string): Promise<SpeakingRoomSummary> {
    const room = await this.ensureRoom(code);

    if (!room) {
      throw new NotFoundException('La sala no existe o ya expiró.');
    }

    return this.roomSummary(room);
  }

  async listOpenRooms(): Promise<SpeakingRoomSummary[]> {
    const entries = new Map<string, SpeakingRoomSummary>();

    for (const room of this.rooms.values()) {
      if (
        room.isPublic &&
        room.status === 'WAITING' &&
        room.phase === 'LOBBY' &&
        room.players.size < room.maxPlayers
      ) {
        entries.set(room.code, this.roomSummary(room));
      }
    }

    const saved = await this.prisma.arenaRoom.findMany({
      where: {
        mode: PrismaArenaGameMode.SPEAK_REPEAT,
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
        hostId: room.hostId,
        hostName: room.host.displayName,
        level: room.level,
        mode: 'SPEAK_REPEAT',
        isPublic: room.isPublic,
        maxPlayers: room.maxPlayers,
        roundCount: room.roundCount,
        status: 'WAITING',
        phase: 'LOBBY',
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
  ): Promise<SpeakingRoomSnapshot> {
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
      this.clearAnswerTimer(room);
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

  async setReady(
    code: string,
    userId: string,
    ready: boolean,
  ): Promise<SpeakingRoomSnapshot> {
    const room = await this.ensureRoom(code);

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
      this.startCountdown(room);
    } else {
      this.broadcastState(room);
    }

    return this.snapshot(room, userId);
  }

  async start(hostId: string, code: string): Promise<SpeakingRoomSnapshot> {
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

  async submitAudio(
    userId: string,
    roundId: string,
    audioBase64: unknown,
    mimeType: unknown,
    durationMs?: unknown,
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

    if (typeof audioBase64 !== 'string' || audioBase64.trim().length === 0) {
      throw new ArenaException('INVALID_AUDIO', 'No recibimos tu grabación.');
    }

    const encoded = audioBase64.trim();
    const normalizedMime =
      typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';

    if (!ALLOWED_AUDIO_TYPES.has(normalizedMime)) {
      throw new ArenaException('INVALID_AUDIO', 'El audio debe estar en formato WAV.');
    }

    if (
      typeof durationMs === 'number' &&
      Number.isFinite(durationMs) &&
      durationMs > SPEAKING_MAX_AUDIO_MS
    ) {
      throw new ArenaException('AUDIO_TOO_LONG', 'La grabación es demasiado larga.');
    }

    if (encoded.length > MAX_BASE64_CHARS) {
      throw new ArenaException('AUDIO_TOO_LARGE', 'La grabación es demasiado grande.');
    }

    const audioBuffer = Buffer.from(encoded, 'base64');

    if (
      audioBuffer.length <= 44 ||
      audioBuffer.length > SPEAKING_MAX_AUDIO_BYTES ||
      audioBuffer.toString('ascii', 0, 4) !== 'RIFF' ||
      audioBuffer.toString('ascii', 8, 12) !== 'WAVE'
    ) {
      throw new ArenaException('INVALID_AUDIO', 'La grabación no es un WAV válido.');
    }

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
    this.broadcastProgress(room);

    void this.assessAttempt(room, round, userId, audioBuffer, normalizedMime);

    const connected = this.connectedPlayers(room);

    if (connected.every((player) => room.attempts.has(player.userId))) {
      this.closeRound(room, round.id);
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

      if (room.phase === 'COUNTDOWN' && this.connectedPlayers(room).length < MIN_PLAYERS) {
        this.clearAnswerTimer(room);
        room.phase = 'LOBBY';
        room.countdownEndsAt = null;
        this.broadcastState(room);
        return;
      }

      this.broadcastState(room);

      if (room.phase !== 'LOBBY' && this.connectedPlayers(room).length === 0) {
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
    this.broadcast(room, 'room:kicked', {
      userId: targetUserId,
      message: 'El anfitrión te sacó de la sala.',
    });
    this.broadcastState(room);
  }

  async rematch(hostId: string, code: string): Promise<SpeakingRoomSnapshot> {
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

    this.clearTimers(room);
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
    const stats = await this.prisma.speakingArenaStat.findMany({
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

    const mine = await this.prisma.speakingArenaStat.findUnique({
      where: { userId },
      include: { user: { select: { displayName: true } } },
    });

    let you: LeaderboardEntry | null = null;

    if (mine) {
      const ahead = await this.prisma.speakingArenaStat.count({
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
      where: {
        userId,
        match: {
          status: PrismaArenaMatchStatus.FINISHED,
          room: { mode: PrismaArenaGameMode.SPEAK_REPEAT },
        },
      },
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
        participant.match.finishedAt?.toISOString() ??
        participant.match.startedAt.toISOString(),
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
          room: { mode: PrismaArenaGameMode.SPEAK_REPEAT },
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
        ([id, value]) => id !== userId && value.totalPoints > mine.totalPoints,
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

  private startCountdown(room: SpeakingRoomState): void {
    this.clearTimers(room);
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

  private async beginMatch(room: SpeakingRoomState): Promise<void> {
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
      const excludePromptIds = await this.recentPromptIds(room.id);
      const plan = await this.prompts.buildPlan({
        level: room.level,
        roundCount: room.roundCount,
        matchKey,
        excludePromptIds,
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

      void this.prewarmPlan(room, plan);
      void this.startRound(room, 0);
    } catch (error) {
      room.phase = 'LOBBY';
      room.countdownEndsAt = null;
      room.status = 'WAITING';
      this.clearTimers(room);
      this.broadcastState(room);
      this.broadcast(room, 'arena:error', {
        code: error instanceof ArenaException ? error.code : 'MATCH_FAILED',
        message:
          error instanceof ArenaException
            ? error.message
            : 'No pudimos iniciar la partida. Inténtalo de nuevo.',
      } satisfies ArenaErrorPayload);
      this.logger.error('Failed to start speaking arena match', error as Error);
    }
  }

  private async prewarmPlan(
    room: SpeakingRoomState,
    plan: SpeakingRoundDefinition[],
  ): Promise<void> {
    for (const round of plan) {
      if (this.rooms.get(room.code) !== room || room.status === 'CLOSED') {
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
      this.rooms.get(room.code) !== room ||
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

    const publicRound: PublicSpeakingRound = {
      id: round.id,
      index: round.index,
      totalRounds: room.plan.length,
      format: 'SPEAK_REPEAT',
      content: round.content,
      durationMs: round.durationMs,
      startedAt: room.roundStartedAt,
      endsAt: room.roundEndsAt,
      ...(audio ? { audio } : { fallbackText: round.audioText }),
      serverNow: now,
    };

    this.broadcastState(room);
    this.broadcast(room, 'game:round', publicRound);

    room.timer = setTimeout(() => {
      this.closeRound(room, round.id);
    }, round.durationMs);
  }

  private closeRound(room: SpeakingRoomState, roundId: string): void {
    if (room.phase !== 'ROUND') {
      return;
    }

    const round = room.plan[room.roundIndex];

    if (!round || round.id !== roundId || room.roundClosed) {
      return;
    }

    room.roundClosed = true;
    this.clearAnswerTimer(room);
    this.broadcastProgress(room);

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

  private async assessAttempt(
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

    if (
      this.rooms.get(room.code) !== room ||
      room.phase !== 'ROUND' ||
      room.roundIndex !== round.index - 1 ||
      room.finalizedRoundId === round.id ||
      room.attempts.get(userId) !== attempt ||
      attempt.evaluated
    ) {
      return;
    }

    const streakBefore = player.streak;
    const score = scoreSpeakingRound({
      assessment,
      remainingMs: round.durationMs - attempt.responseMs,
      durationMs: round.durationMs,
      streakBefore,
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

    this.applyScore(player, score, attempt.responseMs);
    room.updatedAt = Date.now();
    this.broadcastProgress(room);

    if (room.roundClosed) {
      this.maybeFinalizeRound(room, round.id);
    }
  }

  private applyScore(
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

    for (const player of room.players.values()) {
      const attempt = room.attempts.get(player.userId);

      if (!attempt) {
        player.streak = 0;
        continue;
      }

      if (!attempt.evaluated) {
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
        this.applyScore(player, score, attempt.responseMs);
      }
    }

    const results: SpeakingRoundResults = {
      roundId: round.id,
      index: round.index,
      totalRounds: room.plan.length,
      format: 'SPEAK_REPEAT',
      content: round.content,
      ...(room.lastRoundAudio ? { audio: room.lastRoundAudio } : {}),
      players: [...room.players.values()].map((player) => {
        const attempt = room.attempts.get(player.userId);
        const final = attempt?.final ?? emptyAttemptResult(round);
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

    room.lastResults = results;
    room.lastAssessments = new Map(
      [...room.players.values()].map((player) => {
        const attempt = room.attempts.get(player.userId);
        return [player.userId, attempt?.assessment ?? null] as const;
      }),
    );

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
        missedWords:
          assessment?.status === 'ok'
            ? assessment.missedWords
            : final.answered && final.failed
              ? []
              : targetWords,
        transcript: assessment?.transcript ?? '',
      });
      room.summaries.set(player.userId, list);
    }

    room.phase = 'RESULTS';
    room.updatedAt = Date.now();
    this.broadcast(room, 'game:round_end', results);
    this.broadcastState(room);

    for (const player of this.connectedPlayers(room)) {
      this.broadcaster?.toUser(player.userId, 'speaking:assessment', {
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
    if (room.phase === 'FINISHED' || this.rooms.get(room.code) !== room) {
      return;
    }

    this.clearTimers(room);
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

    await this.persistMatchResult(room, standings).catch((error: unknown) => {
      this.logger.error('Failed to persist speaking arena match result', error as Error);
    });

    this.broadcast(room, 'game:over', {
      roomCode: room.code,
      standings,
      totalRounds: room.plan.length,
      finishedAt,
      serverNow: finishedAt,
    });

    this.broadcastState(room);

    for (const player of this.connectedPlayers(room)) {
      const payload: SpeakingSummaryPayload = {
        roomCode: room.code,
        rounds: [...(room.summaries.get(player.userId) ?? [])].sort(
          (left, right) => left.roundIndex - right.roundIndex,
        ),
        serverNow: Date.now(),
      };
      this.broadcaster?.toUser(player.userId, 'speaking:summary', payload);
    }
  }

  private async recentPromptIds(roomId: string): Promise<string[]> {
    const matches = await this.prisma.arenaMatch.findMany({
      where: { roomId },
      orderBy: { index: 'desc' },
      take: 3,
      select: { plan: true },
    });
    const promptIds = new Set<string>();

    for (const match of matches) {
      if (!Array.isArray(match.plan)) {
        continue;
      }

      for (const round of match.plan) {
        if (!round || typeof round !== 'object' || Array.isArray(round)) {
          continue;
        }

        const promptId = (round as Record<string, unknown>).promptId;

        if (typeof promptId === 'string') {
          promptIds.add(promptId);
        }
      }
    }

    return [...promptIds];
  }

  private async persistMatchResult(
    room: SpeakingRoomState,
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

        const current = await tx.speakingArenaStat.findUnique({
          where: { userId: standing.userId },
          select: { bestScore: true },
        });

        await tx.speakingArenaStat.upsert({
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

  private async cancelMatch(room: SpeakingRoomState, reason: string): Promise<void> {
    this.clearTimers(room);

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

  private async closeRoom(room: SpeakingRoomState, reason: string): Promise<void> {
    this.clearTimers(room);
    room.status = 'CLOSED';
    room.phase = 'FINISHED';
    this.rooms.delete(room.code);
    this.logger.log(`Speaking arena room ${room.code} closed (${reason})`);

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

  private markDisconnected(room: SpeakingRoomState, userId: string): void {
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

  private async ensureRoom(code: string): Promise<SpeakingRoomState | null> {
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
      saved.mode !== PrismaArenaGameMode.SPEAK_REPEAT ||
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

    const room: SpeakingRoomState = {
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
      roundClosed: false,
      finalizedRoundId: null,
      attempts: new Map(),
      lastResults: null,
      lastAssessments: new Map(),
      lastRoundAudio: null,
      summaries: new Map(),
      countdownEndsAt: null,
      timer: null,
      resultsTimer: null,
      graceTimer: null,
      createdAt: saved.createdAt.getTime(),
      updatedAt: Date.now(),
    };

    this.rooms.set(room.code, room);
    return room;
  }

  private findRoomByPlayer(userId: string): SpeakingRoomState | null {
    for (const room of this.rooms.values()) {
      if (room.players.has(userId)) {
        return room;
      }
    }
    return null;
  }

  private allReady(room: SpeakingRoomState): boolean {
    const connected = this.connectedPlayers(room);

    return (
      connected.length >= MIN_PLAYERS &&
      connected.every((player) => player.ready)
    );
  }

  private connectedPlayers(room: SpeakingRoomState): SpeakingPlayerState[] {
    return [...room.players.values()].filter((player) => player.connected);
  }

  private computeStandings(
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
              leaguePoints: speakingLeaguePointsFor(
                placement,
                player.correctAnswers,
              ),
            }
          : {}),
      };
    });
  }

  private roomSummary(room: SpeakingRoomState): SpeakingRoomSummary {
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

  private publicPlayers(room: SpeakingRoomState): PublicPlayer[] {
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

  private snapshot(room: SpeakingRoomState, userId: string): SpeakingRoomSnapshot {
    const round = room.plan[room.roundIndex] ?? null;
    const publicRound: PublicSpeakingRound | null =
      room.phase === 'ROUND' && round
        ? {
            id: round.id,
            index: round.index,
            totalRounds: room.plan.length,
            format: 'SPEAK_REPEAT',
            content: round.content,
            durationMs: round.durationMs,
            startedAt: room.roundStartedAt,
            endsAt: room.roundEndsAt,
            ...(room.lastRoundAudio
              ? { audio: room.lastRoundAudio }
              : { fallbackText: round.audioText }),
            serverNow: Date.now(),
          }
        : null;
    const players = this.publicPlayers(room);
    const you = players.find((player) => player.userId === userId) ?? null;
    const attempt = userId ? room.attempts.get(userId) : undefined;

    let myAssessment: SpeakingAssessment | null = null;
    let assessmentRoundId: string | null = null;

    if (userId) {
      if (room.phase === 'ROUND') {
        myAssessment = attempt?.evaluated ? attempt.assessment : null;
        assessmentRoundId = attempt?.evaluated ? (round?.id ?? null) : null;
      } else if (room.phase === 'RESULTS' || room.phase === 'FINISHED') {
        myAssessment = room.lastAssessments.get(userId) ?? null;
        assessmentRoundId = room.lastResults?.roundId ?? null;
      }
    }

    return {
      room: this.roomSummary(room),
      you,
      players,
      phase: room.phase,
      countdownEndsAt: room.countdownEndsAt,
      round: publicRound,
      results: room.lastResults,
      myAssessment,
      assessmentRoundId,
      summary: userId ? room.summaries.get(userId) ?? [] : [],
      standings: this.computeStandings(room, room.phase === 'FINISHED'),
      matchIndex: room.matchIndex,
      serverNow: Date.now(),
    };
  }

  private broadcastProgress(room: SpeakingRoomState): void {
    const connected = this.connectedPlayers(room);
    this.broadcast(room, 'game:answer_progress', {
      answered: connected.filter((player) => room.attempts.has(player.userId)).length,
      evaluated: connected.filter(
        (player) => room.attempts.get(player.userId)?.evaluated,
      ).length,
      total: connected.length,
      serverNow: Date.now(),
    });
  }

  private broadcastState(room: SpeakingRoomState): void {
    this.broadcast(room, 'room:state', this.snapshot(room, ''));
  }

  private broadcast(room: SpeakingRoomState, event: string, payload: unknown): void {
    this.broadcaster?.toRoom(room.code, event, payload);
  }

  private clearAnswerTimer(room: SpeakingRoomState): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  private clearTimers(room: SpeakingRoomState): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }

    if (room.resultsTimer) {
      clearTimeout(room.resultsTimer);
      room.resultsTimer = null;
    }

    if (room.graceTimer) {
      clearTimeout(room.graceTimer);
      room.graceTimer = null;
    }
  }

  private async cleanupStale(): Promise<void> {
    const now = Date.now();

    for (const room of [...this.rooms.values()]) {
      if (
        now - room.updatedAt > this.ttlMs &&
        this.connectedPlayers(room).length === 0
      ) {
        await this.closeRoom(room, 'ttl');
        continue;
      }

      if (
        room.phase === 'LOBBY' &&
        room.players.size === 0 &&
        now - room.createdAt > 10 * 60_000
      ) {
        await this.closeRoom(room, 'empty');
        continue;
      }

      const connected = this.connectedPlayers(room);

      if (
        room.phase !== 'LOBBY' &&
        room.phase !== 'FINISHED' &&
        connected.length === 0
      ) {
        await this.cancelMatch(room, 'La sala quedó vacía.');
      }
    }
  }
}
