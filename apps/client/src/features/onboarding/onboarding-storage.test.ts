import { afterEach, describe, expect, it, vi } from 'vitest';

import { hasSeenOnboarding, markOnboardingSeen } from './onboarding-storage';

afterEach(() => {
  window.localStorage.clear();
});

describe('onboarding storage', () => {
  it('guarda la marca por usuario', () => {
    expect(hasSeenOnboarding('user-1')).toBe(false);

    markOnboardingSeen('user-1');

    expect(hasSeenOnboarding('user-1')).toBe(true);
    expect(hasSeenOnboarding('user-2')).toBe(false);
    expect(window.localStorage.getItem('learnit-onboarding-v1:user-1')).toBe('seen');
  });

  it('tolera que localStorage no esté disponible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(hasSeenOnboarding('user-1')).toBe(false);
    expect(() => markOnboardingSeen('user-1')).not.toThrow();
  });
});
