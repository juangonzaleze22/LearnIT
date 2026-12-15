import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OnboardingModal } from './onboarding-modal';

function stubReducedMotion() {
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
}

function renderModal(overrides: { hasLevel?: boolean } = {}) {
  const onDismiss = vi.fn();
  const onStartPlacement = vi.fn();

  render(
    <OnboardingModal
      open
      displayName="Ana"
      hasLevel={overrides.hasLevel ?? false}
      onDismiss={onDismiss}
      onStartPlacement={onStartPlacement}
    />,
  );

  return { onDismiss, onStartPlacement };
}

beforeEach(() => {
  stubReducedMotion();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('OnboardingModal', () => {
  it('recorre los tres pasos y lleva al diagnóstico si falta el nivel', async () => {
    const { onDismiss, onStartPlacement } = renderModal();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bienvenido a LearnIt' })).toBeInTheDocument();
    expect(screen.getByText('Hola, Ana')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(
      await screen.findByRole('heading', { name: 'Habla desde el primer día' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByRole('heading', { name: 'Un paso a la vez' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Saltar' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Descubrir mi nivel' }));

    expect(onStartPlacement).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('permite volver al paso anterior y saltar la introducción', async () => {
    const { onDismiss, onStartPlacement } = renderModal();

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('heading', { name: 'Habla desde el primer día' });

    fireEvent.click(screen.getByRole('button', { name: 'Atrás' }));
    expect(
      await screen.findByRole('heading', { name: 'Bienvenido a LearnIt' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Saltar' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onStartPlacement).not.toHaveBeenCalled();
  });

  it('cierra con Empezar cuando el usuario ya tiene nivel', async () => {
    const { onDismiss, onStartPlacement } = renderModal({ hasLevel: true });

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('heading', { name: 'Habla desde el primer día' });

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    await screen.findByRole('heading', { name: 'Un paso a la vez' });

    fireEvent.click(screen.getByRole('button', { name: 'Empezar' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onStartPlacement).not.toHaveBeenCalled();
  });
});
