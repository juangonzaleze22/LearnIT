import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import type { SynthesizedSpeech } from '../voice/voice.types';
import { VoiceService } from '../voice/voice.service';

@Injectable()
export class ScenesService {
  private readonly logger = new Logger(ScenesService.name);
  private readonly greetingCache = new Map<string, SynthesizedSpeech>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly voice: VoiceService,
  ) {}

  async list() {
    const scenes = await this.prisma.seriesScene.findMany({
      where: { isPublished: true },
      include: {
        _count: { select: { lines: true, terms: true } },
      },
      orderBy: [{ cefrMin: 'asc' }, { createdAt: 'asc' }],
    });

    return scenes.map((scene) => ({
      id: scene.id,
      slug: scene.slug,
      title: scene.title,
      seriesTitle: scene.seriesTitle,
      cefrMin: scene.cefrMin,
      cefrMax: scene.cefrMax,
      durationSeconds: scene.endSeconds - scene.startSeconds,
      thumbnailUrl: `https://i.ytimg.com/vi/${scene.youtubeVideoId}/hqdefault.jpg`,
      lineCount: scene._count.lines,
      focusWordCount: scene._count.terms,
      agentName: scene.agentName,
    }));
  }

  async getById(sceneId: string) {
    const scene = await this.prisma.seriesScene.findFirst({
      where: { id: sceneId, isPublished: true },
      include: {
        lines: { orderBy: { position: 'asc' } },
        terms: { orderBy: { position: 'asc' } },
      },
    });

    if (!scene) {
      throw new NotFoundException('Escena no encontrada.');
    }

    return {
      id: scene.id,
      slug: scene.slug,
      title: scene.title,
      seriesTitle: scene.seriesTitle,
      youtubeVideoId: scene.youtubeVideoId,
      startSeconds: scene.startSeconds,
      endSeconds: scene.endSeconds,
      durationSeconds: scene.endSeconds - scene.startSeconds,
      cefrMin: scene.cefrMin,
      cefrMax: scene.cefrMax,
      locale: scene.locale,
      contextEs: scene.contextEs,
      agentName: scene.agentName,
      agentRole: scene.agentRole,
      openingLine: scene.openingLine,
      learningGoals: this.readStringArray(scene.learningGoals),
      lines: scene.lines.map((line) => ({
        id: line.id,
        speaker: line.speaker,
        text: line.text,
        translationEs: line.translationEs,
        startMs: line.startMs,
        endMs: line.endMs,
        position: line.position,
      })),
      terms: scene.terms.map((term) => ({
        id: term.id,
        term: term.term,
        translationEs: term.translationEs,
        ipa: term.ipa,
        noteEs: term.noteEs,
        position: term.position,
      })),
    };
  }

  async startSession(userId: string, sceneId: string) {
    const scene = await this.prisma.seriesScene.findFirst({
      where: { id: sceneId, isPublished: true },
      include: { terms: { orderBy: { position: 'asc' } } },
    });
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { estimatedCefr: true },
    });

    if (!scene) {
      throw new NotFoundException('Escena no encontrada.');
    }

    await this.prisma.scenePracticeSession.updateMany({
      where: { userId, sceneId, status: 'ACTIVE' },
      data: { status: 'ABANDONED', endedAt: new Date() },
    });

    const session = await this.prisma.scenePracticeSession.create({
      data: { userId, sceneId },
    });
    let greetingAudio = this.greetingCache.get(scene.id) ?? null;

    if (!greetingAudio) {
      try {
        greetingAudio = await this.voice.synthesize(scene.openingLine);
        this.greetingCache.set(scene.id, greetingAudio);
      } catch (error) {
        this.logger.warn(
          `Greeting TTS failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    return {
      sessionId: session.id,
      sceneId: scene.id,
      sceneTitle: scene.title,
      seriesTitle: scene.seriesTitle,
      agentName: scene.agentName,
      agentRole: scene.agentRole,
      level: user?.estimatedCefr ?? scene.cefrMin,
      greeting: {
        text: scene.openingLine,
        audio: greetingAudio,
      },
      focusTerms: scene.terms.map((term) => ({
        term: term.term,
        translationEs: term.translationEs,
        ipa: term.ipa,
      })),
    };
  }

  private readStringArray(value: Prisma.JsonValue): string[] {
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
  }
}
