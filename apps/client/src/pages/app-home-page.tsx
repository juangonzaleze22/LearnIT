import { InlineError } from '@/components/inline-error';
import {
  AchievementsSection,
  ArenaBanner,
  ContinueCard,
  SummaryCard,
} from '@/features/foundation/app-home-cards';
import {
  HomeHeader,
  ModulesSection,
  WeekStreak,
} from '@/features/foundation/app-home-parts';
import { useAppHome } from '@/features/foundation/use-app-home';
import { OnboardingModal } from '@/features/onboarding/onboarding-modal';

export function AppHomePage() {
  const state = useAppHome();

  if (!state) {
    return null;
  }

  return (
    <>
      <div className="space-y-8">
        <HomeHeader state={state} />

        {state.summary.isError ? (
          <InlineError
            title="No pudimos cargar tu progreso"
            error={state.summary.error}
            onRetry={() => void state.summary.refetch()}
            retrying={state.summary.isFetching}
          />
        ) : null}

        <div className="animate-rise">
          <WeekStreak current={state.currentStreak} week={state.week} />
        </div>

        <ModulesSection state={state} />
        <ArenaBanner />

        <section className="animate-rise-delayed grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
          <ContinueCard state={state} />
          <SummaryCard state={state} />
        </section>

        <AchievementsSection state={state} />
      </div>

      <OnboardingModal
        open={state.showOnboarding}
        displayName={state.user.displayName}
        hasLevel={Boolean(state.user.estimatedCefr)}
        onDismiss={state.dismissOnboarding}
        onStartPlacement={state.startPlacement}
      />
    </>
  );
}
