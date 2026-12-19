import type { CefrLevel } from '@/features/auth/auth.types';

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface SynthesizedSpeech {
  audioBase64: string;
  mimeType: string;
  sampleRate: number;
  wordTimestamps: WordTimestamp[];
  durationSeconds: number;
}

export type ScenarioCategory =
  | 'GREETINGS'
  | 'DAILY_LIFE'
  | 'SCHOOL'
  | 'FOOD'
  | 'WORK'
  | 'TECHNOLOGY';

export interface SceneSummary {
  id: string;
  slug: string;
  title: string;
  category: ScenarioCategory;
  cefrMin: CefrLevel;
  cefrMax: CefrLevel;
  contextEs: string;
  focusWordCount: number;
  agentName: string;
  agentRole: string;
}

export interface SceneTerm {
  id: string;
  term: string;
  translationEs: string;
  ipa: string | null;
  noteEs: string | null;
  position: number;
}

export interface SceneDetail {
  id: string;
  slug: string;
  title: string;
  category: ScenarioCategory;
  cefrMin: CefrLevel;
  cefrMax: CefrLevel;
  contextEs: string;
  agentName: string;
  agentRole: string;
  openingLine: string;
  learningGoals: string[];
  terms: SceneTerm[];
}

export interface SceneSessionStart {
  sessionId: string;
  sceneId: string;
  sceneTitle: string;
  category: ScenarioCategory;
  agentName: string;
  agentRole: string;
  level: CefrLevel;
  greeting: {
    text: string;
    audio: SynthesizedSpeech | null;
  };
  focusTerms: Array<{
    term: string;
    translationEs: string;
    ipa: string | null;
  }>;
}

export interface ConversationFeedback {
  overallEs: string;
  naturalVersion: string;
  corrections: Array<{
    original: string;
    better: string;
    explanationEs: string;
  }>;
  pronunciationNotes: Array<{
    word: string;
    observationEs: string;
    practiceTipEs: string;
  }>;
  wordsToReview: Array<{
    term: string;
    translationEs: string;
  }>;
}

export interface SceneTurn {
  turnId: string;
  sequence: number;
  userTranscript: string;
  agentReply: string;
  spokenText?: string;
  feedback: ConversationFeedback;
  audio: SynthesizedSpeech | null;
  canContinue: boolean;
}

export type SceneTurnMeta = Omit<SceneTurn, 'audio'>;

export type SceneTurnStreamEvent =
  | ({ type: 'turn' } & SceneTurnMeta)
  | { type: 'audio'; data: string; sampleRate: number }
  | { type: 'done'; durationSeconds: number; wordTimestamps: WordTimestamp[] }
  | { type: 'error'; message: string };

export interface SceneSessionSummary {
  sessionId: string;
  status: 'COMPLETED';
  durationSeconds: number;
  turnCount: number;
  correctionsCount: number;
  wordsToReviewCount: number;
}

export interface WordLookup {
  term: string;
  lemma: string;
  translationEs: string;
  ipa: string | null;
  meaningEs: string;
  exampleEn: string;
}

export interface SavedWord {
  id: string;
  term: string;
  translationEs: string;
  ipa: string | null;
  sceneId?: string | null;
  createdAt: string;
}
