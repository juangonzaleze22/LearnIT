import { RetryAfterException } from '../../common/security/retry-after.exception';
import { LoginAttemptService } from './login-attempt.service';

function buildService(): LoginAttemptService {
  const config = {
    get: jest.fn((key: string, fallback?: number) => {
      const values: Record<string, number> = {
        LOGIN_MAX_FAILURES: 2,
        LOGIN_LOCK_MINUTES: 1,
      };

      return values[key] ?? fallback;
    }),
  };

  return new LoginAttemptService(config as never);
}

describe('LoginAttemptService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('locks an email and IP pair after repeated failures and recovers after the lock', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-10T12:00:00.000Z'));
    const service = buildService();

    service.recordFailure('Alex@Example.com', '1.1.1.1');
    expect(() => service.assertAllowed('alex@example.com', '1.1.1.1')).not.toThrow();

    service.recordFailure('alex@example.com', '1.1.1.1');
    expect(() => service.assertAllowed('alex@example.com', '1.1.1.1')).toThrow(
      RetryAfterException,
    );

    jest.advanceTimersByTime(61_000);
    expect(() => service.assertAllowed('alex@example.com', '1.1.1.1')).not.toThrow();
  });

  it('clears the counters after a successful login', () => {
    const service = buildService();

    service.recordFailure('alex@example.com', '1.1.1.1');
    service.clear('alex@example.com', '1.1.1.1');
    service.recordFailure('alex@example.com', '1.1.1.1');

    expect(() => service.assertAllowed('alex@example.com', '1.1.1.1')).not.toThrow();
  });

  it('still locks an account when failures come from many IPs', () => {
    const service = buildService();

    for (let index = 0; index < 8; index += 1) {
      service.recordFailure('alex@example.com', `10.0.0.${index}`);
    }

    expect(() => service.assertAllowed('alex@example.com', '10.0.0.99')).toThrow(
      RetryAfterException,
    );
  });
});
