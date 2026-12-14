export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';
export type NativeLocale = 'es' | 'es-ES';
export type TargetLocale = 'en-US' | 'en-GB';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  nativeLocale: NativeLocale;
  targetLocale: TargetLocale;
  estimatedCefr: CefrLevel | null;
  createdAt: string;
  hasPassword: boolean;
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
  nativeLocale?: NativeLocale;
  targetLocale?: TargetLocale;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface ChangeEmailInput {
  currentPassword: string;
  email: string;
}

export interface DeleteAccountInput {
  password: string;
}
