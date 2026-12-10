import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function readAndroidApiUrl() {
  if (process.env.VITE_API_URL) {
    return process.env.VITE_API_URL;
  }

  const environmentPath = path.resolve(process.cwd(), '.env.android');

  if (!existsSync(environmentPath)) {
    return '';
  }

  const match = readFileSync(environmentPath, 'utf8').match(/^VITE_API_URL=(.+)$/m);
  return match?.[1]?.trim() ?? '';
}

const apiUrl = readAndroidApiUrl();
const allowMixedContent = apiUrl.startsWith('http://');
const capCommand = process.platform === 'win32' ? 'cap.cmd' : 'cap';
const result = spawnSync(capCommand, ['sync', 'android'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    CAPACITOR_ANDROID_ALLOW_MIXED_CONTENT: allowMixedContent ? 'true' : 'false',
  },
});

process.exit(result.status ?? 1);
