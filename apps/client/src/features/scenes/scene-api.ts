import { useQuery } from '@tanstack/react-query';

import { ApiError } from '@/features/auth/auth-api';
import { authorizedFetch, authorizedRequest } from '@/features/auth/session';

import type {
  SceneDetail,
  SceneSessionStart,
  SceneSessionSummary,
  SceneSummary,
  SceneTurnMeta,
  SceneTurnStreamEvent,
  SynthesizedSpeech,
  WordLookup,
  WordTimestamp,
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

export interface SceneTurnStreamHandlers {
  onTurn?: (meta: SceneTurnMeta) => void;
  onAudio?: (chunk: { data: string; sampleRate: number }) => void;
  onDone?: (info: {
    durationSeconds: number;
    wordTimestamps: WordTimestamp[];
  }) => void;
  onError?: (message: string) => void;
}

export async function streamSceneTurn(
  sessionId: string,
  audio: Blob,
  handlers: SceneTurnStreamHandlers,
  signal?: AbortSignal,
): Promise<void> {
  const formData = new FormData();
  formData.append('audio', audio, 'turn.wav');

  const response = await authorizedFetch(
    `/practice/scene-sessions/${sessionId}/turns`,
    {
      method: 'POST',
      body: formData,
      headers: { Accept: 'application/x-ndjson' },
      signal,
    },
  );

  if (!response.ok) {
    let message = 'No pudimos procesar tu respuesta.';

    try {
      const payload = (await response.json()) as { message?: string | string[] };
      message = Array.isArray(payload.message)
        ? payload.message.join(' ')
        : (payload.message ?? message);
    } catch {
      // Keep the generic message when the body is not JSON.
    }

    throw new ApiError(message, response.status);
  }

  if (!response.body) {
    throw new ApiError('No pudimos procesar tu respuesta.', 0);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;

      while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);

        if (!line) {
          continue;
        }

        let event: SceneTurnStreamEvent;

        try {
          event = JSON.parse(line) as SceneTurnStreamEvent;
        } catch {
          continue;
        }

        switch (event.type) {
          case 'turn':
            handlers.onTurn?.(event);
            break;
          case 'audio':
            handlers.onAudio?.(event);
            break;
          case 'done':
            handlers.onDone?.(event);
            break;
          case 'error':
            handlers.onError?.(event.message);
            break;
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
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
