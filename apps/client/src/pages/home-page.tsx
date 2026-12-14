import { LandingApp } from '@/features/landing/landing-app';
import {
  LandingFaq,
  LandingFinalCta,
  LandingFooter,
} from '@/features/landing/landing-closing';
import { LandingHeader } from '@/features/landing/landing-header';
import { LandingHero } from '@/features/landing/landing-hero';
import {
  LandingArena,
  LandingBento,
  LandingLibrary,
  LandingMethod,
  LandingScenes,
} from '@/features/landing/landing-sections';
import { useAuth } from '@/features/auth/auth-provider';

export function HomePage() {
  const { status } = useAuth();
  const authenticated = status === 'authenticated';

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <a
        href="#contenido"
        className="sr-only z-[60] rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Saltar al contenido
      </a>

      <div
        className="paper-glow pointer-events-none absolute inset-x-0 top-0 h-[920px]"
        aria-hidden="true"
      />
      <div
        className="page-grid pointer-events-none absolute inset-x-0 top-0 h-[760px] opacity-50"
        aria-hidden="true"
      />

      <LandingHeader authenticated={authenticated} />

      <main id="contenido" className="relative z-10">
        <LandingHero authenticated={authenticated} />
        <LandingMethod />
        <LandingScenes authenticated={authenticated} />
        <LandingLibrary authenticated={authenticated} />
        <LandingArena authenticated={authenticated} />
        <LandingBento />
        <LandingApp authenticated={authenticated} />
        <LandingFaq />
        <LandingFinalCta authenticated={authenticated} />
      </main>

      <LandingFooter />
    </div>
  );
}
