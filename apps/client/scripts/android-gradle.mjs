import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const task = process.argv[2] ?? 'assembleDebug';
const androidDirectory = path.resolve(process.cwd(), 'android');
const localPropertiesPath = path.join(androidDirectory, 'local.properties');
const localAppData = process.env.LOCALAPPDATA ?? process.env.HOME ?? '';
const sdkCandidates = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  localAppData ? path.join(localAppData, 'Android', 'Sdk') : undefined,
].filter(Boolean);
const sdkDirectory = sdkCandidates.find((candidate) => existsSync(candidate));

if (!sdkDirectory) {
  console.error('Android SDK not found. Set ANDROID_HOME or install Android Studio.');
  process.exit(1);
}

if (!existsSync(localPropertiesPath)) {
  const escapedSdkPath = sdkDirectory.replaceAll('\\', '\\\\').replaceAll(':', '\\:');
  writeFileSync(localPropertiesPath, `sdk.dir=${escapedSdkPath}\n`, 'utf8');
}

const gradleCommand = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const result = spawnSync(gradleCommand, [task], {
  cwd: androidDirectory,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    ANDROID_HOME: sdkDirectory,
    ANDROID_SDK_ROOT: sdkDirectory,
  },
});

process.exit(result.status ?? 1);
