import {
  FORMAT_CONFIG,
  isCorrectAnswer,
  leaguePointsFor,
  normalizeAnswer,
  placementPoints,
  scoreRound,
  targetDifficulty,
  weekStart,
} from './arena.engine';

describe('arena engine', () => {
  describe('normalizeAnswer', () => {
    it('accepts a valid option id', () => {
      expect(normalizeAnswer('TEXT_MCQ', { optionId: 'b' })).toEqual({ optionId: 'b' });
    });

    it('rejects an option id that is not a short string', () => {
      expect(normalizeAnswer('TEXT_MCQ', { optionId: 3 })).toBeNull();
      expect(normalizeAnswer('TEXT_MCQ', { optionId: 'a'.repeat(12) })).toBeNull();
      expect(normalizeAnswer('TEXT_MCQ', null)).toBeNull();
    });

    it('accepts a boolean for true/false rounds', () => {
      expect(normalizeAnswer('TRUE_FALSE', { value: false })).toEqual({ value: false });
      expect(normalizeAnswer('TRUE_FALSE', { value: 'false' })).toBeNull();
    });

    it('sanitizes word order answers', () => {
      expect(normalizeAnswer('WORD_ORDER', { order: ['w1', 'w2'] })).toEqual({
        order: ['w1', 'w2'],
      });
      expect(normalizeAnswer('WORD_ORDER', { order: ['w1', 5] })).toBeNull();
      expect(normalizeAnswer('WORD_ORDER', { order: 'w1' })).toBeNull();
    });
  });

  describe('isCorrectAnswer', () => {
    it('compares option ids', () => {
      expect(
        isCorrectAnswer('TEXT_MCQ', { optionId: 'a' }, { optionId: 'a' }),
      ).toBe(true);
      expect(
        isCorrectAnswer('TEXT_MCQ', { optionId: 'b' }, { optionId: 'a' }),
      ).toBe(false);
    });

    it('compares booleans', () => {
      expect(
        isCorrectAnswer('TRUE_FALSE', { value: true }, { value: true }),
      ).toBe(true);
      expect(
        isCorrectAnswer('TRUE_FALSE', { value: true }, { value: false }),
      ).toBe(false);
    });

    it('requires the exact word order', () => {
      expect(
        isCorrectAnswer(
          'WORD_ORDER',
          { order: ['w1', 'w2'] },
          { order: ['w1', 'w2'] },
        ),
      ).toBe(true);
      expect(
        isCorrectAnswer(
          'WORD_ORDER',
          { order: ['w2', 'w1'] },
          { order: ['w1', 'w2'] },
        ),
      ).toBe(false);
      expect(
        isCorrectAnswer('WORD_ORDER', { order: ['w1'] }, { order: ['w1', 'w2'] }),
      ).toBe(false);
    });
  });

  describe('scoreRound', () => {
    it('awards base points plus a capped speed bonus', () => {
      expect(
        scoreRound({
          format: 'TEXT_MCQ',
          correct: true,
          remainingMs: 15_000,
          durationMs: 15_000,
          streakBefore: 0,
        }),
      ).toEqual({ points: 150, speedBonus: 50, streakBonus: 0, streakAfter: 1 });

      expect(
        scoreRound({
          format: 'TEXT_MCQ',
          correct: true,
          remainingMs: 0,
          durationMs: 15_000,
          streakBefore: 0,
        }),
      ).toEqual({ points: 100, speedBonus: 0, streakBonus: 0, streakAfter: 1 });
    });

    it('adds a streak bonus capped at 60', () => {
      expect(
        scoreRound({
          format: 'TRUE_FALSE',
          correct: true,
          remainingMs: 5_000,
          durationMs: 10_000,
          streakBefore: 2,
        }),
      ).toEqual({ points: 115, speedBonus: 15, streakBonus: 40, streakAfter: 3 });

      expect(
        scoreRound({
          format: 'TRUE_FALSE',
          correct: true,
          remainingMs: 5_000,
          durationMs: 10_000,
          streakBefore: 9,
        }).streakBonus,
      ).toBe(60);
    });

    it('resets the streak on a wrong answer', () => {
      expect(
        scoreRound({
          format: 'AUDIO_MCQ',
          correct: false,
          remainingMs: 8_000,
          durationMs: 18_000,
          streakBefore: 4,
        }),
      ).toEqual({ points: 0, speedBonus: 0, streakBonus: 0, streakAfter: 0 });
    });
  });

  describe('league scoring', () => {
    it('uses placement plus correct answers', () => {
      expect(leaguePointsFor(1, 4)).toBe(58);
      expect(leaguePointsFor(3, 0)).toBe(25);
      expect(leaguePointsFor(8, 2)).toBe(14);
    });

    it('falls back to the last placement bucket', () => {
      expect(placementPoints(1)).toBe(50);
      expect(placementPoints(9)).toBe(10);
    });
  });

  it('ramps difficulty across the match', () => {
    expect(targetDifficulty(0, 10)).toBe(1);
    expect(targetDifficulty(9, 10)).toBe(5);
    expect(targetDifficulty(0, 1)).toBe(2);
  });

  it('keeps every format with a usable duration and score', () => {
    for (const config of Object.values(FORMAT_CONFIG)) {
      expect(config.durationMs).toBeGreaterThanOrEqual(10_000);
      expect(config.basePoints).toBeGreaterThan(0);
    }
  });

  it('finds the start of the current week in UTC', () => {
    const start = weekStart(new Date('2026-12-13T18:00:00.000Z'));

    expect(start.toISOString()).toBe('2026-12-07T00:00:00.000Z');
  });
});
