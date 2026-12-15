import { ArrowLeft } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';

import { useMobileHeaderBack } from '@/components/mobile-header-actions';

type MobileBackButtonProps =
  | { to: string; label: string; onClick?: never }
  | { onClick: () => void; label: string; to?: never };

export function MobileBackButton(props: MobileBackButtonProps) {
  const target = useMobileHeaderBack();

  if (!target) {
    return null;
  }

  const className =
    'flex size-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted active:bg-secondary';

  if (props.to) {
    return createPortal(
      <Link to={props.to} aria-label={props.label} className={className}>
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>,
      target,
    );
  }

  return createPortal(
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props.label}
      className={className}
    >
      <ArrowLeft className="size-5" aria-hidden="true" />
    </button>,
    target,
  );
}
