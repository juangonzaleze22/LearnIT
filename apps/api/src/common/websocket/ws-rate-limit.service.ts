import { Injectable } from '@nestjs/common';

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_KEYS = 20_000;
const MAX_TRACKED_CONNECTIONS = 5_000;

@Injectable()
export class WsRateLimitService {
  private readonly windows = new Map<string, WindowEntry>();
  private readonly connections = new Map<string, Set<string>>();

  consume(key: string, limit: number, windowMs: number): RateLimitDecision {
    const now = Date.now();
    const current = this.windows.get(key);

    if (!current || current.resetAt <= now) {
      this.pruneWindows(now);
      this.windows.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (current.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }

  registerConnection(userId: string, socketId: string, maxConnections: number): boolean {
    const existing = this.connections.get(userId) ?? new Set<string>();

    if (existing.has(socketId)) {
      return true;
    }

    if (existing.size >= maxConnections) {
      return false;
    }

    if (!this.connections.has(userId) && this.connections.size >= MAX_TRACKED_CONNECTIONS) {
      this.pruneConnections();
    }

    existing.add(socketId);
    this.connections.set(userId, existing);
    return true;
  }

  unregisterConnection(userId: string, socketId: string): void {
    const existing = this.connections.get(userId);

    if (!existing) {
      return;
    }

    existing.delete(socketId);

    if (existing.size === 0) {
      this.connections.delete(userId);
    }
  }

  connectionCount(userId: string): number {
    return this.connections.get(userId)?.size ?? 0;
  }

  private pruneWindows(now: number): void {
    if (this.windows.size < MAX_TRACKED_KEYS) {
      return;
    }

    for (const [key, entry] of this.windows) {
      if (entry.resetAt <= now) {
        this.windows.delete(key);
      }
    }
  }

  private pruneConnections(): void {
    for (const [userId, sockets] of this.connections) {
      if (sockets.size === 0) {
        this.connections.delete(userId);
      }
    }
  }
}
