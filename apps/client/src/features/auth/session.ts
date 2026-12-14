import { apiBaseUrl } from '@/lib/api';

import {
  ApiError,
  authenticatedRequest,
  loginRequest,
  logoutRequest,
  refreshRequest,
  registerRequest,
} from './auth-api';
import type {
  AuthResponse,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
} from './auth.types';
import { clientPlatform, isNativePlatform } from './platform';
import {
  readStoredRefreshToken,
  removeStoredRefreshToken,
  storeRefreshToken,
} from './token-storage';

let accessToken: string | null = null;
let refreshPromise: Promise<AuthResponse | null> | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export function setSessionExpiredHandler(handler: (() => void) | null): void {
  sessionExpiredHandler = handler;
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function persistSession(response: AuthResponse): Promise<void> {
  accessToken = response.accessToken;

  if (isNativePlatform && response.refreshToken) {
    try {
      await storeRefreshToken(response.refreshToken);
    } catch {
      // The current in-memory session remains usable even if persistence fails.
    }
  }
}

async function clearLocalSession(): Promise<void> {
  accessToken = null;
  await removeStoredRefreshToken();
}

export async function establishSession(response: AuthResponse): Promise<void> {
  await persistSession(response);
}

export async function loginSession(input: LoginInput): Promise<AuthResponse> {
  const response = await loginRequest(input);
  await persistSession(response);
  return response;
}

export async function registerSession(input: RegisterInput): Promise<AuthResponse> {
  const response = await registerRequest(input);
  await persistSession(response);
  return response;
}

export function refreshSession(): Promise<AuthResponse | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const storedToken = await readStoredRefreshToken();

    if (isNativePlatform && !storedToken) {
      return null;
    }

    try {
      const response = await refreshRequest(storedToken ?? undefined);
      await persistSession(response);
      return response;
    } catch (error) {
      accessToken = null;

      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        await removeStoredRefreshToken();
      }

      return null;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function restoreSession(): Promise<AuthResponse | null> {
  return refreshSession();
}

export async function authorizedRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  let token = accessToken;

  if (!token) {
    const restored = await refreshSession();

    if (!restored) {
      sessionExpiredHandler?.();
      throw new ApiError('Tu sesión ha expirado.', 401);
    }

    token = restored.accessToken;
  }

  try {
    return await authenticatedRequest<T>(path, init, token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) {
      throw error;
    }

    const restored = await refreshSession();

    if (!restored) {
      sessionExpiredHandler?.();
      throw new ApiError('Tu sesión ha expirado.', 401);
    }

    return authenticatedRequest<T>(path, init, restored.accessToken);
  }
}

export async function authorizedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  let token = accessToken;

  if (!token) {
    const restored = await refreshSession();

    if (!restored) {
      sessionExpiredHandler?.();
      throw new ApiError('Tu sesión ha expirado.', 401);
    }

    token = restored.accessToken;
  }

  const perform = (bearer: string) => {
    const requestHeaders = new Headers(init.headers);
    requestHeaders.set('X-Client-Platform', clientPlatform);
    requestHeaders.set('Authorization', `Bearer ${bearer}`);

    return fetch(`${apiBaseUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers: requestHeaders,
    });
  };

  let response = await perform(token);

  if (response.status === 401) {
    const restored = await refreshSession();

    if (!restored) {
      sessionExpiredHandler?.();
      throw new ApiError('Tu sesión ha expirado.', 401);
    }

    response = await perform(restored.accessToken);
  }

  return response;
}

export async function changePasswordSession(input: ChangePasswordInput): Promise<void> {
  const storedToken = await readStoredRefreshToken();

  await authorizedRequest<void>('/auth/password', {
    method: 'PATCH',
    body: JSON.stringify({
      ...input,
      ...(storedToken ? { refreshToken: storedToken } : {}),
    }),
  });
}

export async function logoutSession(): Promise<void> {
  const storedToken = await readStoredRefreshToken();

  try {
    await logoutRequest(storedToken ?? undefined);
  } catch {
    // Local state must still be cleared if the network is unavailable.
  } finally {
    await clearLocalSession();
  }
}
