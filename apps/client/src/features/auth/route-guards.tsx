import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { Spinner } from '@/components/ui/spinner';

import { useAuth } from './auth-provider';
import { isNativePlatform } from './platform';

function SessionLoader({ label }: { label: string }) {
  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-6"
      role="status"
      aria-live="polite"
    >
      <Brand />
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Spinner />
        {label}
      </div>
    </div>
  );
}

export function LandingRoute() {
  const { status } = useAuth();

  if (isNativePlatform) {
    if (status === 'loading') {
      return <SessionLoader label="Comprobando tu sesión" />;
    }

    return <Navigate to={status === 'authenticated' ? '/app' : '/login'} replace />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <SessionLoader label="Comprobando tu sesión" />;
  }

  if (status === 'authenticated') {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
}

export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <SessionLoader label="Preparando tu espacio" />;
  }

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}
