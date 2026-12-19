import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';

import { WsRateLimitService } from '../../common/websocket/ws-rate-limit.service';
import type { AccessTokenPayload, AuthenticatedPrincipal } from '../auth/auth.types';
import { ArenaException, type ArenaErrorPayload } from '../arena/arena.types';
import { SpeakingArenaService } from './speaking-arena.service';

const MAX_CONNECTIONS_PER_USER = 3;
const EVENT_LIMIT = 30;
const EVENT_WINDOW_MS = 10_000;
const SUBMIT_LIMIT = 10;
const SUBMIT_WINDOW_MS = 60_000;

interface SpeakingSocketData {
  user?: AuthenticatedPrincipal;
}

type SpeakingSocket = Socket & { data: SpeakingSocketData };

@WebSocketGateway({ namespace: '/arena-speaking' })
export class SpeakingArenaGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly speakingArenaService: SpeakingArenaService,
    private readonly wsLimits: WsRateLimitService,
  ) {}

  afterInit(): void {
    this.speakingArenaService.setBroadcaster({
      toRoom: (code, event, payload) => {
        this.server.to(`arena:${code}`).emit(event, payload);
      },
      toUser: (userId, event, payload) => {
        this.server.to(`user:${userId}`).emit(event, payload);
      },
    });
  }

  async handleConnection(client: SpeakingSocket): Promise<void> {
    const token =
      typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token.trim()
        : '';

    if (!token) {
      client.emit('arena:error', {
        code: 'AUTH_REQUIRED',
        message: 'Necesitas iniciar sesión para jugar.',
      } satisfies ArenaErrorPayload);
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);

      if (
        payload.type !== 'access' ||
        typeof payload.sub !== 'string' ||
        typeof payload.email !== 'string'
      ) {
        throw new Error('invalid token');
      }

      if (
        !this.wsLimits.registerConnection(
          payload.sub,
          client.id,
          MAX_CONNECTIONS_PER_USER,
        )
      ) {
        client.emit('arena:error', {
          code: 'TOO_MANY_CONNECTIONS',
          message: 'Tienes demasiadas conexiones abiertas. Cierra otra pestaña.',
        } satisfies ArenaErrorPayload);
        client.disconnect(true);
        return;
      }

      client.data.user = { id: payload.sub, email: payload.email };
      await client.join(`user:${payload.sub}`);
    } catch {
      client.emit('arena:error', {
        code: 'AUTH_INVALID',
        message: 'Tu sesión expiró. Vuelve a entrar.',
      } satisfies ArenaErrorPayload);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: SpeakingSocket): Promise<void> {
    const user = client.data.user;

    if (user) {
      this.wsLimits.unregisterConnection(user.id, client.id);
    }

    await this.speakingArenaService.disconnect(client.id);
  }

  @SubscribeMessage('room:join')
  async joinRoom(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown },
  ): Promise<{ ok: true; snapshot: unknown } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      const snapshot = await this.speakingArenaService.join(code, user.id, client.id);
      await client.join(`arena:${code}`);
      client.emit('room:state', snapshot);
      return { ok: true, snapshot };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('room:ready')
  async setReady(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown; ready?: unknown },
  ): Promise<{ ok: true; snapshot: unknown } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      const snapshot = await this.speakingArenaService.setReady(
        code,
        user.id,
        body?.ready !== false,
      );
      return { ok: true, snapshot };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('room:start')
  async startGame(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown },
  ): Promise<{ ok: true; snapshot: unknown } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      const snapshot = await this.speakingArenaService.start(user.id, code);
      return { ok: true, snapshot };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('room:leave')
  async leaveRoom(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown },
  ): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      await this.speakingArenaService.leave(code, user.id);
      await client.leave(`arena:${code}`);
      return { ok: true };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('room:kick')
  async kickPlayer(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown; userId?: unknown },
  ): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      const targetUserId =
        typeof body?.userId === 'string' ? body.userId.trim() : '';

      if (!targetUserId) {
        throw new ArenaException('INVALID_TARGET', 'Jugador inválido.');
      }

      await this.speakingArenaService.kick(user.id, code, targetUserId);
      return { ok: true };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('room:rematch')
  async rematch(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody() body: { code?: unknown },
  ): Promise<{ ok: true; snapshot: unknown } | { ok: false; code: string; message: string }> {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      const code = this.requireCode(body?.code);
      const snapshot = await this.speakingArenaService.rematch(user.id, code);
      return { ok: true, snapshot };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  @SubscribeMessage('speaking:submit')
  async submitAudio(
    @ConnectedSocket() client: SpeakingSocket,
    @MessageBody()
    body: {
      roundId?: unknown;
      audioBase64?: unknown;
      mimeType?: unknown;
      durationMs?: unknown;
    },
  ): Promise<
    { ok: true; responseMs: number } | { ok: false; code: string; message: string }
  > {
    try {
      const user = this.requireUser(client);
      this.assertRate(user.id);
      this.assertSubmitRate(user.id);
      const roundId =
        typeof body?.roundId === 'string' ? body.roundId.trim() : '';

      if (!roundId) {
        throw new ArenaException('INVALID_ROUND', 'Ronda inválida.');
      }

      const result = await this.speakingArenaService.submitAudio(
        user.id,
        roundId,
        body?.audioBase64,
        body?.mimeType,
        body?.durationMs,
      );
      return { ok: true, responseMs: result.responseMs };
    } catch (error) {
      return this.fail(client, error);
    }
  }

  private assertRate(userId: string): void {
    const decision = this.wsLimits.consume(
      `speaking-arena:event:${userId}`,
      EVENT_LIMIT,
      EVENT_WINDOW_MS,
    );

    if (!decision.allowed) {
      throw new ArenaException(
        'RATE_LIMITED',
        'Demasiadas acciones seguidas. Espera un momento.',
      );
    }
  }

  private assertSubmitRate(userId: string): void {
    const decision = this.wsLimits.consume(
      `speaking-arena:submit:${userId}`,
      SUBMIT_LIMIT,
      SUBMIT_WINDOW_MS,
    );

    if (!decision.allowed) {
      throw new ArenaException(
        'RATE_LIMITED',
        'Demasiados envíos seguidos. Espera un momento.',
      );
    }
  }

  private requireUser(client: SpeakingSocket): AuthenticatedPrincipal {
    const user = client.data.user;

    if (!user) {
      throw new ArenaException('AUTH_REQUIRED', 'Necesitas iniciar sesión.');
    }

    return user;
  }

  private requireCode(value: unknown): string {
    if (typeof value !== 'string') {
      throw new ArenaException('INVALID_CODE', 'Código de sala inválido.');
    }

    const code = value.trim().toUpperCase();

    if (!/^[A-Z0-9]{4,8}$/.test(code)) {
      throw new ArenaException('INVALID_CODE', 'Código de sala inválido.');
    }

    return code;
  }

  private fail(
    client: SpeakingSocket,
    error: unknown,
  ): { ok: false; code: string; message: string } {
    const code =
      error instanceof ArenaException ? error.code : 'UNEXPECTED_ERROR';
    const message =
      error instanceof ArenaException
        ? error.message
        : 'Ocurrió un error inesperado. Inténtalo de nuevo.';

    client.emit('arena:error', { code, message } satisfies ArenaErrorPayload);

    return { ok: false, code, message };
  }
}
