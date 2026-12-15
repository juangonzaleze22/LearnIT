import { RotateCcw } from 'lucide-react';

import { StatusPlaceholder, type StatusTone } from '@/components/status-placeholder';
import { Button } from '@/components/ui/button';
import { errorDescription } from '@/lib/errors';

export function InlineError({
  title,
  description,
  error,
  onRetry,
  retrying = false,
  tone = 'peach',
  className,
}: {
  title: string;
  description?: string;
  error?: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  tone?: StatusTone;
  className?: string;
}) {
  return (
    <StatusPlaceholder
      size="compact"
      tone={tone}
      title={title}
      description={description ?? errorDescription(error)}
      className={className}
      action={
        onRetry ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onRetry}
            disabled={retrying}
          >
            <RotateCcw
              className={retrying ? 'animate-spin' : undefined}
              aria-hidden="true"
            />
            {retrying ? 'Reintentando…' : 'Reintentar'}
          </Button>
        ) : undefined
      }
    />
  );
}
