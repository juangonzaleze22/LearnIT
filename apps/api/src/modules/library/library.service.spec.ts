import { ActivityFormat, ActivityType, CefrLevel } from '@prisma/client';

import { LibraryService } from './library.service';

function buildTopic() {
  return {
    id: 'topic-1',
    slug: 'a1-verb-to-be',
    title: 'Verbo to be',
    summary: 'Resumen',
    description: 'Descripción',
    cefrLevel: CefrLevel.A1,
    category: 'grammar',
    icon: null,
    position: 1,
    estimatedMinutes: 8,
    content: { intro: 'Intro', blocks: [] },
    createdAt: new Date(),
    updatedAt: new Date(),
    questions: [
      {
        id: 'q-choice',
        topicId: 'topic-1',
        code: 'q1',
        type: ActivityType.GRAMMAR,
        format: ActivityFormat.MULTIPLE_CHOICE,
        position: 1,
        content: {
          prompt: 'Elige la forma correcta.',
          question: 'I ___ from Mexico.',
          options: [
            { id: 'a', text: 'am' },
            { id: 'b', text: 'is' },
          ],
        },
        correctAnswer: { optionId: 'a' },
        explanation: 'Con I usamos am.',
        createdAt: new Date(),
      },
      {
        id: 'q-word',
        topicId: 'topic-1',
        code: 'q2',
        type: ActivityType.GRAMMAR,
        format: ActivityFormat.WORD_BANK,
        position: 2,
        content: {
          prompt: 'Ordena la frase.',
          question: 'Yo soy Ana.',
          words: [
            { id: 'w1', text: 'I' },
            { id: 'w2', text: 'am' },
            { id: 'w3', text: 'Ana' },
          ],
        },
        correctAnswer: { order: ['w1', 'w2', 'w3'] },
        explanation: 'La frase es I am Ana.',
        createdAt: new Date(),
      },
    ],
  };
}

function buildService(existingProgress: unknown = null) {
  const reviewUpsert = jest.fn();
  const progressUpsert = jest.fn();
  const prisma = {
    libraryTopic: {
      findUnique: jest.fn().mockResolvedValue(buildTopic()),
      findMany: jest.fn().mockResolvedValue([]),
    },
    libraryProgress: {
      findUnique: jest.fn().mockResolvedValue(existingProgress),
    },
    $transaction: jest.fn(async (callback: (client: unknown) => Promise<unknown>) =>
      callback({
        libraryProgress: { upsert: progressUpsert },
        reviewCard: { upsert: reviewUpsert },
      }),
    ),
  };
  const streak = { recordActivity: jest.fn().mockResolvedValue(undefined) };

  return {
    service: new LibraryService(prisma as never, streak as never),
    reviewUpsert,
    progressUpsert,
    streak,
  };
}

describe('LibraryService UX de biblioteca', () => {
  it('marca el tema como en curso al abrirlo y devuelve si es favorito', async () => {
    const progressUpsert = jest.fn().mockResolvedValue({
      status: 'IN_PROGRESS',
      bestScore: null,
      lastScore: null,
      attempts: 0,
    });
    const prisma = {
      libraryTopic: { findUnique: jest.fn().mockResolvedValue(buildTopic()) },
      libraryProgress: { upsert: progressUpsert },
      libraryFavorite: { findUnique: jest.fn().mockResolvedValue({ id: 'fav-1' }) },
    };
    const service = new LibraryService(prisma as never, {} as never);

    const result = await service.getTopic('user-1', 'a1-verb-to-be');

    expect(result.favorite).toBe(true);
    expect(result.progress.status).toBe('IN_PROGRESS');
    expect(progressUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId_topicId: { userId: 'user-1', topicId: 'topic-1' } },
        update: {},
        create: expect.objectContaining({ status: 'IN_PROGRESS' }),
      }),
    );
  });

  it('agrega y quita un tema de favoritos', async () => {
    const create = jest.fn().mockResolvedValue({ id: 'fav-1' });
    const remove = jest.fn().mockResolvedValue({ id: 'fav-1' });
    const prisma = {
      libraryTopic: { findUnique: jest.fn().mockResolvedValue({ id: 'topic-1' }) },
      libraryFavorite: {
        findUnique: jest.fn().mockResolvedValue(null),
        create,
        delete: remove,
      },
    };
    const service = new LibraryService(prisma as never, {} as never);

    await expect(service.toggleFavorite('user-1', 'a1-verb-to-be')).resolves.toEqual({
      topicId: 'topic-1',
      favorite: true,
    });
    expect(create).toHaveBeenCalledWith({
      data: { userId: 'user-1', topicId: 'topic-1' },
    });

    prisma.libraryFavorite.findUnique.mockResolvedValue({ id: 'fav-1' });
    await expect(service.toggleFavorite('user-1', 'a1-verb-to-be')).resolves.toEqual({
      topicId: 'topic-1',
      favorite: false,
    });
    expect(remove).toHaveBeenCalledWith({ where: { id: 'fav-1' } });
  });

  it('incluye los favoritos en el catálogo', async () => {
    const topic = buildTopic();
    const prisma = {
      libraryTopic: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: topic.id,
            slug: topic.slug,
            title: topic.title,
            summary: topic.summary,
            cefrLevel: topic.cefrLevel,
            category: topic.category,
            icon: topic.icon,
            estimatedMinutes: topic.estimatedMinutes,
            _count: { questions: 2 },
          },
        ]),
      },
      libraryProgress: { findMany: jest.fn().mockResolvedValue([]) },
      libraryFavorite: {
        findMany: jest.fn().mockResolvedValue([{ topicId: topic.id }]),
      },
    };
    const service = new LibraryService(prisma as never, {} as never);

    const result = await service.listTopics('user-1');

    expect(result.summary.favoriteTopics).toBe(1);
    expect(result.topics[0].favorite).toBe(true);
  });
});

describe('LibraryService.completeTopic', () => {
  it('calcula el puntaje y guarda en Repaso la pregunta fallada', async () => {
    const { service, reviewUpsert, progressUpsert, streak } = buildService();

    const result = await service.completeTopic('user-1', 'a1-verb-to-be', {
      answers: [
        { questionId: 'q-choice', optionId: 'a' },
        { questionId: 'q-word', words: ['w2', 'w1'] },
      ],
      firstAnswers: [
        { questionId: 'q-choice', optionId: 'a' },
        { questionId: 'q-word', words: ['w2', 'w1'] },
      ],
    });

    expect(result.score).toBe(50);
    expect(result.passed).toBe(false);
    expect(result.correctCount).toBe(1);
    expect(result.totalCount).toBe(2);
    expect(streak.recordActivity).toHaveBeenCalledWith('user-1');
    expect(progressUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          attempts: 1,
          lastScore: 50,
          bestScore: 50,
        }),
      }),
    );
    expect(reviewUpsert).toHaveBeenCalledTimes(1);
    expect(reviewUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_errorKey: { userId: 'user-1', errorKey: 'library:q-word' },
        },
      }),
    );

    const createdContent = reviewUpsert.mock.calls[0][0].create.content as {
      prompt: string;
      options: Array<{ text: string }>;
      correctOptionId: string;
    };
    expect(createdContent.prompt).toBe('Elige la frase correcta.');
    expect(createdContent.options[0].text).toBe('I am Ana');
    expect(createdContent.correctOptionId).toBe('a');
  });

  it('guarda una tarjeta de opción múltiple cuando falla la elección', async () => {
    const { service, reviewUpsert } = buildService();

    await service.completeTopic('user-1', 'a1-verb-to-be', {
      answers: [
        { questionId: 'q-choice', optionId: 'b' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
      firstAnswers: [
        { questionId: 'q-choice', optionId: 'b' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
    });

    expect(reviewUpsert).toHaveBeenCalledTimes(1);
    const content = reviewUpsert.mock.calls[0][0].create.content as {
      correctOptionId: string;
      explanation: string;
    };
    expect(content.correctOptionId).toBe('a');
    expect(content.explanation).toBe('Con I usamos am.');
  });

  it('marca el tema como completado con 100%', async () => {
    const { service, reviewUpsert, progressUpsert } = buildService();

    const result = await service.completeTopic('user-1', 'a1-verb-to-be', {
      answers: [
        { questionId: 'q-choice', optionId: 'a' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
      firstAnswers: [
        { questionId: 'q-choice', optionId: 'a' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
    });

    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(reviewUpsert).not.toHaveBeenCalled();
    expect(progressUpsert.mock.calls[0][0].update.status).toBe('COMPLETED');
    expect(progressUpsert.mock.calls[0][0].update.bestScore).toBe(100);
  });

  it('conserva el mejor puntaje cuando se repite el tema', async () => {
    const { service, progressUpsert } = buildService({
      attempts: 1,
      bestScore: 90,
      status: 'COMPLETED',
      startedAt: new Date('2026-12-01'),
      completedAt: new Date('2026-12-01'),
    });

    const result = await service.completeTopic('user-1', 'a1-verb-to-be', {
      answers: [
        { questionId: 'q-choice', optionId: 'b' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
      firstAnswers: [
        { questionId: 'q-choice', optionId: 'b' },
        { questionId: 'q-word', words: ['w1', 'w2', 'w3'] },
      ],
    });

    expect(result.bestScore).toBe(90);
    expect(progressUpsert.mock.calls[0][0].update.attempts).toBe(2);
    expect(progressUpsert.mock.calls[0][0].update.status).toBe('COMPLETED');
  });

  it('rechaza respuestas de preguntas que no pertenecen al tema', async () => {
    const { service } = buildService();

    await expect(
      service.completeTopic('user-1', 'a1-verb-to-be', {
        answers: [{ questionId: 'otra-pregunta', optionId: 'a' }],
        firstAnswers: [{ questionId: 'otra-pregunta', optionId: 'a' }],
      }),
    ).rejects.toThrow('no pertenece');
  });
});
