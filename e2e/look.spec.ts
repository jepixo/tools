import fs from 'node:fs'; import { expect, test } from './kit';
fs.mkdirSync('shots', { recursive: true });
const file = async (page: any) => (await (await page.request.get('/')).text()).match(/\.(\/assets\/pixels-[^']+\.js)/)![1];
const cases: [string, any, string, string, number][] = [
  ['desk-light-robot', { colorScheme: 'light', viewport: { width: 1440, height: 810 } }, '', 'robot', 4600],
  ['desk-dark-lights', { colorScheme: 'dark', viewport: { width: 1440, height: 810 } }, '', 'fairy-lights', 2500],
  ['desk-dark-tool', { colorScheme: 'dark', viewport: { width: 1440, height: 810 } }, 'merge-pdfs', 'midas', 3500],
  ['phone-light-mona', { colorScheme: 'light', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, '', 'mona', 3500],
  ['phone-dark-wave', { colorScheme: 'dark', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, '', 'wave', 3200],
  ['phone-dark-tool', { colorScheme: 'dark', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }, 'merge-pdfs', 'spectrum', 3500],
];
for (const [name, use, slug, act, ms] of cases) test.describe(name, () => { test.use(use); test('look', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .9; }); await page.goto(`/#/${slug}`); await expect(page.locator('#splash')).toHaveCount(0); await page.waitForTimeout(3000); const from = await file(page);
  await page.evaluate(async ([u, a]) => { (await import(u)).play(document.querySelector('.t-tools'), a); }, [from, act]); await page.waitForTimeout(ms); await page.screenshot({ path: `shots/${name}.jpg`, type: 'jpeg', quality: 55, scale: 'css' });
}); });
test('splash times', async ({ page }) => {
  const out: string[] = []; for (const dice of [.9, .1, .9, .1, .9, .1]) { const c = await page.context().browser()!.newContext({ viewport: { width: 1280, height: 800 }, baseURL: 'http://localhost:4173' }); const p = await c.newPage(); await p.addInitScript((v) => { Math.random = () => v; }, dice);
    for (const visit of ['cold', 'warm']) { await p.goto('about:blank'); const t = Date.now(); await p.goto('/', { waitUntil: 'commit' }); await p.waitForTimeout(420); if (visit === 'warm' && dice === .1) await p.screenshot({ path: 'shots/splash.jpg', type: 'jpeg', quality: 50 }); await p.waitForFunction(() => !document.getElementById('splash'), null, { polling: 'raf' }); const ms = await p.evaluate(() => Math.round(performance.now())); out.push(`${dice === .1 ? 'pixels' : 'usual'} ${visit} page-clock ${ms}ms canvas=${await p.locator('canvas.px').count()}`); void t; } await c.close(); }
  fs.writeFileSync('shots/times.txt', out.join('\n'));
});
test('cost', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .9; }); await page.goto('/'); await page.waitForTimeout(4000); const from = await file(page); const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x: any) => [x.name, x.value])); const span = async (what: string) => { const a = await m(); await page.waitForTimeout(4000); const b = await m(); return `${what}: script ${((b.ScriptDuration - a.ScriptDuration) * 250).toFixed(1)}ms/s layout ${((b.LayoutDuration - a.LayoutDuration) * 250).toFixed(2)}ms/s layouts ${b.LayoutCount - a.LayoutCount} task ${((b.TaskDuration - a.TaskDuration) * 250).toFixed(1)}ms/s`; };
  const out = [await span('static')]; await page.evaluate(async (u) => { (await import(u)).play(document.querySelector('.t-tools'), 'starry-night'); }, from); out.push(await span('playing')); fs.writeFileSync('shots/cost.txt', out.join('\n'));
});

for (const [n, use] of [['p', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }], ['d', { viewport: { width: 1280, height: 800 } }]] as const) test.describe('snap' + n, () => { test.use(use as any); test('snap', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => .9; }); await page.goto('/'); await expect(page.locator('#splash')).toHaveCount(0); await page.waitForTimeout(3000); const from = await file(page); await page.addStyleTag({ content: '.belt-stage, .landing-mark { visibility: hidden !important; }' });
  const b = (await page.locator('.t-tools').boundingBox())!, clip = { x: b.x - 4, y: b.y - 4, width: 90, height: b.height + 8 }; await page.screenshot({ path: `shots/snap-${n}-a.png`, clip });
  const info = await page.evaluate(async (u) => { const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; (await import(u)).play(document.querySelector('.t-tools'), 'moon'); window.requestAnimationFrame = raf; const w = document.querySelector('.t-tools')!, r = w.getBoundingClientRect(), c = w.querySelector('canvas')!.getBoundingClientRect(); return JSON.stringify([r.x, r.y, r.width, r.height, c.x, c.y, c.width, c.height, getComputedStyle(w).fontSize]) + 'ms'; }, from);
  fs.writeFileSync(`shots/snap-${n}.txt`, info); await page.screenshot({ path: `shots/snap-${n}-b.png`, clip });
}); });
for (const [n, use] of [['phone', { colorScheme: 'dark', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }], ['desk', { colorScheme: 'light', viewport: { width: 1280, height: 800 } }]] as const) test.describe('page ' + n, () => { test.use(use as any); test('preview', async ({ page, browser }) => {
  const c = await browser.newContext({ ...(use as any), baseURL: 'http://localhost:4173' }), p = await c.newPage(), wrong: string[] = []; p.on('pageerror', (e) => wrong.push(e.message));
  await p.goto('/preview/index.html'); await p.waitForTimeout(5200); await p.screenshot({ path: `shots/preview-${n}-1.jpg`, type: 'jpeg', quality: 55, scale: 'css' });
  await p.getByRole('button', { name: 'Fairy lights' }).click(); await p.waitForTimeout(2500); await p.screenshot({ path: `shots/preview-${n}-2.jpg`, type: 'jpeg', quality: 55, scale: 'css' });
  await p.locator('#dice').click(); await p.locator('#intro').click(); await p.locator('#all').click(); await p.waitForTimeout(300); const a = await p.locator('#now').textContent(); await p.waitForTimeout(6000); const b = await p.locator('#now').textContent(); await p.locator('#all').click(); wrong.push(`all: ${a} -> ${b}; canvases ${await p.locator('canvas.px').count()}; wide ${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)}`); fs.writeFileSync(`shots/preview-${n}.txt`, wrong.join('\n') + ' ms');
}); });
