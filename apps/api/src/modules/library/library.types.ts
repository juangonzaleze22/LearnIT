export interface GeneratedLibraryExample {
  en: string;
  es: string;
  ipa: string;
}

export interface GeneratedLibraryExplanation {
  answerEs: string;
  examples: GeneratedLibraryExample[];
}

export interface GeneratedLibraryQuestion {
  question: string;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
}

export interface AiQuizQuestion {
  id: string;
  code: string;
  type: 'GRAMMAR' | 'VOCABULARY' | 'LISTENING' | 'READING';
  format: 'MULTIPLE_CHOICE';
  position: number;
  content: {
    prompt: string;
    question: string;
    options: Array<{ id: string; text: string }>;
  };
  correctAnswer: {
    optionId: string;
  };
  explanation: string;
}

export interface LibraryTopicAiContext {
  title: string;
  summary: string;
  cefrLevel: string;
  contentSummary: string;
}
