import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import type { PublicUserDto } from '../users/user-response.dto';
import type { SessionContext } from './auth.types';
import type { ChangePasswordDto } from './dto/change-password.dto';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { GoogleProfile } from './google-oauth.service';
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

  async loginWithGoogle(
    profile: GoogleProfile,
    context: SessionContext,
  ): Promise<IssuedAuthResult> {
    const byGoogleId = await this.usersService.findByGoogleId(profile.sub);

    if (byGoogleId) {
      return this.createSession(byGoogleId, context);
    }

    const byEmail = await this.usersService.findByEmail(profile.email);

    if (byEmail) {
      if (byEmail.googleId && byEmail.googleId !== profile.sub) {
        throw new UnauthorizedException(
          'Este correo ya está vinculado a otra cuenta de Google.',
        );
      }

      const linked =
        byEmail.googleId === profile.sub
          ? byEmail
          : await this.usersService.linkGoogleAccount(byEmail.id, profile.sub);

      return this.createSession(linked, context);
    }

    try {
      const created = await this.usersService.createGoogleUser({
        email: profile.email,
        googleId: profile.sub,
        displayName: this.displayNameForGoogle(profile),
      });

      return await this.createSession(created, context);
    } catch (error) {
      if (error instanceof ConflictException) {
        const existing =
          (await this.usersService.findByGoogleId(profile.sub)) ??
          (await this.usersService.findByEmail(profile.email));

        if (existing?.googleId === profile.sub) {
          return this.createSession(existing, context);
        }
      }

      throw error;
    }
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

  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    rawRefreshToken: string | undefined,
  ): Promise<void> {
    await this.usersService.verifyPassword(userId, dto.currentPassword);

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        'La nueva contraseña debe ser distinta de la actual.',
      );
    }

    const passwordHash = await this.passwordService.hash(dto.newPassword);
    await this.usersService.updatePasswordHash(userId, passwordHash);

    const currentFamilyId = rawRefreshToken
      ? await this.resolveSessionFamily(userId, rawRefreshToken)
      : null;

    await this.prisma.refreshSession.updateMany({
      where: {
        userId,
        revokedAt: null,
        ...(currentFamilyId ? { familyId: { not: currentFamilyId } } : {}),
      },
      data: { revokedAt: new Date() },
    });
  }

  private async resolveSessionFamily(
    userId: string,
    rawRefreshToken: string,
  ): Promise<string | null> {
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash: this.refreshTokenService.hash(rawRefreshToken) },
      select: { userId: true, familyId: true, revokedAt: true },
    });

    if (!session || session.userId !== userId || session.revokedAt) {
      return null;
    }

    return session.familyId;
  }

  private displayNameForGoogle(profile: GoogleProfile): string {
    const candidate = (profile.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);

    if (candidate.length >= 2) {
      return candidate;
    }

    const localPart = profile.email.split('@')[0]?.trim().slice(0, 80) ?? '';
    const fallback = localPart.length >= 2 ? localPart : `Estudiante ${localPart}`.trim();

    return fallback.slice(0, 80);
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
