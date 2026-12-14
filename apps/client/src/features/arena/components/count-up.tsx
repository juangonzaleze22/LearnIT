import { animate } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

export function CountUp({
  value,
  duration = 0.55,
  className,
}: {
  value: number;
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;

    if (from === value) {
      return;
    }

    const controls = animate(from, value, {
      duration,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => controls.stop();
  }, [value, duration]);

  return <span className={className}>{display}</span>;
}
