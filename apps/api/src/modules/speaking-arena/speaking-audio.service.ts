import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { VoiceService } from '../voice/voice.service';
import type { RoundAudio } from '../arena/arena.types';
import type { SpeakingRoundDefinition } from './speaking-arena.types';

interface WavInfo {
  audioFormat: number;
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  data: Buffer;
}

function parseWav(buffer: Buffer): WavInfo | null {
  if (
    buffer.length < 44 ||
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WAVE'
  ) {
    return null;
  }

  let offset = 12;
  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let data: Buffer | null = null;

  while (offset + 8 <= buffer.length) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = Math.min(buffer.length, start + size);

    if (id === 'fmt ' && end - start >= 16) {
      audioFormat = buffer.readUInt16LE(start);
      channels = buffer.readUInt16LE(start + 2);
      sampleRate = buffer.readUInt32LE(start + 4);
      bitsPerSample = buffer.readUInt16LE(start + 14);
    } else if (id === 'data') {
      data = buffer.subarray(start, end);
    }

    offset = start + size + (size % 2);
  }

  if (
    !data ||
    audioFormat !== 1 ||
    channels !== 1 ||
    bitsPerSample !== 16 ||
    sampleRate <= 0
  ) {
    return null;
  }

  return { audioFormat, channels, sampleRate, bitsPerSample, data };
}

@Injectable()
export class SpeakingAudioService {
  private readonly logger = new Logger(SpeakingAudioService.name);
  private readonly staticCache = new Map<string, RoundAudio | null>();
  private readonly speechCache = new Map<string, Promise<RoundAudio | null>>();

  constructor(
    private readonly config: ConfigService,
    private readonly voice: VoiceService,
  ) {}

  preload(promptCode: string): RoundAudio | null {
    if (this.staticCache.has(promptCode)) {
      return this.staticCache.get(promptCode) ?? null;
    }

    const candidates = this.staticDirs().map((dir) =>
      resolve(dir, `${promptCode}.wav`),
    );
    const filePath = candidates.find((candidate) => existsSync(candidate));

    if (!filePath) {
      this.staticCache.set(promptCode, null);
      return null;
    }

    try {
      const parsed = parseWav(readFileSync(filePath));

      if (!parsed) {
        this.logger.warn(`Speaking audio file is not 16-bit mono PCM: ${filePath}`);
        this.staticCache.set(promptCode, null);
        return null;
      }

      const audio: RoundAudio = {
        audioBase64: parsed.data.toString('base64'),
        mimeType: `audio/pcm;rate=${parsed.sampleRate}`,
        sampleRate: parsed.sampleRate,
        durationSeconds: parsed.data.length / (parsed.sampleRate * 2),
      };
      this.staticCache.set(promptCode, audio);
      return audio;
    } catch (error) {
      this.logger.warn(
        `Could not read speaking audio ${filePath}: ${(error as Error).message}`,
      );
      this.staticCache.set(promptCode, null);
      return null;
    }
  }

  async resolve(round: SpeakingRoundDefinition): Promise<RoundAudio | null> {
    const staticAudio = this.preload(round.promptId);

    if (staticAudio) {
      return staticAudio;
    }

    const key = round.audioText.trim().toLowerCase();

    if (!key) {
      return null;
    }

    const cached = this.speechCache.get(key);

    if (cached) {
      return cached;
    }

    const request = this.voice
      .synthesize(round.audioText, 'en')
      .then((speech) => ({
        audioBase64: speech.audioBase64,
        mimeType: speech.mimeType,
        sampleRate: speech.sampleRate,
        durationSeconds: speech.durationSeconds,
      }))
      .catch((error: unknown) => {
        this.logger.warn(
          `Speaking TTS failed for "${round.audioText}": ${(error as Error).message}`,
        );
        return null;
      })
      .finally(() => {
        this.speechCache.delete(key);
      });

    this.speechCache.set(key, request);
    return request;
  }

  private staticDirs(): string[] {
    const configured = this.config.get<string>('SPEAKING_AUDIO_DIR')?.trim();
    const dirs = [
      configured,
      resolve(process.cwd(), 'assets', 'speaking-audio'),
      resolve(process.cwd(), 'apps', 'api', 'assets', 'speaking-audio'),
    ].filter((value): value is string => Boolean(value));

    return [...new Set(dirs)];
  }
}
