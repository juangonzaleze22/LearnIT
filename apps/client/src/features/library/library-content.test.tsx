import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { synthesizeSpeech } from '@/features/scenes/scene-api';

import { categoryLabel } from './library-categories';
import { LibraryContentSections, SpokenExample } from './library-content';
import type { LibraryContent } from './types';

vi.mock('@/features/scenes/scene-api', () => ({
  synthesizeSpeech: vi.fn(),
}));

vi.mock('@/features/scenes/use-speech-player', () => ({
  useSpeechPlayer: () => ({
    play: vi.fn().mockResolvedValue(true),
    stop: vi.fn(),
    isSpeaking: false,
  }),
}));

afterEach(cleanup);

describe('SpokenExample', () => {
  it('muestra traducción, IPA y reproduce el ejemplo con Gemini TTS', async () => {
    vi.mocked(synthesizeSpeech).mockResolvedValue({
      audioBase64: '',
      mimeType: 'audio/pcm;rate=24000',
      sampleRate: 24000,
      wordTimestamps: [],
      durationSeconds: 1,
    });

    render(
      <SpokenExample
        example={{
          en: 'I am a student.',
          es: 'Soy estudiante.',
          ipa: '/aɪ æm ə ˈstuːdənt/',
          note: 'Con I usamos am.',
        }}
      />,
    );

    expect(screen.getByText('I am a student.')).toBeInTheDocument();
    expect(screen.getByText('Soy estudiante.')).toBeInTheDocument();
    expect(screen.getByText('/aɪ æm ə ˈstuːdənt/')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Escuchar: I am a student.' }),
    );

    await waitFor(() => {
      expect(synthesizeSpeech).toHaveBeenCalledWith('I am a student.');
    });
  });
});

describe('LibraryContentSections', () => {
  it('renderiza reglas, tablas, consejos y errores comunes', () => {
    const content: LibraryContent = {
      intro: 'Introducción al tema.',
      blocks: [
        { kind: 'rule', title: 'Fórmula', formula: 'If + past, would + verb' },
        {
          kind: 'table',
          headers: ['Sujeto', 'Verbo'],
          rows: [['I', 'am']],
        },
        { kind: 'tip', text: 'Escucha la contracción.' },
        {
          kind: 'mistake',
          wrong: 'I are happy.',
          right: 'I am happy.',
          note: 'Con I usamos am.',
        },
      ],
    };

    render(<LibraryContentSections content={content} />);

    expect(screen.getByText('Introducción al tema.')).toBeInTheDocument();
    expect(screen.getByText('Fórmula')).toBeInTheDocument();
    expect(screen.getByText('If + past, would + verb')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Sujeto' })).toBeInTheDocument();
    expect(screen.getByText('Escucha la contracción.')).toBeInTheDocument();
    expect(screen.getByText('I are happy.')).toBeInTheDocument();
    expect(screen.getByText('I am happy.')).toBeInTheDocument();
  });

  it('traduce las categorías conocidas', () => {
    expect(categoryLabel('tenses')).toBe('Tiempos verbales');
    expect(categoryLabel('phrasal-verbs')).toBe('Verbos frasales');
    expect(categoryLabel('verbs')).toBe('Verbos');
    expect(categoryLabel('vocabulary')).toBe('Vocabulario');
    expect(categoryLabel('pronunciation')).toBe('Pronunciación');
    expect(categoryLabel('listening')).toBe('Listening');
    expect(categoryLabel('otra')).toBe('otra');
  });
});
