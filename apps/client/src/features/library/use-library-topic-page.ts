import { useState, type FormEvent } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import {
  useAskLibraryTutor,
  useCheckAiQuizAnswer,
  useCheckLibraryAnswer,
  useCompleteAiQuiz,
  useCompleteLibraryTopic,
  useGenerateLibraryQuiz,
  useLibraryTopic,
  useToggleLibraryFavorite,
} from '@/features/library/library-api';
import type { AiQuiz } from '@/features/library/types';

export function useLibraryTopicPage(slug: string | undefined) {
  const topic = useLibraryTopic(slug);
  const checkAnswer = useCheckLibraryAnswer(slug);
  const completeTopic = useCompleteLibraryTopic(slug);
  const askTutor = useAskLibraryTutor(slug);
  const generateQuiz = useGenerateLibraryQuiz(slug);
  const toggleFavorite = useToggleLibraryFavorite();
  const [mode, setMode] = useState<'read' | 'quiz' | 'ai'>('read');
  const [nextTopic, setNextTopic] = useState<{ slug: string; title: string } | null>(null);
  const [aiQuiz, setAiQuiz] = useState<AiQuiz | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorError, setTutorError] = useState<string | null>(null);
  const checkAi = useCheckAiQuizAnswer(aiQuiz?.quizId);
  const completeAi = useCompleteAiQuiz(aiQuiz?.quizId);

  async function handleCheckAnswer(payload: {
    questionId: string;
    optionId?: string;
    words?: string[];
    matches?: Array<{ leftId: string; rightId: string }>;
  }) {
    return checkAnswer.mutateAsync(payload);
  }

  async function handleCompleteTopic(payload: {
    answers: Parameters<typeof completeTopic.mutateAsync>[0]['answers'];
    firstAnswers: Parameters<typeof completeTopic.mutateAsync>[0]['firstAnswers'];
  }) {
    const response = await completeTopic.mutateAsync(payload);
    setNextTopic(response.nextTopic);
    return response;
  }

  async function startAiQuiz() {
    setAiError(null);
    setAiQuiz(null);
    setMode('ai');

    try {
      setAiQuiz(await generateQuiz.mutateAsync());
    } catch (error) {
      setAiError(
        error instanceof ApiError
          ? error.message
          : 'No pudimos preparar la práctica extra.',
      );
    }
  }

  async function handleAskTutor(event: FormEvent) {
    event.preventDefault();

    if (tutorQuestion.trim().length < 3 || askTutor.isPending) {
      return;
    }

    setTutorError(null);

    try {
      await askTutor.mutateAsync(tutorQuestion.trim());
    } catch (error) {
      setTutorError(
        error instanceof ApiError ? error.message : 'No pudimos contactar al tutor.',
      );
    }
  }

  function backToRead() {
    setMode('read');
    setAiQuiz(null);
  }

  return {
    topic,
    checkAnswer,
    completeTopic,
    askTutor,
    generateQuiz,
    toggleFavorite,
    mode,
    setMode,
    nextTopic,
    aiQuiz,
    aiError,
    tutorQuestion,
    setTutorQuestion,
    tutorError,
    checkAi,
    completeAi,
    handleCheckAnswer,
    handleCompleteTopic,
    startAiQuiz,
    handleAskTutor,
    backToRead,
  };
}

export type LibraryTopicPageState = ReturnType<typeof useLibraryTopicPage>;
