import { Check } from 'lucide-react';
import { motion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import type { ChoiceOption } from '../types';
import { spring } from '../motion';

export function WordBankExercise({
  words,
  selectedWords,
  disabled,
  checking,
  onToggle,
  onCheck,
}: {
  words: ChoiceOption[];
  selectedWords: string[];
  disabled: boolean;
  checking: boolean;
  onToggle: (wordId: string) => void;
  onCheck: () => void;
}) {
  const selected = new Set(selectedWords);
  const bank = words.filter((word) => !selected.has(word.id));

  return (
    <div>
      <div className="min-h-16 rounded-2xl border-2 border-dashed border-border bg-background/50 p-3">
        {selectedWords.length === 0 ? (
          <p className="text-sm font-semibold text-muted-foreground">
            Toca las palabras para formar la frase.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedWords.map((id) => {
              const word = words.find((item) => item.id === id);

              return (
                <motion.button
                  key={id}
                  layoutId={`lesson-word-${id}`}
                  layout
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggle(id)}
                  transition={spring}
                  whileTap={disabled ? undefined : { scale: 0.95 }}
                  className="rounded-xl border-2 border-primary/25 bg-card px-3 py-1.5 text-sm font-bold shadow-sm transition-colors hover:border-primary/50 disabled:opacity-70"
                >
                  {word?.text ?? id}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {bank.map((word) => (
          <motion.button
            key={word.id}
            layoutId={`lesson-word-${word.id}`}
            layout
            type="button"
            disabled={disabled}
            onClick={() => onToggle(word.id)}
            transition={spring}
            whileTap={disabled ? undefined : { scale: 0.95 }}
            className={cn(
              'rounded-xl border-2 border-border bg-card px-3 py-1.5 text-sm font-bold shadow-sm transition-all',
              !disabled && 'hover:-translate-y-0.5 hover:border-primary/30',
              disabled && 'opacity-50',
            )}
          >
            {word.text}
          </motion.button>
        ))}
      </div>

      <Button
        type="button"
        size="lg"
        className="mt-5 w-full"
        disabled={disabled || checking || selectedWords.length === 0}
        onClick={onCheck}
      >
        {checking ? <Spinner /> : <Check aria-hidden="true" />}
        Comprobar
      </Button>
    </div>
  );
}
