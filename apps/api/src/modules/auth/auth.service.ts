import { randomUUID } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import type { PublicUserDto } from '../users/user-response.dto';
import type { SessionContext } from './auth.types';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import { PasswordService } from './password.service';
import { RefreshTokenService } from './refresh-token.service';

export interface IssuedAuthResult {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  user: PublicUserDto;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlMs: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly passwordService: PasswordService,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    this.accessTtlSeconds = config.getOrThrow<number>('ACCESS_TOKEN_TTL_SECONDS');
    const refreshTtlDays = config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS');
    this.refreshTtlMs = refreshTtlDays * 24 * 60 * 60 * 1000;
  }

  async register(dto: RegisterDto, context: SessionContext): Promise<IssuedAuthResult> {
    const passwordHash = await this.passwordService.hash(dto.password);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      displayName: dto.displayName,
    });

    return this.createSession(user, context);
  }

  async login(dto: LoginDto, context: SessionContext): Promise<IssuedAuthResult> {
    const user = await this.usersService.findByEmail(dto.email);
    const passwordMatches = await this.passwordService.verify(
      dto.password,
      user?.passwordHash ?? null,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    return this.createSession(user, context);
  }

  async refresh(rawRefreshToken: string | undefined, context: SessionContext) {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Sesión no válida.');
    }

    const tokenHash = this.refreshTokenService.hash(rawRefreshToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!session) {
      throw new UnauthorizedException('Sesión no válida.');
    }

    if (session.rotatedAt || session.revokedAt) {
      await this.revokeFamily(session.familyId);
      this.logger.warn(`Refresh token reuse detected for user ${session.userId}`);
      throw new UnauthorizedException('La sesión ya no es válida. Inicia sesión de nuevo.');
    }

    const now = new Date();

    if (session.expiresAt.getTime() <= now.getTime()) {
      await this.prisma.refreshSession.update({
        where: { id: session.id },
        data: { revokedAt: now },
      });
      throw new UnauthorizedException('La sesión ha expirado. Inicia sesión de nuevo.');
    }

    const nextToken = this.refreshTokenService.create();
    const nextExpiresAt = new Date(now.getTime() + this.refreshTtlMs);

    await this.prisma.$transaction(async (transaction) => {
      const rotated = await transaction.refreshSession.updateMany({
        where: {
          id: session.id,
          rotatedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { rotatedAt: now },
      });

      if (rotated.count !== 1) {
        throw new UnauthorizedException('La sesión cambió durante la renovación.');
      }

      await transaction.refreshSession.create({
        data: {
          userId: session.userId,
          familyId: session.familyId,
          tokenHash: nextToken.hash,
          deviceId: context.deviceId ?? session.deviceId,
          userAgent: context.userAgent ?? session.userAgent,
          expiresAt: nextExpiresAt,
        },
      });
    });

    const accessToken = await this.createAccessToken(session.user);

    return {
      accessToken,
      expiresIn: this.accessTtlSeconds,
      refreshToken: nextToken.value,
      user: this.usersService.toPublicUser(session.user),
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    await this.prisma.refreshSession.updateMany({
      where: {
        tokenHash: this.refreshTokenService.hash(rawRefreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  private async createSession(user: User, context: SessionContext): Promise<IssuedAuthResult> {
    const refreshToken = this.refreshTokenService.create();

    await this.prisma.refreshSession.create({
      data: {
        userId: user.id,
        familyId: randomUUID(),
        tokenHash: refreshToken.hash,
        deviceId: context.deviceId,
        userAgent: context.userAgent,
        expiresAt: new Date(Date.now() + this.refreshTtlMs),
      },
    });

    return {
      accessToken: await this.createAccessToken(user),
      expiresIn: this.accessTtlSeconds,
      refreshToken: refreshToken.value,
      user: this.usersService.toPublicUser(user),
    };
  }

  private createAccessToken(user: User): Promise<string> {
    return this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        type: 'access',
        jti: randomUUID(),
      },
      {
        expiresIn: this.accessTtlSeconds,
      },
    );
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: {
        familyId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}
