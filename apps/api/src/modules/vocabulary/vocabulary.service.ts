import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { VoiceService } from '../voice/voice.service';
import type { LookupWordDto } from './dto/lookup-word.dto';
import type { SaveWordDto } from './dto/save-word.dto';

@Injectable()
export class VocabularyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly voice: VoiceService,
  ) {}

  async lookup(userId: string, dto: LookupWordDto) {
    const scene = dto.sceneId
      ? await this.prisma.seriesScene.findUnique({ where: { id: dto.sceneId } })
      : null;

    if (dto.sceneId && !scene) {
      throw new NotFoundException('Escena no encontrada.');
    }

    return this.voice.lookupWord(
      dto.term,
      dto.sentence ?? '',
      scene?.contextEs ?? 'General English conversation practice.',
      userId,
    );
  }

  async save(userId: string, dto: SaveWordDto) {
    const normalizedTerm = dto.term
      .trim()
      .toLowerCase()
      .replace(/^[^a-z]+|[^a-z]+$/g, '');

    const word = await this.prisma.savedWord.upsert({
      where: {
        userId_normalizedTerm: {
          userId,
          normalizedTerm,
        },
      },
      update: {
        term: dto.term.trim(),
        translationEs: dto.translationEs.trim(),
        ipa: dto.ipa?.trim() || null,
        sceneId: dto.sceneId ?? null,
      },
      create: {
        userId,
        sceneId: dto.sceneId ?? null,
        term: dto.term.trim(),
        normalizedTerm,
        translationEs: dto.translationEs.trim(),
        ipa: dto.ipa?.trim() || null,
      },
    });

    return {
      id: word.id,
      term: word.term,
      translationEs: word.translationEs,
      ipa: word.ipa,
      createdAt: word.createdAt.toISOString(),
    };
  }

  async list(userId: string) {
    const words = await this.prisma.savedWord.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return {
      words: words.map((word) => ({
        id: word.id,
        term: word.term,
        translationEs: word.translationEs,
        ipa: word.ipa,
        sceneId: word.sceneId,
        createdAt: word.createdAt.toISOString(),
      })),
    };
  }
}
