import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthProvider } from '@/features/auth/auth-provider';
import type { HealthResponse } from '@/features/foundation/health';

import { HomePage } from './home-page';

const healthyResponse: HealthResponse = {
  status: 'ok',
  service: 'learnit-api',
  version: '0.1.0',
  environment: 'test',
  timestamp: '2026-12-07T12:00:00.000Z',
  checks: {
    database: {
      status: 'up',
      latencyMs: 4,
    },
  },
};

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

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HomePage', () => {
  it('presenta la propuesta y confirma el estado de la API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL) => {
        if (String(input).includes('/auth/refresh')) {
          return Promise.resolve(new Response(null, { status: 401 }));
        }

        return Promise.resolve(
          new Response(JSON.stringify(healthyResponse), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }),
    );

    renderHomePage();

    expect(
      screen.getByRole('heading', { name: /Habla inglés como si lo vivieras/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Ionic React')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Empezar' })).toBeInTheDocument();
    expect(await screen.findByText('Todo conectado')).toBeInTheDocument();
    expect(await screen.findByText(/learnit-api/)).toBeInTheDocument();
  });
});
