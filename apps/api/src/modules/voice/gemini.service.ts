import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  GEMINI_RETRY_ATTEMPTS,
  isRetryableStatus,
  retryDelayMs,
  sleep,
} from '../../common/retry';
import type {
  GeneratedLibraryExplanation,
  GeneratedLibraryQuestion,
  LibraryTopicAiContext,
} from '../library/library.types';
import type {
  AgentConversationResult,
  ConversationFeedback,
  SceneConversationContext,
  WordLookup,
} from './voice.types';

interface GeminiResponse {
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
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(private readonly config: ConfigService) {}

  async converse(context: SceneConversationContext): Promise<AgentConversationResult> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const history = context.history
      .slice(-8)
      .map((turn) => `${turn.role === 'user' ? 'Learner' : 'Maya'}: ${turn.text}`)
      .join('\n');
    const prompt = [
      'You are Maya, a warm bilingual tutor who teaches English to Spanish speakers.',
      'The learner has just watched a scene and is now talking with you by voice. You receive their spoken audio.',
      'First, transcribe verbatim in English what the learner said into the "transcript" field. Transcribe exactly, without correcting it.',
      'Then respond to what the learner said. Stay in the context of the scene. Do not imitate or clone any actor.',
      'Your spoken turn is played in this order: overallEs (Spanish), then naturalVersion (English), then reply (English).',
      'Reply in English in at most two short sentences, then ask exactly one natural follow-up question. Keep it under 220 characters.',
      'Keep the whole spoken turn short: it is read aloud by a voice, and brevity sounds better and costs less.',
      `Learner level: ${context.level}. Scene: ${context.seriesTitle} — ${context.sceneTitle}.`,
      `Scene context for you: ${context.contextEs}`,
      `Your role: ${context.agentRole}.`,
      `Useful expressions from the scene: ${context.focusTerms.join(', ')}.`,
      `Conversation so far:\n${history || 'This is the first learner turn.'}`,
      'Also provide tutor feedback that will be read aloud in Spanish:',
      '- overallEs: the Spanish coaching note the learner will HEAR. At most two short spoken sentences, under 220 characters. Say what they did well or almost, then the single most important correction, and one practical pronunciation tip if it applies. Sound like a friendly tutor talking, not writing. Keep English words to a minimum. Do not mention scores. End with a short cue that leads into naturalVersion, like "Ahora escucha y repite."',
      '- naturalVersion: the corrected, natural English version of what they said, spoken right after overallEs. One short phrase, at most 10 words, that the learner can repeat after you. Never a long paraphrase.',
      '- corrections: at most two real corrections with explanationEs; empty if no meaningful correction.',
      '- pronunciationNotes: at most two qualitative observations based on the audio. Never give a numeric phonetic score. If evidence is insufficient, return an empty array.',
      '- wordsToReview: at most three useful English words or phrases from this exchange.',
      'Return JSON only, matching the requested schema.',
    ].join('\n');

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: context.audioMimeType,
                data: context.audio.toString('base64'),
              },
            },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.65,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            transcript: { type: 'STRING' },
            reply: { type: 'STRING' },
            feedback: {
              type: 'OBJECT',
              properties: {
                overallEs: { type: 'STRING' },
                naturalVersion: { type: 'STRING' },
                corrections: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      original: { type: 'STRING' },
                      better: { type: 'STRING' },
                      explanationEs: { type: 'STRING' },
                    },
                    required: ['original', 'better', 'explanationEs'],
                  },
                },
                pronunciationNotes: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      word: { type: 'STRING' },
                      observationEs: { type: 'STRING' },
                      practiceTipEs: { type: 'STRING' },
                    },
                    required: ['word', 'observationEs', 'practiceTipEs'],
                  },
                },
                wordsToReview: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      term: { type: 'STRING' },
                      translationEs: { type: 'STRING' },
                    },
                    required: ['term', 'translationEs'],
                  },
                },
              },
              required: [
                'overallEs',
                'naturalVersion',
                'corrections',
                'pronunciationNotes',
                'wordsToReview',
              ],
            },
          },
          required: ['transcript', 'reply', 'feedback'],
        },
      },
    };

    const response = await this.request(model, payload);
    const parsed = this.parseJson(this.extractText(response));

    if (!parsed || typeof parsed.reply !== 'string') {
      throw new ServiceUnavailableException('El coach no pudo generar una respuesta.');
    }

    return {
      transcript: typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '',
      reply: parsed.reply.trim(),
      feedback: this.normalizeFeedback(parsed.feedback),
    };
  }

  async transcribeAudio(audio: Buffer, mimeType: string): Promise<string> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const prompt = [
      'You are an English speech transcriber for pronunciation practice.',
      'Transcribe verbatim in English the speech in this audio.',
      'Do not correct grammar, do not translate, and do not add comments.',
      'If there is no intelligible speech, return an empty transcript.',
      'Return JSON only with a "transcript" field.',
    ].join('\n');

    const response = await this.request(model, {
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType,
                data: audio.toString('base64'),
              },
            },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            transcript: { type: 'STRING' },
          },
          required: ['transcript'],
        },
      },
    });
    const parsed = this.parseJson(this.extractText(response));

    return typeof parsed?.transcript === 'string' ? parsed.transcript.trim() : '';
  }

  async lookupWord(
    term: string,
    sentence: string,
    sceneContext: string,
  ): Promise<WordLookup> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const prompt = [
      'You are an English-Spanish learner dictionary.',
      `Word or phrase: "${term}"`,
      `Sentence: "${sentence}"`,
      `Scene context: ${sceneContext}`,
      'Return JSON only with: term, lemma, translationEs, ipa (IPA or null), meaningEs, exampleEn.',
      'Give the meaning used in this sentence, in Spanish, and one short natural English example.',
    ].join('\n');
    const response = await this.request(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            term: { type: 'STRING' },
            lemma: { type: 'STRING' },
            translationEs: { type: 'STRING' },
            ipa: { type: 'STRING', nullable: true },
            meaningEs: { type: 'STRING' },
            exampleEn: { type: 'STRING' },
          },
          required: ['term', 'lemma', 'translationEs', 'ipa', 'meaningEs', 'exampleEn'],
        },
      },
    });
    const parsed = this.parseJson(this.extractText(response));

    if (!parsed || typeof parsed.translationEs !== 'string') {
      throw new ServiceUnavailableException('No pudimos consultar esa palabra.');
    }

    return {
      term: typeof parsed.term === 'string' ? parsed.term : term,
      lemma: typeof parsed.lemma === 'string' ? parsed.lemma : term,
      translationEs: parsed.translationEs,
      ipa: typeof parsed.ipa === 'string' ? parsed.ipa : null,
      meaningEs: typeof parsed.meaningEs === 'string' ? parsed.meaningEs : '',
      exampleEn: typeof parsed.exampleEn === 'string' ? parsed.exampleEn : '',
    };
  }

  async explainLibraryTopic(
    context: LibraryTopicAiContext & { question: string },
  ): Promise<GeneratedLibraryExplanation> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const prompt = [
      'You are a friendly bilingual English tutor for Spanish speakers.',
      `Topic: ${context.title} (level ${context.cefrLevel}).`,
      `Topic summary: ${context.summary}`,
      `Study material:\n${context.contentSummary}`,
      `Student question: ${context.question}`,
      'Answer in clear Latin American Spanish, grounded in the study material.',
      'Keep answerEs under 900 characters: direct answer, one practical tip and at most one common mistake.',
      'Add one to three short English examples with their Spanish translation and IPA pronunciation.',
      'Return JSON only with fields answerEs and examples.',
    ].join('\n');
    const response = await this.request(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            answerEs: { type: 'STRING' },
            examples: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  en: { type: 'STRING' },
                  es: { type: 'STRING' },
                  ipa: { type: 'STRING' },
                },
                required: ['en', 'es', 'ipa'],
              },
            },
          },
          required: ['answerEs', 'examples'],
        },
      },
    });
    const parsed = this.parseJson(this.extractText(response));

    if (!parsed || typeof parsed.answerEs !== 'string' || !parsed.answerEs.trim()) {
      throw new ServiceUnavailableException('El tutor no pudo responder a tu duda.');
    }

    const examples = Array.isArray(parsed.examples)
      ? parsed.examples.flatMap((item) => {
          if (!item || typeof item !== 'object') {
            return [];
          }

          const example = item as Record<string, unknown>;

          if (typeof example.en !== 'string' || typeof example.es !== 'string') {
            return [];
          }

          return [
            {
              en: example.en.trim(),
              es: example.es.trim(),
              ipa: typeof example.ipa === 'string' ? example.ipa.trim() : '',
            },
          ];
        })
      : [];

    return { answerEs: parsed.answerEs.trim(), examples };
  }

  async generateLibraryQuiz(
    context: LibraryTopicAiContext & { count: number },
  ): Promise<GeneratedLibraryQuestion[]> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const prompt = [
      'You write English practice quizzes for Spanish speakers.',
      `Topic: ${context.title} (level ${context.cefrLevel}).`,
      `Topic summary: ${context.summary}`,
      `Study material:\n${context.contentSummary}`,
      `Create ${context.count} new multiple-choice questions that practice this topic.`,
      'Each question must have: prompt (short instruction in Spanish), question (the English sentence or task), four options with ids a, b, c and d (short answer texts), correctOptionId ("a" to "d") and explanation (in Spanish, under 220 characters).',
      'Only one option is correct. Do not repeat questions from the study material examples. Vary what each question tests.',
      'Return JSON only with a "questions" array.',
    ].join('\n');
    const response = await this.request(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.6,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            questions: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  prompt: { type: 'STRING' },
                  question: { type: 'STRING' },
                  options: {
                    type: 'ARRAY',
                    items: {
                      type: 'OBJECT',
                      properties: {
                        id: { type: 'STRING' },
                        text: { type: 'STRING' },
                      },
                      required: ['id', 'text'],
                    },
                  },
                  correctOptionId: { type: 'STRING' },
                  explanation: { type: 'STRING' },
                },
                required: [
                  'prompt',
                  'question',
                  'options',
                  'correctOptionId',
                  'explanation',
                ],
              },
            },
          },
          required: ['questions'],
        },
      },
    });
    const parsed = this.parseJson(this.extractText(response));
    const rawQuestions = Array.isArray(parsed?.questions) ? parsed.questions : [];
    const questions: GeneratedLibraryQuestion[] = rawQuestions.flatMap((item) => {
      if (!item || typeof item !== 'object') {
        return [];
      }

      const raw = item as Record<string, unknown>;
      const options = Array.isArray(raw.options)
        ? raw.options.flatMap((option) => {
            if (!option || typeof option !== 'object') {
              return [];
            }

            const value = option as Record<string, unknown>;

            if (
              typeof value.id !== 'string' ||
              typeof value.text !== 'string' ||
              !value.id.trim() ||
              !value.text.trim()
            ) {
              return [];
            }

            return [{ id: value.id.trim(), text: value.text.trim() }];
          })
        : [];
      const optionIds = new Set(options.map((option) => option.id));

      if (
        typeof raw.prompt !== 'string' ||
        typeof raw.question !== 'string' ||
        typeof raw.correctOptionId !== 'string' ||
        typeof raw.explanation !== 'string' ||
        options.length < 2 ||
        optionIds.size !== options.length ||
        !optionIds.has(raw.correctOptionId) ||
        !raw.prompt.trim() ||
        !raw.question.trim()
      ) {
        return [];
      }

      return [
        {
          prompt: raw.prompt.trim(),
          question: raw.question.trim(),
          options,
          correctOptionId: raw.correctOptionId,
          explanation: raw.explanation.trim() || 'Revisa la explicación del tema.',
        },
      ];
    });

    if (questions.length === 0) {
      throw new ServiceUnavailableException('No pudimos generar práctica extra.');
    }

    return questions.slice(0, context.count);
  }

  async translateToSpanish(text: string): Promise<string> {
    const model = this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
    const prompt = [
      'Translate the following English text into natural Latin American Spanish.',
      'Keep names, tone and meaning. Do not add explanations, quotes or notes.',
      `Text: ${text}`,
    ].join('\n');
    const response = await this.request(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
      },
    });
    const translated = this.extractText(response)
      .replace(/^["“”']+|["“”']+$/g, '')
      .trim();

    if (!translated) {
      throw new ServiceUnavailableException('No pudimos traducir el texto.');
    }

    return translated;
  }

  private async request(model: string, body: unknown): Promise<GeminiResponse> {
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
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60_000);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'x-goog-api-key': apiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!response.ok) {
          const detail = await response.text();

          if (isRetryableStatus(response.status) && attempt < GEMINI_RETRY_ATTEMPTS) {
            this.logger.warn(
              `[gemini] model=${model} status=${response.status} attempt=${attempt}; retrying`,
            );
            await sleep(retryDelayMs(attempt));
            continue;
          }

          this.logger.error(
            `[gemini] model=${model} status=${response.status}: ${detail.slice(0, 300)}`,
          );

          throw new ServiceUnavailableException(
            isRetryableStatus(response.status)
              ? 'El tutor está saturado ahora mismo. Inténtalo de nuevo en unos segundos.'
              : 'No pudimos conectar con el tutor.',
          );
        }

        const json = (await response.json()) as GeminiResponse;
        const usage = json.usageMetadata;

        this.logger.log(
          `[usage] gemini model=${model} inputTokens=${usage?.promptTokenCount ?? 0} outputTokens=${usage?.candidatesTokenCount ?? 0} totalTokens=${usage?.totalTokenCount ?? 0}`,
        );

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
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new ServiceUnavailableException(
      'El tutor está saturado ahora mismo. Inténtalo de nuevo en unos segundos.',
    );
  }

  private extractText(response: GeminiResponse): string {
    return (
      response.candidates?.[0]?.content?.parts
        ?.map((part) => part.text ?? '')
        .join('\n')
        .trim() ?? ''
    );
  }

  private parseJson(text: string): Record<string, unknown> | null {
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

  private normalizeFeedback(value: unknown): ConversationFeedback {
    const feedback =
      value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

    return {
      overallEs: typeof feedback.overallEs === 'string' ? feedback.overallEs : '',
      naturalVersion:
        typeof feedback.naturalVersion === 'string' ? feedback.naturalVersion : '',
      corrections: Array.isArray(feedback.corrections)
        ? feedback.corrections.flatMap((item) => {
            if (
              !item ||
              typeof item !== 'object' ||
              typeof (item as Record<string, unknown>).original !== 'string' ||
              typeof (item as Record<string, unknown>).better !== 'string' ||
              typeof (item as Record<string, unknown>).explanationEs !== 'string'
            ) {
              return [];
            }

            const correction = item as Record<string, string>;
            return [
              {
                original: correction.original,
                better: correction.better,
                explanationEs: correction.explanationEs,
              },
            ];
          })
        : [],
      pronunciationNotes: Array.isArray(feedback.pronunciationNotes)
        ? feedback.pronunciationNotes.flatMap((item) => {
            if (
              !item ||
              typeof item !== 'object' ||
              typeof (item as Record<string, unknown>).word !== 'string' ||
              typeof (item as Record<string, unknown>).observationEs !== 'string' ||
              typeof (item as Record<string, unknown>).practiceTipEs !== 'string'
            ) {
              return [];
            }

            const note = item as Record<string, string>;
            return [
              {
                word: note.word,
                observationEs: note.observationEs,
                practiceTipEs: note.practiceTipEs,
              },
            ];
          })
        : [],
      wordsToReview: Array.isArray(feedback.wordsToReview)
        ? feedback.wordsToReview.flatMap((item) => {
            if (
              !item ||
              typeof item !== 'object' ||
              typeof (item as Record<string, unknown>).term !== 'string' ||
              typeof (item as Record<string, unknown>).translationEs !== 'string'
            ) {
              return [];
            }

            const word = item as Record<string, string>;
            return [{ term: word.term, translationEs: word.translationEs }];
          })
        : [],
    };
  }
}
