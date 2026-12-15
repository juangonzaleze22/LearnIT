import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

import { ErrorState } from '@/components/error-state';
import { MobileBackButton } from '@/components/mobile-back-button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

export function LessonLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
      <Spinner />
      Abriendo la lección
    </div>
  );
}

export function LessonErrorView({
  isLocked,
  onRetry,
}: {
  isLocked: boolean;
  onRetry: () => void;
}) {
  return (
    <ErrorState
      tone={isLocked ? 'neutral' : 'danger'}
      art={isLocked ? '/art/emoji/no_entry_3d.png' : undefined}
      title={isLocked ? 'Esta lección está bloqueada' : 'No pudimos abrir esta lección'}
      description={
        isLocked
          ? 'Completa la lección anterior o vuelve a tu ruta para continuar.'
          : 'Revisa tu conexión e inténtalo de nuevo. Si el problema continúa, vuelve a la ruta.'
      }
      action={
        <Button asChild>
          <Link to="/app/learn">
            <ArrowLeft aria-hidden="true" />
            Volver a la ruta
          </Link>
        </Button>
      }
      secondaryAction={
        !isLocked ? (
          <Button type="button" variant="outline" onClick={onRetry}>
            <RotateCcw aria-hidden="true" />
            Reintentar
          </Button>
        ) : undefined
      }
    />
  );
}

export function LessonEmptyState() {
  return (
    <Alert>
      <AlertTitle>Esta lección todavía no tiene preguntas</AlertTitle>
      <AlertDescription>
        Vuelve a la ruta y elige otra lección mientras preparamos el contenido.
      </AlertDescription>
    </Alert>
  );
}

export function RetryIntro({
  retryCount,
  onStart,
}: {
  retryCount: number;
  onStart: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <MobileBackButton to="/app/learn" label="Volver a la ruta" />
      <Link
        to="/app/learn"
        className="hidden items-center gap-2 rounded-full py-1 text-xs font-bold text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Volver a la ruta
      </Link>

      <Card className="pop-card overflow-hidden py-0">
        <CardContent className="p-6 text-center sm:p-9">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <RotateCcw className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-6 text-[0.68rem] font-bold tracking-[0.16em] text-[var(--chart-1)] uppercase">
            Repaso rápido
          </p>
          <h1 className="mt-2 font-display text-4xl leading-none font-semibold tracking-[-0.04em]">
            Corrijamos {retryCount}.
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            Vuelven las preguntas que fallaste, con las opciones en otro orden. Lo que
            siga mal al final quedará en Repaso.
          </p>
          <Button type="button" size="lg" className="mt-7" onClick={onStart}>
            Repasar ahora
            <ArrowRight aria-hidden="true" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
