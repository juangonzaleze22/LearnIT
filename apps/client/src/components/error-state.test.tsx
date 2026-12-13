import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ErrorState } from './error-state';

afterEach(cleanup);

describe('ErrorState', () => {
  it('muestra el título, la descripción y la acción', () => {
    render(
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
  });
});
