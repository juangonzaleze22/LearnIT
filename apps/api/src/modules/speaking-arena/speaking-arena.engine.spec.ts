import {
  assessSpeaking,
  failedSpeakingAssessment,
  normalizeSpeech,
  scoreSpeakingRound,
  speakingLeaguePointsFor,
  speakingRoundDurationMs,
  SPEAKING_ASSESSMENT_GRACE_MS,
  SPEAKING_CORRECT_THRESHOLD,
} from './speaking-arena.engine';

describe('speaking arena engine', () => {
  it('normaliza contracciones, formas habladas y números', () => {
    expect(normalizeSpeech("I'm gonna go at 11.")).toBe('i am going to go at eleven');
    expect(normalizeSpeech("Let's try it, don't worry.")).toBe(
      'let us try it do not worry',
    );
  });

  it('acepta una frase idéntica con puntuación distinta', () => {
    const result = assessSpeaking(
      "Hi, Maya. My name is Leo. Nice to meet you.",
      'hi maya my name is leo nice to meet you',
    );

    expect(result.status).toBe('ok');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(100);
    expect(result.wordScore).toBe(100);
    expect(result.missedWords).toEqual([]);
  });

  it('marca la palabra que se entendió mal y las omitidas', () => {
    const replaced = assessSpeaking(
      'I usually have coffee for breakfast.',
      'I usually have tea for breakfast',
    );

    expect(replaced.status).toBe('ok');
    expect(replaced.isCorrect).toBe(true);
    expect(replaced.missedWords).toEqual(['coffee']);
    expect(replaced.words.find((word) => word.word === 'coffee')).toEqual({
      word: 'coffee',
      heard: 'tea',
      correct: false,
    });

    const missing = assessSpeaking(
      'I have one brother and two sisters.',
      'I have one brother',
    );

    expect(missing.isCorrect).toBe(false);
    expect(missing.words.some((word) => word.heard === null)).toBe(true);
    expect(missing.missedWords).toEqual(['and', 'two', 'sisters']);
  });

  it('devuelve no_speech sin transcripción', () => {
    const result = assessSpeaking('Hello there.', '');

    expect(result.status).toBe('no_speech');
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.words).toEqual([
      { word: 'hello', heard: null, correct: false },
      { word: 'there', heard: null, correct: false },
    ]);
  });

  it('calcula una puntuación continua de calidad', () => {
    const almost = assessSpeaking(
      'I have one brother and two sisters.',
      'I have one brother and two sister',
    );

    expect(almost.isCorrect).toBe(true);
    expect(almost.score).toBeGreaterThanOrEqual(SPEAKING_CORRECT_THRESHOLD);
    expect(almost.score).toBeLessThan(100);
  });

  it('puntúa con bonus de velocidad escalado y racha', () => {
    const perfect = assessSpeaking('Nice to meet you.', 'Nice to meet you.');
    const withSpeed = scoreSpeakingRound({
      assessment: perfect,
      remainingMs: 15_000,
      durationMs: 30_000,
      streakBefore: 2,
    });

    expect(withSpeed.correct).toBe(true);
    expect(withSpeed.quality).toBe(100);
    expect(withSpeed.qualityPoints).toBe(100);
    expect(withSpeed.speedBonus).toBe(25);
    expect(withSpeed.streakBonus).toBe(40);
    expect(withSpeed.points).toBe(165);
    expect(withSpeed.streakAfter).toBe(3);

    const noSpeed = scoreSpeakingRound({
      assessment: perfect,
      remainingMs: 0,
      durationMs: 30_000,
      streakBefore: 9,
    });

    expect(noSpeed.speedBonus).toBe(0);
    expect(noSpeed.streakBonus).toBe(60);
    expect(noSpeed.points).toBe(160);
  });

  it('otorga puntos parciales cuando la calidad es baja y corta la racha', () => {
    const partial = assessSpeaking(
      'I am from Venezuela and I live in a small city.',
      'I am from Venezuela',
    );
    const score = scoreSpeakingRound({
      assessment: partial,
      remainingMs: 20_000,
      durationMs: 30_000,
      streakBefore: 3,
    });

    expect(score.correct).toBe(false);
    expect(score.qualityPoints).toBeGreaterThan(0);
    expect(score.qualityPoints).toBeLessThan(100);
    expect(score.streakBonus).toBe(0);
    expect(score.streakAfter).toBe(0);
  });

  it('no castiga la racha cuando falla el proveedor de evaluación', () => {
    const failed = failedSpeakingAssessment();
    const score = scoreSpeakingRound({
      assessment: failed,
      remainingMs: 10_000,
      durationMs: 30_000,
      streakBefore: 4,
    });

    expect(score.points).toBe(0);
    expect(score.failed).toBe(true);
    expect(score.correct).toBe(false);
    expect(score.streakAfter).toBe(4);
  });

  it('reinicia la racha cuando no se envía voz', () => {
    const silent = assessSpeaking('Hello there.', '');
    const score = scoreSpeakingRound({
      assessment: silent,
      remainingMs: 10_000,
      durationMs: 30_000,
      streakBefore: 4,
    });

    expect(score.points).toBe(0);
    expect(score.streakAfter).toBe(0);
  });

  it('ajusta la duración de la ronda al largo de la frase', () => {
    const short = speakingRoundDurationMs('Hello there');
    const long = speakingRoundDurationMs(
      'Our advantage lies in the team, because we combine deep technical expertise with a genuine understanding of our customers',
    );

    expect(short).toBe(25_000);
    expect(long).toBe(35_000);
    expect(long).toBeGreaterThan(short);
  });

  it('calcula puntos de liga por puesto y aciertos', () => {
    expect(speakingLeaguePointsFor(1, 5)).toBe(60);
    expect(speakingLeaguePointsFor(4, 0)).toBe(15);
    expect(speakingLeaguePointsFor(9, 2)).toBe(14);
  });

  it('espera lo suficiente para evaluaciones lentas antes de cerrar', () => {
    expect(SPEAKING_ASSESSMENT_GRACE_MS).toBeGreaterThanOrEqual(5_000);
  });
});
