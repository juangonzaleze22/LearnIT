import { Check, Crown } from 'lucide-react';

import { cn } from '@/lib/utils';

const PALETTE = [
  { from: '#6c5ce7', to: '#a29bfe' },
  { from: '#2fbf9b', to: '#7ce7c8' },
  { from: '#ff8a5b', to: '#ffb794' },
  { from: '#f0a500', to: '#ffd166' },
  { from: '#4db6e8', to: '#8ed8f8' },
  { from: '#e84393', to: '#fd9acb' },
  { from: '#7b8cff', to: '#b3bcff' },
  { from: '#00a878', to: '#6fdcb6' },
];

function playerColorIndex(userId: string): number {
  let hash = 0;
  for (let index = 0; index < userId.length; index += 1) {
    hash = (hash * 31 + userId.charCodeAt(index)) % 1_000_003;
  }
  return hash % PALETTE.length;
}

function playerColor(userId: string): { from: string; to: string } {
  return PALETTE[playerColorIndex(userId)];
}

const SIZES = {
  xs: 'size-7 text-[0.62rem]',
  sm: 'size-9 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-16 text-lg',
} as const;

export function ArenaAvatar({
  userId,
  name,
  size = 'md',
  isHost = false,
  isYou = false,
  answered = false,
  connected = true,
  className,
}: {
  userId: string;
  name: string;
  size?: keyof typeof SIZES;
  isHost?: boolean;
  isYou?: boolean;
  answered?: boolean;
  connected?: boolean;
  className?: string;
}) {
  const color = playerColor(userId);
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold text-white shadow-sm',
        SIZES[size],
        isYou && 'ring-2 ring-primary/30 ring-offset-2 ring-offset-card',
        !connected && 'opacity-40 grayscale',
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(135deg, ${color.from}, ${color.to})`,
      }}
      aria-hidden="true"
    >
      {initial}

      {isHost ? (
        <span className="absolute -top-1.5 -left-1.5 flex size-5 items-center justify-center rounded-full bg-amber-400 text-white shadow-sm ring-2 ring-card">
          <Crown className="size-3" />
        </span>
      ) : null}

      {answered ? (
        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm ring-2 ring-card">
          <Check className="size-3" />
        </span>
      ) : null}
    </span>
  );
}
