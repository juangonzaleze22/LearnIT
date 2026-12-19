import { WsRateLimitService } from './ws-rate-limit.service';

describe('WsRateLimitService', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('blocks events after the limit within the window and recovers later', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-10T12:00:00.000Z'));
    const service = new WsRateLimitService();

    expect(service.consume('user-1', 2, 1_000).allowed).toBe(true);
    expect(service.consume('user-1', 2, 1_000).allowed).toBe(true);

    const blocked = service.consume('user-1', 2, 1_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(service.consume('user-2', 2, 1_000).allowed).toBe(true);

    jest.advanceTimersByTime(1_001);
    expect(service.consume('user-1', 2, 1_000).allowed).toBe(true);
  });

  it('caps concurrent connections per user', () => {
    const service = new WsRateLimitService();

    expect(service.registerConnection('user-1', 'socket-1', 2)).toBe(true);
    expect(service.registerConnection('user-1', 'socket-2', 2)).toBe(true);
    expect(service.registerConnection('user-1', 'socket-3', 2)).toBe(false);
    expect(service.connectionCount('user-1')).toBe(2);

    service.unregisterConnection('user-1', 'socket-2');
    expect(service.registerConnection('user-1', 'socket-3', 2)).toBe(true);
    expect(service.connectionCount('user-1')).toBe(2);
  });
});
