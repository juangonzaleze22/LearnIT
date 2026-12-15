import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SPEAKING_MAX_PLAYERS } from './speaking-arena.engine';
import { SpeakingArenaPersistence } from './speaking-arena.persistence';
import {
  clamp,
  createSpeakingRoomState,
  MIN_SPEAKING_PLAYERS,
  randomSpeakingCode,
  type SpeakingRoomState,
} from './speaking-arena.state';

@Injectable()
export class SpeakingArenaStore {
  private readonly rooms = new Map<string, SpeakingRoomState>();
  readonly ttlMs: number;
  readonly defaultMaxPlayers: number;

  constructor(
    private readonly persistence: SpeakingArenaPersistence,
    config: ConfigService,
  ) {
    const ttlMinutes = Number(config.get<string>('ARENA_ROOM_TTL_MINUTES', '120'));
    this.ttlMs = (Number.isFinite(ttlMinutes) ? ttlMinutes : 120) * 60_000;
    const configuredMax = Number(config.get<string>('SPEAKING_ARENA_MAX_PLAYERS', '4'));
    this.defaultMaxPlayers = clamp(
      Number.isFinite(configuredMax) ? Math.round(configuredMax) : SPEAKING_MAX_PLAYERS,
      MIN_SPEAKING_PLAYERS,
      SPEAKING_MAX_PLAYERS,
    );
  }

  add(room: SpeakingRoomState): void {
    this.rooms.set(room.code, room);
  }

  get(code: string): SpeakingRoomState | undefined {
    return this.rooms.get(code);
  }

  remove(code: string): void {
    this.rooms.delete(code);
  }

  values(): SpeakingRoomState[] {
    return [...this.rooms.values()];
  }

  findRoomByPlayer(userId: string): SpeakingRoomState | null {
    for (const room of this.rooms.values()) {
      if (room.players.has(userId)) {
        return room;
      }
    }
    return null;
  }

  findActiveMatchForHost(hostId: string): SpeakingRoomState | undefined {
    return this.values().find(
      (room) =>
        room.hostId === hostId &&
        (room.phase === 'COUNTDOWN' || room.phase === 'ROUND' || room.phase === 'RESULTS'),
    );
  }

  lobbyRoomsForHost(hostId: string): SpeakingRoomState[] {
    return this.values().filter((room) => room.hostId === hostId && room.phase === 'LOBBY');
  }

  async nextFreeCode(): Promise<string> {
    let code = randomSpeakingCode();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const existing = this.rooms.has(code) || (await this.persistence.roomCodeExists(code));
      if (!existing) {
        break;
      }
      code = randomSpeakingCode();
    }

    return code;
  }

  async ensureRoom(code: string): Promise<SpeakingRoomState | null> {
    const normalized = code.trim().toUpperCase();

    if (!normalized) {
      return null;
    }

    const inMemory = this.rooms.get(normalized);

    if (inMemory) {
      return inMemory;
    }

    const saved = await this.persistence.findRoomByCode(normalized);

    if (!saved || saved.isLive) {
      return null;
    }

    if (Date.now() - saved.createdAt.getTime() > this.ttlMs) {
      return null;
    }

    const matchIndex = await this.persistence.findLastMatchIndex(saved.id);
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
      matchIndex,
    });

    this.add(room);
    return room;
  }
}
