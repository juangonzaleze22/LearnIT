export const CATEGORY_LABELS: Record<string, string> = {
  grammar: 'Gramática',
  tenses: 'Tiempos verbales',
  'phrasal-verbs': 'Verbos frasales',
  verbs: 'Verbos',
  vocabulary: 'Vocabulario',
  pronunciation: 'Pronunciación',
  listening: 'Listening',
};

export function categoryLabel(category: string) {
  return CATEGORY_LABELS[category] ?? category;
}
