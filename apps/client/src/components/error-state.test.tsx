import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ErrorState } from './error-state';

afterEach(cleanup);

describe('ErrorState', () => {
  it('muestra la ilustración, el título, la descripción y la acción', () => {
    const { container } = render(
      <ErrorState
        title="Lección bloqueada"
        description="Completa la lección anterior para continuar."
        action={<button type="button">Volver a la ruta</button>}
      />,
    );

    expect(screen.getByText('Lección bloqueada')).toBeVisible();
    expect(
      screen.getByText('Completa la lección anterior para continuar.'),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Volver a la ruta' }),
    ).toBeVisible();
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/art/emoji/disappointed_face_3d.png',
    );
  });

  it('permite usar una ilustración específica', () => {
    const { container } = render(
      <ErrorState
        title="Lección bloqueada"
        description="Completa la lección anterior."
        art="/art/emoji/no_entry_3d.png"
      />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/art/emoji/no_entry_3d.png',
    );
  });
});
