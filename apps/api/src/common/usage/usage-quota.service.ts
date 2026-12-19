import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RetryAfterException } from '../security/retry-after.exception';

export interface UsageCost {
  aiCalls?: number;
  ttsChars?: number;
  transcribeSeconds?: number;
}

interface DailyUsage {
  aiCalls: number;
  ttsChars: number;
  transcribeSeconds: number;
}

interface QuotaLimits {
  aiCalls: number;
  ttsChars: number;
  transcribeSeconds: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function readLimit(config: ConfigService, key: string, fallback: number): number {
  const raw = Number(config.get<string | number>(key, fallback));

  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : fallback;
}

export function secondsUntilUtcMidnight(now: number = Date.now()): number {
  const elapsedToday = ((now % DAY_MS) + DAY_MS) % DAY_MS;

  return Math.max(1, Math.ceil((DAY_MS - elapsedToday) / 1000));
}

export function utcDayKey(now: number = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

@Injectable()
export class UsageQuotaService {
  private readonly limits: QuotaLimits;
  private currentDay = '';
  private readonly usage = new Map<string, DailyUsage>();

  constructor(config: ConfigService) {
    this.limits = {
      aiCalls: readLimit(config, 'AI_DAILY_CALL_LIMIT', 150),
      ttsChars: readLimit(config, 'TTS_DAILY_CHAR_LIMIT', 30_000),
      transcribeSeconds: readLimit(config, 'TRANSCRIBE_DAILY_SECONDS', 1_800),
    };
  }

  consume(userId: string | undefined, cost: UsageCost): void {
    if (!userId) {
      return;
    }

    const aiCalls = Math.max(0, Math.ceil(cost.aiCalls ?? 0));
    const ttsChars = Math.max(0, Math.ceil(cost.ttsChars ?? 0));
    const transcribeSeconds = Math.max(0, Math.ceil(cost.transcribeSeconds ?? 0));

    if (aiCalls === 0 && ttsChars === 0 && transcribeSeconds === 0) {
      return;
    }

    this.rollover();

    const current = this.usage.get(userId) ?? {
      aiCalls: 0,
      ttsChars: 0,
      transcribeSeconds: 0,
    };
    const next: DailyUsage = {
      aiCalls: current.aiCalls + aiCalls,
      ttsChars: current.ttsChars + ttsChars,
      transcribeSeconds: current.transcribeSeconds + transcribeSeconds,
    };

    if (next.aiCalls > this.limits.aiCalls) {
      throw new RetryAfterException(
        'Alcanzaste tu límite diario de uso del tutor. Vuelve mañana.',
        secondsUntilUtcMidnight(),
      );
    }

    if (next.ttsChars > this.limits.ttsChars) {
      throw new RetryAfterException(
        'Alcanzaste tu límite diario de voz. Vuelve mañana.',
        secondsUntilUtcMidnight(),
      );
    }

    if (next.transcribeSeconds > this.limits.transcribeSeconds) {
      throw new RetryAfterException(
        'Alcanzaste tu límite diario de transcripción. Vuelve mañana.',
        secondsUntilUtcMidnight(),
      );
    }

    this.usage.set(userId, next);
  }

  snapshot(userId: string): DailyUsage {
    this.rollover();

    return (
      this.usage.get(userId) ?? {
        aiCalls: 0,
        ttsChars: 0,
        transcribeSeconds: 0,
      }
    );
  }

  private rollover(): void {
    const day = utcDayKey();

    if (day !== this.currentDay) {
      this.currentDay = day;
      this.usage.clear();
    }
  }
}
