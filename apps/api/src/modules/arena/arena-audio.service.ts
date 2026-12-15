import { Injectable, Logger } from '@nestjs/common';

import type { SynthesizedSpeech } from '../voice/voice.types';
import { VoiceService } from '../voice/voice.service';
import {
  ARENA_AUDIO_WAIT_MS,
  toRoundAudio,
  type ArenaRoomState,
} from './arena.state';
import type { RoundAudio, RoundDefinition } from './arena.types';

@Injectable()
export class ArenaAudioService {
  private readonly logger = new Logger(ArenaAudioService.name);

  constructor(private readonly voice: VoiceService) {}

  prewarm(
    room: ArenaRoomState,
    round: RoundDefinition,
  ): Promise<SynthesizedSpeech | null> {
    if (!round.audioText) {
      return Promise.resolve(null);
    }

    const cached = room.audioCache.get(round.questionId);

    if (cached) {
      return Promise.resolve(cached);
    }

    const existing = room.audioPromises.get(round.questionId);

    if (existing) {
      return existing;
    }

    const promise = this.voice
      .synthesize(round.audioText, 'en')
      .then((speech) => {
        room.audioCache.set(round.questionId, speech);
        return speech;
      })
      .catch((error: unknown) => {
        this.logger.warn(
          `Arena TTS failed for "${round.audioText}": ${(error as Error).message}`,
        );
        room.audioCache.set(round.questionId, null);
        return null;
      })
      .finally(() => {
        room.audioPromises.delete(round.questionId);
      });

    room.audioPromises.set(round.questionId, promise);
    return promise;
  }

  async resolve(
    room: ArenaRoomState,
    round: RoundDefinition,
  ): Promise<RoundAudio | null> {
    if (!round.audioText) {
      return null;
    }

    const cached = room.audioCache.get(round.questionId);

    if (cached) {
      return toRoundAudio(cached);
    }

    const promise = this.prewarm(room, round);
    const result = await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        setTimeout(() => resolve(null), ARENA_AUDIO_WAIT_MS).unref();
      }),
    ]);

    return result ? toRoundAudio(result) : null;
  }
}
