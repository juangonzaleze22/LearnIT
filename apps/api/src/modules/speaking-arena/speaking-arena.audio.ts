import { validateWavBuffer } from '../../common/audio/wav';
import { ArenaException } from '../arena/arena.types';
import {
  SPEAKING_MAX_AUDIO_BYTES,
  SPEAKING_MAX_AUDIO_MS,
} from './speaking-arena.engine';

const ALLOWED_AUDIO_TYPES = new Set(['audio/wav', 'audio/x-wav', 'audio/wave']);
const MAX_BASE64_CHARS = Math.ceil((SPEAKING_MAX_AUDIO_BYTES * 4) / 3) + 16;

function validateAudioEnvelope(
  audioBase64: unknown,
  mimeType: unknown,
  durationMs: unknown,
): { encoded: string; normalizedMime: string } {
  if (typeof audioBase64 !== 'string' || audioBase64.trim().length === 0) {
    throw new ArenaException('INVALID_AUDIO', 'No recibimos tu grabación.');
  }

  const encoded = audioBase64.trim();
  const normalizedMime =
    typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';

  if (!ALLOWED_AUDIO_TYPES.has(normalizedMime)) {
    throw new ArenaException('INVALID_AUDIO', 'El audio debe estar en formato WAV.');
  }

  if (
    typeof durationMs === 'number' &&
    Number.isFinite(durationMs) &&
    durationMs > SPEAKING_MAX_AUDIO_MS
  ) {
    throw new ArenaException('AUDIO_TOO_LONG', 'La grabación es demasiado larga.');
  }

  if (encoded.length > MAX_BASE64_CHARS) {
    throw new ArenaException('AUDIO_TOO_LARGE', 'La grabación es demasiado grande.');
  }

  return { encoded, normalizedMime };
}

export function parseSpeakingAudio(
  audioBase64: unknown,
  mimeType: unknown,
  durationMs: unknown,
): { audioBuffer: Buffer; normalizedMime: string } {
  const { encoded, normalizedMime } = validateAudioEnvelope(
    audioBase64,
    mimeType,
    durationMs,
  );
  const audioBuffer = Buffer.from(encoded, 'base64');
  const validation = validateWavBuffer(audioBuffer, {
    maxBytes: SPEAKING_MAX_AUDIO_BYTES,
    maxDurationSeconds: SPEAKING_MAX_AUDIO_MS / 1000,
  });

  if (!validation.ok) {
    if (validation.reason === 'too_long') {
      throw new ArenaException('AUDIO_TOO_LONG', 'La grabación es demasiado larga.');
    }

    if (validation.reason === 'too_large') {
      throw new ArenaException('AUDIO_TOO_LARGE', 'La grabación es demasiado grande.');
    }

    throw new ArenaException('INVALID_AUDIO', 'La grabación no es un WAV válido.');
  }

  return { audioBuffer, normalizedMime };
}
