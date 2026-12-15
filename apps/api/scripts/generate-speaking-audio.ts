import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

import { SPEAKING_PROMPTS } from '../prisma/seed/speaking-prompts';

const outputDir = resolve(__dirname, '..', 'assets', 'speaking-audio');
const force = process.argv.includes('--force');
const voice = process.env.SPEAKING_AUDIO_VOICE ?? 'Microsoft Zira Desktop';

mkdirSync(outputDir, { recursive: true });

let generated = 0;

for (const prompt of SPEAKING_PROMPTS) {
  const outputPath = resolve(outputDir, `${prompt.code}.wav`);

  if (existsSync(outputPath) && !force) {
    continue;
  }

  const escapedPath = outputPath.replace(/'/g, "''");
  const escapedText = prompt.targetEn.replace(/'/g, "''");
  const script = [
    'Add-Type -AssemblyName System.Speech',
    '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
    `$synth.SelectVoice('${voice.replace(/'/g, "''")}')`,
    '$synth.Rate = 0',
    "$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)",
    `$synth.SetOutputToWaveFile('${escapedPath}', $format)`,
    `$synth.Speak('${escapedText}')`,
    '$synth.Dispose()',
  ].join('; ');

  execFileSync('powershell', ['-NoProfile', '-Command', script], {
    stdio: 'pipe',
  });
  generated += 1;
}

console.log(
  `Speaking audio ready in ${outputDir}: ${generated} generated, ${SPEAKING_PROMPTS.length} prompts total.`,
);
