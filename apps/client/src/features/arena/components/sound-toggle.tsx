import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/lib/utils';

import { readSoundEnabled, writeSoundEnabled } from '../arena-sound';

export function SoundToggle({ className }: { className?: string }) {
  const [enabled, setEnabled] = useState(readSoundEnabled);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    writeSoundEnabled(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Silenciar sonidos de la arena' : 'Activar sonidos de la arena'}
      className={cn(
        'flex size-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground',
        className,
      )}
    >
      {enabled ? (
        <Volume2 className="size-4" aria-hidden="true" />
      ) : (
        <VolumeX className="size-4" aria-hidden="true" />
      )}
    </button>
  );
}
