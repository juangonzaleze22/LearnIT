import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GEMINI_RETRY_ATTEMPTS,
  isRetryableStatus,
  retryDelayMs,
  sleep,
} from '../../common/retry';
import type { SynthesizedSpeech, WordTimestamp } from './voice.types';

interface GeminiTtsResponse {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      mime_type?: string;
      data?: string;
    }>;
  }>;
  usage?: {
    total_output_tokens?: number;
    output_tokens_by_modality?: Array<{ modality?: string; tokens?: number }>;
  };
}

@Injectable()
export class GeminiTtsService {
  private readonly logger = new Logger(GeminiTtsService.name);

  constructor(private readonly config: ConfigService) {}

  async synthesize(text: string): Promise<SynthesizedSpeech> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      throw new ServiceUnavailableException('Gemini no está configurado.');
    }

    const model = this.config.get<string>(
      'GEMINI_TTS_MODEL',
      'gemini-3.8-flash-lite-tts',
    );
    const voice = this.config.get<string>('GEMINI_TTS_VOICE', 'Sulafat');
    const style = this.config.get<string>('GEMINI_TTS_STYLE', 'warm and friendly');
    const baseUrl = this.config.get<string>(
      'GEMINI_BASE_URL',
      'https://generativelanguage.googleapis.com/v1beta',
    );
    const sampleRate = 24000;
    const payload = {
      model,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text,
              ...(style
                ? { annotations: [{ type: 'speech_metadata', style }] }
                : {}),
            },
          ],
        },
      ],
      response_format: {
        type: 'audio',
        mime_type: 'audio/l16',
        sample_rate: sampleRate,
      },
      generation_config: {
        speech_config: [{ voice }],
      },
    };
    const url = `${baseUrl.replace(/\/$/, '')}/interactions`;

    for (let attempt = 1; attempt <= GEMINI_RETRY_ATTEMPTS; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60_000);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'x-goog-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!response.ok) {
          const detail = await response.text();

          if (isRetryableStatus(response.status) && attempt < GEMINI_RETRY_ATTEMPTS) {
            this.logger.warn(
              `[gemini-tts] status=${response.status} attempt=${attempt}; retrying`,
            );
            await sleep(retryDelayMs(attempt));
            continue;
          }

          this.logger.error(
            `[gemini-tts] status=${response.status}: ${detail.slice(0, 300)}`,
          );
          throw new ServiceUnavailableException(
            isRetryableStatus(response.status)
              ? 'La voz está saturada ahora mismo. Puedes leer la respuesta o reintentar en unos segundos.'
              : 'No pudimos generar la voz con Gemini.',
          );
        }

        const json = (await response.json()) as GeminiTtsResponse;
        const audioPart = (json.steps ?? [])
          .flatMap((step) => step.content ?? [])
          .find((part) => part.type === 'audio' && Boolean(part.data));

        if (!audioPart?.data) {
          throw new ServiceUnavailableException('Gemini TTS no devolvió audio.');
        }

        const audio = Buffer.from(audioPart.data, 'base64');
        const durationSeconds = audio.length / (sampleRate * 2);
        const audioTokens =
          json.usage?.output_tokens_by_modality?.find(
            (item) => item.modality === 'audio',
          )?.tokens ?? Math.round(durationSeconds * 25);

        this.logger.log(
          `[usage] tts provider=gemini model=${model} voice=${voice} chars=${text.length} audioSeconds=${durationSeconds.toFixed(1)} audioTokens=${audioTokens}`,
        );

        return {
          audioBase64: audio.toString('base64'),
          mimeType: `audio/pcm;rate=${sampleRate}`,
          sampleRate,
          durationSeconds,
          wordTimestamps: this.approximateTimestamps(
            this.stripVocalTags(text),
            durationSeconds,
          ),
        };
      } catch (error) {
        if (error instanceof ServiceUnavailableException) {
          throw error;
        }

        if (attempt < GEMINI_RETRY_ATTEMPTS) {
          this.logger.warn(
            `[gemini-tts] network error attempt=${attempt}; retrying`,
          );
          await sleep(retryDelayMs(attempt));
          continue;
        }

        this.logger.error(
          `[gemini-tts] network error: ${error instanceof Error ? error.message : String(error)}`,
        );
        throw new ServiceUnavailableException(
          'No pudimos generar la voz con Gemini.',
        );
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new ServiceUnavailableException(
      'La voz está saturada ahora mismo. Puedes leer la respuesta o reintentar en unos segundos.',
    );
  }

  private stripVocalTags(text: string): string {
    return text.replace(/<[^>]+>/g, ' ');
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
