import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ExerciseFeedbackSheet } from './exercise-feedback';

afterEach(cleanup);

describe('ExerciseFeedbackSheet', () => {
  it('muestra Reintentar cuando se ofrece una segunda oportunidad', () => {
    const onRetry = vi.fn();

    render(
      <ExerciseFeedbackSheet
        variant="info"
        title="Práctica de voz"
        description="Esta práctica no afecta la nota."
        onContinue={vi.fn()}
        onRetry={onRetry}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('no muestra Reintentar si no se pasa la acción', () => {
    render(
      <ExerciseFeedbackSheet
        variant="info"
        title="Práctica de voz"
        description="Esta práctica no afecta la nota."
        onContinue={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  });
});
