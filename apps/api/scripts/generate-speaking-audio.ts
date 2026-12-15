import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import { PrismaClient } from '@prisma/client';

function loadEnv(): void {
  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(__dirname, '..', '.env'),
  ];

  for (const file of candidates) {
    if (!existsSync(file)) {
      continue;
    }

    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);

      if (match && process.env[match[1]] === undefined) {
        process.env[match[1]] = match[2];
      }
    }

    return;
  }
}

async function main() {
  loadEnv();
  const prisma = new PrismaClient();

  try {
    const prompts = await prisma.speakingPrompt.findMany({
      where: { isActive: true },
      orderBy: { code: 'asc' },
      select: { code: true, targetEn: true },
    });
    const outputDir = resolve(__dirname, '..', 'assets', 'speaking-audio');
    const force = process.argv.includes('--force');
    const voice = process.env.SPEAKING_AUDIO_VOICE ?? 'Microsoft Zira Desktop';
    const pending = prompts.filter(
      (prompt) => force || !existsSync(resolve(outputDir, `${prompt.code}.wav`)),
    );

    mkdirSync(outputDir, { recursive: true });

    if (pending.length > 0) {
      const commands = [
        'Add-Type -AssemblyName System.Speech',
        '$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer',
        `$synth.SelectVoice('${voice.replace(/'/g, "''")}')`,
        '$synth.Rate = 0',
        '$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)',
      ];

      for (const prompt of pending) {
        const outputPath = resolve(outputDir, `${prompt.code}.wav`);
        const escapedPath = outputPath.replace(/'/g, "''");
        const escapedText = prompt.targetEn.replace(/'/g, "''");
        commands.push(`$synth.SetOutputToWaveFile('${escapedPath}', $format)`);
        commands.push(`$synth.Speak('${escapedText}')`);
      }

      commands.push('$synth.SetOutputToNull()');
      commands.push('$synth.Dispose()');

      const scriptPath = resolve(
        tmpdir(),
        `learnit-speaking-audio-${Date.now()}.ps1`,
      );
      writeFileSync(scriptPath, `\ufeff${commands.join('\n')}`, 'utf8');

      try {
        execFileSync(
          'powershell',
          ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
          { stdio: 'pipe' },
        );
      } finally {
        unlinkSync(scriptPath);
      }
    }

    console.log(
      `Speaking audio ready in ${outputDir}: ${pending.length} generated, ${prompts.length} prompts total.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
