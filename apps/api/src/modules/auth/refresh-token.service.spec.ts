import { RefreshTokenService } from './refresh-token.service';

describe('RefreshTokenService', () => {
  const service = new RefreshTokenService();

  it('creates unique opaque tokens and stores only deterministic hashes', () => {
    const first = service.create();
    const second = service.create();

    expect(first.value).not.toBe(second.value);
    expect(first.value.length).toBeGreaterThanOrEqual(64);
    expect(first.hash).not.toBe(first.value);
    expect(service.hash(first.value)).toBe(first.hash);
    expect(service.hash(second.value)).not.toBe(first.hash);
  });
});
