import { randomUUID } from 'node:crypto';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Cartesia from '@cartesia/cartesia-js';

import type {
  SpeechLanguage,
  SynthesizedSpeech,
  WordTimestamp,
} from './voice.types';

interface CartesiaEvent {
  type: string;
  data?: string;
  audio?: Uint8Array;
  done?: boolean;
  word_timestamps?: {
    words: string[];
    start: number[];
    end: number[];
  };
  message?: string;
  title?: string;
}

@Injectable()
export class CartesiaService {
  private readonly logger = new Logger(CartesiaService.name);
  private readonly client: Cartesia | null;
  private socketPromise: ReturnType<Cartesia['tts']['websocket']> | null = null;

  constructor(private readonly config: ConfigService) {
    const apiKey = config.get<string>('CARTESIA_API_KEY');
    this.client = apiKey ? new Cartesia({ token: apiKey }) : null;
  }

  async synthesize(
    text: string,
    language: SpeechLanguage = 'en',
  ): Promise<SynthesizedSpeech> {
    if (!this.client) {
      throw new ServiceUnavailableException('Cartesia no está configurado.');
    }

    const voiceId = this.config.get<string>('CARTESIA_VOICE_ID');

    if (!voiceId) {
      throw new ServiceUnavailableException('Falta configurar la voz de Cartesia.');
    }

    const locale =
      language === 'es'
        ? this.config.get<string>('CARTESIA_SPANISH_LOCALE', 'es-MX')
        : this.config.get<string>('CARTESIA_ENGLISH_LOCALE', 'en-US');
    const socket = await this.getSocket();
    const context = socket.context({
      contextId: randomUUID(),
      model_id: this.config.get('CARTESIA_TTS_MODEL', 'sonic-3.6'),
      voice: voiceId,
      language: locale,
      add_timestamps: true,
      output_format: {
        container: 'raw',
        encoding: 'pcm_s16le',
        sample_rate: 24000,
      },
      timeout: 60_000,
    });
    const audioChunks: Buffer[] = [];
    const words: string[] = [];
    const starts: number[] = [];
    const ends: number[] = [];

    try {
      for await (const rawEvent of context.generate({ transcript: text })) {
        const event = rawEvent as unknown as CartesiaEvent;

        if (event.type === 'chunk' && event.data) {
          audioChunks.push(Buffer.from(event.data, 'base64'));
        }

        if (event.type === 'timestamps' && event.word_timestamps) {
          words.push(...event.word_timestamps.words);
          starts.push(...event.word_timestamps.start);
          ends.push(...event.word_timestamps.end);
        }

        if (event.type === 'error') {
          throw new ServiceUnavailableException(
            event.message ?? event.title ?? 'Cartesia no pudo generar la voz.',
          );
        }
      }
    } catch (error) {
      this.logger.error(
        `Cartesia generation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.socketPromise = null;

      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      throw new ServiceUnavailableException('No pudimos generar la voz del coach.');
    }

    const audio = Buffer.concat(audioChunks);

    if (audio.length === 0) {
      throw new ServiceUnavailableException('Cartesia devolvió audio vacío.');
    }

    const sampleRate = 24000;
    const durationSeconds = audio.length / (sampleRate * 2);

    this.logger.log(
      `[usage] tts provider=cartesia voice=${voiceId} language=${locale} chars=${text.length} audioSeconds=${durationSeconds.toFixed(1)} credits=${text.length}`,
    );

    const wordTimestamps =
      words.length > 0
        ? words.map((word, index) => ({
            word,
            start: starts[index] ?? 0,
            end: ends[index] ?? starts[index] + 0.3,
          }))
        : this.approximateTimestamps(text, durationSeconds);

    return {
      audioBase64: audio.toString('base64'),
      mimeType: `audio/pcm;rate=${sampleRate}`,
      sampleRate,
      durationSeconds,
      wordTimestamps,
    };
  }

  private async getSocket() {
    if (!this.client) {
      throw new ServiceUnavailableException('Cartesia no está configurado.');
    }

    this.socketPromise ??= this.client.tts.websocket();
    return this.socketPromise;
  }

  private approximateTimestamps(text: string, duration: number): WordTimestamp[] {
    const words = text
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (words.length === 0) {
      return [];
    }

    const step = duration / words.length;

    return words.map((word, index) => ({
      word,
      start: Number((index * step).toFixed(3)),
      end: Number(((index + 1) * step).toFixed(3)),
    }));
  }
}
