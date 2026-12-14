import {
  playAnswerLock,
  playCorrect,
  playCountdownStep,
  playIncorrect,
  playRoundStart,
  playTick,
  playVictory,
} from '@/lib/audio/sfx';

const STORAGE_KEY = 'learnit.arena.sound';

export type ArenaSound =
  | 'answer'
  | 'correct'
  | 'incorrect'
  | 'tick'
  | 'urgentTick'
  | 'countdown'
  | 'round'
  | 'victory';

export function readSoundEnabled(): boolean {
  if (typeof window === 'undefined') {
    return true;
  }

  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function writeSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage failures.
  }
}

export function playArenaSound(sound: ArenaSound, step = 0): void {
  if (!readSoundEnabled()) {
    return;
  }

  switch (sound) {
    case 'answer':
      playAnswerLock();
      break;
    case 'correct':
      playCorrect();
      break;
    case 'incorrect':
      playIncorrect();
      break;
    case 'tick':
      playTick(false);
      break;
    case 'urgentTick':
      playTick(true);
      break;
    case 'countdown':
      playCountdownStep(step);
      break;
    case 'round':
      playRoundStart();
      break;
    case 'victory':
      playVictory();
      break;
  }
}
