import { describe, expect, it } from 'vitest';

import { loginSchema, profileSchema, registerSchema } from './auth-schemas';

describe('authentication schemas', () => {
  it('accepts valid login data and normalizes email', () => {
    const result = loginSchema.parse({
      email: '  ALEX@EXAMPLE.COM ',
      password: 'a-password',
    });

    expect(result.email).toBe('alex@example.com');
  });

  it('requires a matching password confirmation of at least 10 characters', () => {
    const result = registerSchema.safeParse({
      displayName: 'Alex',
      email: 'alex@example.com',
      password: 'short',
      passwordConfirm: 'different',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      const fields = result.error.issues.map((issue) => issue.path[0]);
      expect(fields).toContain('password');
      expect(fields).toContain('passwordConfirm');
    }
  });

  it('only allows supported target accents', () => {
    expect(
      profileSchema.safeParse({
        displayName: 'Alex',
        nativeLocale: 'es',
        targetLocale: 'en-AU',
      }).success,
    ).toBe(false);
  });
});
