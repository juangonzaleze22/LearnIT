import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';

export interface StreakSummary {
  current: number;
  week: boolean[];
}

@Injectable()
export class StreakService {
  constructor(private readonly prisma: PrismaService) {}

  async recordActivity(userId: string, at = new Date()) {
    const date = this.startOfDay(at);

    await this.prisma.studyDay.upsert({
      where: { userId_date: { userId, date } },
      update: {},
      create: { userId, date },
    });
  }

  async getSummary(userId: string, at = new Date()): Promise<StreakSummary> {
    const today = this.startOfDay(at);
    const weekStart = this.addDays(today, -this.weekdayIndex(today));
    const [days, current] = await Promise.all([
      this.prisma.studyDay.findMany({
        where: {
          userId,
          date: { gte: weekStart, lt: this.addDays(weekStart, 7) },
        },
        select: { date: true },
      }),
      this.computeCurrent(userId, today),
    ]);
    const active = new Set(days.map((day) => this.toKey(day.date)));

    return {
      current,
      week: Array.from({ length: 7 }, (_, index) =>
        active.has(this.toKey(this.addDays(weekStart, index))),
      ),
    };
  }

  private async computeCurrent(userId: string, today: Date) {
    const days = await this.prisma.studyDay.findMany({
      where: { userId, date: { lte: today } },
      orderBy: { date: 'desc' },
      select: { date: true },
      take: 400,
    });

    if (days.length === 0) {
      return 0;
    }

    let expected = today;

    if (this.toKey(days[0].date) !== this.toKey(today)) {
      const yesterday = this.addDays(today, -1);

      if (this.toKey(days[0].date) !== this.toKey(yesterday)) {
        return 0;
      }

      expected = yesterday;
    }

    let streak = 0;

    for (const day of days) {
      if (this.toKey(day.date) === this.toKey(expected)) {
        streak += 1;
        expected = this.addDays(expected, -1);
      } else if (day.date.getTime() < expected.getTime()) {
        break;
      }
    }

    return streak;
  }

  private startOfDay(date: Date) {
    return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  }

  private addDays(date: Date, amount: number) {
    const next = new Date(date);
    next.setUTCDate(next.getUTCDate() + amount);

    return next;
  }

  private weekdayIndex(date: Date) {
    return (date.getUTCDay() + 6) % 7;
  }

  private toKey(date: Date) {
    return date.toISOString().slice(0, 10);
  }
}
