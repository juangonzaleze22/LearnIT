import { LearnItSymbol } from '@/components/learnit-symbol';
import { cn } from '@/lib/utils';

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="flex size-10 items-center justify-center rounded-[14px] bg-[#6c5ce7] shadow-[0_8px_18px_-10px_var(--primary)]">
        <LearnItSymbol className="size-8" />
      </span>
      <span className="font-display text-xl font-semibold tracking-[-0.03em]">LearnIt</span>
    </div>
  );
}
