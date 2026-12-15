import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InlineError } from './inline-error';

afterEach(cleanup);

describe('InlineError', () => {
  it('muestra el mensaje de conexión y permite reintentar', () => {
    const onRetry = vi.fn();

    const { container } = render(
      <InlineError
        title="No pudimos cargar tu progreso"
        error={{ status: 0 }}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole('alert')).toBeVisible();
    expect(screen.getByText('No pudimos cargar tu progreso')).toBeVisible();
    expect(
      screen.getByText('Revisa tu conexión e inténtalo de nuevo.'),
    ).toBeVisible();
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/art/emoji/disappointed_face_3d.png',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('usa la descripción personalizada cuando no es un error de conexión', () => {
    render(
      <InlineError
        title="No pudimos cargar las salas"
        description="El servidor respondió con un error."
        error={new Error('server error')}
      />,
    );

    expect(screen.getByText('El servidor respondió con un error.')).toBeVisible();
  });
});
