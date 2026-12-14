import { useReducedMotion } from 'motion/react';
import { useEffect } from 'react';

const COLORS = ['#6c5ce7', '#a29bfe', '#2fbf9b', '#ff8a5b', '#ffc94a', '#4db6e8'];

export function ConfettiBurst({ active = true }: { active?: boolean }) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reducedMotion) {
      return;
    }

    let cancelled = false;

    void import('canvas-confetti').then(({ default: confetti }) => {
      if (cancelled) {
        return;
      }

      const base = {
        colors: COLORS,
        disableForReducedMotion: true,
        zIndex: 80,
        scalar: 0.9,
      };

      confetti({
        ...base,
        particleCount: 90,
        spread: 70,
        origin: { x: 0.2, y: 0.7 },
        angle: 60,
      });
      confetti({
        ...base,
        particleCount: 90,
        spread: 70,
        origin: { x: 0.8, y: 0.7 },
        angle: 120,
      });
      window.setTimeout(() => {
        if (!cancelled) {
          confetti({ ...base, particleCount: 60, spread: 100, origin: { x: 0.5, y: 0.4 } });
        }
      }, 250);
    });

    return () => {
      cancelled = true;
    };
  }, [active, reducedMotion]);

  return null;
}
