import { authorizedRequest } from '@/features/auth/session';
import type { PlacementAnswer, PlacementStart } from '@/features/learning/types';

export function startPlacement(): Promise<PlacementStart> {
  return authorizedRequest<PlacementStart>('/placement/sessions', {
    method: 'POST',
  });
}

export function answerPlacement(
  sessionId: string,
  itemId: string,
  optionId: string,
): Promise<PlacementAnswer> {
  return authorizedRequest<PlacementAnswer>(`/placement/sessions/${sessionId}/answer`, {
    method: 'POST',
    body: JSON.stringify({ itemId, optionId }),
  });
}
