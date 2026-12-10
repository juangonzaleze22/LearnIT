import { apiBaseUrl } from '@/lib/api';

import type {
  AuthResponse,
  AuthUser,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from './auth.types';
import { clientPlatform } from './platform';

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function headers(accessToken?: string): HeadersInit {
  return {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Client-Platform': clientPlatform,
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

async function readError(response: Response): Promise<ApiError> {
  try {
    const payload = (await response.json()) as { message?: string | string[] };
    const message = Array.isArray(payload.message)
      ? payload.message.join(' ')
      : (payload.message ?? 'No pudimos completar la solicitud.');
    return new ApiError(message, response.status);
  } catch {
    return new ApiError('No pudimos completar la solicitud.', response.status);
  }
}

async function request<T>(path: string, init: RequestInit, accessToken?: string): Promise<T> {
  let response: Response;
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const requestHeaders = isFormData
    ? {
        Accept: 'application/json',
        'X-Client-Platform': clientPlatform,
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      }
    : headers(accessToken);

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      credentials: 'include',
      headers: requestHeaders,
    });
  } catch {
    throw new ApiError('No pudimos conectar con el servidor. Revisa tu conexión.', 0);
  }

  if (!response.ok) {
    throw await readError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function registerRequest(input: RegisterInput): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function loginRequest(input: LoginInput): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function refreshRequest(refreshToken?: string): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/refresh', {
    method: 'POST',
    body: JSON.stringify(refreshToken ? { refreshToken } : {}),
  });
}

export function logoutRequest(refreshToken?: string): Promise<void> {
  return request<void>('/auth/logout', {
    method: 'POST',
    body: JSON.stringify(refreshToken ? { refreshToken } : {}),
  });
}

export function authenticatedRequest<T>(
  path: string,
  init: RequestInit,
  accessToken: string,
): Promise<T> {
  return request<T>(path, init, accessToken);
}

export function getProfileRequest(accessToken: string): Promise<AuthUser> {
  return request<AuthUser>('/users/me', { method: 'GET' }, accessToken);
}

export function updateProfileRequest(
  accessToken: string,
  input: UpdateProfileInput,
): Promise<AuthUser> {
  return request<AuthUser>(
    '/users/me',
    {
      method: 'PATCH',
      body: JSON.stringify(input),
    },
    accessToken,
  );
}
