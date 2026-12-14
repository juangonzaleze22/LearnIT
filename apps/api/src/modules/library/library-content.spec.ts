import { InternalServerErrorException } from '@nestjs/common';

import { readLibraryContent, summarizeLibraryContent } from './library-content';

const validContent = {
  intro: 'El verbo to be tiene tres formas.',
  blocks: [
    { kind: 'concept', title: 'Uso', text: 'Se usa para describir.' },
    { kind: 'table', headers: ['Sujeto', 'Verbo'], rows: [['I', 'am']] },
    {
      kind: 'examples',
      items: [{ en: 'I am a student.', es: 'Soy estudiante.', ipa: '/aɪ æm ə ˈstuːdənt/' }],
    },
    { kind: 'tip', text: 'Escucha la contracción.' },
    { kind: 'mistake', wrong: 'I are.', right: 'I am.', note: 'Con I usamos am.' },
  ],
};

describe('library-content', () => {
  it('lee un contenido válido y resume sus bloques', () => {
    const content = readLibraryContent(validContent as never);

    expect(content.blocks).toHaveLength(5);

    const summary = summarizeLibraryContent(content);
    expect(summary).toContain('I am a student.');
    expect(summary).toContain('/aɪ æm ə ˈstuːdənt/');
    expect(summary).toContain('Consejo');
  });

  it('rechaza un bloque desconocido', () => {
    expect(() =>
      readLibraryContent({ intro: 'x', blocks: [{ kind: 'video' }] } as never),
    ).toThrow(InternalServerErrorException);
  });

  it('rechaza una tabla con filas incompletas', () => {
    expect(() =>
      readLibraryContent({
        intro: 'x',
        blocks: [{ kind: 'table', headers: ['A', 'B'], rows: [['solo una']] }],
      } as never),
    ).toThrow(InternalServerErrorException);
  });

  it('rechaza ejemplos sin IPA', () => {
    expect(() =>
      readLibraryContent({
        intro: 'x',
        blocks: [
          {
            kind: 'examples',
            items: [{ en: 'Hello', es: 'Hola', ipa: '' }],
          },
        ],
      } as never),
    ).toThrow(InternalServerErrorException);
  });
});
