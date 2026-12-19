import { InlineError } from '@/components/inline-error';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import {
  ScenesDesktopFilters,
  ScenesHeaderActions,
  ScenesMobileFilterBar,
} from '@/features/scenes/scenes-page-controls';
import {
  ScenesFiltersSheet,
  ScenesSearchSheet,
} from '@/features/scenes/scenes-page-modals';
import {
  ScenesGroups,
  ScenesHeader,
  ScenesHighlights,
} from '@/features/scenes/scenes-page-parts';
import { useScenesPage } from '@/features/scenes/use-scenes-page';

export function ScenesPage() {
  const page = useScenesPage();
  const { scenes } = page;

  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <ScenesHeader />
      <ScenesHighlights />

      {scenes.isPending ? (
        <div className="flex min-h-[24vh] items-center justify-center gap-2 text-sm font-semibold text-muted-foreground">
          <Spinner />
          Cargando escenarios
        </div>
      ) : scenes.isError ? (
        <InlineError
          title="No pudimos cargar los escenarios"
          error={scenes.error}
          onRetry={() => void scenes.refetch()}
          retrying={scenes.isFetching}
        />
      ) : page.allScenarios.length === 0 ? (
        <Alert>
          <AlertTitle>No hay escenarios publicados</AlertTitle>
          <AlertDescription>
            Ejecuta el seed para cargar los escenarios iniciales.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <ScenesDesktopFilters page={page} />
          <ScenesMobileFilterBar page={page} />
          <ScenesGroups page={page} />
          <ScenesHeaderActions page={page} />
          <ScenesFiltersSheet page={page} />
          <ScenesSearchSheet page={page} />
        </>
      )}
    </div>
  );
}
