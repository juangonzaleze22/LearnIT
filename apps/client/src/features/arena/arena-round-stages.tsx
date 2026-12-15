import { Check, RotateCcw, Sparkles, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import type { AnswerPayload, PublicRound } from './game-types';
import { Speakable } from './arena-round-speakable';
import { easeOut, spring } from './motion/presets';
import { useArenaRoundKeys } from './use-arena-round-keys';

export type AnswerState = 'idle' | 'sending' | 'sent';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

type McqOption = { id: string; text: string; image?: string };

function OptionButton({
  option,
  index,
  disabled,
  hideText,
  selected,
  onSelect,
}: {
  option: McqOption;
  index: number;
  disabled: boolean;
  hideText?: boolean;
  selected: boolean;
  onSelect: (optionId: string) => void;
}) {
  return (
    <motion.button
      type="button"
      data-testid={`arena-option-${option.id}`}
      disabled={disabled}
      onClick={() => onSelect(option.id)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={disabled ? undefined : { y: -3 }}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      transition={spring}
      className={cn(
        'group relative flex min-h-24 flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 bg-card p-4 text-center transition-colors',
        selected
          ? 'border-primary bg-secondary/70 shadow-[0_16px_30px_-24px_var(--primary)]'
          : 'border-border/70 hover:border-primary/40',
        disabled && !selected && 'opacity-45',
        'disabled:pointer-events-none',
      )}
    >
      {option.image ? (
        <img
          src={option.image}
          alt={hideText ? `Opción ${LETTERS[index]}` : option.text}
          className="size-11 object-contain transition-transform duration-300 group-hover:scale-110"
          draggable={false}
          loading="lazy"
        />
      ) : null}

      <span
        className={cn(
          'flex size-7 items-center justify-center rounded-full font-display text-xs font-semibold',
          selected
            ? 'bg-primary text-primary-foreground'
            : 'bg-secondary text-secondary-foreground',
        )}
      >
        {selected ? <Check className="size-3.5" /> : LETTERS[index]}
      </span>

      {hideText ? null : (
        <span className="text-sm leading-snug font-extrabold">{option.text}</span>
      )}

      {selected ? (
        <motion.span
          layoutId="arena-selection"
          className="absolute inset-0 rounded-2xl ring-2 ring-primary/40"
        />
      ) : null}
    </motion.button>
  );
}

function McqStage({
  round,
  answerState,
  selectedId,
  onSelect,
}: {
  round: PublicRound;
  answerState: AnswerState;
  selectedId: string | null;
  onSelect: (option: McqOption) => void;
}) {
  const options = round.content.options ?? [];
  const disabled = answerState === 'sending';
  const isAudio = round.format === 'AUDIO_MCQ';

  return (
    <div className="space-y-5">
      {round.content.question ? (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: easeOut }}
          className="text-center font-display text-xl leading-snug font-semibold tracking-[-0.02em] sm:text-2xl"
        >
          {round.content.question}
        </motion.p>
      ) : null}

      <Speakable round={round} enabled={isAudio} />

      <div
        className={cn(
          'grid gap-2.5',
          options.length <= 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2',
        )}
      >
        {options.map((option, index) => (
          <OptionButton
            key={option.id}
            option={option}
            index={index}
            disabled={disabled}
            hideText={round.format === 'IMAGE_MCQ'}
            selected={selectedId === option.id}
            onSelect={() => onSelect(option)}
          />
        ))}
      </div>
    </div>
  );
}

function TrueFalseStage({
  round,
  answerState,
  selected,
  onSelect,
}: {
  round: PublicRound;
  answerState: AnswerState;
  selected: boolean | null;
  onSelect: (value: boolean) => void;
}) {
  const disabled = answerState === 'sending';

  return (
    <div className="space-y-5">
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring}
        className="relative overflow-hidden rounded-3xl border border-border/60 bg-gradient-to-br from-secondary/80 via-card to-card p-6 text-center"
      >
        <Sparkles className="absolute top-3 right-3 size-5 text-primary/40" aria-hidden="true" />
        <p className="text-[0.65rem] font-extrabold tracking-[0.18em] text-muted-foreground uppercase">
          ¿Verdadero o falso?
        </p>
        <p className="mt-3 font-display text-2xl leading-snug font-semibold tracking-[-0.02em]">
          {round.content.statement}
        </p>
      </motion.div>

      <div className="grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          data-testid="arena-true"
          disabled={disabled}
          onClick={() => onSelect(true)}
          whileHover={disabled ? undefined : { y: -3 }}
          whileTap={disabled ? undefined : { scale: 0.98 }}
          transition={spring}
          className={cn(
            'flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-emerald-50 p-4 font-display text-lg font-semibold text-emerald-700',
            selected === true
              ? 'border-emerald-500 shadow-[0_16px_30px_-24px_rgb(16_185_129)]'
              : 'border-emerald-200 hover:border-emerald-400',
            disabled && selected !== true && 'opacity-45',
          )}
        >
          <Check className="size-7" aria-hidden="true" />
          Verdadero
        </motion.button>

        <motion.button
          type="button"
          data-testid="arena-false"
          disabled={disabled}
          onClick={() => onSelect(false)}
          whileHover={disabled ? undefined : { y: -3 }}
          whileTap={disabled ? undefined : { scale: 0.98 }}
          transition={spring}
          className={cn(
            'flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-rose-50 p-4 font-display text-lg font-semibold text-rose-700',
            selected === false
              ? 'border-rose-500 shadow-[0_16px_30px_-24px_rgb(244_63_94)]'
              : 'border-rose-200 hover:border-rose-400',
            disabled && selected !== false && 'opacity-45',
          )}
        >
          <X className="size-7" aria-hidden="true" />
          Falso
        </motion.button>
      </div>
    </div>
  );
}

function WordOrderStage({
  round,
  answerState,
  onSubmit,
}: {
  round: PublicRound;
  answerState: AnswerState;
  onSubmit: (order: string[]) => void;
}) {
  const words = useMemo(() => round.content.words ?? [], [round.content.words]);
  const [selected, setSelected] = useState<string[]>([]);
  const disabled = answerState === 'sending';
  const available = words.filter((word) => !selected.includes(word.id));

  return (
    <div className="space-y-5">
      <div className="text-center">
        <p className="text-[0.62rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
          Traduce al inglés y ordena
        </p>
        <p className="mt-1 font-display text-xl leading-snug font-semibold tracking-[-0.02em]">
          {round.content.question ?? 'Ordena la frase.'}
        </p>
      </div>

      <motion.div
        layout
        className={cn(
          'flex min-h-24 flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed p-3',
          selected.length ? 'border-primary/40 bg-secondary/30' : 'border-border bg-card/60',
        )}
      >
        {selected.length === 0 ? (
          <p className="flex w-full items-center justify-center py-5 text-sm font-semibold text-muted-foreground">
            Toca las palabras en el orden correcto.
          </p>
        ) : (
          selected.map((id, index) => {
            const word = words.find((item) => item.id === id);
            return (
              <motion.button
                key={`${id}-${index}`}
                layout
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={spring}
                type="button"
                disabled={disabled}
                onClick={() =>
                  setSelected((current) => current.filter((item) => item !== id))
                }
                className="rounded-full bg-primary px-3 py-2 text-sm font-extrabold text-primary-foreground disabled:opacity-60"
              >
                {word?.text ?? id}
              </motion.button>
            );
          })
        )}
      </motion.div>

      <motion.div layout className="flex flex-wrap justify-center gap-2">
        {available.map((word) => (
          <motion.button
            key={word.id}
            layout
            type="button"
            data-testid={`arena-word-${word.id}`}
            disabled={disabled}
            onClick={() => setSelected((current) => [...current, word.id])}
            whileTap={disabled ? undefined : { scale: 0.95 }}
            className="rounded-full border border-border bg-background px-3 py-2 text-sm font-extrabold transition-colors hover:border-primary/40 hover:bg-secondary disabled:opacity-60"
          >
            {word.text}
          </motion.button>
        ))}
      </motion.div>

      <div className="flex items-center justify-center gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setSelected([])}
          disabled={disabled || selected.length === 0}
        >
          <RotateCcw aria-hidden="true" />
          Borrar
        </Button>
        <Button
          type="button"
          data-testid="arena-word-submit"
          onClick={() => onSubmit(selected)}
          disabled={disabled || selected.length < 2}
          className="rounded-full"
        >
          Responder
        </Button>
      </div>
    </div>
  );
}

function AnswerStatus({ answerState }: { answerState: AnswerState }) {
  if (answerState === 'sending') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-[0.68rem] font-extrabold text-muted-foreground">
        <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
        Enviando respuesta...
      </span>
    );
  }

  if (answerState === 'sent') {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring}
        className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-[0.68rem] font-extrabold text-emerald-700"
      >
        <Check className="size-3.5" aria-hidden="true" />
        Respuesta enviada · puedes cambiarla
      </motion.span>
    );
  }

  return (
    <span className="text-[0.68rem] font-semibold text-muted-foreground">
      Responde antes de que se acabe el tiempo.
    </span>
  );
}

export function RoundStage({
  round,
  answerState,
  onAnswer,
}: {
  round: PublicRound;
  answerState: AnswerState;
  onAnswer: (answer: AnswerPayload) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedBoolean, setSelectedBoolean] = useState<boolean | null>(null);
  const answerMcq = useCallback(
    (option: McqOption) => {
      setSelectedId(option.id);
      onAnswer({ optionId: option.id });
    },
    [onAnswer],
  );
  const answerBoolean = useCallback(
    (value: boolean) => {
      setSelectedBoolean(value);
      onAnswer({ value });
    },
    [onAnswer],
  );

  useArenaRoundKeys({ round, answerState, answerMcq, answerBoolean });

  return (
    <div className="space-y-4" data-testid="arena-round-stage">
      {round.format === 'TRUE_FALSE' ? (
        <TrueFalseStage
          round={round}
          answerState={answerState}
          selected={selectedBoolean}
          onSelect={answerBoolean}
        />
      ) : round.format === 'WORD_ORDER' ? (
        <WordOrderStage
          round={round}
          answerState={answerState}
          onSubmit={(order) => onAnswer({ order })}
        />
      ) : (
        <McqStage
          round={round}
          answerState={answerState}
          selectedId={selectedId}
          onSelect={answerMcq}
        />
      )}

      <div className="flex min-h-7 items-center justify-center">
        <AnswerStatus answerState={answerState} />
      </div>
    </div>
  );
}
