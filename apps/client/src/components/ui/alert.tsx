import type * as React from 'react';

import { cn } from '@/lib/utils';

function Alert({
  className,
  variant = 'default',
  ...props
}: React.ComponentProps<'div'> & {
  variant?: 'default' | 'destructive' | 'success';
}) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(
        'relative w-full rounded-xl border px-4 py-3 text-sm leading-relaxed',
        variant === 'destructive' &&
          'border-destructive/20 bg-destructive/8 text-destructive [&>svg]:text-destructive',
        variant === 'success' &&
          'border-emerald-600/20 bg-emerald-600/8 text-emerald-800 [&>svg]:text-emerald-700',
        variant === 'default' && 'bg-card text-card-foreground',
        className,
      )}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('mb-1 font-bold', className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('text-sm leading-relaxed opacity-90', className)} {...props} />;
}

export { Alert, AlertDescription, AlertTitle };
