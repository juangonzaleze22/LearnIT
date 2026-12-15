import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

import { getOnboardingSteps } from './onboarding-steps';

interface OnboardingModalProps {
  open: boolean;
  displayName: string;
  hasLevel: boolean;
  onDismiss: () => void;
  onStartPlacement: () => void;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const slideVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -18 }),
};

export function OnboardingModal({
  open,
  displayName,
  hasLevel,
  onDismiss,
  onStartPlacement,
}: OnboardingModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const reducedMotion = useReducedMotion();
  const steps = getOnboardingSteps(displayName);
  const currentStep = steps[currentIndex];
  const isLastStep = currentIndex === steps.length - 1;
  const motionDirection = reducedMotion ? 0 : direction;
  const transitionDuration = reducedMotion ? 0 : 0.22;

  useEffect(() => {
    if (!open) {
      return;
    }

    for (const step of getOnboardingSteps(displayName)) {
      const image = new Image();
      image.src = step.image;
    }
  }, [displayName, open]);

  function goNext() {
    setDirection(1);
    setCurrentIndex((index) => Math.min(index + 1, steps.length - 1));
  }

  function goBack() {
    setDirection(-1);
    setCurrentIndex((index) => Math.max(index - 1, 0));
  }

  function handlePrimaryAction() {
    if (!isLastStep) {
      goNext();
      return;
    }

    if (hasLevel) {
      onDismiss();
      return;
    }

    onStartPlacement();
  }

  const primaryLabel = isLastStep ? (hasLevel ? 'Empezar' : 'Descubrir mi nivel') : 'Siguiente';

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onDismiss();
        }
      }}
    >
      <DialogContent
        showClose={false}
        onInteractOutside={(event) => event.preventDefault()}
        className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-t-[2rem] p-0 pb-0 sm:max-w-[34rem] sm:rounded-[2rem] sm:p-0 sm:pb-0"
      >
        <div className="relative shrink-0 overflow-hidden">
          <div
            className={cn(
              'relative aspect-[5/3] max-h-[min(42dvh,18rem)] w-full overflow-hidden border-b border-border/60',
              currentStep.stageClass,
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentStep.id}
                className="absolute inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: transitionDuration, ease: EASE }}
              >
                <motion.img
                  src={currentStep.image}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="h-full w-full object-cover"
                  initial={false}
                  animate={reducedMotion ? undefined : { y: [0, -5, 0], scale: 1.04 }}
                  transition={
                    reducedMotion
                      ? undefined
                      : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {!isLastStep ? (
            <button
              type="button"
              onClick={onDismiss}
              className="absolute top-4 right-4 rounded-full bg-card/90 px-4 py-2 text-xs font-extrabold text-foreground shadow-sm backdrop-blur transition-colors outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              Saltar
            </button>
          ) : null}
        </div>

        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-2 sm:px-8 sm:pt-7">
            <AnimatePresence mode="wait" initial={false} custom={motionDirection}>
              <motion.div
                key={currentStep.id}
                custom={motionDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: transitionDuration, ease: EASE }}
              >
                <p className="text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
                  {currentStep.eyebrow}
                </p>
                <DialogTitle className="mt-2 text-balance text-[1.75rem] leading-[1.05] sm:text-[2rem]">
                  {currentStep.title}
                </DialogTitle>
                <DialogDescription className="mt-3 text-[0.95rem] leading-relaxed font-semibold sm:text-base">
                  {currentStep.description}
                </DialogDescription>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="shrink-0 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:px-8 sm:pt-4 sm:pb-7">
            <div className="mb-4 flex items-center justify-center gap-2" aria-hidden="true">
              {steps.map((step, index) => (
                <span
                  key={step.id}
                  className={cn(
                    'h-2 rounded-full transition-all duration-300',
                    index === currentIndex ? 'w-7 bg-primary' : 'w-2 bg-foreground/15',
                  )}
                />
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              Paso {currentIndex + 1} de {steps.length}
            </p>

            <div className="flex items-center gap-2">
              {currentIndex > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={goBack}
                  className="px-4 text-muted-foreground"
                >
                  <ArrowLeft aria-hidden="true" />
                  Atrás
                </Button>
              ) : null}
              <Button type="button" size="lg" onClick={handlePrimaryAction} className="flex-1">
                {primaryLabel}
                {isLastStep && !hasLevel ? (
                  <Sparkles aria-hidden="true" />
                ) : (
                  <ArrowRight aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
