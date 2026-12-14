import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';

const sections = [
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '#funciones', label: 'Funciones' },
  { href: '#arena', label: 'Arena' },
  { href: '#app', label: 'App' },
];

export function LandingHeader({ authenticated }: { authenticated: boolean }) {
  return (
    <header className="safe-shell-header sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        <Link
          to="/"
          aria-label="LearnIt, inicio"
          className="rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
        >
          <Brand />
        </Link>

        <nav
          aria-label="Secciones de la página"
          className="hidden items-center gap-7 text-sm font-bold text-muted-foreground lg:flex"
        >
          {sections.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className="rounded-full py-1 transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background focus-visible:outline-none"
            >
              {section.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {authenticated ? (
            <Button asChild size="sm">
              <Link to="/app">
                <LayoutDashboard aria-hidden="true" />
                Mi espacio
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost">
                <Link to="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register">
                  Empezar
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
