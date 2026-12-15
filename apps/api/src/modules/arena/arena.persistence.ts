import { Injectable } from '@nestjs/common';
import {
  ArenaGameMode as PrismaArenaGameMode,
  ArenaMatchStatus as PrismaArenaMatchStatus,
  ArenaRoomStatus as PrismaArenaRoomStatus,
  type CefrLevel,
  type Prisma,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { weekStart } from './arena.engine';
import type {
  ArenaHistoryEntry,
  LeaderboardEntry,
  LeaderboardResult,
  OpenRoomEntry,
  RoundDefinition,
} from './arena.types';

export interface SavedArenaRoom {
  id: string;
  code: string;
  hostId: string;
  hostName: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
  createdAt: Date;
  isLive: boolean;
}

export interface ArenaMatchResultEntry {
  userId: string;
  score: number;
  correctAnswers: number;
  totalResponseMs: number;
  placement: number;
  leaguePoints: number;
}

interface CreateArenaRoomInput {
  code: string;
  hostId: string;
  level: CefrLevel;
  isPublic: boolean;
  maxPlayers: number;
  roundCount: number;
}

@Injectable()
export class ArenaPersistence {
  constructor(private readonly prisma: PrismaService) {}

  async closeWaitingRoomsForHost(userId: string): Promise<void> {
    await this.prisma.arenaRoom.updateMany({
      where: {
        hostId: userId,
        mode: PrismaArenaGameMode.QUIZ,
        status: PrismaArenaRoomStatus.WAITING,
      },
      data: { status: PrismaArenaRoomStatus.CLOSED, closedAt: new Date() },
    });
  }

  async roomCodeExists(code: string): Promise<boolean> {
    const found = await this.prisma.arenaRoom.findUnique({
      where: { code },
      select: { id: true },
    });
    return Boolean(found);
  }

  async createRoom(input: CreateArenaRoomInput): Promise<SavedArenaRoom> {
    const saved = await this.prisma.arenaRoom.create({
      data: {
        code: input.code,
        hostId: input.hostId,
        level: input.level,
        mode: PrismaArenaGameMode.QUIZ,
        isPublic: input.isPublic,
        maxPlayers: input.maxPlayers,
        roundCount: input.roundCount,
        status: PrismaArenaRoomStatus.WAITING,
      },
      include: { host: { select: { displayName: true } } },
    });

    return {
      id: saved.id,
      code: saved.code,
      hostId: saved.hostId,
      hostName: saved.host.displayName,
      level: saved.level,
      isPublic: saved.isPublic,
      maxPlayers: saved.maxPlayers,
      roundCount: saved.roundCount,
      createdAt: saved.createdAt,
      isLive: false,
    };
  }

  async findRoomByCode(code: string): Promise<SavedArenaRoom | null> {
    const saved = await this.prisma.arenaRoom.findUnique({
      where: { code },
      include: { host: { select: { displayName: true } } },
    });

    if (
      !saved ||
      saved.mode !== PrismaArenaGameMode.QUIZ ||
      saved.status === PrismaArenaRoomStatus.CLOSED
    ) {
      return null;
    }

    return {
      id: saved.id,
      code: saved.code,
      hostId: saved.hostId,
      hostName: saved.host.displayName,
      level: saved.level,
      isPublic: saved.isPublic,
      maxPlayers: saved.maxPlayers,
      roundCount: saved.roundCount,
      createdAt: saved.createdAt,
      isLive: saved.status === PrismaArenaRoomStatus.LIVE,
    };
  }

  async findLastMatchIndex(roomId: string): Promise<number> {
    const lastMatch = await this.prisma.arenaMatch.findFirst({
      where: { roomId },
      orderBy: { index: 'desc' },
      select: { index: true },
    });
    return lastMatch?.index ?? 0;
  }

  async listOpenRooms(ttlMs: number): Promise<OpenRoomEntry[]> {
    const saved = await this.prisma.arenaRoom.findMany({
      where: {
        mode: PrismaArenaGameMode.QUIZ,
        isPublic: true,
        status: PrismaArenaRoomStatus.WAITING,
        createdAt: { gt: new Date(Date.now() - ttlMs) },
      },
      include: { host: { select: { displayName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return saved.map((room) => ({
      code: room.code,
      hostName: room.host.displayName,
      level: room.level,
      mode: 'QUIZ',
      isPublic: room.isPublic,
      maxPlayers: room.maxPlayers,
      roundCount: room.roundCount,
      playerCount: 0,
      createdAt: room.createdAt.getTime(),
    }));
  }

  async findUserDisplayName(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true },
    });
    return user?.displayName ?? null;
  }

  async updateHost(roomId: string, hostId: string): Promise<void> {
    await this.prisma.arenaRoom
      .update({ where: { id: roomId }, data: { hostId } })
      .catch(() => undefined);
  }

  async reopenRoom(roomId: string): Promise<void> {
    await this.prisma.arenaRoom
      .update({
        where: { id: roomId },
        data: { status: PrismaArenaRoomStatus.WAITING, closedAt: null },
      })
      .catch(() => undefined);
  }

  async recentQuestionIds(roomId: string): Promise<string[]> {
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

  async createMatchWithParticipants(input: {
    roomId: string;
    index: number;
    roundCount: number;
    plan: RoundDefinition[];
    playerIds: string[];
  }): Promise<string> {
    const match = await this.prisma.arenaMatch.create({
      data: {
        roomId: input.roomId,
        index: input.index,
        roundCount: input.roundCount,
        plan: input.plan as unknown as Prisma.InputJsonValue,
        status: PrismaArenaMatchStatus.LIVE,
      },
    });

    await this.prisma.arenaParticipant.createMany({
      data: input.playerIds.map((userId) => ({
        matchId: match.id,
        userId,
      })),
      skipDuplicates: true,
    });

    await this.prisma.arenaRoom
      .update({
        where: { id: input.roomId },
        data: { status: PrismaArenaRoomStatus.LIVE },
      })
      .catch(() => undefined);

    return match.id;
  }

  async persistMatchResult(input: {
    roomId: string;
    matchId: string;
    results: ArenaMatchResultEntry[];
  }): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.arenaMatch.update({
        where: { id: input.matchId },
        data: {
          status: PrismaArenaMatchStatus.FINISHED,
          finishedAt: new Date(),
        },
      });

      for (const result of input.results) {
        await tx.arenaParticipant.update({
          where: {
            matchId_userId: { matchId: input.matchId, userId: result.userId },
          },
          data: {
            score: result.score,
            correctAnswers: result.correctAnswers,
            totalResponseMs: result.totalResponseMs,
            placement: result.placement,
            leaguePoints: result.leaguePoints,
          },
        });

        const current = await tx.arenaStat.findUnique({
          where: { userId: result.userId },
          select: { bestScore: true },
        });

        await tx.arenaStat.upsert({
          where: { userId: result.userId },
          create: {
            userId: result.userId,
            totalPoints: result.leaguePoints,
            gamesPlayed: 1,
            wins: result.placement === 1 ? 1 : 0,
            podiums: result.placement <= 3 ? 1 : 0,
            bestScore: result.score,
          },
          update: {
            totalPoints: { increment: result.leaguePoints },
            gamesPlayed: { increment: 1 },
            wins: { increment: result.placement === 1 ? 1 : 0 },
            podiums: { increment: result.placement <= 3 ? 1 : 0 },
            bestScore: { set: Math.max(current?.bestScore ?? 0, result.score) },
          },
        });
      }

      await tx.arenaRoom.update({
        where: { id: input.roomId },
        data: { status: PrismaArenaRoomStatus.WAITING },
      });
    });
  }

  async cancelMatch(roomId: string, matchId: string | null): Promise<void> {
    if (!matchId) {
      return;
    }

    await this.prisma.arenaMatch
      .update({
        where: { id: matchId },
        data: {
          status: PrismaArenaMatchStatus.CANCELLED,
          finishedAt: new Date(),
        },
      })
      .catch(() => undefined);
  }

  async closeRoom(roomId: string): Promise<void> {
    await this.prisma.arenaRoom
      .update({
        where: { id: roomId },
        data: {
          status: PrismaArenaRoomStatus.CLOSED,
          closedAt: new Date(),
        },
      })
      .catch(() => undefined);
  }

  async cleanupStaleRecords(ttlMs: number): Promise<void> {
    const now = Date.now();

    await this.prisma.arenaRoom
      .updateMany({
        where: {
          status: PrismaArenaRoomStatus.WAITING,
          createdAt: { lt: new Date(now - ttlMs) },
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

  async globalLeaderboard(userId: string): Promise<LeaderboardResult> {
    const stats = await this.prisma.arenaStat.findMany({
      orderBy: [{ totalPoints: 'desc' }, { wins: 'desc' }, { updatedAt: 'asc' }],
      take: 50,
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

    return { scope: 'all', entries, you };
  }

  async weeklyLeaderboard(userId: string): Promise<LeaderboardResult> {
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
        participant.match.finishedAt?.toISOString() ??
        participant.match.startedAt.toISOString(),
      score: participant.score,
      correctAnswers: participant.correctAnswers,
      placement: participant.placement,
      leaguePoints: participant.leaguePoints,
    }));
  }
}
