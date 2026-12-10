import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';

export interface RefreshTokenValue {
  value: string;
  hash: string;
}

@Injectable()
export class RefreshTokenService {
  create(): RefreshTokenValue {
    const value = randomBytes(48).toString('base64url');

    return {
      value,
      hash: this.hash(value),
    };
  }

  hash(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('base64url');
  }
}
