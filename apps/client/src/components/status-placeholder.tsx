import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export type StatusTone =
  | 'danger'
  | 'neutral'
  | 'peach'
  | 'lavender'
  | 'butter'
  | 'mint'
  | 'sky';

const TONE_CLASSES: Record<StatusTone, string> = {
  danger: 'module-peach',
  neutral: 'module-lavender',
  peach: 'module-peach',
  lavender: 'module-lavender',
  butter: 'module-butter',
  mint: 'module-mint',
  sky: 'module-sky',
};

export const ERROR_ART = '/art/emoji/disappointed_face_3d.png';

export function StatusPlaceholder({
  title,
  description,
  art,
  icon: Icon,
  tone = 'peach',
  size = 'page',
  action,
  secondaryAction,
  className,
}: {
  title: string;
  description: string;
  art?: string;
  icon?: LucideIcon;
  tone?: StatusTone;
  size?: 'compact' | 'page';
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}) {
  const artSource = art ?? (Icon ? undefined : ERROR_ART);

  if (size === 'compact') {
    return (
      <Card
        role="alert"
        className={cn('pop-card gap-0 overflow-hidden py-0', className)}
      >
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className={cn(
                'flex size-14 shrink-0 items-center justify-center rounded-2xl text-foreground',
                TONE_CLASSES[tone],
              )}
            >
              {artSource ? (
                <img
                  src={artSource}
                  alt=""
                  className="size-11 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.14)]"
                  loading="lazy"
                  draggable={false}
                  aria-hidden="true"
                />
              ) : Icon ? (
                <Icon className="size-5" aria-hidden="true" />
              ) : null}
            </span>
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight font-semibold tracking-[-0.02em]">
                {title}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          </div>

          {action || secondaryAction ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              {action}
              {secondaryAction}
            </div>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      role="alert"
      className={cn('pop-card mx-auto max-w-xl overflow-hidden py-0', className)}
    >
      <CardContent className="flex flex-col items-center p-6 text-center sm:p-8">
        <span
          className={cn(
            'flex size-24 items-center justify-center rounded-[2rem] text-foreground',
            TONE_CLASSES[tone],
          )}
        >
          {artSource ? (
            <img
              src={artSource}
              alt=""
              className="emoji-bob size-20 object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.14)]"
              loading="lazy"
              draggable={false}
              aria-hidden="true"
            />
          ) : Icon ? (
            <Icon className="size-9" aria-hidden="true" />
          ) : null}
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
