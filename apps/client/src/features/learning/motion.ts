import type { Transition, Variants } from 'motion/react';

export const spring: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.8,
};

export const easeOut = [0.22, 1, 0.36, 1] as const;

export const questionVariants: Variants = {
  enter: { opacity: 0, x: 28, scale: 0.99 },
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.28, ease: easeOut },
  },
  exit: {
    opacity: 0,
    x: -24,
    scale: 0.99,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};

export const listItemVariants: Variants = {
  enter: { opacity: 0, y: 12 },
  center: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.26, ease: easeOut },
  },
};
