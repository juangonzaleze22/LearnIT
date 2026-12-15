import { useParams } from 'react-router-dom';

import { ApiError } from '@/features/auth/auth-api';
import { LessonQuestionView } from '@/features/learning/lesson-question-view';
import {
  LessonEmptyState,
  LessonErrorView,
  LessonLoading,
  RetryIntro,
} from '@/features/learning/lesson-screens';
import { LessonSummary } from '@/features/learning/lesson-summary-view';
import { useLessonRunner } from '@/features/learning/use-lesson-runner';

export function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  return <LessonContent key={lessonId ?? 'missing'} lessonId={lessonId} />;
}

function LessonContent({ lessonId }: { lessonId: string | undefined }) {
  const runner = useLessonRunner(lessonId);
  const { lesson, state, activities, resetLesson, startRetry } = runner;

  if (lesson.isPending) {
    return <LessonLoading />;
  }

  if (lesson.isError) {
    const isLocked = lesson.error instanceof ApiError && lesson.error.status === 403;
    return <LessonErrorView isLocked={isLocked} onRetry={() => void lesson.refetch()} />;
  }

  if (!lesson.data) {
    return null;
  }

  if (activities.length === 0) {
    return <LessonEmptyState />;
  }

  if (state.phase === 'summary' && state.result) {
    return (
      <LessonSummary result={state.result} activities={activities} onRetry={resetLesson} />
    );
  }

  if (state.phase === 'retry-intro') {
    return <RetryIntro retryCount={state.retryActivities.length} onStart={startRetry} />;
  }

  return <LessonQuestionView runner={runner} />;
}
