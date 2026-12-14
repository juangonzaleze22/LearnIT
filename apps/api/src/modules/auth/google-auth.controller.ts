import { createHash, randomBytes } from 'node:crypto';
import {
  Controller,
  Get,
  Header,
  Logger,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';

import type { SessionContext } from './auth.types';
import { AuthService } from './auth.service';
import { GoogleOAuthService } from './google-oauth.service';
import { sanitizeReturnTo } from './google-return-to';

const GOOGLE_STATE_COOKIE = 'learnit_google_oauth';
const REFRESH_COOKIE = 'learnit_refresh';
const GOOGLE_STATE_TTL_SECONDS = 600;
const DEVICE_ID_HEADER = 'x-device-id';

interface GoogleOAuthStatePayload {
  type: 'google_oauth';
  state: string;
  codeVerifier: string;
  nonce: string;
  returnTo: string;
}

@ApiTags('auth')
@Controller('auth/google')
export class GoogleAuthController {
  private readonly logger = new Logger(GoogleAuthController.name);
  private readonly refreshTtlMs: number;
  private readonly secureCookies: boolean;
  private readonly cookieDomain?: string;
  private readonly webAppUrl: string;

  constructor(
    private readonly authService: AuthService,
    private readonly googleOAuthService: GoogleOAuthService,
    private readonly jwtService: JwtService,
    config: ConfigService,
  ) {
    const refreshTtlDays = config.getOrThrow<number>('REFRESH_TOKEN_TTL_DAYS');
    this.refreshTtlMs = refreshTtlDays * 24 * 60 * 60 * 1000;
    this.secureCookies = config.get<string>('NODE_ENV') === 'production';
    this.cookieDomain = config.get<string>('COOKIE_DOMAIN');
    this.webAppUrl = (config.get<string>('WEB_APP_URL') ?? 'http://localhost:5173').replace(
      /\/+$/,
      '',
    );
  }

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Inicia el flujo OAuth 2.0 con Google' })
  async start(
    @Query('returnTo') returnTo: string | undefined,
    @Res() response: Response,
  ): Promise<void> {
    if (!this.googleOAuthService.enabled) {
      response.redirect(302, this.loginErrorUrl('unavailable'));
      return;
    }

    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    const stateToken = await this.jwtService.signAsync(
      {
        type: 'google_oauth',
        state,
        nonce,
        codeVerifier,
        returnTo: sanitizeReturnTo(returnTo),
      } satisfies GoogleOAuthStatePayload,
      { expiresIn: GOOGLE_STATE_TTL_SECONDS },
    );

    response.cookie(GOOGLE_STATE_COOKIE, stateToken, {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/api/auth/google',
      domain: this.cookieDomain,
      maxAge: GOOGLE_STATE_TTL_SECONDS * 1000,
    });
    response.redirect(
      302,
      this.googleOAuthService.buildAuthorizationUrl({ state, nonce, codeChallenge }),
    );
  }

  @Get('callback')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Recibe el callback OAuth de Google e inicia la sesión' })
  async callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const rawStateCookie = request.cookies?.[GOOGLE_STATE_COOKIE] as string | undefined;
    this.clearStateCookie(response);

    if (error) {
      response.redirect(
        302,
        this.loginErrorUrl(error === 'access_denied' ? 'cancelled' : 'failed'),
      );
      return;
    }

    if (!code || !state || !rawStateCookie) {
      response.redirect(302, this.loginErrorUrl('invalid_state'));
      return;
    }

    let statePayload: GoogleOAuthStatePayload;

    try {
      statePayload = await this.jwtService.verifyAsync<GoogleOAuthStatePayload>(rawStateCookie);
    } catch {
      response.redirect(302, this.loginErrorUrl('invalid_state'));
      return;
    }

    if (statePayload.type !== 'google_oauth' || statePayload.state !== state) {
      response.redirect(302, this.loginErrorUrl('invalid_state'));
      return;
    }

    try {
      const { idToken } = await this.googleOAuthService.exchangeCode(
        code,
        statePayload.codeVerifier,
      );
      const profile = await this.googleOAuthService.verifyIdToken(
        idToken,
        statePayload.nonce,
      );
      const result = await this.authService.loginWithGoogle(profile, this.getSessionContext(request));

      this.setRefreshCookie(response, result.refreshToken);
      response.redirect(302, this.successUrl(statePayload.returnTo));
    } catch (authError) {
      this.logger.warn(
        `No se pudo iniciar sesión con Google: ${
          authError instanceof Error ? authError.message : 'error desconocido'
        }`,
      );
      response.redirect(302, this.loginErrorUrl('failed'));
    }
  }

  private successUrl(returnTo: string): string {
    return `${this.webAppUrl}${sanitizeReturnTo(returnTo)}`;
  }

  private loginErrorUrl(code: string): string {
    return `${this.webAppUrl}/login?googleError=${encodeURIComponent(code)}`;
  }

  private getSessionContext(request: Request): SessionContext {
    return {
      deviceId: request.get(DEVICE_ID_HEADER)?.slice(0, 120),
      userAgent: request.get('user-agent')?.slice(0, 500),
    };
  }

  private setRefreshCookie(response: Response, token: string): void {
    response.cookie(REFRESH_COOKIE, token, {
      ...this.refreshCookieOptions(),
      maxAge: this.refreshTtlMs,
    });
  }

  private clearStateCookie(response: Response): void {
    response.clearCookie(GOOGLE_STATE_COOKIE, this.stateCookieOptions());
  }

  private refreshCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/api/auth',
      domain: this.cookieDomain,
    };
  }

  private stateCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.secureCookies,
      sameSite: 'lax',
      path: '/api/auth/google',
      domain: this.cookieDomain,
    };
  }
}
