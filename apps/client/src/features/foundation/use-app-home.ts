import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '@/features/auth/auth-provider';
import { useLearningSummary } from '@/features/learning/learning-api';
import {
  hasSeenOnboarding,
  markOnboardingSeen,
} from '@/features/onboarding/onboarding-storage';

function buildAchievements(input: {
  completed: number;
  currentStreak: number;
  due: number;
  hasEstimate: boolean;
}) {
  const { completed, currentStreak, due, hasEstimate } = input;

  return [
    {
      label: 'Primera lección',
      art: '/art/emoji/check_mark_button_3d.png',
      tone: 'module-mint',
      unlocked: completed >= 1,
    },
    {
      label: 'Racha 5',
      art: '/art/emoji/fire_3d.png',
      tone: 'module-peach',
      unlocked: currentStreak >= 5,
    },
    {
      label: 'Repaso al día',
      art: '/art/emoji/glowing_star_3d.png',
      tone: 'module-butter',
      unlocked: completed > 0 && due === 0,
    },
    {
      label: 'Nivel listo',
      art: '/art/emoji/1st_place_medal_3d.png',
      tone: 'module-lavender',
      unlocked: hasEstimate,
    },
  ] as const;
}

function progressPercentOf(completed: number, total: number): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100);
}

function selectHomeMetrics(summary: ReturnType<typeof useLearningSummary>) {
  const data = summary.data;

  if (!data) {
    return {
      data,
      hasEstimate: false,
      completed: 0,
      total: 0,
      due: 0,
      progressPercent: 0,
      week: [] as boolean[],
      currentStreak: 0,
    };
  }

  const completed = data.completedLessons ?? 0;
  const total = data.totalLessons ?? 0;
  const due = data.dueReviews ?? 0;
  const week = data.streak?.week ?? [];
  const currentStreak = data.streak?.current ?? 0;

  return {
    data,
    hasEstimate: Boolean(data.estimatedCefr),
    completed,
    total,
    due,
    progressPercent: progressPercentOf(completed, total),
    week,
    currentStreak,
  };
}

export function useAppHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const summary = useLearningSummary();

  if (!user) {
    return null;
  }

  const userId = user.id;
  const showOnboarding = !onboardingDismissed && !hasSeenOnboarding(userId);

  function dismissOnboarding() {
    markOnboardingSeen(userId);
    setOnboardingDismissed(true);
  }

  function startPlacement() {
    dismissOnboarding();
    navigate('/app/placement');
  }

  const metrics = selectHomeMetrics(summary);
  const achievements = buildAchievements(metrics);

  return {
    user,
    summary,
    showOnboarding,
    dismissOnboarding,
    startPlacement,
    ...metrics,
    achievements,
  };
}

export type AppHomeState = NonNullable<ReturnType<typeof useAppHome>>;
