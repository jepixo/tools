import fs from 'node:fs'; import { test } from './kit'; fs.mkdirSync('shots', { recursive: true });
for (const [k, dark] of [['p', true], ['d', false]] as const) test('preview ' + k, async ({ browser }) => {
  const c = await browser.newContext({ colorScheme: dark ? 'dark' : 'light', viewport: k === 'p' ? { width: 390, height: 844 } : { width: 1200, height: 800 }, deviceScaleFactor: k === 'p' ? 2 : 1, hasTouch: true, isMobile: k === 'p', baseURL: 'http://localhost:4173' }), p = await c.newPage(), out: string[] = []; p.on('pageerror', (e) => out.push('ERR ' + e.message));
  const say = async (w: string) => out.push(w + ' -> ' + await p.evaluate(() => [document.getElementById('now')!.textContent, document.querySelectorAll('.grid button').length, document.querySelector<HTMLElement>('canvas.px')?.dataset.act, document.documentElement.scrollWidth].join(' / ')) + ' ms');
  await p.goto('/preview/index.html'); await p.waitForTimeout(2500); await say('open'); await p.screenshot({ path: `shots/${k}-new.jpg`, type: 'jpeg', quality: 60 });
  await p.getByRole('button', { name: 'Mixtape' }).tap(); await p.waitForTimeout(1500); await say('mixtape');
  for (const n of ['Editors', 'Memes', 'Pop culture', 'Tools', 'Seasonal', 'All']) { await p.locator('#chips').getByRole('button', { name: n, exact: true }).tap(); await p.waitForTimeout(900); await say(n); if (n === 'Memes' || n === 'Editors' || n === 'Pop culture') await p.screenshot({ path: `shots/${k}-${n.slice(0, 3)}.jpg`, type: 'jpeg', quality: 60 }); }
  fs.writeFileSync(`shots/${k}.txt`, out.join('\n'));
});
test('landing plays the tool in the light', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(3000); const f = await page.evaluate(() => document.querySelector<HTMLElement>('.t-tools')!.dataset.for); await page.waitForTimeout(6000); const g = await page.evaluate(() => document.querySelector<HTMLElement>('.t-tools')!.dataset.for);
  await page.goto('/#/merge-pdfs'); await page.waitForTimeout(1500); const h = await page.evaluate(() => document.querySelector<HTMLElement>('.t-tools')?.dataset.for); fs.writeFileSync('shots/land.txt', `for ${f} then ${g}, open ${h} ms`);
});
