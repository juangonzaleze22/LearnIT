import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { StreakService } from '../progress/streak.service';
import { VoiceService } from '../voice/voice.service';
import { approximateWordTimestamps } from '../voice/timestamps';
import type {
  ConversationFeedback,
  ConversationHistoryItem,
  SpokenSegment,
  WordTimestamp,
} from '../voice/voice.types';

const MAX_TURNS = 10;

type SessionWithScene = Prisma.ScenePracticeSessionGetPayload<{
  include: {
    scene: true;
    turns: true;
  };
}> & {
  scene: {
    terms: Array<{ term: string }>;
  };
};

export interface PreparedSceneTurn {
  turnId: string;
  meta: {
    turnId: string;
    sequence: number;
    userTranscript: string;
    agentReply: string;
    spokenText: string;
    feedback: ConversationFeedback;
    canContinue: boolean;
  };
  segments: SpokenSegment[];
}

export type SceneTurnStreamEvent =
  | { type: 'audio'; data: string; sampleRate: number }
  | { type: 'done'; durationSeconds: number; wordTimestamps: WordTimestamp[] }
  | { type: 'error'; message: string };

@Injectable()
export class ScenePracticeService {
  private readonly logger = new Logger(ScenePracticeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly voice: VoiceService,
    private readonly streak: StreakService,
  ) {}

  async getSession(userId: string, sessionId: string) {
    const session = await this.prisma.scenePracticeSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        scene: true,
        turns: { orderBy: { sequence: 'asc' } },
      },
    });

    if (!session) {
      throw new NotFoundException('Llamada de práctica no encontrada.');
    }

    return {
      sessionId: session.id,
      sceneId: session.sceneId,
      sceneTitle: session.scene.title,
      seriesTitle: session.scene.seriesTitle,
      agentName: session.scene.agentName,
      agentRole: session.scene.agentRole,
      openingLine: session.scene.openingLine,
      status: session.status,
      startedAt: session.startedAt.toISOString(),
      turns: session.turns.map((turn) => ({
        id: turn.id,
        sequence: turn.sequence,
        userTranscript: turn.userTranscript,
        agentReply: turn.agentReply,
        spokenText: this.buildSpokenText(turn.feedback, turn.agentReply),
        feedback: turn.feedback,
        wordTimestamps: turn.wordTimestamps,
        createdAt: turn.createdAt.toISOString(),
      })),
    };
  }

  async prepareTurn(
    userId: string,
    sessionId: string,
    audio: Buffer,
    mimeType: string,
  ): Promise<PreparedSceneTurn> {
    const session = await this.loadSession(userId, sessionId);

    if (session.status !== 'ACTIVE') {
      throw new BadRequestException('Esta llamada de práctica ya terminó.');
    }

    if (session.turns.length >= MAX_TURNS) {
      throw new BadRequestException('La llamada alcanzó el límite de turnos.');
    }

    if (audio.length === 0) {
      throw new BadRequestException('No recibimos audio para este turno.');
    }

    if (audio.length > 6 * 1024 * 1024) {
      throw new BadRequestException('El audio supera el tamaño permitido.');
    }

    const vocabulary = session.scene.terms.map((term) => term.term);

    const history: ConversationHistoryItem[] = [
      { role: 'agent', text: session.scene.openingLine },
      ...session.turns.flatMap((turn) => [
        { role: 'user' as const, text: turn.userTranscript },
        { role: 'agent' as const, text: turn.agentReply },
      ]),
    ];
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { estimatedCefr: true },
    });
    const conversation = await this.voice.converse({
      sceneTitle: session.scene.title,
      seriesTitle: session.scene.seriesTitle,
      contextEs: session.scene.contextEs,
      agentName: session.scene.agentName,
      agentRole: session.scene.agentRole,
      level: user?.estimatedCefr ?? session.scene.cefrMin,
      focusTerms: vocabulary,
      audio,
      audioMimeType: mimeType,
      history: history.slice(-8),
    });
    const transcript = conversation.transcript.trim();

    if (!transcript) {
      throw new BadRequestException('No pudimos entender lo que dijiste.');
    }

    const englishParts = [
      conversation.feedback.naturalVersion,
      conversation.reply,
    ]
      .map((part) => part.trim())
      .filter(Boolean);
    const englishText = englishParts.reduce((acc, part) => {
      if (!acc) {
        return part;
      }

      return `${acc}${/[.!?]$/.test(acc) ? ' ' : '. '}${part}`;
    }, '');
    const spokenSegments: SpokenSegment[] = [
      { text: conversation.feedback.overallEs.trim(), language: 'es' as const },
      { text: englishText, language: 'en' as const },
    ].filter((segment) => segment.text.length > 0);
    const spokenText = [
      conversation.feedback.overallEs,
      ...englishParts,
    ]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(' ');
    const sequence = session.turns.length + 1;
    const savedTurn = await this.prisma.scenePracticeTurn.create({
      data: {
        sessionId,
        sequence,
        userTranscript: transcript,
        agentReply: conversation.reply,
        feedback: this.toJson(conversation.feedback),
        wordTimestamps: this.toJson([]),
      },
    });

    await this.streak.recordActivity(userId);

    return {
      turnId: savedTurn.id,
      meta: {
        turnId: savedTurn.id,
        sequence,
        userTranscript: transcript,
        agentReply: conversation.reply,
        spokenText,
        feedback: conversation.feedback,
        canContinue: sequence < MAX_TURNS,
      },
      segments: spokenSegments,
    };
  }

  async *streamTurnAudio(
    prepared: PreparedSceneTurn,
    signal?: AbortSignal,
  ): AsyncGenerator<SceneTurnStreamEvent> {
    const textForTimestamps = prepared.segments
      .map((segment) => segment.text)
      .join(' ');
    let sampleRate = 24000;
    let totalBytes = 0;

    try {
      for await (const chunk of this.voice.streamSynthesize(
        prepared.segments,
        signal,
      )) {
        sampleRate = chunk.sampleRate || sampleRate;
        totalBytes += chunk.data.length;
        yield {
          type: 'audio',
          data: chunk.data.toString('base64'),
          sampleRate,
        };
      }
    } catch (error) {
      if (signal?.aborted) {
        return;
      }

      this.logger.warn(
        `Reply TTS stream failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      yield {
        type: 'error',
        message: 'No pudimos generar la voz. Puedes leer la respuesta.',
      };
      return;
    }

    const durationSeconds = sampleRate > 0 ? totalBytes / (sampleRate * 2) : 0;
    const wordTimestamps = approximateWordTimestamps(
      textForTimestamps,
      durationSeconds,
    );

    try {
      await this.prisma.scenePracticeTurn.update({
        where: { id: prepared.turnId },
        data: { wordTimestamps: this.toJson(wordTimestamps) },
      });
    } catch (error) {
      this.logger.warn(
        `Could not persist turn timestamps: ${error instanceof Error ? error.message : String(error)}`,
      );
    }

    yield { type: 'done', durationSeconds, wordTimestamps };
  }

  async endSession(userId: string, sessionId: string) {
    const session = await this.prisma.scenePracticeSession.findFirst({
      where: { id: sessionId, userId },
      include: { turns: true },
    });

    if (!session) {
      throw new NotFoundException('Llamada de práctica no encontrada.');
    }

    const endedAt = session.endedAt ?? new Date();

    if (session.status === 'ACTIVE') {
      await this.prisma.scenePracticeSession.update({
        where: { id: session.id },
        data: { status: 'COMPLETED', endedAt },
      });
    }

    const corrections = session.turns.reduce((total, turn) => {
      const feedback = turn.feedback as unknown as ConversationFeedback;
      return total + (Array.isArray(feedback?.corrections) ? feedback.corrections.length : 0);
    }, 0);
    const words = session.turns.reduce((total, turn) => {
      const feedback = turn.feedback as unknown as ConversationFeedback;
      return total + (Array.isArray(feedback?.wordsToReview) ? feedback.wordsToReview.length : 0);
    }, 0);

    return {
      sessionId: session.id,
      status: 'COMPLETED',
      durationSeconds: Math.max(
        0,
        Math.round((endedAt.getTime() - session.startedAt.getTime()) / 1000),
      ),
      turnCount: session.turns.length,
      correctionsCount: corrections,
      wordsToReviewCount: words,
    };
  }

  private async loadSession(userId: string, sessionId: string): Promise<SessionWithScene> {
    const session = await this.prisma.scenePracticeSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        scene: {
          include: {
            terms: { orderBy: { position: 'asc' } },
          },
        },
        turns: { orderBy: { sequence: 'asc' } },
      },
    });

    if (!session) {
      throw new NotFoundException('Llamada de práctica no encontrada.');
    }

    return session as SessionWithScene;
  }

  private buildSpokenText(feedback: Prisma.JsonValue, reply: string): string {
    const value =
      feedback && typeof feedback === 'object'
        ? (feedback as Record<string, unknown>)
        : {};

    return [value.overallEs, value.naturalVersion, reply]
      .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
      .map((part) => part.trim())
      .join(' ');
  }

  private toJson(value: ConversationFeedback | WordTimestamp[]): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }
}
