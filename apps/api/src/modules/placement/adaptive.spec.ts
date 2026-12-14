import {
  chooseClosestItem,
  chooseRandomClosestItem,
  estimateCefr,
  expectedScore,
  updateAbility,
} from './adaptive';

describe('adaptive placement', () => {
  it('raises ability for correct answers and lowers it for incorrect ones', () => {
    const increased = updateAbility(2, 2, true);
    const decreased = updateAbility(2, 2, false);

    expect(increased).toBeGreaterThan(2);
    expect(decreased).toBeLessThan(2);
  });

  it('estimates the expected CEFR bands', () => {
    expect(estimateCefr(1.1)).toBe('A1');
    expect(estimateCefr(2.1)).toBe('A2');
    expect(estimateCefr(3.1)).toBe('B1');
    expect(estimateCefr(4.1)).toBe('B2');
    expect(estimateCefr(4.5)).toBe('C1');
  });

  it('caps ability at the most advanced band', () => {
    expect(updateAbility(5.1, 5, true)).toBeLessThanOrEqual(5.2);
  });

  it('selects the unanswered item closest to the current ability', () => {
    const item = chooseClosestItem(
      [
        { id: 'easy', difficulty: 1 },
        { id: 'target', difficulty: 2.2 },
        { id: 'hard', difficulty: 4 },
      ],
      2,
    );

    expect(item?.id).toBe('target');
  });

  it('produces a higher expected score on easier items', () => {
    expect(expectedScore(1, 2)).toBeGreaterThan(expectedScore(4, 2));
  });

  it('randomizes between items with a similar difficulty', () => {
    const items = [
      { id: 'first', difficulty: 2 },
      { id: 'second', difficulty: 2.2 },
      { id: 'far', difficulty: 4 },
    ];

    expect(chooseRandomClosestItem(items, 2.1, () => 0)?.id).toBe('first');
    expect(chooseRandomClosestItem(items, 2.1, () => 0.99)?.id).toBe('second');
    expect(items.map((item) => item.id)).toContain(
      chooseRandomClosestItem(items, 2.1, () => 0.5)?.id,
    );
  });

  it('returns null when there are no candidate items', () => {
    expect(chooseRandomClosestItem([], 2)).toBeNull();
  });
});
