import { BookOpenText } from 'lucide-react';

import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="flex size-10 items-center justify-center rounded-[14px] bg-primary text-primary-foreground shadow-sm">
        <BookOpenText className="size-5" strokeWidth={2.2} />
      </span>
      <span className="text-lg font-extrabold tracking-[-0.04em]">LearnIt</span>
    </div>
  );
}
