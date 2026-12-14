import { ArrowRight, Check, Info, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export type FeedbackVariant = 'correct' | 'incorrect' | 'info';

const variantStyles: Record<
  FeedbackVariant,
  { panel: string; icon: string; title: string; description: string; button: string }
> = {
  correct: {
    panel: 'border-emerald-600/25 bg-[#e9f9d6] text-[#1f4d1f]',
    icon: 'bg-emerald-600 text-white',
    title: 'text-[#1f4d1f]',
    description: 'text-[#2f5e2f]',
    button: 'bg-[#58cc02] text-white hover:bg-[#4db802]',
  },
  incorrect: {
    panel: 'border-destructive/25 bg-[#ffe9e9] text-[#7a1f1f]',
    icon: 'bg-destructive text-white',
    title: 'text-[#7a1f1f]',
    description: 'text-[#8f3a3a]',
    button: 'bg-destructive text-white hover:bg-destructive/90',
  },
  info: {
    panel: 'border-primary/20 bg-secondary text-secondary-foreground',
    icon: 'bg-primary text-primary-foreground',
    title: 'text-secondary-foreground',
    description: 'text-secondary-foreground/75',
    button: 'bg-primary text-primary-foreground hover:bg-primary/90',
  },
};

export function ExerciseFeedbackSheet({
  variant,
  title,
  description,
  continueLabel = 'Continuar',
  onContinue,
  onRetry,
  retryLabel = 'Reintentar',
  details,
}: {
  variant: FeedbackVariant;
  title: string;
  description: string;
  continueLabel?: string;
  onContinue: () => void;
  onRetry?: () => void;
  retryLabel?: string;
  details?: ReactNode;
}) {
  const styles = variantStyles[variant];
  const Icon = variant === 'correct' ? Check : variant === 'incorrect' ? X : Info;
  const reducedMotion = useReducedMotion();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-feedback-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="absolute inset-0 bg-foreground/25 backdrop-blur-[2px]"
      />

      <motion.div
        initial={
          reducedMotion ? false : { opacity: 0, y: 40, scale: 0.98 }
        }
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 24, scale: 0.99 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'relative max-h-[88dvh] w-full overflow-y-auto rounded-t-[1.75rem] border-t p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[0_-18px_60px_-24px_rgba(36,30,78,0.45)] sm:max-w-lg sm:rounded-[1.75rem] sm:border sm:p-6 sm:pb-6',
          styles.panel,
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-2xl shadow-sm',
              styles.icon,
            )}
          >
            <Icon className="size-6" strokeWidth={3} aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <p
              id="exercise-feedback-title"
              className={cn('font-display text-2xl leading-none font-semibold', styles.title)}
            >
              {title}
            </p>
            <p className={cn('mt-2 text-sm leading-relaxed font-semibold', styles.description)}>
              {description}
            </p>
          </div>
        </div>

        {details ? <div className="mt-4">{details}</div> : null}

        <button
          type="button"
          onClick={onContinue}
          className={cn(
            'mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold tracking-wide uppercase transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/30',
            styles.button,
          )}
        >
          {continueLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>

        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 flex h-11 w-full items-center justify-center rounded-full border border-border bg-background/70 text-sm font-extrabold tracking-wide text-foreground uppercase transition-colors outline-none hover:bg-background focus-visible:ring-4 focus-visible:ring-ring/30"
          >
            {retryLabel}
          </button>
        ) : null}
      </motion.div>
    </div>
  );
}
