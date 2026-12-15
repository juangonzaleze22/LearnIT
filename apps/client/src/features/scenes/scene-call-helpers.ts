export type CallState =
  | 'incoming'
  | 'connecting'
  | 'speaking'
  | 'ready'
  | 'recording'
  | 'processing'
  | 'ended';

export function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function cleanWord(value: string): string {
  return value.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '');
}

export function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes;
}

export function encodeBase64(chunks: Uint8Array[]): string {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  let binary = '';
  const block = 0x2000;

  for (let index = 0; index < merged.length; index += block) {
    binary += String.fromCharCode(...merged.subarray(index, index + block));
  }

  return btoa(binary);
}

export function buildSessionSummaryFallback(
  sessionId: string,
  turns: Array<{
    feedback: {
      corrections: unknown[];
      wordsToReview: unknown[];
    };
  }>,
) {
  return {
    sessionId,
    status: 'COMPLETED' as const,
    durationSeconds: 0,
    turnCount: turns.length,
    correctionsCount: turns.reduce(
      (total, turn) => total + turn.feedback.corrections.length,
      0,
    ),
    wordsToReviewCount: turns.reduce(
      (total, turn) => total + turn.feedback.wordsToReview.length,
      0,
    ),
  };
}
