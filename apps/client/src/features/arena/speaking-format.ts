import type { PublicQuestionContent } from './game-types';

export type SubmitState = 'idle' | 'sending' | 'sent';

export const MAX_RECORDING_SECONDS = 12;
export const RESULTS_BAR_MS = 5_300;

export function speakerLines(content: PublicQuestionContent) {
  return {
    topicEs: content.topicEs ?? 'Conversación',
    topic: content.topic ?? 'Conversation',
    contextSpeaker: content.contextSpeaker ?? 'Maya',
    contextEn: content.contextEn ?? '',
    contextEs: content.contextEs ?? '',
    speaker: content.speaker ?? 'Tú',
    targetEn: content.targetEn ?? '',
    translationEs: content.translationEs ?? '',
  };
}

export function speakTargetLabel(speaker: string): string {
  return speaker.trim().toLowerCase() === 'you'
    ? 'Repite esta frase'
    : `Repite como ${speaker}`;
}

export function scoreTone(value: number): string {
  if (value >= 80) {
    return 'border-emerald-600/20 bg-emerald-600/10 text-emerald-800';
  }

  if (value >= 55) {
    return 'border-amber-500/25 bg-amber-500/10 text-amber-800';
  }

  return 'border-destructive/20 bg-destructive/10 text-destructive';
}
