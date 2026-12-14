import type { ReviewCard } from '@prisma/client';

import { ReviewsService } from './reviews.service';

function card(id: string, audioText?: string): ReviewCard {
  return {
    id,
    userId: 'user-1',
    sourceActivityId: null,
    sourceLibraryQuestionId: null,
    skillKey: 'LISTENING',
    errorKey: `${id}-error`,
    content: {
      prompt: 'Escucha y elige la frase.',
      question: '¿Qué frase escuchaste?',
      options: [
        { id: 'a', text: 'Good morning.' },
        { id: 'b', text: 'Good night.' },
      ],
      ...(audioText ? { audioText } : {}),
      correctOptionId: 'a',
      explanation: 'Good morning se usa por la mañana.',
    },
    dueAt: new Date('2026-12-14T12:00:00.000Z'),
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    lapses: 1,
    lastReviewedAt: null,
    createdAt: new Date('2026-12-14T11:00:00.000Z'),
    updatedAt: new Date('2026-12-14T11:00:00.000Z'),
  };
}

describe('ReviewsService.getDue', () => {
  it('incluye el texto de audio cuando la tarjeta es de listening', async () => {
    const prisma = {
      reviewCard: {
        findMany: jest.fn().mockResolvedValue([
          card('card-1', 'Good morning.'),
          card('card-2'),
        ]),
      },
    };
    const service = new ReviewsService(prisma as never, {} as never);

    const result = await service.getDue('user-1');

    expect(result.cards[0].audioText).toBe('Good morning.');
    expect(result.cards[1].audioText).toBeNull();
  });
});
