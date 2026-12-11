import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GEMINI_RETRY_ATTEMPTS,
  isRetryableStatus,
  retryDelayMs,
  sleep,
} from '../../common/retry';
import type { SpeechChunk, SynthesizedSpeech } from './voice.types';
import { approximateWordTimestamps } from './timestamps';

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
      'gemini-3.8-flash-tts',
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
          wordTimestamps: approximateWordTimestamps(text, durationSeconds),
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

  async *streamSynthesize(
    text: string,
    signal?: AbortSignal,
  ): AsyncGenerator<SpeechChunk> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      throw new ServiceUnavailableException('Gemini no está configurado.');
    }

    const model = this.config.get<string>(
      'GEMINI_TTS_MODEL',
      'gemini-3.8-flash-tts',
    );
    const voice = this.config.get<string>('GEMINI_TTS_VOICE', 'Sulafat');
    const baseUrl = this.config.get<string>(
      'GEMINI_BASE_URL',
      'https://generativelanguage.googleapis.com/v1beta',
    );
    const payload = {
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } },
        },
      },
    };
    const url = `${baseUrl.replace(/\/$/, '')}/models/${model}:streamGenerateContent?alt=sse`;

    let response: Response | null = null;

    for (let attempt = 1; attempt <= GEMINI_RETRY_ATTEMPTS; attempt += 1) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'x-goog-api-key': apiKey,
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify(payload),
          signal,
        });

        if (!res.ok) {
          const detail = await res.text();

          if (isRetryableStatus(res.status) && attempt < GEMINI_RETRY_ATTEMPTS) {
            this.logger.warn(
              `[gemini-tts] stream status=${res.status} attempt=${attempt}; retrying`,
            );
            await sleep(retryDelayMs(attempt));
            continue;
          }

          this.logger.error(
            `[gemini-tts] stream status=${res.status}: ${detail.slice(0, 300)}`,
          );
          throw new ServiceUnavailableException(
            isRetryableStatus(res.status)
              ? 'La voz está saturada ahora mismo. Puedes leer la respuesta o reintentar en unos segundos.'
              : 'No pudimos generar la voz con Gemini.',
          );
        }

        response = res;
        break;
      } catch (error) {
        if (error instanceof ServiceUnavailableException) {
          throw error;
        }

        if (attempt < GEMINI_RETRY_ATTEMPTS && !signal?.aborted) {
          this.logger.warn(
            `[gemini-tts] stream network error attempt=${attempt}; retrying`,
          );
          await sleep(retryDelayMs(attempt));
          continue;
        }

        throw new ServiceUnavailableException(
          'No pudimos generar la voz con Gemini.',
        );
      }
    }

    if (!response?.body) {
      throw new ServiceUnavailableException('Gemini TTS no devolvió audio.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let sampleRate = 24000;
    let totalBytes = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;

        while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);

          if (!line.startsWith('data:')) {
            continue;
          }

          const parsed = this.parseStreamEvent(line.slice(5).trim());

          if (!parsed) {
            continue;
          }

          const rateMatch = /rate=(\d+)/i.exec(parsed.mimeType);
          if (rateMatch) {
            sampleRate = Number(rateMatch[1]) || sampleRate;
          }

          totalBytes += parsed.data.length;
          yield { data: parsed.data, sampleRate };
        }
      }
    } finally {
      reader.releaseLock();
    }

    const durationSeconds = totalBytes / (sampleRate * 2);

    this.logger.log(
      `[usage] tts(stream) provider=gemini model=${model} voice=${voice} chars=${text.length} audioSeconds=${durationSeconds.toFixed(1)}`,
    );
  }

  private parseStreamEvent(
    raw: string,
  ): { data: Buffer; mimeType: string } | null {
    if (!raw || raw === '[DONE]') {
      return null;
    }

    let json: unknown;

    try {
      json = JSON.parse(raw);
    } catch {
      return null;
    }

    const parts = (
      json as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { data?: string; mimeType?: string };
            }>;
          };
        }>;
      }
    ).candidates?.[0]?.content?.parts;

    const part = parts?.find((item) => Boolean(item.inlineData?.data));

    if (!part?.inlineData?.data) {
      return null;
    }

    return {
      data: Buffer.from(part.inlineData.data, 'base64'),
      mimeType: part.inlineData.mimeType ?? '',
    };
  }
}
