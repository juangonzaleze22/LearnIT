import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '@/features/auth/auth-provider';

import { HomePage } from './home-page';

function renderHomePage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

function stubAnonymousSession() {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) => {
      if (String(input).includes('/auth/refresh')) {
        return Promise.resolve(new Response(null, { status: 401 }));
      }

      return Promise.resolve(new Response(null, { status: 404 }));
    }),
  );
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  stubAnonymousSession();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('HomePage', () => {
  it('presenta la propuesta, el producto real y las secciones clave', () => {
    const { container } = renderHomePage();

    expect(
      screen.getByRole('heading', { name: /Habla inglés como si lo vivieras/i }),
    ).toBeInTheDocument();

    for (const heading of [
      'De entender inglés a hablarlo, sin saltarte pasos.',
      'Elige una situación. Después, háblala.',
      'Tu guía de inglés, tema por tema.',
      'Aprende compitiendo. Sube en la liga.',
      'Todo lo que avanzas, a la vista.',
      'Tu inglés también va contigo.',
      'Lo que quieres saber antes de empezar.',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
    }

    expect(screen.getAllByText(/Android · Próximamente/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText('¿Necesito saber inglés para empezar?'),
    ).toBeInTheDocument();

    const createAccount = screen.getAllByRole('link', { name: /Crear mi cuenta/i })[0];
    expect(createAccount).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Empezar' })).toHaveAttribute(
      'href',
      '/register',
    );

    expect(
      container.querySelector('video[aria-label*="Llamada de práctica real"]'),
    ).toBeInTheDocument();
    expect(container.querySelectorAll('video')).toHaveLength(4);

    for (const outdated of ['Ionic React', 'Playwright', 'Fase 2', 'Todo conectado']) {
      expect(screen.queryByText(outdated)).not.toBeInTheDocument();
    }
  });

  it('respeta prefers-reduced-motion y permite reproducir el video manualmente', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    const { container } = renderHomePage();

    const video = container.querySelector('video[aria-label*="Llamada de práctica real"]');
    expect(video).toHaveAttribute('data-reduced-motion', 'true');

    const playButton = screen.getByRole('button', {
      name: /Reproducir video: Llamada de práctica real/i,
    });
    fireEvent.click(playButton);

    expect(
      screen.getByRole('button', { name: /Pausar video: Llamada de práctica real/i }),
    ).toBeInTheDocument();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });
});
