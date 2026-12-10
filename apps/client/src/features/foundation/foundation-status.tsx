import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import { useHealth } from './health';

export function FoundationStatus() {
  const health = useHealth();
  const databaseIsUp = health.data?.checks.database.status === 'up';
  const isReady = health.data?.status === 'ok' && databaseIsUp;

  return (
    <Card className="border-primary/15 bg-card/85 backdrop-blur-sm">
      <CardHeader className="gap-3 sm:flex sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">Estado de la base</CardTitle>
            <Badge variant="outline">Fase 0</Badge>
          </div>
          <CardDescription>
            Comprobación en vivo del cliente, la API y PostgreSQL.
          </CardDescription>
        </div>
        <StatusLabel
          isPending={health.isPending}
          isError={health.isError}
          isReady={isReady}
        />
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatusItem label="Cliente" value="Ionic React" ready />
          <StatusItem label="Interfaz" value="shadcn/ui" ready />
          <StatusItem
            label="API"
            value={health.data ? `v${health.data.version}` : 'Sin respuesta'}
            ready={Boolean(health.data)}
            pending={health.isPending}
          />
          <StatusItem
            label="PostgreSQL"
            value={
              databaseIsUp
                ? 'Conectado'
                : health.isPending
                  ? 'Comprobando'
                  : health.data
                    ? 'Sin conexión'
                    : 'Sin datos'
            }
            ready={databaseIsUp}
            pending={health.isPending}
          />
        </dl>
        <p className="mt-5 border-t pt-4 font-mono text-[0.7rem] leading-relaxed text-muted-foreground">
          {health.data
            ? `${health.data.service} · ${health.data.environment} · ${health.data.timestamp}`
            : 'Esperando señal de /api/health'}
        </p>
      </CardContent>
    </Card>
  );
}

function StatusLabel({
  isPending,
  isError,
  isReady,
}: {
  isPending: boolean;
  isError: boolean;
  isReady: boolean;
}) {
  if (isPending) {
    return (
      <Badge variant="secondary" aria-live="polite">
        <LoaderCircle className="animate-spin" aria-hidden="true" />
        Comprobando
      </Badge>
    );
  }

  if (isError || !isReady) {
    return (
      <Badge variant="destructive" aria-live="polite">
        <CircleAlert aria-hidden="true" />
        Revisar conexión
      </Badge>
    );
  }

  return (
    <Badge aria-live="polite">
      <CircleCheck aria-hidden="true" />
      Todo conectado
    </Badge>
  );
}

function StatusItem({
  label,
  value,
  ready,
  pending = false,
}: {
  label: string;
  value: string;
  ready: boolean;
  pending?: boolean;
}) {
  return (
    <div className="rounded-2xl border bg-background/55 px-4 py-3">
      <dt className="text-[0.65rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
        <span
          className={cn(
            'size-2 rounded-full',
            ready ? 'bg-emerald-600' : pending ? 'animate-pulse bg-amber-500' : 'bg-destructive',
          )}
          aria-hidden="true"
        />
        {value}
      </dd>
    </div>
  );
}
