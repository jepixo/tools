import base from './playwright.config';
/* The same tests on a machine with a real graphics chip. */
export default { ...base, workers: 1, retries: 0, reporter: 'list' as const, timeout: 900_000, use: { ...base.use, channel: 'chrome', trace: 'off' as const, launchOptions: { args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'])] } } };
