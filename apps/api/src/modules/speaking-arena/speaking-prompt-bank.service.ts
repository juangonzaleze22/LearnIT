import { Injectable, Logger } from '@nestjs/common';
import type { CefrLevel } from '@prisma/client';

import { ArenaException } from '../arena/arena.types';
import {
  SPEAKING_BASE_POINTS,
  speakingRoundDurationMs,
} from './speaking-arena.engine';
import type {
  SpeakingPromptContent,
  SpeakingRoundDefinition,
} from './speaking-arena.types';
import { PrismaService } from '../../prisma/prisma.service';

interface PromptCandidate {
  promptId: string;
  difficulty: number;
  content: SpeakingPromptContent;
}

function hashSeed(value: string): number {
  let hash = 7;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 2_147_483_646;
  }
  return hash || 1;
}

function shuffled<T>(items: T[], seed: number): T[] {
  const output = [...items];
  let state = seed;

  for (let index = output.length - 1; index > 0; index -= 1) {
    state = (state * 16_807) % 2_147_483_647;
    const target = Math.floor((state / 2_147_483_647) * (index + 1));
    [output[index], output[target]] = [output[target], output[index]];
  }

  return output;
}

@Injectable()
export class SpeakingPromptBankService {
  private readonly logger = new Logger(SpeakingPromptBankService.name);

  constructor(private readonly prisma: PrismaService) {}

  async buildPlan(input: {
    level: CefrLevel;
    roundCount: number;
    matchKey: string;
    excludePromptIds?: string[];
  }): Promise<SpeakingRoundDefinition[]> {
    const select = {
      id: true,
      difficulty: true,
      topic: true,
      topicEs: true,
      contextSpeaker: true,
      contextEn: true,
      contextEs: true,
      speaker: true,
      targetEn: true,
      translationEs: true,
    } as const;
    const rows = await this.prisma.speakingPrompt.findMany({
      where: { isActive: true, cefrLevel: input.level },
      select,
    });

    let candidates: PromptCandidate[] = rows.map((row) => ({
      promptId: row.id,
      difficulty: row.difficulty,
      content: {
        topic: row.topic,
        topicEs: row.topicEs,
        contextSpeaker: row.contextSpeaker,
        contextEn: row.contextEn,
        contextEs: row.contextEs,
        speaker: row.speaker,
        targetEn: row.targetEn,
        translationEs: row.translationEs,
      },
    }));

    if (candidates.length < input.roundCount) {
      const extraRows = await this.prisma.speakingPrompt.findMany({
        where: { isActive: true, cefrLevel: { not: input.level } },
        select,
      });
      const seen = new Set(candidates.map((candidate) => candidate.promptId));
      candidates = [
        ...candidates,
        ...extraRows
          .filter((row) => !seen.has(row.id))
          .map((row) => ({
            promptId: row.id,
            difficulty: row.difficulty,
            content: {
              topic: row.topic,
              topicEs: row.topicEs,
              contextSpeaker: row.contextSpeaker,
              contextEn: row.contextEn,
              contextEs: row.contextEs,
              speaker: row.speaker,
              targetEn: row.targetEn,
              translationEs: row.translationEs,
            },
          })),
      ];
    }

    const excluded = new Set(input.excludePromptIds ?? []);

    if (excluded.size > 0) {
      const fresh = candidates.filter(
        (candidate) => !excluded.has(candidate.promptId),
      );

      if (fresh.length >= input.roundCount) {
        candidates = fresh;
      }
    }

    if (candidates.length < input.roundCount) {
      this.logger.warn(
        `Not enough speaking prompts for ${input.level}: ${candidates.length} available, ${input.roundCount} requested`,
      );
      throw new ArenaException(
        'PROMPTS_UNAVAILABLE',
        'No hay suficientes frases para este nivel. Prueba con otro nivel.',
      );
    }

    const ordered = shuffled(
      candidates,
      hashSeed(`${input.matchKey}-${input.level}-speaking`),
    );
    const plan: SpeakingRoundDefinition[] = [];

    for (let index = 0; index < input.roundCount; index += 1) {
      const candidate = ordered[index];
      const targetEn = candidate.content.targetEn;

      plan.push({
        id: `${input.matchKey}-r${index + 1}`,
        index: index + 1,
        promptId: candidate.promptId,
        format: 'SPEAK_REPEAT',
        difficulty: candidate.difficulty,
        content: candidate.content,
        durationMs: speakingRoundDurationMs(targetEn),
        basePoints: SPEAKING_BASE_POINTS,
        audioText: targetEn,
      });
    }

    return plan;
  }
}
