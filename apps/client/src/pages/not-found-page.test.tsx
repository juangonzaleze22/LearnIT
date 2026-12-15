import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  status: 'anonymous' as 'anonymous' | 'authenticated' | 'loading',
}));

vi.mock('@/features/auth/auth-provider', () => ({
  useAuth: () => ({ status: auth.status }),
}));

import { NotFoundPage } from './not-found-page';

beforeEach(() => {
  auth.status = 'anonymous';
});

afterEach(cleanup);

describe('NotFoundPage', () => {
  it('muestra la ilustración y acciones para volver', () => {
    const { container } = render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: 'No encontramos esta página' }),
    ).toBeVisible();
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/art/emoji/magnifying_glass_tilted_left_3d.png',
    );
    expect(
      screen.getByRole('link', { name: 'Volver al inicio' }),
    ).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/login',
    );
  });

  it('mantiene la navegación de la app en la variante interna con sesión', () => {
    auth.status = 'authenticated';

    render(
      <MemoryRouter>
        <NotFoundPage variant="app" />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('link', { name: 'Volver al inicio' }),
    ).toHaveAttribute('href', '/app');
    expect(screen.getByRole('link', { name: 'Ir a mi ruta' })).toHaveAttribute(
      'href',
      '/app/learn',
    );
  });
});
