import { RetryAfterException } from '../security/retry-after.exception';
import {
  secondsUntilUtcMidnight,
  UsageQuotaService,
  utcDayKey,
} from './usage-quota.service';

function buildService(values: Record<string, number> = {}): UsageQuotaService {
  const config = {
    get: jest.fn((key: string, fallback?: number) => values[key] ?? fallback),
  };

  return new UsageQuotaService(config as never);
}

describe('UsageQuotaService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('tracks daily usage per user and enforces the AI call limit', () => {
    const service = buildService({ AI_DAILY_CALL_LIMIT: 2 });

    service.consume('user-1', { aiCalls: 1 });
    service.consume('user-1', { aiCalls: 1 });

    expect(() => service.consume('user-1', { aiCalls: 1 })).toThrow(RetryAfterException);
    expect(() => service.consume('user-2', { aiCalls: 1 })).not.toThrow();
    expect(service.snapshot('user-1')).toEqual({
      aiCalls: 2,
      ttsChars: 0,
      transcribeSeconds: 0,
    });
  });

  it('enforces TTS character and transcription second limits', () => {
    const service = buildService({
      TTS_DAILY_CHAR_LIMIT: 10,
      TRANSCRIBE_DAILY_SECONDS: 5,
    });

    service.consume('user-1', { ttsChars: 10, transcribeSeconds: 3 });

    expect(() => service.consume('user-1', { ttsChars: 1 })).toThrow(RetryAfterException);
    expect(() => service.consume('user-1', { transcribeSeconds: 3 })).toThrow(
      RetryAfterException,
    );
  });

  it('resets counters when the UTC day changes', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-10T23:59:00.000Z'));
    const service = buildService({ AI_DAILY_CALL_LIMIT: 1 });

    service.consume('user-1', { aiCalls: 1 });
    expect(() => service.consume('user-1', { aiCalls: 1 })).toThrow(RetryAfterException);

    jest.setSystemTime(new Date('2026-05-11T00:00:01.000Z'));
    expect(() => service.consume('user-1', { aiCalls: 1 })).not.toThrow();
  });

  it('ignores missing users and zero costs', () => {
    const service = buildService({ AI_DAILY_CALL_LIMIT: 1 });

    expect(() => service.consume(undefined, { aiCalls: 1 })).not.toThrow();
    expect(() => service.consume('user-1', {})).not.toThrow();
  });

  it('computes the UTC day key and seconds until midnight', () => {
    const now = Date.parse('2026-05-10T23:00:00.000Z');

    expect(utcDayKey(now)).toBe('2026-05-10');
    expect(secondsUntilUtcMidnight(now)).toBe(3600);
  });
});
