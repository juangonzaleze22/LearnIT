import type { JwtService } from '@nestjs/jwt';

jest.mock('@nestjs/jwt', () => ({
  JwtService: class JwtService {},
}));

import { AppThrottlerGuard } from './app-throttler.guard';

function buildGuard(verifyAsync: jest.Mock): AppThrottlerGuard {
  const config = {
    get: jest.fn((key: string, fallback?: unknown) => fallback),
  };

  return new AppThrottlerGuard(
    [],
    {} as never,
    {} as never,
    { verifyAsync } as unknown as JwtService,
    config as never,
  );
}

function getTracker(guard: AppThrottlerGuard) {
  return (guard as unknown as {
    getTracker: (req: Record<string, unknown>) => Promise<string>;
  }).getTracker.bind(guard);
}

describe('AppThrottlerGuard tracker', () => {
  it('keys authenticated requests by user id', async () => {
    const verifyAsync = jest.fn().mockResolvedValue({
      sub: 'user-123',
      email: 'alex@example.com',
      type: 'access',
    });
    const tracker = getTracker(buildGuard(verifyAsync));

    await expect(
      tracker({
        headers: { authorization: 'Bearer good-token' },
        ip: '203.0.113.5',
      }),
    ).resolves.toBe('user:user-123');
  });

  it('falls back to the IP for missing or invalid tokens', async () => {
    const verifyAsync = jest.fn().mockRejectedValue(new Error('invalid'));
    const tracker = getTracker(buildGuard(verifyAsync));

    await expect(tracker({ headers: {}, ip: '203.0.113.5' })).resolves.toBe(
      'ip:203.0.113.5',
    );
    await expect(
      tracker({ headers: { authorization: 'Bearer bad-token' }, ip: '203.0.113.5' }),
    ).resolves.toBe('ip:203.0.113.5');
  });
});
