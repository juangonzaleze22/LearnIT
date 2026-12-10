import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { PrismaService } from '../../prisma/prisma.service';
import type { HealthResponseDto } from './health.dto';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async check(): Promise<HealthResponseDto> {
    const startedAt = Date.now();
    let databaseStatus: 'up' | 'down' = 'down';
    let latencyMs: number | null = null;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      databaseStatus = 'up';
      latencyMs = Date.now() - startedAt;
    } catch (error) {
      this.logger.warn(
        `Database health check failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }

    return {
      status: databaseStatus === 'up' ? 'ok' : 'degraded',
      service: 'learnit-api',
      version: this.config.get<string>('APP_VERSION', '0.1.0'),
      environment: this.config.get<string>('NODE_ENV', 'development'),
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: databaseStatus,
          latencyMs,
        },
      },
    };
  }
}
