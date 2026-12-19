export interface WavInfo {
  audioFormat: number;
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  dataBytes: number;
  durationSeconds: number;
}

export interface WavValidationLimits {
  maxBytes: number;
  maxDurationSeconds: number;
}

export type WavValidationResult =
  | { ok: true; info: WavInfo }
  | { ok: false; reason: 'empty' | 'too_large' | 'invalid' | 'too_long' };

const MIN_SAMPLE_RATE = 8_000;
const MAX_SAMPLE_RATE = 48_000;

interface ParsedChunk {
  id: string;
  start: number;
  end: number;
  nextOffset: number;
}

interface FormatChunk {
  audioFormat: number;
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
}

function isRiffWave(buffer: Buffer): boolean {
  return (
    buffer.length >= 44 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WAVE'
  );
}

function readChunk(buffer: Buffer, offset: number): ParsedChunk {
  const id = buffer.toString('ascii', offset, offset + 4);
  const size = buffer.readUInt32LE(offset + 4);
  const start = offset + 8;

  return {
    id,
    start,
    end: Math.min(buffer.length, start + size),
    nextOffset: start + size + (size % 2),
  };
}

function readFormat(buffer: Buffer, chunk: ParsedChunk): FormatChunk | null {
  if (chunk.id !== 'fmt ' || chunk.end - chunk.start < 16) {
    return null;
  }

  return {
    audioFormat: buffer.readUInt16LE(chunk.start),
    channels: buffer.readUInt16LE(chunk.start + 2),
    sampleRate: buffer.readUInt32LE(chunk.start + 4),
    bitsPerSample: buffer.readUInt16LE(chunk.start + 14),
  };
}

function isValidFormat(format: FormatChunk | null): format is FormatChunk {
  return (
    format !== null &&
    format.audioFormat === 1 &&
    format.channels === 1 &&
    format.bitsPerSample === 16 &&
    format.sampleRate >= MIN_SAMPLE_RATE &&
    format.sampleRate <= MAX_SAMPLE_RATE
  );
}

export function parseWavBuffer(buffer: Buffer): WavInfo | null {
  if (!isRiffWave(buffer)) {
    return null;
  }

  let offset = 12;
  let format: FormatChunk | null = null;
  let dataBytes = 0;

  while (offset + 8 <= buffer.length) {
    const chunk = readChunk(buffer, offset);
    const parsedFormat = readFormat(buffer, chunk);

    if (parsedFormat) {
      format = parsedFormat;
    } else if (chunk.id === 'data') {
      dataBytes = chunk.end - chunk.start;
    }

    offset = chunk.nextOffset;
  }

  if (!isValidFormat(format) || dataBytes <= 0) {
    return null;
  }

  return {
    ...format,
    dataBytes,
    durationSeconds:
      dataBytes / (format.sampleRate * format.channels * (format.bitsPerSample / 8)),
  };
}

export function validateWavBuffer(
  buffer: Buffer,
  limits: WavValidationLimits,
): WavValidationResult {
  if (buffer.length === 0) {
    return { ok: false, reason: 'empty' };
  }

  if (buffer.length > limits.maxBytes) {
    return { ok: false, reason: 'too_large' };
  }

  const info = parseWavBuffer(buffer);

  if (!info) {
    return { ok: false, reason: 'invalid' };
  }

  if (info.durationSeconds > limits.maxDurationSeconds) {
    return { ok: false, reason: 'too_long' };
  }

  return { ok: true, info };
}
