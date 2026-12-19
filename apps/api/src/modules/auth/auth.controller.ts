import {
  Body,
  Controller,
  Header,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';

import type { AuthenticatedPrincipal, SessionContext } from './auth.types';
import { AuthService } from './auth.service';
import { CurrentUser } from './current-user.decorator';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { LoginAttemptService } from './login-attempt.service';
import { RefreshDto } from './dto/refresh.dto';
import { RegisterDto } from './dto/register.dto';

const REFRESH_COOKIE = 'learnit_refresh';
const CLIENT_PLATFORM_HEADER = 'x-client-platform';
const DEVICE_ID_HEADER = 'x-device-id';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly refreshTtlMs: number;
  private readonly secureCookies: boolean;
  private readonly cookieDomain?: string;

  constructor(
    private readonly authService: AuthService,
    private readonly loginAttempts: LoginAttemptService,
    config: ConfigService,
  ) {
    const refreshTtlDays = config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS');
    this.refreshTtlMs = refreshTtlDays * 24 * 60 * 60 * 1000;
    this.secureCookies = config.get<string>('NODE_ENV') === 'production';
    this.cookieDomain = config.get<string>('COOKIE_DOMAIN');
  }

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Crea una cuenta e inicia la sesión' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const result = await this.authService.register(dto, this.getSessionContext(request));
    return this.respond(result, request, response);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Inicia sesión con correo y contraseña' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Credenciales incorrectas' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const clientIp = this.clientIp(request);
    this.loginAttempts.assertAllowed(dto.email, clientIp);

    let result: Awaited<ReturnType<AuthService['login']>>;

    try {
      result = await this.authService.login(dto, this.getSessionContext(request));
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        this.loginAttempts.recordFailure(dto.email, clientIp);
      }

      throw error;
    }

    this.loginAttempts.clear(dto.email, clientIp);
    return this.respond(result, request, response);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Rota el refresh token y emite un nuevo access token' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Refresh token inválido, expirado o reutilizado' })
  async refresh(
    @Body() dto: RefreshDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const nativeClient = this.isNativeClient(request);
    const rawRefreshToken = this.readRefreshToken(request, dto, nativeClient);

    try {
      const result = await this.authService.refresh(
        rawRefreshToken,
        this.getSessionContext(request),
      );
      return this.respond(result, request, response);
    } catch (error) {
      this.clearRefreshCookie(response);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Revoca la sesión actual' })
  @ApiNoContentResponse()
  async logout(
    @Body() dto: RefreshDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawRefreshToken = this.readRefreshToken(request, dto, this.isNativeClient(request));
    await this.authService.logout(rawRefreshToken);
    this.clearRefreshCookie(response);
  }

  @Patch('password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Cambia la contraseña y revoca las demás sesiones' })
  @ApiNoContentResponse()
  async changePassword(
    @CurrentUser() principal: AuthenticatedPrincipal,
    @Body() dto: ChangePasswordDto,
    @Req() request: Request,
  ): Promise<void> {
    const rawRefreshToken = this.readRefreshToken(
      request,
      dto,
      this.isNativeClient(request),
    );

    await this.authService.changePassword(principal.id, dto, rawRefreshToken);
  }

  private respond(
    result: Awaited<ReturnType<AuthService['login']>>,
    request: Request,
    response: Response,
  ): AuthResponseDto {
    if (this.isNativeClient(request)) {
      return result;
    }

    this.setRefreshCookie(response, result.refreshToken);
    return {
      accessToken: result.accessToken,
      expiresIn: result.expiresIn,
      user: result.user,
    };
  }

  private readRefreshToken(
    request: Request,
    dto: RefreshDto,
    nativeClient: boolean,
  ): string | undefined {
    const cookieToken = request.cookies?.[REFRESH_COOKIE] as string | undefined;

    return nativeClient
      ? (dto.refreshToken ?? cookieToken)
      : (cookieToken ?? dto.refreshToken);
  }

  private clientIp(request: Request): string {
    return request.ip || request.socket.remoteAddress || 'unknown';
  }

  private getSessionContext(request: Request): SessionContext {
    return {
      deviceId: request.get(DEVICE_ID_HEADER)?.slice(0, 120),
      userAgent: request.get('user-agent')?.slice(0, 500),
    };
  }

  private isNativeClient(request: Request): boolean {
    return request.get(CLIENT_PLATFORM_HEADER)?.toLowerCase() === 'native';
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE, token, {
      ...this.cookieOptions(),
      maxAge: this.refreshTtlMs,
    });
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/api/auth',
      domain: this.cookieDomain,
    };
  }
}
