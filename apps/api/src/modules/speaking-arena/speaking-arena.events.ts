import { Injectable } from '@nestjs/common';

import type { ArenaBroadcaster } from '../arena/arena.types';
import { buildSnapshot, connectedPlayers } from './speaking-arena.mapper';
import type { SpeakingRoomState } from './speaking-arena.state';

@Injectable()
export class SpeakingArenaEvents {
  private broadcaster: ArenaBroadcaster | null = null;

  setBroadcaster(broadcaster: ArenaBroadcaster): void {
    this.broadcaster = broadcaster;
  }

  broadcast(room: SpeakingRoomState, event: string, payload: unknown): void {
    this.broadcaster?.toRoom(room.code, event, payload);
  }

  broadcastState(room: SpeakingRoomState): void {
    this.broadcast(room, 'room:state', buildSnapshot(room, ''));
  }

  broadcastProgress(room: SpeakingRoomState): void {
    const connected = connectedPlayers(room);
    this.broadcast(room, 'game:answer_progress', {
      answered: connected.filter((player) => room.attempts.has(player.userId)).length,
      evaluated: connected.filter(
        (player) => room.attempts.get(player.userId)?.evaluated,
      ).length,
      total: connected.length,
      serverNow: Date.now(),
    });
  }

  toUser(userId: string, event: string, payload: unknown): void {
    this.broadcaster?.toUser(userId, event, payload);
  }
}
