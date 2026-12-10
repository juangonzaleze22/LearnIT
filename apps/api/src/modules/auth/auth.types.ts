export interface AccessTokenPayload {
  sub: string;
  email: string;
  type: 'access';
  jti: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedPrincipal {
  id: string;
  email: string;
}

export interface SessionContext {
  deviceId?: string;
  userAgent?: string;
}
