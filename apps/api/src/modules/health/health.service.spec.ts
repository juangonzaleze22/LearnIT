import type { ConfigService } from '@nestjs/config';

import type { PrismaService } from '../../prisma/prisma.service';
import { HealthService } from './health.service';

describe('HealthService', () => {
  const config = {
    get: jest.fn((key: string, defaultValue?: string) => {
      const values: Record<string, string> = {
        APP_VERSION: '0.1.0',
        NODE_ENV: 'test',
      };

      return values[key] ?? defaultValue;
    }),
  } as unknown as ConfigService;

  it('returns ok when PostgreSQL responds', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    } as unknown as PrismaService;
    const service = new HealthService(prisma, config);

    const result = await service.check();

    expect(result.status).toBe('ok');
    expect(result.checks.database.status).toBe('up');
    expect(result.checks.database.latencyMs).toEqual(expect.any(Number));
    expect(result.environment).toBe('test');
  });

  it('returns degraded when PostgreSQL is unavailable', async () => {
    const prisma = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused')),
    } as unknown as PrismaService;
    const service = new HealthService(prisma, config);

    const result = await service.check();

    expect(result.status).toBe('degraded');
    expect(result.checks.database).toEqual({
      status: 'down',
      latencyMs: null,
    });
  });
});
