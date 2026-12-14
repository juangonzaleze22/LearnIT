import { ApiError } from '@/features/auth/auth-api';
import { authorizedFetch } from '@/features/auth/session';

export async function transcribePronunciation(
  audio: Blob,
  targetPhrase: string,
): Promise<{ transcript: string }> {
  const formData = new FormData();
  formData.append('audio', audio, 'pronunciation.wav');
  formData.append('targetPhrase', targetPhrase);

  const response = await authorizedFetch('/voice/transcribe', {
    method: 'POST',
    body: formData,
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    let message = 'No pudimos evaluar tu pronunciación.';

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

  return (await response.json()) as { transcript: string };
}
