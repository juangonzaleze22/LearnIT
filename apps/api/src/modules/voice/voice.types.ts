export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export type SpeechLanguage = 'en' | 'es';

export interface SpokenSegment {
  text: string;
  language: SpeechLanguage;
}

export interface SynthesizedSpeech {
  audioBase64: string;
  mimeType: string;
  sampleRate: number;
  wordTimestamps: WordTimestamp[];
  durationSeconds: number;
}

export interface SpeechChunk {
  data: Buffer;
  sampleRate: number;
}

export interface ConversationHistoryItem {
  role: 'user' | 'agent';
  text: string;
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

export interface AgentConversationResult {
  transcript: string;
  reply: string;
  feedback: ConversationFeedback;
}

export interface SceneConversationContext {
  sceneTitle: string;
  category: string;
  contextEs: string;
  learningGoals: string[];
  agentName: string;
  agentRole: string;
  level: string;
  focusTerms: string[];
  audio: Buffer;
  audioMimeType: string;
  history: ConversationHistoryItem[];
}

export interface WordLookup {
  term: string;
  lemma: string;
  translationEs: string;
  ipa: string | null;
  meaningEs: string;
  exampleEn: string;
}
