import { defineConfig, devices } from '@playwright/test';

const clientUrl = 'http://127.0.0.1:5173';
const apiHealthUrl = 'http://127.0.0.1:3000/api/health';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    timeout: 10_000,
  },
  use: {
    baseURL: clientUrl,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        permissions: ['microphone'],
        launchOptions: {
          args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
        },
      },
    },
    {
      name: 'mobile-chromium',
      use: {
        ...devices['Pixel 7'],
        permissions: ['microphone'],
        launchOptions: {
          args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
        },
      },
    },
  ],
  webServer: [
    {
      command: 'pnpm --filter @learnit/api dev',
      url: apiHealthUrl,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        VOICE_PROVIDER_MODE: 'mock',
        THROTTLE_LIMIT_MULTIPLIER: '100',
      },
    },
    {
      command: 'pnpm --filter @learnit/client dev --host 127.0.0.1',
      url: clientUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
