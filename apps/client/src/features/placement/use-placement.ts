import { useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import { useState } from 'react';

import { ApiError } from '@/features/auth/auth-api';
import type { PlacementAnswer, PlacementItem } from '@/features/learning/types';
import { answerPlacement, startPlacement } from '@/features/placement/placement-api';

export type PlacementStage = 'intro' | 'loading' | 'question' | 'result';

export function usePlacement() {
  const queryClient = useQueryClient();
  const reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<PlacementStage>('intro');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [item, setItem] = useState<PlacementItem | null>(null);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<PlacementAnswer | null>(null);
  const [result, setResult] = useState<PlacementAnswer['result']>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleStart() {
    setStage('loading');
    setError(null);
    setFeedback(null);
    setSelectedOption(null);
    setResult(null);

    try {
      const session = await startPlacement();

      if (!session.item) {
        throw new Error('No hay preguntas disponibles.');
      }

      setSessionId(session.id);
      setItem(session.item);
      setQuestionNumber(session.questionNumber);
      setStage('question');
    } catch (startError) {
      setError(
        startError instanceof ApiError
          ? startError.message
          : 'No pudimos iniciar el diagnóstico.',
      );
      setStage('intro');
    }
  }

  async function handleAnswer() {
    if (!sessionId || !item || !selectedOption) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await answerPlacement(sessionId, item.id, selectedOption);
      setFeedback(response);

      if (response.result) {
        setResult(response.result);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['learning'] }),
          queryClient.invalidateQueries({ queryKey: ['reviews'] }),
        ]);
      }
    } catch (answerError) {
      setError(
        answerError instanceof ApiError
          ? answerError.message
          : 'No pudimos comprobar tu respuesta.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleNext() {
    if (result) {
      setStage('result');
      return;
    }

    if (feedback?.nextItem) {
      setItem(feedback.nextItem);
      setQuestionNumber((current) => current + 1);
      setSelectedOption(null);
      setFeedback(null);
    }
  }

  return {
    reducedMotion,
    stage,
    item,
    questionNumber,
    selectedOption,
    setSelectedOption,
    feedback,
    result,
    error,
    submitting,
    handleStart,
    handleAnswer,
    handleNext,
  };
}

export type PlacementState = ReturnType<typeof usePlacement>;
