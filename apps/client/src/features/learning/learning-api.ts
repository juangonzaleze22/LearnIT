import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authorizedRequest } from '@/features/auth/session';

import type {
  CompleteLessonResult,
  CurriculumPath,
  DueReviews,
  LearningSummary,
  LessonDetail,
  ReviewAnswer,
} from './types';

const learningKey = ['learning'] as const;

export function useLearningSummary() {
  return useQuery({
    queryKey: [...learningKey, 'summary'],
    queryFn: () => authorizedRequest<LearningSummary>('/curriculum/summary'),
  });
}

export function useCurriculumPath() {
  return useQuery({
    queryKey: [...learningKey, 'path'],
    queryFn: () => authorizedRequest<CurriculumPath>('/curriculum/path'),
  });
}

export function useLesson(lessonId: string | undefined) {
  return useQuery({
    queryKey: [...learningKey, 'lesson', lessonId],
    queryFn: () => authorizedRequest<LessonDetail>(`/curriculum/lessons/${lessonId}`),
    enabled: Boolean(lessonId),
    retry: false,
  });
}

export function useCompleteLesson(lessonId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (answers: Array<{ activityId: string; optionId: string }>) =>
      authorizedRequest<CompleteLessonResult>(`/curriculum/lessons/${lessonId}/complete`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...learningKey, 'summary'] }),
        queryClient.invalidateQueries({ queryKey: [...learningKey, 'path'] }),
        queryClient.invalidateQueries({ queryKey: [...learningKey, 'lesson', lessonId] }),
        queryClient.invalidateQueries({ queryKey: ['reviews'] }),
      ]);
    },
  });
}

export function useDueReviews() {
  return useQuery({
    queryKey: ['reviews', 'due'],
    queryFn: () => authorizedRequest<DueReviews>('/reviews/due'),
  });
}

export function useAnswerReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, optionId }: { cardId: string; optionId: string }) =>
      authorizedRequest<ReviewAnswer>(`/reviews/${cardId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ optionId }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [...learningKey, 'summary'] });
    },
  });
}
