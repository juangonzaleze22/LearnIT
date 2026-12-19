import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
  type ThrottlerModuleOptions,
  type ThrottlerRequest,
  type ThrottlerStorage,
} from '@nestjs/throttler';

import type { AccessTokenPayload } from '../../modules/auth/auth.types';

function readBearerToken(headers: unknown): string | null {
  const authorization = (headers as { authorization?: unknown } | undefined)?.authorization;

  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
    return null;
  }

  const token = authorization.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

function resolveIp(req: Record<string, any>): string {
  if (typeof req.ip === 'string' && req.ip) {
    return req.ip;
  }

  return (req.socket?.remoteAddress as string | undefined) ?? 'unknown';
}

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  private readonly limitMultiplier: number;

  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    super(options, storageService, reflector);
    this.errorMessage =
      'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.';
    const multiplier = Number(config.get<string | number>('THROTTLE_LIMIT_MULTIPLIER', 1));
    this.limitMultiplier =
      Number.isFinite(multiplier) && multiplier >= 1 ? Math.floor(multiplier) : 1;
  }

  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const token = readBearerToken(req.headers);
    const userId = token ? await this.resolveUserId(token) : null;

    return userId ? `user:${userId}` : `ip:${resolveIp(req)}`;
  }

  protected override handleRequest(requestProps: ThrottlerRequest): Promise<boolean> {
    return super.handleRequest({
      ...requestProps,
      limit: requestProps.limit * this.limitMultiplier,
    });
  }

  private async resolveUserId(token: string): Promise<string | null> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token);

      if (payload.type === 'access' && typeof payload.sub === 'string' && payload.sub) {
        return payload.sub;
      }
    } catch {
      // Tokens inválidos caen al límite por IP; JwtAuthGuard responderá 401.
    }

    return null;
  }
}
