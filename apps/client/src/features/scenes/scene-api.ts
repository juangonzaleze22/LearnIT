import { useQuery } from '@tanstack/react-query';

import { authorizedRequest } from '@/features/auth/session';

import type {
  SceneDetail,
  SceneSessionStart,
  SceneSessionSummary,
  SceneSummary,
  SceneTurn,
  SynthesizedSpeech,
  WordLookup,
} from './types';

export function useScenes() {
  return useQuery({
    queryKey: ['scenes', 'list'],
    queryFn: () => authorizedRequest<SceneSummary[]>('/scenes'),
  });
}

export function useScene(sceneId: string | undefined) {
  return useQuery({
    queryKey: ['scenes', sceneId],
    queryFn: () => authorizedRequest<SceneDetail>(`/scenes/${sceneId}`),
    enabled: Boolean(sceneId),
    retry: false,
  });
}

export function startSceneSession(sceneId: string): Promise<SceneSessionStart> {
  return authorizedRequest<SceneSessionStart>(`/scenes/${sceneId}/sessions`, {
    method: 'POST',
  });
}

export async function submitSceneTurn(
  sessionId: string,
  audio: Blob,
): Promise<SceneTurn> {
  const formData = new FormData();
  formData.append('audio', audio, 'turn.wav');

  return authorizedRequest<SceneTurn>(`/practice/scene-sessions/${sessionId}/turns`, {
    method: 'POST',
    body: formData,
  });
}

export function endSceneSession(sessionId: string): Promise<SceneSessionSummary> {
  return authorizedRequest<SceneSessionSummary>(
    `/practice/scene-sessions/${sessionId}/end`,
    { method: 'POST' },
  );
}

export function lookupWord(input: {
  term: string;
  sentence?: string;
  sceneId?: string;
}): Promise<WordLookup> {
  return authorizedRequest<WordLookup>('/vocabulary/lookup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function synthesizeSpeech(text: string): Promise<SynthesizedSpeech> {
  return authorizedRequest<SynthesizedSpeech>('/voice/synthesize', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function translateToSpanish(text: string): Promise<{ translationEs: string }> {
  return authorizedRequest<{ translationEs: string }>('/voice/translate', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function saveWord(input: {
  term: string;
  translationEs: string;
  ipa?: string;
  sceneId?: string;
}) {
  return authorizedRequest<{
    id: string;
    term: string;
    translationEs: string;
    ipa: string | null;
    createdAt: string;
  }>('/vocabulary/saved', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
