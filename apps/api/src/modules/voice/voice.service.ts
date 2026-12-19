import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { parseWavBuffer } from '../../common/audio/wav';
import { UsageQuotaService } from '../../common/usage/usage-quota.service';
import { CartesiaService } from './cartesia.service';
import { GeminiTtsService } from './gemini-tts.service';
import { GeminiService } from './gemini.service';
import type {
  AgentConversationResult,
  SceneConversationContext,
  SpeechChunk,
  SpeechLanguage,
  SpokenSegment,
  SynthesizedSpeech,
  WordLookup,
  WordTimestamp,
} from './voice.types';

@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);
  private readonly useMock: boolean;
  private readonly ttsProvider: 'gemini' | 'cartesia';
  private readonly ttsCacheMaxEntries: number;
  private readonly ttsCacheTtlMs: number;
  private readonly speechCache = new Map<
    string,
    { speech: SynthesizedSpeech; expiresAt: number }
  >();
  private readonly pendingSpeech = new Map<string, Promise<SynthesizedSpeech>>();

  constructor(
    private readonly gemini: GeminiService,
    private readonly geminiTts: GeminiTtsService,
    private readonly cartesia: CartesiaService,
    config: ConfigService,
    private readonly usage: UsageQuotaService,
  ) {
    const mode = config.get<string>('VOICE_PROVIDER_MODE', 'auto');
    const geminiKey = config.get<string>('GEMINI_API_KEY');
    const cartesiaKey = config.get<string>('CARTESIA_API_KEY');
    const requestedTts = config.get<string>('TTS_PROVIDER', 'gemini');
    const isProduction = config.get<string>('NODE_ENV') === 'production';
    const maxEntries = Number(config.get<string>('TTS_CACHE_MAX_ENTRIES', '200'));
    const ttlMinutes = Number(config.get<string>('TTS_CACHE_TTL_MINUTES', '720'));

    this.ttsCacheMaxEntries =
      Number.isFinite(maxEntries) && maxEntries >= 1 ? Math.floor(maxEntries) : 200;
    this.ttsCacheTtlMs =
      Number.isFinite(ttlMinutes) && ttlMinutes >= 1
        ? Math.floor(ttlMinutes) * 60_000
        : 720 * 60_000;

    this.ttsProvider =
      requestedTts === 'cartesia' && cartesiaKey ? 'cartesia' : 'gemini';
    const hasTtsKey =
      this.ttsProvider === 'cartesia' ? Boolean(cartesiaKey) : Boolean(geminiKey);
    const hasProviders = Boolean(geminiKey) && hasTtsKey;

    this.useMock = mode === 'mock' || (mode === 'auto' && !hasProviders);

    if (mode === 'real' && !hasProviders) {
      throw new Error(
        'VOICE_PROVIDER_MODE=real requires GEMINI_API_KEY and the selected TTS provider key',
      );
    }

    if (isProduction && !hasProviders && mode !== 'mock') {
      throw new Error('Voice providers must be configured in production');
    }

    this.logger.log(
      this.useMock
        ? 'Voice providers running in deterministic mock mode'
        : `Voice providers running with Gemini STT/chat and ${this.ttsProvider} TTS`,
    );
  }

  async converse(
    context: SceneConversationContext,
    userId?: string,
  ): Promise<AgentConversationResult> {
    if (this.useMock) {
      return this.mockConversation();
    }

    if (userId) {
      const durationSeconds = parseWavBuffer(context.audio)?.durationSeconds ?? 0;
      this.usage.consume(userId, { aiCalls: 1, transcribeSeconds: durationSeconds });
    }

    return this.gemini.converse(context);
  }

  async synthesize(
    text: string,
    language: SpeechLanguage = 'en',
    userId?: string,
  ): Promise<SynthesizedSpeech> {
    if (this.useMock) {
      return this.mockSpeech(text);
    }

    const cacheKey = `${this.ttsProvider}:${language}:${text}`;
    const cached = this.readCachedSpeech(cacheKey);

    if (cached) {
      this.logger.debug(
        `[tts-cache] hit provider=${this.ttsProvider} chars=${text.length}`,
      );
      return cached;
    }

    const pending = this.pendingSpeech.get(cacheKey);

    if (pending) {
      return pending;
    }

    if (userId) {
      this.usage.consume(userId, { ttsChars: text.length });
    }

    const request = this.createSpeech(text, language)
      .then((speech) => {
        this.storeCachedSpeech(cacheKey, speech);
        return speech;
      })
      .finally(() => {
        this.pendingSpeech.delete(cacheKey);
      });

    this.pendingSpeech.set(cacheKey, request);
    return request;
  }

  private createSpeech(text: string, language: SpeechLanguage) {
    if (this.ttsProvider === 'gemini') {
      return this.geminiTts.synthesize(text);
    }

    return this.cartesia.synthesize(text, language);
  }

  private readCachedSpeech(key: string): SynthesizedSpeech | null {
    const entry = this.speechCache.get(key);

    if (!entry) {
      return null;
    }

    if (entry.expiresAt <= Date.now()) {
      this.speechCache.delete(key);
      return null;
    }

    this.speechCache.delete(key);
    this.speechCache.set(key, entry);
    return entry.speech;
  }

  private storeCachedSpeech(key: string, speech: SynthesizedSpeech) {
    this.speechCache.delete(key);
    this.speechCache.set(key, {
      speech,
      expiresAt: Date.now() + this.ttsCacheTtlMs,
    });

    while (this.speechCache.size > this.ttsCacheMaxEntries) {
      const oldest = this.speechCache.keys().next().value;

      if (oldest === undefined) {
        break;
      }

      this.speechCache.delete(oldest);
    }
  }

  async synthesizeSegments(
    segments: SpokenSegment[],
    userId?: string,
  ): Promise<SynthesizedSpeech> {
    const parts = segments.filter((segment) => segment.text.trim().length > 0);

    if (parts.length === 0) {
      throw new Error('No hay texto para sintetizar.');
    }

    if (this.useMock) {
      return this.mergeSpeech(parts.map((segment) => this.mockSpeech(segment.text)));
    }

    if (this.ttsProvider === 'gemini') {
      const text = parts
        .map((segment) => segment.text.trim())
        .join(' <short pause> ');

      if (userId) {
        this.usage.consume(userId, { ttsChars: this.countSegmentChars(parts) });
      }

      return this.geminiTts.synthesize(text);
    }

    const synthesized = await Promise.all(
      parts.map((segment) => this.synthesize(segment.text, segment.language, userId)),
    );

    return this.mergeSpeech(synthesized);
  }

  async *streamSynthesize(
    segments: SpokenSegment[],
    signal?: AbortSignal,
    userId?: string,
  ): AsyncGenerator<SpeechChunk> {
    const parts = segments.filter((segment) => segment.text.trim().length > 0);

    if (parts.length === 0) {
      throw new Error('No hay texto para sintetizar.');
    }

    if (this.useMock) {
      const speech = this.mockSpeech(
        parts.map((segment) => segment.text.trim()).join(' '),
      );
      yield {
        data: Buffer.from(speech.audioBase64, 'base64'),
        sampleRate: speech.sampleRate,
      };
      return;
    }

    if (this.ttsProvider === 'gemini') {
      const text = parts
        .map((segment) => segment.text.trim())
        .join(' <short pause> ');

      if (userId) {
        this.usage.consume(userId, { ttsChars: this.countSegmentChars(parts) });
      }

      yield* this.geminiTts.streamSynthesize(text, signal);
      return;
    }

    for (const part of parts) {
      const speech = await this.synthesize(part.text, part.language, userId);
      yield {
        data: Buffer.from(speech.audioBase64, 'base64'),
        sampleRate: speech.sampleRate,
      };
    }
  }

  private countSegmentChars(parts: SpokenSegment[]): number {
    return parts.reduce((total, segment) => total + segment.text.trim().length, 0);
  }

  private mergeSpeech(parts: SynthesizedSpeech[]): SynthesizedSpeech {
    const sampleRate = parts[0]?.sampleRate ?? 24000;
    const pauseSeconds = 0.3;
    const silence = Buffer.alloc(Math.round(sampleRate * pauseSeconds) * 2);
    const chunks: Buffer[] = [];
    const wordTimestamps: WordTimestamp[] = [];
    let offset = 0;

    parts.forEach((part, index) => {
      if (index > 0) {
        chunks.push(silence);
        offset += pauseSeconds;
      }

      chunks.push(Buffer.from(part.audioBase64, 'base64'));

      for (const timestamp of part.wordTimestamps) {
        wordTimestamps.push({
          word: timestamp.word,
          start: Number((timestamp.start + offset).toFixed(3)),
          end: Number((timestamp.end + offset).toFixed(3)),
        });
      }

      offset += part.durationSeconds;
    });

    const audio = Buffer.concat(chunks);

    return {
      audioBase64: audio.toString('base64'),
      mimeType: `audio/pcm;rate=${sampleRate}`,
      sampleRate,
      durationSeconds: audio.length / (sampleRate * 2),
      wordTimestamps,
    };
  }

  async transcribe(
    audio: Buffer,
    mimeType: string,
    targetPhrase?: string,
    userId?: string,
  ): Promise<string> {
    if (this.useMock) {
      return targetPhrase?.trim() || 'I go to bed at eleven';
    }

    if (userId) {
      const durationSeconds = parseWavBuffer(audio)?.durationSeconds ?? 0;
      this.usage.consume(userId, { aiCalls: 1, transcribeSeconds: durationSeconds });
    }

    return this.gemini.transcribeAudio(audio, mimeType);
  }

  async translateToSpanish(text: string, userId?: string): Promise<string> {
    if (this.useMock) {
      return `Traducción de demostración: ${text}`;
    }

    if (userId) {
      this.usage.consume(userId, { aiCalls: 1 });
    }

    return this.gemini.translateToSpanish(text);
  }

  async lookupWord(
    term: string,
    sentence: string,
    sceneContext: string,
    userId?: string,
  ): Promise<WordLookup> {
    if (this.useMock) {
      return {
        term,
        lemma: term.toLowerCase(),
        translationEs: `Significado de “${term}” dentro de esta escena.`,
        ipa: null,
        meaningEs: 'Entrada de vocabulario de demostración.',
        exampleEn: `Here is how you could use “${term}” in a new sentence.`,
      };
    }

    if (userId) {
      this.usage.consume(userId, { aiCalls: 1 });
    }

    return this.gemini.lookupWord(term, sentence, sceneContext);
  }

  private mockConversation(): AgentConversationResult {
    const transcript = 'Hi, I am fine. I am from Venezuela. How are you?';

    return {
      transcript,
      reply:
        "Nice! Venezuela sounds great. I'm from Canada. What do you do for work?",
      feedback: {
        overallEs:
          'Buen intento: te presentaste y respondiste bien. En una llamada informal suena más natural usar la contracción “I’m”. Escucha la versión natural y repítela conmigo.',
        naturalVersion: "Hi, I'm good, thanks. I'm from Venezuela. How about you?",
        corrections: [
          {
            original: 'I am fine. I am from Venezuela.',
            better: "I'm good, thanks. I'm from Venezuela.",
            explanationEs:
              'En conversación, “I’m” suena más natural que “I am”, y “How about you?” devuelve la pregunta.',
          },
        ],
        pronunciationNotes: [
          {
            word: 'Venezuela',
            observationEs: 'Marca con claridad la sílaba “-zue-” y no comas la “-la” final.',
            practiceTipEs: 'Repite: “I’m from Venezuela”, alargando un poco la sílaba tónica.',
          },
        ],
        wordsToReview: [
          {
            term: 'How about you?',
            translationEs: '¿Y tú?',
          },
        ],
      },
    };
  }

  private mockSpeech(text: string): SynthesizedSpeech {
    const words = text
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const durationSeconds = Math.max(1.5, words.length * 0.32);
    const sampleRate = 24000;
    const frameCount = Math.ceil(durationSeconds * sampleRate);
    const audio = Buffer.alloc(frameCount * 2);
    const step = durationSeconds / Math.max(1, words.length);

    return {
      audioBase64: audio.toString('base64'),
      mimeType: `audio/pcm;rate=${sampleRate}`,
      sampleRate,
      durationSeconds,
      wordTimestamps: words.map((word, index) => ({
        word,
        start: Number((index * step).toFixed(3)),
        end: Number(((index + 1) * step).toFixed(3)),
      })),
    };
  }
}
