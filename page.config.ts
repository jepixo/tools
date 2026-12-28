import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: '.', testMatch: 'page.spec.ts', timeout: 110_000, workers: 2, fullyParallel: true, reporter: 'line', use: { channel: 'chrome', launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } } });
