import { motion } from 'motion/react';

import { cn } from '@/lib/utils';

export function RoundDots({
  total,
  current,
  className,
}: {
  total: number;
  current: number;
  className?: string;
}) {
  return (
    <div
      className={cn('flex items-center gap-1', className)}
      aria-label={`Ronda ${current} de ${total}`}
    >
      {Array.from({ length: total }, (_, index) => {
        const round = index + 1;
        const done = round < current;
        const active = round === current;

        return (
          <motion.span
            key={round}
            className={cn(
              'h-1.5 rounded-full',
              done
                ? 'bg-primary'
                : active
                  ? 'bg-primary'
                  : 'bg-border',
            )}
            initial={false}
            animate={{
              width: active ? 18 : 6,
              opacity: done || active ? 1 : 0.6,
            }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          />
        );
      })}
    </div>
  );
}
