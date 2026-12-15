import { useEffect, useState } from 'react';

export function useSceneElapsed(active: boolean) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }

    const interval = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(interval);
  }, [active]);

  return { elapsed, resetElapsed: () => setElapsed(0) };
}
