import { Check, Volume2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect } from 'react';

import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

import type { ActivityContent, ActivityFormat, ChoiceOption } from '../types';
import { easeOut } from '../motion';
import { useSpeech } from '../use-speech';
import { prefetchSpeech, useSpeechPlayback } from '../use-speech-playback';

export function ChoiceExercise({
  content,
  format,
  options,
  selectedOption,
  feedback,
  checking,
  onSelect,
  audioSource = 'browser',
}: {
  content: ActivityContent;
  format: ActivityFormat;
  options: ChoiceOption[];
  selectedOption: string | null;
  feedback: { isCorrect: boolean } | null;
  checking: boolean;
  onSelect: (optionId: string) => void;
  audioSource?: 'browser' | 'tts';
}) {
  const browserSpeech = useSpeech();
  const ttsSpeech = useSpeechPlayback();
  const showAudio = format === 'LISTEN_SELECT' || format === 'IMAGE_SELECT';
  const isImage = format === 'IMAGE_SELECT';
  const audioText = content.audioText ?? content.question;
  const usesTts = audioSource === 'tts' || !browserSpeech.supported;
  const supported = usesTts ? true : browserSpeech.supported;
  const speaking = usesTts
    ? ttsSpeech.isSpeaking && ttsSpeech.activeText === audioText
    : browserSpeech.speaking;
  const loading = usesTts && ttsSpeech.loadingText === audioText;
  const audioError = usesTts ? ttsSpeech.error : null;

  useEffect(() => {
    if (showAudio && usesTts) {
      prefetchSpeech(audioText);
    }
  }, [audioText, showAudio, usesTts]);

  function handlePlayAudio() {
    if (usesTts) {
      void ttsSpeech.speak(audioText);
      return;
    }

    browserSpeech.speak(audioText);
  }

  return (
    <div>
      {showAudio ? (
        <div className="mb-5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={handlePlayAudio}
            disabled={!supported || loading}
            className="flex size-16 items-center justify-center rounded-[1.4rem] bg-primary text-primary-foreground shadow-[0_10px_24px_-12px_var(--primary)] transition-transform hover:scale-[1.03] disabled:opacity-50"
            aria-label="Escuchar el audio"
          >
            {loading ? (
              <Spinner />
            ) : (
              <Volume2 className="size-7" aria-hidden="true" />
            )}
          </button>
          <p className="text-xs font-semibold text-muted-foreground">
            {loading
              ? 'Cargando audio…'
              : supported
                ? speaking
                  ? 'Reproduciendo…'
                  : 'Toca para escuchar'
                : 'Audio no disponible en este navegador'}
          </p>
          {audioError ? (
            <p className="text-xs font-semibold text-destructive">{audioError}</p>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn('grid gap-2.5', isImage ? 'grid-cols-2' : 'grid-cols-1')}
        role="group"
        aria-label="Opciones de respuesta"
      >
        {options.map((option, index) => {
          const isSelected = selectedOption === option.id;
          const selectedCorrect = Boolean(feedback?.isCorrect && isSelected);
          const selectedWrong = Boolean(feedback && !feedback.isCorrect && isSelected);
          const checkingThis = checking && isSelected;

          return (
            <motion.button
              key={option.id}
              type="button"
              data-testid="lesson-option"
              onClick={() => onSelect(option.id)}
              disabled={Boolean(feedback) || checking}
              aria-pressed={isSelected}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: Math.min(index * 0.045, 0.25),
                duration: 0.24,
                ease: easeOut,
              }}
              whileTap={!feedback && !checking ? { scale: 0.985 } : undefined}
              className={cn(
                'flex items-center rounded-2xl border-2 text-left text-sm font-semibold transition-all',
                isImage ? 'flex-col gap-2 p-3' : 'min-h-14 px-4 py-3',
                !feedback && !isSelected &&
                  'border-border bg-background/60 hover:border-primary/30 hover:bg-muted',
                !feedback && isSelected && 'border-primary bg-secondary/70 shadow-sm',
                selectedCorrect &&
                  'animate-pop border-emerald-600 bg-emerald-600/10 text-emerald-900',
                selectedWrong &&
                  'animate-shake border-destructive bg-destructive/10 text-destructive',
                feedback && !isSelected &&
                  'border-border bg-background/40 text-muted-foreground',
              )}
            >
              {isImage ? (
                <>
                  <span className="relative flex h-20 w-20 items-center justify-center">
                    {option.image ? (
                      <img
                        src={option.image}
                        alt=""
                        className="h-20 w-20 object-contain"
                        loading="lazy"
                        draggable={false}
                      />
                    ) : (
                      <span className="flex size-16 items-center justify-center rounded-2xl bg-muted font-display text-2xl text-muted-foreground">
                        {option.text.charAt(0)}
                      </span>
                    )}
                    {selectedCorrect ? (
                      <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                        <Check className="size-4" />
                      </span>
                    ) : selectedWrong ? (
                      <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full bg-destructive text-white">
                        <X className="size-4" />
                      </span>
                    ) : null}
                  </span>
                  <span className="text-sm font-semibold">{option.text}</span>
                </>
              ) : (
                <>
                  <span
                    className={cn(
                      'mr-3 flex size-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold uppercase',
                      selectedCorrect && 'border-emerald-600 bg-emerald-600 text-white',
                      selectedWrong && 'border-destructive bg-destructive text-white',
                      !feedback && isSelected &&
                        'border-primary bg-primary text-primary-foreground',
                      !feedback && !isSelected &&
                        'border-border text-muted-foreground',
                      feedback && !isSelected &&
                        'border-border text-muted-foreground',
                    )}
                    aria-hidden="true"
                  >
                    {checkingThis ? (
                      <Spinner className="size-4" />
                    ) : selectedCorrect ? (
                      <Check className="size-4" />
                    ) : selectedWrong ? (
                      <X className="size-4" />
                    ) : (
                      option.id
                    )}
                  </span>
                  {option.text}
                </>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
