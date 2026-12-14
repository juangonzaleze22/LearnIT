import type { Transition, Variants } from 'motion/react';

export const spring: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.7,
};

export const softSpring: Transition = {
  type: 'spring',
  stiffness: 220,
  damping: 26,
  mass: 0.9,
};

export const easeOut = [0.22, 1, 0.36, 1] as const;

export const screenVariants: Variants = {
  initial: { opacity: 0, y: 18, scale: 0.99 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.32, ease: easeOut },
  },
  exit: {
    opacity: 0,
    y: -14,
    scale: 0.99,
    transition: { duration: 0.18, ease: 'easeIn' },
  },
};

export const riseVariants: Variants = {
  initial: { opacity: 0, y: 14 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: easeOut },
  },
  exit: { opacity: 0, y: -10, transition: { duration: 0.16 } },
};

export const popVariants: Variants = {
  initial: { opacity: 0, scale: 0.92 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { ...spring },
  },
  exit: { opacity: 0, scale: 0.96, transition: { duration: 0.14 } },
};

export const staggerParent: Variants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.045, delayChildren: 0.05 },
  },
};

export const staggerChild: Variants = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: easeOut },
  },
};

export const answerButtonVariants: Variants = {
  idle: { scale: 1, y: 0, opacity: 1 },
  selected: { scale: 1.01, y: -3 },
  locked: { scale: 1, y: 0, opacity: 0.55 },
  correct: { scale: 1.02, y: -2 },
  wrong: { scale: 0.99, y: 0 },
};
