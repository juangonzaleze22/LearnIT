const STORAGE_PREFIX = 'learnit-onboarding-v1';

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}:${userId}`;
}

export function hasSeenOnboarding(userId: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    return window.localStorage.getItem(getStorageKey(userId)) === 'seen';
  } catch {
    return false;
  }
}

export function markOnboardingSeen(userId: string): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(getStorageKey(userId), 'seen');
  } catch {
    return;
  }
}
