import { AlertTriangle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export function ErrorState({
  title,
  description,
  icon: Icon = AlertTriangle,
  tone = 'danger',
  action,
  secondaryAction,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  tone?: 'danger' | 'neutral';
  action?: ReactNode;
  secondaryAction?: ReactNode;
}) {
  return (
    <Card className="pop-card mx-auto max-w-xl overflow-hidden py-0">
      <CardContent className="p-6 text-center sm:p-8">
        <span
          className={cn(
            'mx-auto flex size-14 items-center justify-center rounded-2xl',
            tone === 'danger'
              ? 'bg-destructive/10 text-destructive'
              : 'bg-secondary text-primary',
          )}
        >
          <Icon className="size-6" aria-hidden="true" />
        </span>

        <h1 className="mt-5 font-display text-2xl leading-tight font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        {action || secondaryAction ? (
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            {action}
            {secondaryAction}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
