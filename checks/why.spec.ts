import { test } from '@playwright/test';
import path from 'node:path';
/** Says every few seconds where the page is. */
test('why', async ({ browser }) => {
  test.setTimeout(420_000); const c = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 1 }), page = await c.newPage(), t0 = Date.now(), say = (x: string) => console.log(((Date.now() - t0) / 1000).toFixed(0), x.slice(0, 500)); page.on('pageerror', (e) => say('PAGE ' + e.message)); page.on('console', (m) => say(m.type() + ' ' + m.text()));
  await page.goto(`file://${path.resolve('checks/page/tap.html')}?limits=128,256`);
  for (let i = 0; i < 40; i++) { const s = await Promise.race([page.evaluate(() => { const t = (window as any).tapPage; return `${t.busy} ${t.where} ${t.said ?? ''}`; }), new Promise<string>((r) => setTimeout(() => r('no answer'), 9000))]).catch((e) => String(e)); say(s); if (s.startsWith('false')) break; await page.waitForTimeout(8000); }
});
