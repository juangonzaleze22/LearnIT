import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RetryAfterException } from '../../common/security/retry-after.exception';

interface AttemptState {
  failures: number;
  windowStartedAt: number;
  lockedUntil: number;
}

const MAX_TRACKED_ENTRIES = 10_000;
const ACCOUNT_FAILURE_MULTIPLIER = 4;

@Injectable()
export class LoginAttemptService {
  private readonly maxFailures: number;
  private readonly accountMaxFailures: number;
  private readonly lockMs: number;
  private readonly attempts = new Map<string, AttemptState>();

  constructor(config: ConfigService) {
    const failures = Number(config.get<string | number>('LOGIN_MAX_FAILURES', 5));
    const lockMinutes = Number(config.get<string | number>('LOGIN_LOCK_MINUTES', 15));

    this.maxFailures = Number.isFinite(failures) && failures >= 1 ? Math.floor(failures) : 5;
    this.accountMaxFailures = this.maxFailures * ACCOUNT_FAILURE_MULTIPLIER;
    this.lockMs =
      (Number.isFinite(lockMinutes) && lockMinutes >= 1 ? lockMinutes : 15) * 60_000;
  }

  assertAllowed(email: string, ip: string): void {
    const now = Date.now();
    let retryAfterMs = 0;

    for (const key of this.keys(email, ip)) {
      const state = this.attempts.get(key);

      if (!state) {
        continue;
      }

      if (state.lockedUntil > now) {
        retryAfterMs = Math.max(retryAfterMs, state.lockedUntil - now);
        continue;
      }

      if (now - state.windowStartedAt > this.lockMs) {
        this.attempts.delete(key);
      }
    }

    if (retryAfterMs > 0) {
      throw new RetryAfterException(
        'Demasiados intentos fallidos. Espera antes de volver a intentarlo.',
        Math.ceil(retryAfterMs / 1000),
      );
    }
  }

  recordFailure(email: string, ip: string): void {
    const now = Date.now();
    const targets: Array<[string, number]> = [
      [this.pairKey(email, ip), this.maxFailures],
      [this.accountKey(email), this.accountMaxFailures],
    ];
    this.prune(now);

    for (const [key, limit] of targets) {
      const current = this.attempts.get(key);
      const state: AttemptState =
        !current || now - current.windowStartedAt > this.lockMs
          ? { failures: 0, windowStartedAt: now, lockedUntil: 0 }
          : current;

      state.failures += 1;

      if (state.failures >= limit) {
        state.lockedUntil = now + this.lockMs;
      }

      this.attempts.set(key, state);
    }
  }

  clear(email: string, ip: string): void {
    this.attempts.delete(this.pairKey(email, ip));
    this.attempts.delete(this.accountKey(email));
  }

  private keys(email: string, ip: string): string[] {
    return [this.pairKey(email, ip), this.accountKey(email)];
  }

  private pairKey(email: string, ip: string): string {
    return `pair:${this.normalizeEmail(email)}|${ip || 'unknown'}`;
  }

  private accountKey(email: string): string {
    return `account:${this.normalizeEmail(email)}`;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private prune(now: number): void {
    if (this.attempts.size < MAX_TRACKED_ENTRIES) {
      return;
    }

    for (const [key, state] of this.attempts) {
      if (state.lockedUntil <= now && now - state.windowStartedAt > this.lockMs) {
        this.attempts.delete(key);
      }
    }
  }
}
