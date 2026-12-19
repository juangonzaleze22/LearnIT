import { randomUUID } from 'node:crypto';

import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ActivityFormat, ActivityType } from '@prisma/client';
import type { Prisma } from '@prisma/client';

import { UsageQuotaService } from '../../common/usage/usage-quota.service';
import {
  buildChoiceReviewContent,
  gradeExercise,
  indexAnswers,
} from '../../common/exercise-grading';
import { PrismaService } from '../../prisma/prisma.service';
import {
  readActivityContent,
  readCorrectOptionId,
  readExerciseContent,
} from '../curriculum/lesson-content';
import { StreakService } from '../progress/streak.service';
import { GeminiService } from '../voice/gemini.service';
import type {
  CheckLibraryAnswerDto,
  CompleteLibraryDto,
} from './dto/library.dto';
import { readLibraryContent, summarizeLibraryContent } from './library-content';
import type {
  AiQuizQuestion,
  LibraryTopicAiContext,
} from './library.types';

const PASSING_SCORE = 80;
const AI_QUIZ_TTL_MS = 60 * 60 * 1000;
const AI_QUIZ_QUESTION_COUNT = 5;

@Injectable()
export class LibraryAiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly streak: StreakService,
    private readonly gemini: GeminiService,
    private readonly config: ConfigService,
    private readonly usage: UsageQuotaService,
  ) {}

  async askTutor(userId: string, slug: string, question: string) {
    const topic = await this.getTopicOrThrow(slug);
    const content = readLibraryContent(topic.content);
    const examples = content.blocks
      .flatMap((block) => (block.kind === 'examples' ? block.items : []))
      .slice(0, 3)
      .map((item) => ({ en: item.en, es: item.es, ipa: item.ipa }));

    if (this.isMockMode()) {
      return {
        answerEs: `En el tema “${topic.title}”: ${topic.summary} Revisa los ejemplos y vuelve a preguntar si algo no queda claro.`,
        examples,
      };
    }

    this.usage.consume(userId, { aiCalls: 1 });

    const response = await this.gemini.explainLibraryTopic({
      ...this.topicContext(topic, content),
      question: question.trim(),
    });

    return {
      answerEs: response.answerEs,
      examples: response.examples.slice(0, 3),
    };
  }

  async generateQuiz(userId: string, slug: string) {
    const topic = await this.getTopicOrThrow(slug);
    const content = readLibraryContent(topic.content);
    const now = new Date();

    await this.prisma.libraryAiQuiz.deleteMany({
      where: { userId, expiresAt: { lt: now } },
    });

    if (!this.isMockMode()) {
      this.usage.consume(userId, { aiCalls: 1 });
    }

    const questions = this.isMockMode()
      ? this.mockQuizQuestions(topic.questions, topic.category)
      : await this.generateGeminiQuestions(topic, content);

    const quiz = await this.prisma.libraryAiQuiz.create({
      data: {
        userId,
        topicId: topic.id,
        questions: questions as unknown as Prisma.InputJsonValue,
        expiresAt: new Date(now.getTime() + AI_QUIZ_TTL_MS),
      },
    });

    return {
      quizId: quiz.id,
      topicSlug: topic.slug,
      questions: questions.map((question) => this.publicQuestion(question)),
    };
  }

  async checkQuizAnswer(userId: string, quizId: string, dto: CheckLibraryAnswerDto) {
    const quiz = await this.prisma.libraryAiQuiz.findFirst({
      where: { id: quizId, userId },
    });
    const questions = this.quizQuestions(quiz);

    if (!quiz || quiz.expiresAt.getTime() < Date.now()) {
      if (quiz) {
        await this.prisma.libraryAiQuiz.deleteMany({ where: { id: quiz.id } });
      }

      throw new NotFoundException(
        quiz ? 'Esta práctica extra expiró. Genera una nueva.' : 'Práctica extra no encontrada.',
      );
    }

    const question = questions.find((item) => item.id === dto.questionId);

    if (!question) {
      throw new NotFoundException('Pregunta no encontrada.');
    }

    const grade = gradeExercise(
      {
        format: ActivityFormat.MULTIPLE_CHOICE,
        content: question.content as unknown as Prisma.JsonValue,
        correctAnswer: question.correctAnswer as unknown as Prisma.JsonValue,
      },
      dto,
    );

    return {
      isCorrect: grade.isCorrect,
      explanation: grade.isCorrect ? question.explanation : null,
    };
  }

  async completeQuiz(userId: string, quizId: string, dto: CompleteLibraryDto) {
    const quiz = await this.prisma.libraryAiQuiz.findFirst({
      where: { id: quizId, userId },
      include: { topic: { select: { id: true, slug: true, title: true } } },
    });

    if (!quiz) {
      throw new NotFoundException('Práctica extra no encontrada.');
    }

    if (quiz.expiresAt.getTime() < Date.now()) {
      await this.prisma.libraryAiQuiz.deleteMany({ where: { id: quiz.id } });
      throw new NotFoundException('Esta práctica extra expiró. Genera una nueva.');
    }

    const questions = this.quizQuestions(quiz);

    if (questions.length === 0) {
      throw new NotFoundException('La práctica extra no tiene preguntas.');
    }

    const exercises = questions.map((question) => ({
      id: question.id,
      format: ActivityFormat.MULTIPLE_CHOICE as ActivityFormat,
      content: question.content as unknown as Prisma.JsonValue,
      correctAnswer: question.correctAnswer as unknown as Prisma.JsonValue,
    }));
    const finalAnswers = indexAnswers(dto.answers, exercises, 'answers');
    const firstAnswers = indexAnswers(
      dto.firstAnswers ?? dto.answers,
      exercises,
      'firstAnswers',
    );
    const graded = questions.map((question, index) => ({
      question,
      exercise: exercises[index],
      finalGrade: gradeExercise(exercises[index], finalAnswers.get(question.id)),
      firstGrade: gradeExercise(exercises[index], firstAnswers.get(question.id)),
    }));
    const feedback = graded.map(({ question, finalGrade, firstGrade }) => ({
      questionId: question.id,
      isCorrect: finalGrade.isCorrect,
      firstIsCorrect: firstGrade.isCorrect,
      selectedOptionId: finalGrade.selectedOptionId,
      correctOptionId: finalGrade.correctOptionId,
      selectedWords: finalGrade.selectedWords,
      correctWords: finalGrade.correctWords,
      selectedMatches: finalGrade.selectedMatches,
      correctMatches: finalGrade.correctMatches,
      firstSelectedOptionId: firstGrade.selectedOptionId,
      firstSelectedWords: firstGrade.selectedWords,
      firstSelectedMatches: firstGrade.selectedMatches,
      explanation: question.explanation,
    }));
    const correctCount = graded.filter(({ firstGrade }) => firstGrade.isCorrect).length;
    const totalCount = graded.length;
    const score = totalCount === 0 ? 0 : Math.round((correctCount / totalCount) * 100);
    const passed = score >= PASSING_SCORE;
    const now = new Date();
    const incorrect = graded.filter(({ firstGrade }) => !firstGrade.isCorrect);

    await this.prisma.$transaction(async (transaction) => {
      for (const { question, exercise } of incorrect) {
        const content = buildChoiceReviewContent(exercise, question.explanation);
        const errorKey = `library-ai:${quiz.id}:${question.id}`;

        await transaction.reviewCard.upsert({
          where: { userId_errorKey: { userId, errorKey } },
          update: {
            content,
            skillKey: question.type,
            dueAt: now,
            intervalDays: 0,
            repetitions: 0,
            easeFactor: 2.5,
            lapses: { increment: 1 },
          },
          create: {
            userId,
            skillKey: question.type,
            errorKey,
            content,
            dueAt: now,
          },
        });
      }

      await transaction.libraryAiQuiz.delete({ where: { id: quiz.id } });
    });

    await this.streak.recordActivity(userId);

    return {
      quizId: quiz.id,
      topicSlug: quiz.topic.slug,
      score,
      passed,
      correctCount,
      totalCount,
      feedback,
    };
  }

  private async getTopicOrThrow(slug: string) {
    const topic = await this.prisma.libraryTopic.findUnique({
      where: { slug },
      include: { questions: { orderBy: { position: 'asc' } } },
    });

    if (!topic) {
      throw new NotFoundException('Tema no encontrado.');
    }

    return topic;
  }

  private isMockMode() {
    return this.config.get<string>('VOICE_PROVIDER_MODE', 'auto') === 'mock';
  }

  private topicContext(
    topic: { title: string; summary: string; cefrLevel: string; content: Prisma.JsonValue },
    content: ReturnType<typeof readLibraryContent>,
  ): LibraryTopicAiContext {
    return {
      title: topic.title,
      summary: topic.summary,
      cefrLevel: topic.cefrLevel,
      contentSummary: summarizeLibraryContent(content),
    };
  }

  private mockQuizQuestions(
    questions: Array<{
      id: string;
      type: ActivityType;
      format: ActivityFormat;
      content: Prisma.JsonValue;
      correctAnswer: Prisma.JsonValue;
      explanation: string;
    }>,
    category: string,
  ): AiQuizQuestion[] {
    const type = category === 'phrasal-verbs' ? ActivityType.VOCABULARY : ActivityType.GRAMMAR;

    return questions
      .filter((question) => question.format === ActivityFormat.MULTIPLE_CHOICE)
      .slice(0, AI_QUIZ_QUESTION_COUNT)
      .map((question, index) => ({
        id: randomUUID(),
        code: `library-ai-${index + 1}`,
        type,
        format: 'MULTIPLE_CHOICE',
        position: index + 1,
        content: readActivityContent(question.content),
        correctAnswer: { optionId: readCorrectOptionId(question.correctAnswer) },
        explanation: question.explanation,
      }));
  }

  private async generateGeminiQuestions(
    topic: {
      title: string;
      summary: string;
      cefrLevel: string;
      category: string;
      content: Prisma.JsonValue;
    },
    content: ReturnType<typeof readLibraryContent>,
  ): Promise<AiQuizQuestion[]> {
    const generated = await this.gemini.generateLibraryQuiz({
      ...this.topicContext(topic, content),
      count: AI_QUIZ_QUESTION_COUNT,
    });
    const type = topic.category === 'phrasal-verbs' ? ActivityType.VOCABULARY : ActivityType.GRAMMAR;

    return generated.map((question, index) => ({
      id: randomUUID(),
      code: `library-ai-${index + 1}`,
      type,
      format: 'MULTIPLE_CHOICE',
      position: index + 1,
      content: {
        prompt: question.prompt,
        question: question.question,
        options: question.options,
      },
      correctAnswer: { optionId: question.correctOptionId },
      explanation: question.explanation,
    }));
  }

  private publicQuestion(question: AiQuizQuestion) {
    return {
      id: question.id,
      code: question.code,
      type: question.type,
      format: question.format as ActivityFormat,
      position: question.position,
      content: readExerciseContent(
        question.format as ActivityFormat,
        question.content as unknown as Prisma.JsonValue,
      ),
    };
  }

  private quizQuestions(
    quiz: { questions: Prisma.JsonValue } | null,
  ): AiQuizQuestion[] {
    if (!quiz) {
      return [];
    }

    const rawQuestions: unknown[] = Array.isArray(quiz.questions)
      ? quiz.questions
      : [];

    return rawQuestions.filter((item): item is AiQuizQuestion =>
      this.isAiQuizQuestion(item),
    );
  }

  private isAiQuizQuestion(value: unknown): value is AiQuizQuestion {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const item = value as Record<string, unknown>;

    return (
      typeof item.id === 'string' &&
      typeof item.code === 'string' &&
      typeof item.type === 'string' &&
      item.format === 'MULTIPLE_CHOICE' &&
      typeof item.position === 'number' &&
      Boolean(item.content) &&
      typeof item.content === 'object' &&
      Boolean(item.correctAnswer) &&
      typeof item.correctAnswer === 'object' &&
      typeof item.explanation === 'string'
    );
  }
}
