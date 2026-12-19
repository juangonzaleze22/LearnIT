import type { SynthesizedSpeech } from './voice.types';
import { VoiceService } from './voice.service';

function speechFor(text: string): SynthesizedSpeech {
  return {
    audioBase64: Buffer.from(text).toString('base64'),
    mimeType: 'audio/pcm;rate=24000',
    sampleRate: 24000,
    wordTimestamps: [],
    durationSeconds: 1,
  };
}

function buildService(values: Record<string, string> = {}) {
  const configValues: Record<string, string> = {
    NODE_ENV: 'test',
    VOICE_PROVIDER_MODE: 'real',
    GEMINI_API_KEY: 'test-key',
    TTS_PROVIDER: 'gemini',
    TTS_CACHE_MAX_ENTRIES: '2',
    TTS_CACHE_TTL_MINUTES: '10',
    ...values,
  };
  const config = {
    get: jest.fn((key: string, fallback?: string) => configValues[key] ?? fallback),
  };
  const geminiTts = {
    synthesize: jest.fn((text: string) => Promise.resolve(speechFor(text))),
  };
  const cartesia = {
    synthesize: jest.fn((text: string) => Promise.resolve(speechFor(text))),
  };
  const usage = {
    consume: jest.fn(),
  };
  const service = new VoiceService(
    {} as never,
    geminiTts as never,
    cartesia as never,
    config as never,
    usage as never,
  );

  return { service, geminiTts, cartesia, usage };
}

describe('VoiceService TTS cache', () => {
  it('reutiliza el audio sintetizado para el mismo texto', async () => {
    const { service, geminiTts } = buildService();

    const first = await service.synthesize('Hello there');
    const second = await service.synthesize('Hello there');

    expect(geminiTts.synthesize).toHaveBeenCalledTimes(1);
    expect(second.audioBase64).toBe(first.audioBase64);
  });

  it('deduplica llamadas concurrentes con el mismo texto', async () => {
    const { service, geminiTts } = buildService();
    let resolveSpeech: (speech: SynthesizedSpeech) => void = () => undefined;
    geminiTts.synthesize.mockImplementation(
      () =>
        new Promise<SynthesizedSpeech>((resolve) => {
          resolveSpeech = resolve;
        }),
    );

    const first = service.synthesize('Same phrase');
    const second = service.synthesize('Same phrase');

    expect(geminiTts.synthesize).toHaveBeenCalledTimes(1);
    resolveSpeech(speechFor('Same phrase'));
    await expect(first).resolves.toMatchObject({ sampleRate: 24000 });
    await expect(second).resolves.toMatchObject({ sampleRate: 24000 });
  });

  it('respeta el límite de entradas y expulsa la menos usada', async () => {
    const { service, geminiTts } = buildService();

    await service.synthesize('a');
    await service.synthesize('b');
    await service.synthesize('a');
    await service.synthesize('c');
    await service.synthesize('a');
    await service.synthesize('b');

    expect(geminiTts.synthesize.mock.calls.map((call) => call[0])).toEqual([
      'a',
      'b',
      'c',
      'b',
    ]);
  });

  it('en modo mock no consulta al proveedor de TTS', async () => {
    const { service, geminiTts } = buildService({ VOICE_PROVIDER_MODE: 'mock' });

    await service.synthesize('hello');
    await service.synthesize('hello');

    expect(geminiTts.synthesize).not.toHaveBeenCalled();
  });
});
