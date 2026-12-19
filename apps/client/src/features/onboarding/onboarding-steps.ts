export interface OnboardingStep {
  id: 'welcome' | 'speak' | 'path';
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  stageClass: string;
}

export function getOnboardingSteps(displayName: string): OnboardingStep[] {
  const name = displayName.trim();

  return [
    {
      id: 'welcome',
      eyebrow: name ? `Hola, ${name}` : 'Hola',
      title: 'Bienvenido a LearnIt',
      description:
        'Aprende inglés a tu ritmo con lecciones breves, práctica hablada y repaso personalizado.',
      image: '/art/onboarding/onboarding-welcome.webp',
      stageClass: 'module-lavender',
    },
    {
      id: 'speak',
      eyebrow: 'Escenarios',
      title: 'Habla desde el primer día',
      description:
        'Practica conversaciones reales con voz: escucha, responde y recibe correcciones al momento, sin miedo a equivocarte.',
      image: '/art/onboarding/onboarding-speak.webp',
      stageClass: 'module-mint',
    },
    {
      id: 'path',
      eyebrow: 'Tu ruta',
      title: 'Un paso a la vez',
      description:
        'Descubre tu nivel, sigue tu ruta diaria y repasa lo que se te escapa. Y cuando quieras, reta a tus amigos en la Arena.',
      image: '/art/onboarding/onboarding-path.webp',
      stageClass: 'module-butter',
    },
  ];
}
