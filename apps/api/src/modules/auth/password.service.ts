import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';

const ALGORITHM = 'scrypt';
const COST = 32_768;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;

@Injectable()
export class PasswordService {
  private dummyHashPromise: Promise<string> | null = null;

  async hash(password: string): Promise<string> {
    const salt = randomBytes(SALT_LENGTH);
    const derivedKey = await this.derive(password, salt, COST, BLOCK_SIZE, PARALLELIZATION);

    return [
      ALGORITHM,
      COST,
      BLOCK_SIZE,
      PARALLELIZATION,
      salt.toString('base64url'),
      derivedKey.toString('base64url'),
    ].join('$');
  }

  async verify(password: string, encodedHash: string | null): Promise<boolean> {
    if (!encodedHash) {
      const dummyHash = await this.getDummyHash();
      await this.verifyAgainstHash(password, dummyHash);
      return false;
    }

    return this.verifyAgainstHash(password, encodedHash);
  }

  private getDummyHash(): Promise<string> {
    this.dummyHashPromise ??= this.hash(randomBytes(16).toString('hex'));
    return this.dummyHashPromise;
  }

  private async verifyAgainstHash(password: string, encodedHash: string): Promise<boolean> {
    const parts = encodedHash.split('$');

    if (parts.length !== 6 || parts[0] !== ALGORITHM) {
      return false;
    }

    const cost = Number(parts[1]);
    const blockSize = Number(parts[2]);
    const parallelization = Number(parts[3]);

    if (
      !Number.isInteger(cost) ||
      !Number.isInteger(blockSize) ||
      !Number.isInteger(parallelization)
    ) {
      return false;
    }

    try {
      const salt = Buffer.from(parts[4], 'base64url');
      const expected = Buffer.from(parts[5], 'base64url');
      const actual = await this.derive(password, salt, cost, blockSize, parallelization);

      return expected.length === actual.length && timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }

  private derive(
    password: string,
    salt: Buffer,
    cost: number,
    blockSize: number,
    parallelization: number,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      scrypt(
        password,
        salt,
        KEY_LENGTH,
        {
          N: cost,
          r: blockSize,
          p: parallelization,
          maxmem: 128 * cost * blockSize * 2,
        },
        (error, derivedKey) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(derivedKey);
        },
      );
    });
  }
}
