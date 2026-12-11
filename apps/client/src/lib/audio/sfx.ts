type AudioContextConstructor = new () => AudioContext;

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const constructor = (window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext) as AudioContextConstructor | undefined;

  if (!constructor) {
    return null;
  }

  context ??= new constructor();
  void context.resume().catch(() => undefined);

  return context;
}

function tone(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const startAt = context.currentTime + start;
  const endAt = startAt + duration;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(endAt + 0.02);
}

export function playCorrect() {
  const audio = getContext();

  if (!audio) {
    return;
  }

  tone(audio, 659.25, 0, 0.09, 0.06);
  tone(audio, 880, 0.08, 0.14, 0.06);
}

export function playIncorrect() {
  const audio = getContext();

  if (!audio) {
    return;
  }

  tone(audio, 220, 0, 0.12, 0.05, 'triangle');
  tone(audio, 174.61, 0.1, 0.16, 0.05, 'triangle');
}

export function playCelebrate() {
  const audio = getContext();

  if (!audio) {
    return;
  }

  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
    tone(audio, frequency, index * 0.09, 0.16, 0.05);
  });
}
