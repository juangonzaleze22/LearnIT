import { parseWavBuffer, validateWavBuffer } from './wav';

function createWav(
  durationSeconds: number,
  options: { sampleRate?: number; channels?: number; bitsPerSample?: number } = {},
): Buffer {
  const sampleRate = options.sampleRate ?? 16_000;
  const channels = options.channels ?? 1;
  const bitsPerSample = options.bitsPerSample ?? 16;
  const dataBytes = Math.floor(
    durationSeconds * sampleRate * channels * (bitsPerSample / 8),
  );
  const buffer = Buffer.alloc(44 + dataBytes);

  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * channels * (bitsPerSample / 8), 28);
  buffer.writeUInt16LE(channels * (bitsPerSample / 8), 32);
  buffer.writeUInt16LE(bitsPerSample, 34);
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataBytes, 40);

  return buffer;
}

describe('validateWavBuffer', () => {
  it('accepts 16-bit mono PCM WAV files within the limits', () => {
    const result = validateWavBuffer(createWav(2), {
      maxBytes: 2 * 1024 * 1024,
      maxDurationSeconds: 20,
    });

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.info.sampleRate).toBe(16_000);
      expect(result.info.durationSeconds).toBeCloseTo(2, 5);
    }
  });

  it('rejects files that exceed the maximum duration', () => {
    const result = validateWavBuffer(createWav(25), {
      maxBytes: 2 * 1024 * 1024,
      maxDurationSeconds: 20,
    });

    expect(result).toEqual({ ok: false, reason: 'too_long' });
  });

  it('rejects files that exceed the maximum size', () => {
    const result = validateWavBuffer(createWav(1), {
      maxBytes: 1_000,
      maxDurationSeconds: 20,
    });

    expect(result).toEqual({ ok: false, reason: 'too_large' });
  });

  it('rejects empty buffers and non-WAV data', () => {
    expect(
      validateWavBuffer(Buffer.alloc(0), { maxBytes: 2_000, maxDurationSeconds: 20 }),
    ).toEqual({ ok: false, reason: 'empty' });
    expect(
      validateWavBuffer(Buffer.from('not a wav file at all'), {
        maxBytes: 2_000,
        maxDurationSeconds: 20,
      }),
    ).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects stereo and non-16-bit WAV files', () => {
    expect(parseWavBuffer(createWav(1, { channels: 2 }))).toBeNull();
    expect(parseWavBuffer(createWav(1, { bitsPerSample: 8 }))).toBeNull();
  });
});
