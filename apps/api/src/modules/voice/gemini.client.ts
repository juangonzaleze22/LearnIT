import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GEMINI_RETRY_ATTEMPTS,
  isRetryableStatus,
  retryDelayMs,
  sleep,
} from '../../common/retry';

export interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

@Injectable()
export class GeminiClient {
  private readonly logger = new Logger(GeminiClient.name);

  constructor(private readonly config: ConfigService) {}

  async request(model: string, body: unknown): Promise<GeminiResponse> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    const baseUrl = this.config.get<string>(
      'GEMINI_BASE_URL',
      'https://generativelanguage.googleapis.com/v1beta',
    );

    if (!apiKey) {
      throw new ServiceUnavailableException('Gemini no está configurado.');
    }

    const url = `${baseUrl.replace(/\/$/, '')}/models/${model}:generateContent`;

    for (let attempt = 1; attempt <= GEMINI_RETRY_ATTEMPTS; attempt += 1) {
      try {
        const response = await this.postJson(url, apiKey, body);

        if (!response.ok) {
          if (await this.handleHttpError(model, response, attempt)) {
            continue;
          }
        }

        const json = (await response.json()) as GeminiResponse;
        this.logUsage(model, json);
        return json;
      } catch (error) {
        if (error instanceof ServiceUnavailableException) {
          throw error;
        }

        if (attempt < GEMINI_RETRY_ATTEMPTS) {
          this.logger.warn(
            `[gemini] model=${model} network error on attempt=${attempt}; retrying`,
          );
          await sleep(retryDelayMs(attempt));
          continue;
        }

        this.logger.error(
          `[gemini] model=${model} network error: ${error instanceof Error ? error.message : String(error)}`,
        );
        throw new ServiceUnavailableException(
          'No pudimos conectar con el tutor. Revisa tu conexión e inténtalo de nuevo.',
        );
      }
    }

    throw new ServiceUnavailableException(
      'El tutor está saturado ahora mismo. Inténtalo de nuevo en unos segundos.',
    );
  }

  private async postJson(url: string, apiKey: string, body: unknown): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60_000);

    try {
      return await fetch(url, {
        method: 'POST',
        headers: {
          'x-goog-api-key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private async handleHttpError(
    model: string,
    response: Response,
    attempt: number,
  ): Promise<boolean> {
    const detail = await response.text();
    const retryable = isRetryableStatus(response.status);

    if (retryable && attempt < GEMINI_RETRY_ATTEMPTS) {
      this.logger.warn(
        `[gemini] model=${model} status=${response.status} attempt=${attempt}; retrying`,
      );
      await sleep(retryDelayMs(attempt));
      return true;
    }

    this.logger.error(
      `[gemini] model=${model} status=${response.status}: ${detail.slice(0, 300)}`,
    );

    throw new ServiceUnavailableException(
      retryable
        ? 'El tutor está saturado ahora mismo. Inténtalo de nuevo en unos segundos.'
        : 'No pudimos conectar con el tutor.',
    );
  }

  private logUsage(model: string, response: GeminiResponse): void {
    const usage = response.usageMetadata;
    this.logger.log(
      `[usage] gemini model=${model} inputTokens=${usage?.promptTokenCount ?? 0} outputTokens=${usage?.candidatesTokenCount ?? 0} totalTokens=${usage?.totalTokenCount ?? 0}`,
    );
  }

  extractText(response: GeminiResponse): string {
    return (
      response.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('\n')
        .trim() ?? ''
    );
  }

  parseJson(text: string): Record<string, unknown> | null {
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');

    if (start < 0 || end <= start) {
      return null;
    }

    try {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  async requestJson(model: string, body: unknown): Promise<Record<string, unknown> | null> {
    return this.parseJson(this.extractText(await this.request(model, body)));
  }
}
