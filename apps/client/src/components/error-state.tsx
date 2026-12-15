import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { StatusPlaceholder, type StatusTone } from '@/components/status-placeholder';

export function ErrorState({
  title,
  description,
  icon,
  art,
  tone = 'danger',
  action,
  secondaryAction,
}: {
  title: string;
  description: string;
  icon?: LucideIcon;
  art?: string;
  tone?: 'danger' | 'neutral' | StatusTone;
  action?: ReactNode;
  secondaryAction?: ReactNode;
}) {
  return (
    <StatusPlaceholder
      title={title}
      description={description}
      icon={icon}
      art={art}
      tone={tone}
      size="page"
      action={action}
      secondaryAction={secondaryAction}
    />
  );
}
