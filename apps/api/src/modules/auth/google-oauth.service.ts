import {
  createPublicKey,
  verify as verifySignature,
  type JsonWebKey,
} from 'node:crypto';
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com']);
const CLOCK_SKEW_SECONDS = 300;

interface GoogleJwk {
  kid?: string;
  kty?: string;
  use?: string;
  alg?: string;
  n?: string;
  e?: string;
  [key: string]: unknown;
}

interface GoogleIdTokenPayload {
  iss?: string;
  aud?: string | string[];
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  nonce?: string;
  exp?: number;
  iat?: number;
}

interface GoogleTokenResponse {
  id_token?: string;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  name?: string;
}

@Injectable()
export class GoogleOAuthService {
  private readonly logger = new Logger(GoogleOAuthService.name);
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private jwksCache: { keys: GoogleJwk[]; expiresAt: number } | null = null;

  constructor(config: ConfigService) {
    this.clientId = config.get<string>('GOOGLE_CLIENT_ID')?.trim() ?? '';
    this.clientSecret = config.get<string>('GOOGLE_CLIENT_SECRET')?.trim() ?? '';
    this.redirectUri = config.get<string>('GOOGLE_REDIRECT_URI')?.trim() ?? '';
  }

  get enabled(): boolean {
    return Boolean(this.clientId && this.clientSecret && this.redirectUri);
  }

  buildAuthorizationUrl(params: {
    state: string;
    nonce: string;
    codeChallenge: string;
  }): string {
    this.assertEnabled();

    const url = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', this.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', params.state);
    url.searchParams.set('nonce', params.nonce);
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    url.searchParams.set('prompt', 'select_account');

    return url.toString();
  }

  async exchangeCode(code: string, codeVerifier: string): Promise<{ idToken: string }> {
    this.assertEnabled();

    let response: Response;

    try {
      response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: this.redirectUri,
          grant_type: 'authorization_code',
          code_verifier: codeVerifier,
        }),
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo conectar con Google para canjear el código: ${
          error instanceof Error ? error.message : 'error desconocido'
        }`,
      );
      throw new UnauthorizedException('No pudimos validar tu cuenta de Google.');
    }

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      this.logger.warn(
        `Google rechazó el canje del código (${response.status}): ${body.slice(0, 300)}`,
      );
      throw new UnauthorizedException('No pudimos validar tu cuenta de Google.');
    }

    const payload = (await response.json()) as GoogleTokenResponse;

    if (!payload.id_token) {
      throw new UnauthorizedException('Google no devolvió la identidad de la cuenta.');
    }

    return { idToken: payload.id_token };
  }

  async verifyIdToken(idToken: string, expectedNonce: string): Promise<GoogleProfile> {
    this.assertEnabled();

    const parts = idToken.split('.');

    if (parts.length !== 3) {
      throw new UnauthorizedException('El token de Google no es válido.');
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const header = this.decodeJson<{ alg?: string; kid?: string }>(encodedHeader);
    const payload = this.decodeJson<GoogleIdTokenPayload>(encodedPayload);

    if (header.alg !== 'RS256' || !header.kid) {
      throw new UnauthorizedException('El token de Google no es válido.');
    }

    const signatureValid = await this.verifySignature(
      encodedHeader,
      encodedPayload,
      encodedSignature,
      header.kid,
    );

    if (!signatureValid) {
      throw new UnauthorizedException('La firma del token de Google no es válida.');
    }

    const now = Math.floor(Date.now() / 1000);
    const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];

    if (!payload.iss || !GOOGLE_ISSUERS.has(payload.iss)) {
      throw new UnauthorizedException('El emisor del token de Google no es válido.');
    }

    if (!audiences.includes(this.clientId)) {
      throw new UnauthorizedException('El token de Google no corresponde a esta aplicación.');
    }

    if (typeof payload.exp !== 'number' || payload.exp <= now) {
      throw new UnauthorizedException('El token de Google ha expirado.');
    }

    if (typeof payload.iat === 'number' && payload.iat > now + CLOCK_SKEW_SECONDS) {
      throw new UnauthorizedException('El token de Google aún no es válido.');
    }

    if (payload.nonce !== expectedNonce) {
      throw new UnauthorizedException('El nonce del token de Google no es válido.');
    }

    if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
      throw new UnauthorizedException('Google no devolvió un identificador de cuenta.');
    }

    if (typeof payload.email !== 'string' || !payload.email.trim()) {
      throw new UnauthorizedException('Google no devolvió un correo.');
    }

    const emailVerified = payload.email_verified === true || payload.email_verified === 'true';

    if (!emailVerified) {
      throw new UnauthorizedException('Tu correo de Google no está verificado.');
    }

    return {
      sub: payload.sub,
      email: payload.email.trim().toLowerCase(),
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  }

  private async verifySignature(
    encodedHeader: string,
    encodedPayload: string,
    encodedSignature: string,
    kid: string,
  ): Promise<boolean> {
    let keys = await this.getJwks();
    let jwk = keys.find((key) => key.kid === kid);

    if (!jwk) {
      keys = await this.getJwks(true);
      jwk = keys.find((key) => key.kid === kid);
    }

    if (!jwk || jwk.kty !== 'RSA' || !jwk.n || !jwk.e) {
      return false;
    }

    try {
      const publicKey = createPublicKey({
        key: jwk as unknown as JsonWebKey,
        format: 'jwk',
      });
      const signedData = Buffer.from(`${encodedHeader}.${encodedPayload}`, 'utf8');
      const signature = Buffer.from(encodedSignature, 'base64url');

      return verifySignature('RSA-SHA256', signedData, publicKey, signature);
    } catch {
      return false;
    }
  }

  private async getJwks(forceRefresh = false): Promise<GoogleJwk[]> {
    if (!forceRefresh && this.jwksCache && this.jwksCache.expiresAt > Date.now()) {
      return this.jwksCache.keys;
    }

    let response: Response;

    try {
      response = await fetch(GOOGLE_JWKS_ENDPOINT, {
        headers: { Accept: 'application/json' },
      });
    } catch (error) {
      this.logger.warn(
        `No se pudieron obtener las llaves de Google: ${
          error instanceof Error ? error.message : 'error desconocido'
        }`,
      );
      throw new ServiceUnavailableException('No pudimos verificar tu cuenta de Google.');
    }

    if (!response.ok) {
      throw new ServiceUnavailableException('No pudimos verificar tu cuenta de Google.');
    }

    const body = (await response.json()) as { keys?: GoogleJwk[] };

    if (!Array.isArray(body.keys)) {
      throw new ServiceUnavailableException('No pudimos verificar tu cuenta de Google.');
    }

    const maxAgeSeconds = this.readMaxAge(response.headers.get('cache-control'));
    this.jwksCache = {
      keys: body.keys,
      expiresAt: Date.now() + maxAgeSeconds * 1000,
    };

    return body.keys;
  }

  private readMaxAge(cacheControl: string | null): number {
    const match = cacheControl?.match(/max-age=(\d+)/i);
    const seconds = match ? Number(match[1]) : 3600;

    return Math.min(Math.max(seconds, 60), 3600);
  }

  private decodeJson<T>(value: string): T {
    try {
      return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as T;
    } catch {
      throw new UnauthorizedException('El token de Google no es válido.');
    }
  }

  private assertEnabled(): void {
    if (!this.enabled) {
      throw new ServiceUnavailableException('El inicio de sesión con Google no está configurado.');
    }
  }
}
