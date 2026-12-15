import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ArenaPersistence } from './arena.persistence';
import {
  createArenaRoomState,
  randomArenaCode,
  type ArenaRoomState,
} from './arena.state';

@Injectable()
export class ArenaStore {
  private readonly rooms = new Map<string, ArenaRoomState>();
  readonly ttlMs: number;
  readonly defaultMaxPlayers: number;

  constructor(
    private readonly persistence: ArenaPersistence,
    config: ConfigService,
  ) {
    this.ttlMs =
      Number(config.get<string>('ARENA_ROOM_TTL_MINUTES', '120')) * 60_000;
    this.defaultMaxPlayers = Number(
      config.get<string>('ARENA_MAX_PLAYERS', '8'),
    );
  }

  add(room: ArenaRoomState): void {
    this.rooms.set(room.code, room);
  }

  get(code: string): ArenaRoomState | undefined {
    return this.rooms.get(code);
  }

  has(code: string): boolean {
    return this.rooms.has(code);
  }

  remove(code: string): void {
    this.rooms.delete(code);
  }

  values(): ArenaRoomState[] {
    return [...this.rooms.values()];
  }

  findRoomByPlayer(userId: string): ArenaRoomState | null {
    for (const room of this.rooms.values()) {
      if (room.players.has(userId)) {
        return room;
      }
    }
    return null;
  }

  findActiveMatchForHost(hostId: string): ArenaRoomState | undefined {
    return this.values().find(
      (room) =>
        room.hostId === hostId &&
        (room.phase === 'COUNTDOWN' || room.phase === 'ROUND' || room.phase === 'RESULTS'),
    );
  }

  lobbyRoomsForHost(hostId: string): ArenaRoomState[] {
    return this.values().filter((room) => room.hostId === hostId && room.phase === 'LOBBY');
  }

  async nextFreeCode(): Promise<string> {
    let code = randomArenaCode();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const existing = this.rooms.has(code) || (await this.persistence.roomCodeExists(code));
      if (!existing) {
        break;
      }
      code = randomArenaCode();
    }

    return code;
  }

  async ensureRoom(code: string): Promise<ArenaRoomState | null> {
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
      matchIndex,
    });

    this.add(room);
    return room;
  }
}
