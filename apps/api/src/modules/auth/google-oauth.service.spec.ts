import {
  generateKeyPairSync,
  sign,
  type JsonWebKey,
  type KeyObject,
} from 'node:crypto';
import type { ConfigService } from '@nestjs/config';

import { GoogleOAuthService } from './google-oauth.service';
import { sanitizeReturnTo } from './google-return-to';

const CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const NONCE = 'test-nonce';
const KID = 'test-key';

function config(values: Record<string, string> = {}): ConfigService {
  const defaults: Record<string, string> = {
    GOOGLE_CLIENT_ID: CLIENT_ID,
    GOOGLE_CLIENT_SECRET: 'test-client-secret',
    GOOGLE_REDIRECT_URI: 'http://localhost:5173/api/auth/google/callback',
  };

  return {
    get: jest.fn((key: string) => values[key] ?? defaults[key]),
  } as unknown as ConfigService;
}

function base64UrlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

describe('GoogleOAuthService', () => {
  let privateKey: KeyObject;
  let publicJwk: JsonWebKey;

  beforeAll(() => {
    const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
    privateKey = pair.privateKey;
    publicJwk = {
      ...(pair.publicKey.export({ format: 'jwk' }) as JsonWebKey),
      kid: KID,
      use: 'sig',
      alg: 'RS256',
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function makeIdToken(overrides: Record<string, unknown> = {}): string {
    const header = base64UrlJson({ alg: 'RS256', kid: KID, typ: 'JWT' });
    const payload = base64UrlJson({
      iss: 'https://accounts.google.com',
      aud: CLIENT_ID,
      sub: 'google-sub-123',
      email: 'Student@Example.com',
      email_verified: true,
      name: 'Student Example',
      nonce: NONCE,
      iat: Math.floor(Date.now() / 1000) - 10,
      exp: Math.floor(Date.now() / 1000) + 3600,
      ...overrides,
    });
    const signature = sign(
      'RSA-SHA256',
      Buffer.from(`${header}.${payload}`, 'utf8'),
      privateKey,
    ).toString('base64url');

    return `${header}.${payload}.${signature}`;
  }

  function jwksResponse(): Response {
    return new Response(JSON.stringify({ keys: [publicJwk] }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  it('builds the Google authorization URL with PKCE and OIDC parameters', () => {
    const service = new GoogleOAuthService(config());
    const url = new URL(
      service.buildAuthorizationUrl({
        state: 'state-1',
        nonce: NONCE,
        codeChallenge: 'challenge-1',
      }),
    );

    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('client_id')).toBe(CLIENT_ID);
    expect(url.searchParams.get('redirect_uri')).toBe(
      'http://localhost:5173/api/auth/google/callback',
    );
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(url.searchParams.get('state')).toBe('state-1');
    expect(url.searchParams.get('nonce')).toBe(NONCE);
    expect(url.searchParams.get('code_challenge')).toBe('challenge-1');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(service.enabled).toBe(true);
  });

  it('is disabled when credentials are missing', () => {
    const service = new GoogleOAuthService(
      config({ GOOGLE_CLIENT_ID: '', GOOGLE_CLIENT_SECRET: '' }),
    );

    expect(service.enabled).toBe(false);
  });

  it('exchanges the authorization code for an ID token', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ id_token: 'google-id-token' }), { status: 200 }),
      );
    const service = new GoogleOAuthService(config());

    await expect(service.exchangeCode('auth-code', 'verifier')).resolves.toEqual({
      idToken: 'google-id-token',
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    expect(init?.method).toBe('POST');
    const body = init?.body as URLSearchParams;
    expect(body.get('code')).toBe('auth-code');
    expect(body.get('code_verifier')).toBe('verifier');
    expect(body.get('client_secret')).toBe('test-client-secret');
  });

  it('verifies a valid Google ID token and normalizes the profile', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(jwksResponse());
    const service = new GoogleOAuthService(config());

    await expect(service.verifyIdToken(makeIdToken(), NONCE)).resolves.toEqual({
      sub: 'google-sub-123',
      email: 'student@example.com',
      name: 'Student Example',
    });
  });

  it.each([
    ['wrong nonce', { nonce: 'other-nonce' }],
    ['wrong audience', { aud: 'another-client' }],
    ['expired token', { exp: Math.floor(Date.now() / 1000) - 60 }],
    ['unverified email', { email_verified: false }],
    ['wrong issuer', { iss: 'https://evil.example' }],
  ])('rejects an ID token with %s', async (_label, overrides) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(jwksResponse());
    const service = new GoogleOAuthService(config());

    await expect(service.verifyIdToken(makeIdToken(overrides), NONCE)).rejects.toThrow();
  });
});

describe('sanitizeReturnTo', () => {
  it('keeps app routes and rejects external or malformed destinations', () => {
    expect(sanitizeReturnTo('/app/lessons/123?x=1')).toBe('/app/lessons/123?x=1');
    expect(sanitizeReturnTo('/app')).toBe('/app');
    expect(sanitizeReturnTo('https://evil.example/app')).toBe('/app');
    expect(sanitizeReturnTo('//evil.example/app')).toBe('/app');
    expect(sanitizeReturnTo('/login')).toBe('/app');
    expect(sanitizeReturnTo(undefined)).toBe('/app');
  });
});
