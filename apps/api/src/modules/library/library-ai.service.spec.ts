import { ActivityFormat, ActivityType, CefrLevel } from '@prisma/client';

import { LibraryAiService } from './library-ai.service';

function buildAiService() {
  const reviewUpsert = jest.fn();
  const quizDelete = jest.fn();
  const quizCreate = jest.fn();
  const prisma = {
    libraryTopic: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'topic-1',
        slug: 'a1-verb-to-be',
        title: 'Verbo to be',
        summary: 'Resumen del tema',
        cefrLevel: CefrLevel.A1,
        category: 'grammar',
        content: {
          intro: 'Intro',
          blocks: [
            {
              kind: 'examples',
              items: [{ en: 'I am Ana.', es: 'Soy Ana.', ipa: '/aɪ æm ˈænə/' }],
            },
          ],
        },
        questions: [
          {
            id: 'q1',
            code: 'q1',
            type: ActivityType.GRAMMAR,
            format: ActivityFormat.MULTIPLE_CHOICE,
            content: {
              prompt: 'Elige.',
              question: 'I ___ Ana.',
              options: [
                { id: 'a', text: 'am' },
                { id: 'b', text: 'is' },
              ],
            },
            correctAnswer: { optionId: 'a' },
            explanation: 'Con I usamos am.',
          },
        ],
      }),
    },
    libraryAiQuiz: {
      create: quizCreate,
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      delete: quizDelete,
      findFirst: jest.fn(),
    },
    $transaction: jest.fn(async (callback: (client: unknown) => Promise<unknown>) =>
      callback({
        reviewCard: { upsert: reviewUpsert },
        libraryAiQuiz: { delete: quizDelete },
      }),
    ),
  };
  const streak = { recordActivity: jest.fn().mockResolvedValue(undefined) };
  const gemini = {
    explainLibraryTopic: jest.fn(),
    generateLibraryQuiz: jest.fn(),
  };
  const config = { get: jest.fn().mockReturnValue('mock') };
  const usage = { consume: jest.fn() };
  const service = new LibraryAiService(
    prisma as never,
    streak as never,
    gemini as never,
    config as never,
    usage as never,
  );

  return { service, prisma, reviewUpsert, quizCreate, quizDelete, gemini };
}

describe('LibraryAiService en modo mock', () => {
  it('responde una duda con ejemplos del tema', async () => {
    const { service, gemini } = buildAiService();

    const answer = await service.askTutor('user-1', 'a1-verb-to-be', '¿Cuándo uso am?');

    expect(answer.answerEs).toContain('Verbo to be');
    expect(answer.examples).toEqual([
      { en: 'I am Ana.', es: 'Soy Ana.', ipa: '/aɪ æm ˈænə/' },
    ]);
    expect(gemini.explainLibraryTopic).not.toHaveBeenCalled();
  });

  it('genera una práctica sin filtrar las respuestas correctas', async () => {
    const { service, quizCreate } = buildAiService();
    quizCreate.mockResolvedValue({ id: 'quiz-1' });

    const quiz = await service.generateQuiz('user-1', 'a1-verb-to-be');

    expect(quiz.quizId).toBe('quiz-1');
    expect(quiz.questions).toHaveLength(1);
    expect(quiz.questions[0].content).toMatchObject({
      prompt: 'Elige.',
      question: 'I ___ Ana.',
    });
    expect(quiz.questions[0]).not.toHaveProperty('correctAnswer');
    expect(quiz.questions[0]).not.toHaveProperty('explanation');
    expect(quizCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', topicId: 'topic-1' }),
      }),
    );
  });

  it('corrige y guarda en Repaso los errores de la práctica extra', async () => {
    const { service, prisma, reviewUpsert, quizDelete } = buildAiService();
    const question = {
      id: 'ai-q1',
      code: 'library-ai-1',
      type: ActivityType.GRAMMAR,
      format: 'MULTIPLE_CHOICE',
      position: 1,
      content: {
        prompt: 'Elige.',
        question: 'I ___ Ana.',
        options: [
          { id: 'a', text: 'am' },
          { id: 'b', text: 'is' },
        ],
      },
      correctAnswer: { optionId: 'a' },
      explanation: 'Con I usamos am.',
    };
    prisma.libraryAiQuiz.findFirst.mockResolvedValue({
      id: 'quiz-1',
      userId: 'user-1',
      expiresAt: new Date(Date.now() + 60_000),
      questions: [question],
      topic: { id: 'topic-1', slug: 'a1-verb-to-be', title: 'Verbo to be' },
    });

    const result = await service.completeQuiz('user-1', 'quiz-1', {
      answers: [{ questionId: 'ai-q1', optionId: 'b' }],
      firstAnswers: [{ questionId: 'ai-q1', optionId: 'b' }],
    });

    expect(result.score).toBe(0);
    expect(result.passed).toBe(false);
    expect(reviewUpsert).toHaveBeenCalledTimes(1);
    expect(reviewUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_errorKey: { userId: 'user-1', errorKey: 'library-ai:quiz-1:ai-q1' },
        },
      }),
    );
    expect(quizDelete).toHaveBeenCalledWith({ where: { id: 'quiz-1' } });
    expect(prisma.libraryAiQuiz.findFirst).toHaveBeenCalled();
  });
});
