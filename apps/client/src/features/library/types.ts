import type { CefrLevel } from '@/features/auth/auth.types';
import type {
  ActivityFormat,
  ActivityType,
  ExerciseContent,
  MatchPairAnswer,
} from '@/features/learning/types';

export type LibraryProgressStatus = 'IN_PROGRESS' | 'COMPLETED';

export interface LibraryExample {
  en: string;
  es: string;
  ipa: string;
  note?: string;
}

export type LibraryBlock =
  | { kind: 'concept'; title?: string; text: string }
  | { kind: 'rule'; title?: string; formula: string; detail?: string }
  | { kind: 'table'; title?: string; headers: string[]; rows: string[][] }
  | { kind: 'examples'; title?: string; items: LibraryExample[] }
  | { kind: 'list'; title?: string; items: string[] }
  | { kind: 'tip'; text: string }
  | { kind: 'mistake'; wrong: string; right: string; note: string };

export interface LibraryContent {
  intro: string;
  blocks: LibraryBlock[];
}

export interface LibraryCatalogSummary {
  totalTopics: number;
  completedTopics: number;
  startedTopics: number;
  favoriteTopics: number;
}

export interface LibraryTopicSummary {
  id: string;
  slug: string;
  title: string;
  summary: string;
  cefrLevel: CefrLevel;
  category: string;
  icon: string | null;
  estimatedMinutes: number;
  questionCount: number;
  status: LibraryProgressStatus | null;
  bestScore: number | null;
  favorite: boolean;
}

export interface LibraryCatalog {
  summary: LibraryCatalogSummary;
  categories: string[];
  topics: LibraryTopicSummary[];
}

export interface LibraryQuestionView {
  id: string;
  code: string;
  type: ActivityType;
  format: ActivityFormat;
  position: number;
  content: ExerciseContent;
}

export interface LibraryTopicDetail {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  cefrLevel: CefrLevel;
  category: string;
  icon: string | null;
  estimatedMinutes: number;
  favorite: boolean;
  content: LibraryContent;
  questions: LibraryQuestionView[];
  progress: {
    status: LibraryProgressStatus | null;
    bestScore: number | null;
    lastScore: number | null;
    attempts: number;
  };
}

export interface LibraryAnswerPayload {
  questionId: string;
  optionId?: string;
  words?: string[];
  matches?: MatchPairAnswer[];
}

export interface LibraryCheckResult {
  isCorrect: boolean;
  explanation: string | null;
}

export interface LibraryFeedback {
  questionId: string;
  isCorrect: boolean;
  firstIsCorrect?: boolean;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  selectedWords: string[] | null;
  correctWords: string[] | null;
  selectedMatches: MatchPairAnswer[] | null;
  correctMatches: MatchPairAnswer[] | null;
  firstSelectedOptionId?: string | null;
  firstSelectedWords?: string[] | null;
  firstSelectedMatches?: MatchPairAnswer[] | null;
  explanation: string;
}

export interface LibraryQuizResult {
  score: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  feedback: LibraryFeedback[];
}

export interface CompleteLibraryResult extends LibraryQuizResult {
  topicId: string;
  slug: string;
  bestScore: number;
  attempts: number;
  nextTopic: {
    id: string;
    slug: string;
    title: string;
    cefrLevel: CefrLevel;
  } | null;
}

export interface AiExplanation {
  answerEs: string;
  examples: Array<{ en: string; es: string; ipa: string }>;
}

export interface AiQuiz {
  quizId: string;
  topicSlug: string;
  questions: LibraryQuestionView[];
}

export interface CompleteAiQuizResult extends LibraryQuizResult {
  quizId: string;
  topicSlug: string;
}
