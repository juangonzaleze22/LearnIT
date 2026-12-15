import {
  BookOpenText,
  Headphones,
  Image as ImageIcon,
  ListOrdered,
  ListChecks,
  Mic,
  type LucideIcon,
} from 'lucide-react';

import type { GameFormat } from './game-types';

export interface FormatMeta {
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  chipClass: string;
}

export const FORMAT_META: Record<GameFormat, FormatMeta> = {
  TEXT_MCQ: {
    label: 'Vocabulario',
    shortLabel: 'Vocab',
    icon: BookOpenText,
    chipClass: 'bg-secondary text-secondary-foreground',
  },
  AUDIO_MCQ: {
    label: 'Listening',
    shortLabel: 'Listening',
    icon: Headphones,
    chipClass: 'bg-sky-100 text-sky-700',
  },
  IMAGE_MCQ: {
    label: 'Imagen',
    shortLabel: 'Imagen',
    icon: ImageIcon,
    chipClass: 'bg-amber-100 text-amber-700',
  },
  TRUE_FALSE: {
    label: 'Verdadero o falso',
    shortLabel: 'V/F',
    icon: ListChecks,
    chipClass: 'bg-emerald-100 text-emerald-700',
  },
  WORD_ORDER: {
    label: 'Ordena la frase',
    shortLabel: 'Ordenar',
    icon: ListOrdered,
    chipClass: 'bg-rose-100 text-rose-700',
  },
  MATCH_PAIRS: {
    label: 'Parejas',
    shortLabel: 'Parejas',
    icon: ListChecks,
    chipClass: 'bg-violet-100 text-violet-700',
  },
  SPEAK_REPEAT: {
    label: 'Escucha y repite',
    shortLabel: 'Speaking',
    icon: Mic,
    chipClass: 'bg-fuchsia-100 text-fuchsia-700',
  },
};
