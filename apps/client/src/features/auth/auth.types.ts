export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  nativeLocale: string;
  targetLocale: string;
  estimatedCefr: CefrLevel | null;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresIn: number;
  refreshToken?: string;
  user: AuthUser;
}

export interface RegisterInput {
  displayName: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdateProfileInput {
  displayName?: string;
  targetLocale?: 'en-US' | 'en-GB';
}
