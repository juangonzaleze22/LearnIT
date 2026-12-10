import { SecureStorage } from '@aparajita/capacitor-secure-storage';

import { isNativePlatform } from './platform';

const REFRESH_TOKEN_KEY = 'refresh_token';
const KEY_PREFIX = 'learnit.';
let storageReady: Promise<void> | null = null;

function ensureStorage(): Promise<void> {
  if (!isNativePlatform) {
    return Promise.resolve();
  }

  storageReady ??= SecureStorage.setKeyPrefix(KEY_PREFIX);
  return storageReady;
}

export async function readStoredRefreshToken(): Promise<string | null> {
  if (!isNativePlatform) {
    return null;
  }

  try {
    await ensureStorage();
    const value = await SecureStorage.get(REFRESH_TOKEN_KEY);
    return typeof value === 'string' ? value : null;
  } catch {
    return null;
  }
}

export async function storeRefreshToken(token: string): Promise<void> {
  if (!isNativePlatform) {
    return;
  }

  await ensureStorage();
  await SecureStorage.set(REFRESH_TOKEN_KEY, token);
}

export async function removeStoredRefreshToken(): Promise<void> {
  if (!isNativePlatform) {
    return;
  }

  try {
    await ensureStorage();
    await SecureStorage.remove(REFRESH_TOKEN_KEY);
  } catch {
    storageReady = null;
  }
}
