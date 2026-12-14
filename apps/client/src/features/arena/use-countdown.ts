import { useEffect, useState } from 'react';

export function useCountdown(deadline: number | null): number {
  const [remaining, setRemaining] = useState(() =>
    deadline ? Math.max(0, deadline - Date.now()) : 0,
  );

  useEffect(() => {
    if (!deadline) {
      return;
    }

    const tick = () => {
      setRemaining(Math.max(0, deadline - Date.now()));
    };

    const frame = window.requestAnimationFrame(tick);
    const timer = window.setInterval(tick, 200);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [deadline]);

  return deadline ? remaining : 0;
}
