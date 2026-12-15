import { ArrowLeft, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { StatusPlaceholder } from '@/components/status-placeholder';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/auth-provider';

const NOT_FOUND_ART = '/art/emoji/magnifying_glass_tilted_left_3d.png';

export function NotFoundPage({ variant = 'public' }: { variant?: 'public' | 'app' }) {
  const { status } = useAuth();
  const authenticated = status === 'authenticated';
  const homePath = authenticated ? '/app' : '/';
  const secondaryPath = authenticated ? '/app/learn' : '/login';
  const secondaryLabel = authenticated ? 'Ir a mi ruta' : 'Iniciar sesión';

  const content = (
    <StatusPlaceholder
      art={NOT_FOUND_ART}
      tone="butter"
      title="No encontramos esta página"
      description="Puede que el enlace haya cambiado o que la página ya no exista. Vuelve al inicio y sigue donde ibas."
      action={
        <Button asChild size="lg">
          <Link to={homePath}>
            {variant === 'app' ? <Home aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
            {variant === 'app' ? 'Volver al inicio' : authenticated ? 'Ir a mi espacio' : 'Volver al inicio'}
          </Link>
        </Button>
      }
      secondaryAction={
        <Button asChild size="lg" variant="outline">
          <Link to={secondaryPath}>{secondaryLabel}</Link>
        </Button>
      }
    />
  );

  if (variant === 'app') {
    return <div className="py-6 sm:py-10">{content}</div>;
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-background">
      <div className="paper-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="page-grid pointer-events-none absolute inset-0 opacity-35" aria-hidden="true" />

      <header className="safe-auth-header relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pb-4 sm:px-8">
        <Link to={homePath} aria-label="Volver al inicio de LearnIt">
          <Brand />
        </Link>
        <Link
          to={homePath}
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Inicio
        </Link>
      </header>

      <main className="safe-auth-page relative z-10 mx-auto flex w-full max-w-6xl items-center justify-center px-5 py-10 sm:px-8">
        {content}
      </main>
    </div>
  );
}
