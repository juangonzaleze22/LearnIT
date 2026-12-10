import { PasswordService } from './password.service';

describe('PasswordService', () => {
  const service = new PasswordService();

  it('creates a salted scrypt hash and verifies it', async () => {
    const password = 'a-secure-password';
    const firstHash = await service.hash(password);
    const secondHash = await service.hash(password);

    expect(firstHash).toMatch(/^scrypt\$\d+\$\d+\$\d+\$/);
    expect(firstHash).not.toBe(secondHash);
    await expect(service.verify(password, firstHash)).resolves.toBe(true);
    await expect(service.verify(password, secondHash)).resolves.toBe(true);
  });

  it('rejects wrong passwords and malformed hashes', async () => {
    const hash = await service.hash('correct-password');

    await expect(service.verify('wrong-password', hash)).resolves.toBe(false);
    await expect(service.verify('correct-password', null)).resolves.toBe(false);
    await expect(service.verify('correct-password', 'not-a-valid-hash')).resolves.toBe(false);
  });
});
