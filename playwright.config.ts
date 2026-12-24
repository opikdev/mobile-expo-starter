import { defineConfig, devices } from '@playwright/test';

// Its own port, kept in the environment, because every worker reads this file again.
process.env.E2E_PORT ??= String(20_000 + Math.floor(Math.random() * 20_000));
const url = `http://localhost:${process.env.E2E_PORT}`;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { baseURL: url, trace: 'retain-on-failure' },
  webServer: {
    command: 'node scripts/dev.ts --fresh',
    env: { PORT: process.env.E2E_PORT, EXPO_PUBLIC_API_URL: '' },
    url: `${url}/status`,
    timeout: 60_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
  },
  projects: [{ name: 'chromium', use: { ...devices['Pixel 7'] } }],
});
