import { defineConfig } from '@playwright/test';

// The tests run against the production build, so they see what visitors get.
// CI downloads Chromium. On a Windows machine Edge is always there, so nothing needs downloading.
const channel = process.env.E2E_CHANNEL || (!process.env.CI && process.platform === 'win32' ? 'msedge' : undefined);

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  globalSetup: './e2e/fixtures.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: process.env.CI ? 15_000 : 6_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'line',
  use: { baseURL: 'http://localhost:4173', channel, locale: 'en-US', viewport: { width: 1280, height: 800 }, trace: 'retain-on-failure' },
  // @stress tests take huge files; they run on their own: npm run test:stress
  projects: [
    { name: 'e2e', grepInvert: /@stress/ },
    { name: 'stress', grep: /@stress/, timeout: 300_000, fullyParallel: false },
  ],
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort --bypass-lock', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI, timeout: 240_000, /* The studios are open to the tests; studio-lock.spec.ts turns the lock back on. */ env: { VITE_STUDIO_LOCK: 'off' } },
});
