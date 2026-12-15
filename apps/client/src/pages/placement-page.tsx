import {
  PlacementIntro,
  PlacementMissingQuestion,
  PlacementQuestion,
  PlacementResult,
} from '@/features/placement/placement-views';
import { usePlacement } from '@/features/placement/use-placement';

export function PlacementPage() {
  const state = usePlacement();

  if (state.stage === 'intro' || state.stage === 'loading') {
    return <PlacementIntro state={state} />;
  }

  if (state.stage === 'result' && state.result) {
    return <PlacementResult state={state} />;
  }

  if (!state.item) {
    return <PlacementMissingQuestion state={state} />;
  }

  return <PlacementQuestion state={state} />;
}
