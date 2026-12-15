import {
  Check,
  Headphones,
  RotateCcw,
  Sparkles,
  TimerReset,
  X,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useSpeech } from '@/features/learning/use-speech';
import {
  prefetchSpeech,
  useSpeechPlayback,
} from '@/features/learning/use-speech-playback';
import { useSpeechPlayer } from '@/features/scenes/use-speech-player';
import { cn } from '@/lib/utils';

import type {
  AnswerPayload,
  PublicRound,
  PublicStanding,
  RoundResults,
} from './game-types';
import { ArenaAvatar } from './components/arena-avatar';
import { CountUp } from './components/count-up';
import { FORMAT_META } from './format-meta';
import { easeOut, spring, staggerChild, staggerParent } from './motion/presets';

type AnswerState = 'idle' | 'sending' | 'sent';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatAnswer(results: RoundResults): string {
  const answer = results.correctAnswer;

  if ('value' in answer) {
    return answer.value ? 'Verdadero' : 'Falso';
  }

  if ('order' in answer) {
    const words = results.content.words ?? [];
    return answer.order
      .map((id) => words.find((word) => word.id === id)?.text ?? id)
      .join(' ');
  }

  const option = results.content.options?.find((item) => item.id === answer.optionId);
  return option?.text ?? answer.optionId;
}

function Speakable({
  round,
  enabled,
}: {
  round: PublicRound;
  enabled: boolean;
}) {
  const { play, isSpeaking } = useSpeechPlayer();
  const {
    speak: speakBrowser,
    speaking: browserSpeaking,
    supported: browserSupported,
  } = useSpeech();
  const {
    speak: speakTts,
    activeText: ttsActiveText,
    isSpeaking: ttsSpeaking,
    error: ttsError,
  } = useSpeechPlayback();
  const [failed, setFailed] = useState(false);
  const reducedMotion = useReducedMotion();
  const usesTtsFallback = !browserSupported;
  const canPlay = Boolean(round.audio) || Boolean(round.fallbackText);
  const speakTtsRef = useRef(speakTts);
  const speakBrowserRef = useRef(speakBrowser);

  useEffect(() => {
    speakTtsRef.current = speakTts;
    speakBrowserRef.current = speakBrowser;
  });

  useEffect(() => {
    if (enabled && !round.audio && round.fallbackText && usesTtsFallback) {
      prefetchSpeech(round.fallbackText);
    }
  }, [enabled, round.audio, round.fallbackText, round.id, usesTtsFallback]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (round.audio) {
      void play({
        audioBase64: round.audio.audioBase64,
        mimeType: round.audio.mimeType,
        sampleRate: round.audio.sampleRate,
        durationSeconds: round.audio.durationSeconds,
        wordTimestamps: [],
      });
    } else if (round.fallbackText) {
      if (usesTtsFallback) {
        void speakTtsRef.current(round.fallbackText);
      } else {
        speakBrowserRef.current(round.fallbackText, 'en-US');
      }
    }
  }, [
    enabled,
    round.audio,
    round.fallbackText,
    round.id,
    play,
    usesTtsFallback,
  ]);

  function replay() {
    if (round.audio) {
      void play({
        audioBase64: round.audio.audioBase64,
        mimeType: round.audio.mimeType,
        sampleRate: round.audio.sampleRate,
        durationSeconds: round.audio.durationSeconds,
        wordTimestamps: [],
      }).then((played) => {
        setFailed(!played);
      });
      return;
    }

    if (round.fallbackText) {
      if (usesTtsFallback) {
        setFailed(false);
        void speakTts(round.fallbackText);
      } else {
        setFailed(!speakBrowser(round.fallbackText, 'en-US'));
      }
    }
  }

  if (!enabled) {
    return null;
  }

  const audioError = failed ? 'Toca el botón para escuchar la pista.' : ttsError;
  const listening =
    isSpeaking ||
    browserSpeaking ||
    (usesTtsFallback &&
      ttsSpeaking &&
      ttsActiveText === (round.fallbackText ?? null));

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        type="button"
        size="lg"
        variant="secondary"
        className="rounded-full"
        onClick={replay}
        disabled={!canPlay}
      >
        <Headphones aria-hidden="true" />
        {canPlay ? 'Escuchar otra vez' : 'Audio no disponible'}
      </Button>

      <div className="flex h-6 items-end justify-center gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((bar) => (
          <motion.span
            key={bar}
            className="w-1.5 rounded-full bg-primary/70"
            animate={
              listening && !reducedMotion
                ? { height: [5, 18, 8, 22, 6][bar % 5] }
                : { height: 5 }
            }
            transition={{
              duration: 0.35,
              repeat: listening && !reducedMotion ? Number.POSITIVE_INFINITY : 0,
              repeatType: 'reverse',
              delay: bar * 0.06,
            }}
          />
        ))}
      </div>

      {audioError ? (
        <p className="text-xs font-semibold text-destructive">{audioError}</p>
      ) : null}
    </div>
  );
}

function OptionButton({
  option,
  index,
  disabled,
  hideText,
  selected,
  onSelect,
}: {
  option: { id: string; text: string; image?: string };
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
  onSelect: (option: { id: string; text: string; image?: string }) => void;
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
    (option: { id: string; text: string; image?: string }) => {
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

  useEffect(() => {
    if (answerState === 'sending') {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();

      if (round.format === 'TRUE_FALSE') {
        if (key === 'v' || key === '1') {
          event.preventDefault();
          answerBoolean(true);
        } else if (key === 'f' || key === '2') {
          event.preventDefault();
          answerBoolean(false);
        }
        return;
      }

      if (round.format === 'WORD_ORDER') {
        return;
      }

      const options = round.content.options ?? [];
      const indexFromNumber = Number(key) - 1;

      if (Number.isInteger(indexFromNumber) && indexFromNumber >= 0) {
        const option = options[indexFromNumber];
        if (option) {
          event.preventDefault();
          answerMcq(option);
        }
        return;
      }

      const indexFromLetter = key.charCodeAt(0) - 97;
      if (indexFromLetter >= 0 && indexFromLetter < options.length) {
        const option = options[indexFromLetter];
        if (option) {
          event.preventDefault();
          answerMcq(option);
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [answerState, round, answerMcq, answerBoolean]);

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
        <WordOrderStage round={round} answerState={answerState} onSubmit={(order) => onAnswer({ order })} />
      ) : (
        <McqStage
          round={round}
          answerState={answerState}
          selectedId={selectedId}
          onSelect={answerMcq}
        />
      )}

      <div className="flex min-h-7 items-center justify-center">
        {answerState === 'sending' ? (
          <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-[0.68rem] font-extrabold text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden="true" />
            Enviando respuesta...
          </span>
        ) : answerState === 'sent' ? (
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-[0.68rem] font-extrabold text-emerald-700"
          >
            <Check className="size-3.5" aria-hidden="true" />
            Respuesta enviada · puedes cambiarla
          </motion.span>
        ) : (
          <span className="text-[0.68rem] font-semibold text-muted-foreground">
            Responde antes de que se acabe el tiempo.
          </span>
        )}
      </div>
    </div>
  );
}

export function ResultsStage({
  results,
  standings,
  youId,
}: {
  results: RoundResults;
  standings: PublicStanding[];
  youId: string | undefined;
}) {
  const mine = results.players.find((player) => player.userId === youId);
  const meta = FORMAT_META[results.format];
  const Icon = meta.icon;
  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-5" data-testid="arena-results">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: easeOut }}
        className="text-center"
      >
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold',
            mine?.correct
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-rose-100 text-rose-700',
          )}
        >
          {mine?.correct ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <X className="size-4" aria-hidden="true" />
          )}
          {mine?.correct
            ? `Correcto · +${mine.points} puntos`
            : mine
              ? 'Esta vez no era esa'
              : 'No respondiste a tiempo'}
        </span>

        <div className="mt-4 flex items-center justify-center gap-2 text-[0.65rem] font-extrabold tracking-[0.16em] text-muted-foreground uppercase">
          <Icon className="size-3.5" aria-hidden="true" />
          Respuesta correcta
        </div>
        <p className="mt-1 font-display text-2xl leading-snug font-semibold tracking-[-0.02em] sm:text-3xl">
          {formatAnswer(results)}
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed font-semibold text-muted-foreground">
          {results.explanation}
        </p>
      </motion.div>

      <motion.div
        variants={staggerParent}
        initial={reducedMotion ? false : 'initial'}
        animate="animate"
        className="grid gap-2 sm:grid-cols-2"
      >
        {[...results.players]
          .sort((left, right) => right.points - left.points)
          .map((player) => (
            <motion.div
              key={player.userId}
              variants={staggerChild}
              className={cn(
                'flex items-center justify-between gap-3 rounded-2xl border px-3 py-2.5',
                player.userId === youId
                  ? 'border-primary/30 bg-secondary/70'
                  : 'border-border/60 bg-card',
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <ArenaAvatar
                  userId={player.userId}
                  name={player.displayName}
                  size="xs"
                  isYou={player.userId === youId}
                  answered={player.answer !== null}
                />
                <span className="truncate text-xs font-extrabold">
                  {player.displayName}
                  {player.userId === youId ? ' (tú)' : ''}
                </span>
              </div>
              <span
                className={cn(
                  'font-display text-sm font-semibold tabular-nums',
                  player.correct ? 'text-emerald-600' : 'text-muted-foreground',
                )}
              >
                +{player.points}
              </span>
            </motion.div>
          ))}
      </motion.div>

      <div className="rounded-2xl border border-border/60 bg-card p-3.5">
        <p className="mb-2 flex items-center gap-2 text-[0.65rem] font-extrabold tracking-[0.14em] text-muted-foreground uppercase">
          <TimerReset className="size-3.5" aria-hidden="true" />
          Tabla en vivo
        </p>
        <div className="space-y-1.5">
          {standings.slice(0, 5).map((standing, index) => (
            <motion.div
              key={standing.userId}
              layout
              className="flex items-center justify-between text-sm"
            >
              <span className="flex min-w-0 items-center gap-2 font-bold">
                <span className="w-4 text-center text-xs text-muted-foreground">
                  {index + 1}
                </span>
                <span className="truncate">{standing.displayName}</span>
              </span>
              <CountUp
                value={standing.score}
                className="font-display font-semibold tabular-nums"
              />
            </motion.div>
          ))}
        </div>
      </div>

      <div className="h-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full bg-primary/60"
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: reducedMotion ? 0 : 3.4, ease: 'linear' }}
        />
      </div>
      <p className="text-center text-[0.62rem] font-bold text-muted-foreground">
        Siguiente ronda en unos segundos...
      </p>
    </div>
  );
}
