import type { WordTimestamp } from './voice.types';

export function stripVocalTags(text: string): string {
  return text.replace(/<[^>]+>/g, ' ');
}

export function approximateWordTimestamps(
  text: string,
  durationSeconds: number,
): WordTimestamp[] {
  const words = stripVocalTags(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0 || durationSeconds <= 0) {
    return [];
  }

  const step = durationSeconds / words.length;

  return words.map((word, index) => ({
    word,
    start: Number((index * step).toFixed(3)),
    end: Number(((index + 1) * step).toFixed(3)),
  }));
}
