import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type {
  GeneratedLibraryExplanation,
  GeneratedLibraryQuestion,
  LibraryTopicAiContext,
} from '../library/library.types';
import { GeminiClient } from './gemini.client';
import {
  normalizeConversationFeedback,
  normalizeLibraryExamples,
  normalizeLibraryQuestions,
} from './gemini.parsers';
import type {
  AgentConversationResult,
  SceneConversationContext,
  WordLookup,
} from './voice.types';

const CONVERSATION_RESPONSE_SCHEMA = {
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
};

@Injectable()
export class GeminiService {
  constructor(
    private readonly config: ConfigService,
    private readonly client: GeminiClient,
  ) {}

  async converse(context: SceneConversationContext): Promise<AgentConversationResult> {
    const model = this.chatModel();
    const history = context.history
      .slice(-8)
      .map(
        (turn) =>
          `${turn.role === 'user' ? 'Learner' : context.agentName}: ${turn.text}`,
      )
      .join('\n');
    const goals =
      context.learningGoals.length > 0
        ? context.learningGoals.join('; ')
        : 'natural everyday English';
    const prompt = [
      `You are ${context.agentName}, a warm bilingual English tutor for Spanish speakers.`,
      'You are on a phone call with the learner to practice a real-life English scenario. You receive their spoken audio.',
      'First, transcribe verbatim in English what the learner said into the "transcript" field. Keep mistakes; do not correct them.',
      `Scenario: ${context.sceneTitle} (${context.category}).`,
      `Situation: ${context.contextEs}`,
      `Learning goals for the call: ${goals}.`,
      `Useful expressions for this scenario: ${context.focusTerms.join(', ')}.`,
      `Your role in the call: ${context.agentRole}. Do not imitate or clone any real person or actor.`,
      `Adapt your vocabulary, grammar and sentence length to CEFR level ${context.level}: simple and clear for A1-A2, more natural for B1+.`,
      'Continue the phone call naturally from the conversation so far, staying in this scenario. Never mention a video, scene, script or lesson.',
      'Then respond to what the learner said. React briefly in English in at most two short sentences and ask exactly one natural follow-up question. Keep the reply under 220 characters.',
      'If the learner said nothing intelligible, gently guide them with a simpler question from the scenario.',
      'Your spoken turn is played in this order: overallEs (Spanish), then naturalVersion (English), then reply (English).',
      'Keep the whole spoken turn short: it is read aloud by a voice, and brevity sounds better and costs less.',
      `Conversation so far:\n${history || 'This is the first learner turn after your opening line.'}`,
      'Also provide tutor feedback that will be read aloud in Spanish:',
      '- overallEs: the Spanish coaching note the learner will HEAR. At most two short spoken sentences, under 220 characters. Say what they did well or almost, then the single most important correction (a wrong word, grammar or pronunciation issue), and how to sound more natural if it applies. Sound like a friendly tutor talking, not writing. Keep English words to a minimum. Do not mention scores. End with a short cue that leads into naturalVersion, like "Ahora escucha y repite."',
      '- naturalVersion: the corrected, natural English version of what the learner said, spoken right after overallEs. One short phrase, at most 10 words, that the learner can repeat after you. Never a long paraphrase.',
      '- corrections: at most two real corrections of wrong words or grammar with explanationEs; empty if no meaningful correction.',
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
        responseSchema: CONVERSATION_RESPONSE_SCHEMA,
      },
    };

    const parsed = await this.client.requestJson(model, payload);

    if (!parsed || typeof parsed.reply !== 'string') {
      throw new ServiceUnavailableException('El coach no pudo generar una respuesta.');
    }

    return {
      transcript: typeof parsed.transcript === 'string' ? parsed.transcript.trim() : '',
      reply: parsed.reply.trim(),
      feedback: normalizeConversationFeedback(parsed.feedback),
    };
  }

  async transcribeAudio(audio: Buffer, mimeType: string): Promise<string> {
    const model = this.chatModel();
    const prompt = [
      'You are an English speech transcriber for pronunciation practice.',
      'Transcribe verbatim in English the speech in this audio.',
      'Do not correct grammar, do not translate, and do not add comments.',
      'If there is no intelligible speech, return an empty transcript.',
      'Return JSON only with a "transcript" field.',
    ].join('\n');

    const parsed = await this.client.requestJson(model, {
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

    return typeof parsed?.transcript === 'string' ? parsed.transcript.trim() : '';
  }

  async lookupWord(
    term: string,
    sentence: string,
    sceneContext: string,
  ): Promise<WordLookup> {
    const model = this.chatModel();
    const prompt = [
      'You are an English-Spanish learner dictionary.',
      `Word or phrase: "${term}"`,
      `Sentence: "${sentence}"`,
      `Scene context: ${sceneContext}`,
      'Return JSON only with: term, lemma, translationEs, ipa (IPA or null), meaningEs, exampleEn.',
      'Give the meaning used in this sentence, in Spanish, and one short natural English example.',
    ].join('\n');
    const parsed = await this.client.requestJson(model, {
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
    const model = this.chatModel();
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
    const parsed = await this.client.requestJson(model, {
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

    if (!parsed || typeof parsed.answerEs !== 'string' || !parsed.answerEs.trim()) {
      throw new ServiceUnavailableException('El tutor no pudo responder a tu duda.');
    }

    return {
      answerEs: parsed.answerEs.trim(),
      examples: normalizeLibraryExamples(parsed),
    };
  }

  async generateLibraryQuiz(
    context: LibraryTopicAiContext & { count: number },
  ): Promise<GeneratedLibraryQuestion[]> {
    const model = this.chatModel();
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
    const parsed = await this.client.requestJson(model, {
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
    const questions = normalizeLibraryQuestions(parsed);

    if (questions.length === 0) {
      throw new ServiceUnavailableException('No pudimos generar práctica extra.');
    }

    return questions.slice(0, context.count);
  }

  async translateToSpanish(text: string): Promise<string> {
    const model = this.chatModel();
    const prompt = [
      'Translate the following English text into natural Latin American Spanish.',
      'Keep names, tone and meaning. Do not add explanations, quotes or notes.',
      `Text: ${text}`,
    ].join('\n');
    const response = await this.client.request(model, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
      },
    });
    const translated = this.client
      .extractText(response)
      .replace(/^["“”']+|["“”']+$/g, '')
      .trim();

    if (!translated) {
      throw new ServiceUnavailableException('No pudimos traducir el texto.');
    }

    return translated;
  }

  private chatModel(): string {
    return this.config.get<string>('GEMINI_CHAT_MODEL', 'gemini-3.5-flash-lite');
  }
}
