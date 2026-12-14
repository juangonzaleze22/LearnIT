import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authorizedRequest } from '@/features/auth/session';

import type {
  AiExplanation,
  AiQuiz,
  CompleteAiQuizResult,
  CompleteLibraryResult,
  LibraryAnswerPayload,
  LibraryCatalog,
  LibraryCheckResult,
  LibraryTopicDetail,
} from './types';

const libraryKey = ['library'] as const;

export function useLibraryCatalog() {
  return useQuery({
    queryKey: [...libraryKey, 'catalog'],
    queryFn: () => authorizedRequest<LibraryCatalog>('/library/topics'),
    staleTime: 0,
  });
}

export function useLibraryTopic(slug: string | undefined) {
  return useQuery({
    queryKey: [...libraryKey, 'topic', slug],
    queryFn: () =>
      authorizedRequest<LibraryTopicDetail>(`/library/topics/${encodeURIComponent(slug ?? '')}`),
    enabled: Boolean(slug),
    retry: false,
  });
}

export function useToggleLibraryFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (slug: string) =>
      authorizedRequest<{ topicId: string; favorite: boolean }>(
        `/library/topics/${encodeURIComponent(slug)}/favorite`,
        { method: 'POST' },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: [...libraryKey] });
    },
  });
}

export function useCheckLibraryAnswer(slug: string | undefined) {
  return useMutation({
    mutationFn: (answer: LibraryAnswerPayload) =>
      authorizedRequest<LibraryCheckResult>(
        `/library/topics/${encodeURIComponent(slug ?? '')}/check`,
        {
          method: 'POST',
          body: JSON.stringify(answer),
        },
      ),
  });
}

export function useCompleteLibraryTopic(slug: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      answers: LibraryAnswerPayload[];
      firstAnswers: LibraryAnswerPayload[];
    }) =>
      authorizedRequest<CompleteLibraryResult>(
        `/library/topics/${encodeURIComponent(slug ?? '')}/complete`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: [...libraryKey] }),
        queryClient.invalidateQueries({ queryKey: ['reviews'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}

export function useAskLibraryTutor(slug: string | undefined) {
  return useMutation({
    mutationFn: (question: string) =>
      authorizedRequest<AiExplanation>(
        `/library/topics/${encodeURIComponent(slug ?? '')}/ai/explain`,
        {
          method: 'POST',
          body: JSON.stringify({ question }),
        },
      ),
  });
}

export function useGenerateLibraryQuiz(slug: string | undefined) {
  return useMutation({
    mutationFn: () =>
      authorizedRequest<AiQuiz>(
        `/library/topics/${encodeURIComponent(slug ?? '')}/ai/quiz`,
        { method: 'POST' },
      ),
  });
}

export function useCheckAiQuizAnswer(quizId: string | undefined) {
  return useMutation({
    mutationFn: (answer: LibraryAnswerPayload) =>
      authorizedRequest<LibraryCheckResult>(
        `/library/ai-quizzes/${encodeURIComponent(quizId ?? '')}/check`,
        {
          method: 'POST',
          body: JSON.stringify(answer),
        },
      ),
  });
}

export function useCompleteAiQuiz(quizId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: {
      answers: LibraryAnswerPayload[];
      firstAnswers: LibraryAnswerPayload[];
    }) =>
      authorizedRequest<CompleteAiQuizResult>(
        `/library/ai-quizzes/${encodeURIComponent(quizId ?? '')}/complete`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reviews'] }),
        queryClient.invalidateQueries({ queryKey: ['learning'] }),
      ]);
    },
  });
}
