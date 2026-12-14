import { motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

const RADIUS = 25;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function CircularTimer({
  endsAt,
  durationMs,
  onSecondChange,
  className,
}: {
  endsAt: number;
  durationMs: number;
  onSecondChange?: (seconds: number) => void;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const ratio = useMotionValue(1);
  const dashOffset = useTransform(ratio, (value) => CIRCUMFERENCE * (1 - value));
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)),
  );
  const lastSecond = useRef(seconds);
  const callbackRef = useRef(onSecondChange);

  useEffect(() => {
    callbackRef.current = onSecondChange;
  }, [onSecondChange]);

  useEffect(() => {
    let frame = 0;

    const tick = () => {
      const left = Math.max(0, endsAt - Date.now());
      ratio.set(durationMs > 0 ? Math.min(1, left / durationMs) : 0);

      const nextSecond = Math.ceil(left / 1000);

      if (nextSecond !== lastSecond.current) {
        lastSecond.current = nextSecond;
        setSeconds(nextSecond);
        callbackRef.current?.(nextSecond);
      }

      if (left > 0) {
        frame = requestAnimationFrame(tick);
      }
    };

    tick();
    return () => cancelAnimationFrame(frame);
  }, [endsAt, durationMs, ratio]);

  const urgent = seconds <= 5;

  return (
    <motion.div
      className={cn('relative flex size-16 items-center justify-center', className)}
      animate={
        urgent && !reducedMotion
          ? { scale: [1, 1.06, 1] }
          : { scale: 1 }
      }
      transition={
        urgent && !reducedMotion
          ? { duration: 0.75, repeat: Number.POSITIVE_INFINITY, ease: 'easeInOut' }
          : { duration: 0.2 }
      }
      role="timer"
      aria-label={`${seconds} segundos restantes`}
    >
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
        <circle
          cx="30"
          cy="30"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="5.5"
          className="text-muted"
        />
        <motion.circle
          cx="30"
          cy="30"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          style={{ strokeDashoffset: dashOffset }}
          className={urgent ? 'text-destructive' : 'text-primary'}
        />
      </svg>

      <span
        className={cn(
          'font-display text-xl leading-none font-semibold tabular-nums',
          urgent ? 'text-destructive' : 'text-foreground',
        )}
      >
        {seconds}
      </span>
      <span className="absolute bottom-2.5 text-[0.5rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
        seg
      </span>
    </motion.div>
  );
}
