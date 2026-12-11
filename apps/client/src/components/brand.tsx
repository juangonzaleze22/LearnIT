import { BookOpenText } from 'lucide-react';

import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="flex size-10 items-center justify-center rounded-[14px] bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_var(--primary)]">
        <BookOpenText className="size-5" strokeWidth={2.2} />
      </span>
      <span className="font-display text-xl font-semibold tracking-[-0.03em]">LearnIt</span>
    </div>
  );
}
