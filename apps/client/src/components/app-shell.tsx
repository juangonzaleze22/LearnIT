import {
  BookOpen,
  Clapperboard,
  Gamepad2,
  Home,
  LogOut,
  RotateCcw,
  Route,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

import { Brand } from '@/components/brand';
import {
  MobileHeaderActionsContext,
  MobileHeaderBackContext,
} from '@/components/mobile-header-actions';
import { cn } from '@/lib/utils';
import { useAuth } from '@/features/auth/auth-provider';

const navigation = [
  { to: '/app', label: 'Inicio', icon: Home, end: true },
  { to: '/app/learn', label: 'Ruta', icon: Route, end: false },
  { to: '/app/library', label: 'Biblioteca', icon: BookOpen, end: false },
  { to: '/app/scenes', label: 'Escenas', icon: Clapperboard, end: false },
  { to: '/app/arena', label: 'Arena', icon: Gamepad2, end: false },
  { to: '/app/review', label: 'Repaso', icon: RotateCcw, end: false },
];

function navClasses(isActive: boolean) {
  return cn(
    'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors',
    isActive
      ? 'bg-primary text-primary-foreground shadow-[0_8px_18px_-10px_var(--primary)]'
      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [headerActionsSlot, setHeaderActionsSlot] = useState<HTMLDivElement | null>(
    null,
  );
  const [headerBackSlot, setHeaderBackSlot] = useState<HTMLDivElement | null>(null);

  const initial = user?.displayName.trim().charAt(0).toUpperCase() || 'L';

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <MobileHeaderActionsContext.Provider value={headerActionsSlot}>
    <MobileHeaderBackContext.Provider value={headerBackSlot}>
    <div className="app-ambient relative min-h-dvh overflow-x-clip bg-background">
      <header className="safe-shell-header sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-1">
            <div ref={setHeaderBackSlot} className="flex sm:hidden" />
            <Link to="/app" aria-label="Ir al inicio de tu espacio">
              <Brand />
            </Link>
          </div>

          <nav className="hidden items-center gap-1 sm:flex" aria-label="Navegación principal">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => navClasses(isActive)}
              >
                <item.icon className="size-4" aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-0.5 sm:gap-1.5">
            <div
              ref={setHeaderActionsSlot}
              className="flex items-center gap-0.5 sm:hidden"
            />
            <Link
              to="/app/profile"
              className="flex size-9 items-center justify-center rounded-full bg-secondary text-sm font-extrabold text-secondary-foreground transition-opacity hover:opacity-80 sm:size-10"
              aria-label="Abrir perfil"
            >
              {initial}
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 sm:size-10"
              aria-label="Cerrar sesión"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="safe-shell-main mx-auto w-full max-w-6xl px-4 pt-7 sm:px-8 sm:pt-10 sm:pb-16">
        <Outlet />
      </main>

      <nav
        className="safe-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/94 backdrop-blur-xl sm:hidden"
        aria-label="Navegación móvil"
      >
        <div className="mx-auto grid max-w-lg grid-cols-6 px-1">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-16 flex-col items-center justify-center gap-1 text-[0.68rem] font-bold transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-8 w-12 items-center justify-center rounded-full transition-colors',
                      isActive && 'bg-secondary',
                    )}
                  >
                    <item.icon className="size-4" aria-hidden="true" />
                  </span>
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
    </MobileHeaderBackContext.Provider>
    </MobileHeaderActionsContext.Provider>
  );
}
