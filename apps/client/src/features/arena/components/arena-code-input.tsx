import { useRef } from 'react';

import { cn } from '@/lib/utils';

export function ArenaCodeInput({
  value,
  onChange,
  onComplete,
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: () => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? '');

  function setDigit(index: number, char: string) {
    const clean = char.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-1);
    const next = digits.slice();
    next[index] = clean;
    onChange(next.join('').replace(/\s/g, ''));

    if (clean && index < 5) {
      refs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }

    if (event.key === 'Enter') {
      onComplete();
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData
      .getData('text')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6);

    if (!pasted) {
      return;
    }

    event.preventDefault();
    onChange(pasted);
    refs.current[Math.min(pasted.length, 6) - 1]?.focus();
  }

  return (
    <div className="flex justify-between gap-1.5" role="group" aria-label="Código de sala">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digit}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          inputMode="text"
          autoComplete="off"
          aria-label={`Dígito ${index + 1}`}
          className={cn(
            'h-12 w-full min-w-0 rounded-xl border-2 bg-background/80 text-center font-display text-lg font-semibold tracking-[0.1em] uppercase shadow-xs outline-none transition-colors',
            digit ? 'border-primary/40 bg-secondary/40' : 'border-border',
            'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20',
          )}
          maxLength={1}
        />
      ))}
    </div>
  );
}
