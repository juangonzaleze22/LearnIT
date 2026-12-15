import { Injectable } from '@nestjs/common';

import type { ArenaBroadcaster } from './arena.types';
import {
  arenaSnapshot,
  connectedArenaPlayers,
} from './arena.mapper';
import type { ArenaRoomState } from './arena.state';

@Injectable()
export class ArenaEvents {
  private broadcaster: ArenaBroadcaster | null = null;

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.broadcaster = broadcaster;
  }

  broadcast(room: ArenaRoomState, event: string, payload: unknown): void {
    this.broadcaster?.toRoom(room.code, event, payload);
  }

  broadcastState(room: ArenaRoomState): void {
    this.broadcast(room, 'room:state', arenaSnapshot(room, ''));
  }

  broadcastAnswerProgress(room: ArenaRoomState, now: number): void {
    const connected = connectedArenaPlayers(room);
    this.broadcast(room, 'game:answer_progress', {
      answered: connected.filter((item) => room.answers.has(item.userId)).length,
      total: connected.length,
      serverNow: now,
    });
  }
}
