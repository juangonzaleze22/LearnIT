import type { CefrLevel } from '@/features/auth/auth.types';

export type LessonStatus = 'LOCKED' | 'UNLOCKED' | 'IN_PROGRESS' | 'COMPLETED';
export type ActivityType = 'VOCABULARY' | 'GRAMMAR' | 'LISTENING' | 'READING';
export type ActivityFormat =
  | 'MULTIPLE_CHOICE'
  | 'LISTEN_SELECT'
  | 'IMAGE_SELECT'
  | 'WORD_BANK'
  | 'MATCH_PAIRS'
  | 'PRONUNCIATION';

export interface LearningSummary {
  estimatedCefr: CefrLevel | null;
  totalLessons: number;
  completedLessons: number;
  dueReviews: number;
  streak: {
    current: number;
    week: boolean[];
  };
  currentLesson: {
    id: string;
    slug: string;
    title: string;
    cefrLevel: CefrLevel;
    sectionTitle: string;
  } | null;
}

export interface PathLesson {
  id: string;
  slug: string;
  title: string;
  description: string;
  position: number;
  estimatedMinutes: number;
  activityCount: number;
  status: LessonStatus;
  bestScore: number | null;
}

export interface PathUnit {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string | null;
  icon: string | null;
  position: number;
  lessons: PathLesson[];
}

export interface PathSection {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  cefrLevel: CefrLevel;
  position: number;
  completedLessons: number;
  totalLessons: number;
  units: PathUnit[];
}

export interface CurriculumPath {
  estimatedCefr: CefrLevel | null;
  sections: PathSection[];
}

export interface ChoiceOption {
  id: string;
  text: string;
  audioText?: string;
  image?: string;
}

export interface ActivityContent {
  prompt: string;
  question: string;
  options: ChoiceOption[];
  audioText?: string;
  hint?: string;
}

export interface WordBankContent {
  prompt: string;
  question: string;
  words: ChoiceOption[];
  hint?: string;
}

export interface PronunciationContent {
  prompt: string;
  targetPhrase: string;
  translationEs: string | null;
  audioText: string | null;
  hint?: string;
}

export interface MatchPair {
  id: string;
  left: string;
  right: string;
}

export interface MatchPairsContent {
  prompt: string;
  pairs: MatchPair[];
  hint?: string;
}

export interface MatchPairAnswer {
  leftId: string;
  rightId: string;
}

export type ExerciseContent =
  | ActivityContent
  | WordBankContent
  | PronunciationContent
  | MatchPairsContent;

export function isChoiceContent(content: ExerciseContent): content is ActivityContent {
  return 'options' in content;
}

export function isWordBankContent(content: ExerciseContent): content is WordBankContent {
  return 'words' in content;
}

export function isPronunciationContent(
  content: ExerciseContent,
): content is PronunciationContent {
  return 'targetPhrase' in content;
}

export function isMatchPairsContent(
  content: ExerciseContent,
): content is MatchPairsContent {
  return 'pairs' in content;
}

export interface LessonActivityView {
  id: string;
  code: string;
  type: ActivityType;
  format: ActivityFormat;
  position: number;
  content: ExerciseContent;
}

export interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  status: LessonStatus;
  bestScore: number | null;
  section: {
    id: string;
    title: string;
    cefrLevel: CefrLevel;
  };
  unit: {
    id: string;
    title: string;
  };
  activities: LessonActivityView[];
}

export interface LessonFeedback {
  activityId: string;
  isCorrect: boolean;
  firstIsCorrect?: boolean;
  selectedOptionId: string | null;
  correctOptionId: string | null;
  selectedWords?: string[] | null;
  correctWords?: string[] | null;
  selectedMatches?: MatchPairAnswer[] | null;
  correctMatches?: MatchPairAnswer[] | null;
  firstSelectedOptionId?: string | null;
  firstSelectedWords?: string[] | null;
  firstSelectedMatches?: MatchPairAnswer[] | null;
  explanation: string;
}

export interface CheckAnswerResult {
  isCorrect: boolean;
  explanation: string | null;
}

export interface LessonAnswerPayload {
  activityId: string;
  optionId?: string;
  words?: string[];
  matches?: MatchPairAnswer[];
}

export interface CompleteLessonResult {
  lessonId: string;
  score: number;
  bestScore: number;
  passed: boolean;
  correctCount: number;
  totalCount: number;
  attempts: number;
  feedback: LessonFeedback[];
  nextLesson: {
    id: string;
    title: string;
    cefrLevel: CefrLevel;
  } | null;
}

export interface PlacementItem {
  id: string;
  skill: string;
  cefrLevel: CefrLevel;
  content: ActivityContent;
}

export interface PlacementStart {
  id: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  questionNumber: number;
  totalQuestions: number;
  item: PlacementItem | null;
  result: null;
}

export interface PlacementAnswer {
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
  questionNumber: number;
  totalQuestions: number;
  nextItem: PlacementItem | null;
  result: {
    estimatedCefr: CefrLevel;
    correctCount: number;
    totalQuestions: number;
  } | null;
}

export interface ReviewCardView {
  id: string;
  skillKey: string;
  dueAt: string;
  prompt: string;
  question: string;
  options: ChoiceOption[];
  audioText?: string | null;
  explanation: string;
}

export interface DueReviews {
  due: number;
  cards: ReviewCardView[];
}

export interface ReviewAnswer {
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
  nextDueAt: string;
  remainingDue: number;
}
