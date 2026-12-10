import type { CefrLevel } from '@/features/auth/auth.types';

export type LessonStatus = 'LOCKED' | 'UNLOCKED' | 'IN_PROGRESS' | 'COMPLETED';
export type ActivityType = 'VOCABULARY' | 'GRAMMAR' | 'LISTENING' | 'READING';

export interface LearningSummary {
  estimatedCefr: CefrLevel | null;
  totalLessons: number;
  completedLessons: number;
  dueReviews: number;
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
}

export interface ActivityContent {
  prompt: string;
  question: string;
  options: ChoiceOption[];
}

export interface LessonActivityView {
  id: string;
  code: string;
  type: ActivityType;
  position: number;
  content: ActivityContent;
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
  selectedOptionId: string;
  correctOptionId: string;
  explanation: string;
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
