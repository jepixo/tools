import type { Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { FIRE_SETS, ignite } from '../../src/tools/video/fire/presets';
import { newNode, type ColourNode } from '../../src/tools/video/nodes';
import { test } from './kit';
import { plays } from './plays';
/* Fire while the film plays, in the studio's own player at the size of a phone, on a real graphics chip. Only on the scratch branch. */
fs.mkdirSync('out', { recursive: true });
const chip = (page: Page) => page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2')!, e = g.getExtension('WEBGL_debug_renderer_info'); return [e && g.getParameter(e.UNMASKED_RENDERER_WEBGL), !!g.getExtension('EXT_disjoint_timer_query_webgl2')].join(' | '); });
test('page', async ({ browser }) => {
  test.setTimeout(600_000); const c = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.6 }), page = await c.newPage(); page.on('pageerror', (e) => console.log('error', e.message)); await page.goto(`file://${path.resolve('checks/page/index.html')}`); await page.waitForTimeout(8000); console.log(await chip(page)); console.log('running', await page.locator('#fps').innerText(), await page.locator('dl').innerText()); await page.screenshot({ path: 'out/page-live.png' });
  await page.locator('#test').click(); await page.waitForFunction(() => document.getElementById('test')!.textContent === 'Run the speed test again', undefined, { timeout: 500_000 }); console.log(await page.locator('#text').innerText()); await page.screenshot({ path: 'out/page-test.png', fullPage: true }); await c.close();
});
for (const name of ['Nothing', 'Campfire', 'Three fires']) test(`plays ${name}`, async ({ vid: page }) => {
  test.setTimeout(600_000); page.setDefaultTimeout(30_000); console.log(await chip(page)); await page.setViewportSize({ width: 390, height: 780 }); await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d')!; g.fillStyle = '#10182a'; g.fillRect(0, 0, 1280, 720); await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'night.png', { type: 'image/png' })], true); }); await page.waitForTimeout(1000);
  const three = name === 'Three fires', none = name === 'Nothing', set = FIRE_SETS.find((x) => x.name === 'Campfire')!; let list: ColourNode[] = [newNode()]; for (let i = 0; i < (none ? 0 : three ? 3 : 1); i++) { const had = new Set(list.map((n) => n.id)); list = ignite(list, set, true).list.map((n) => (three && !had.has(n.id) && n.op === 'fire' ? { ...n, v: { ...n.v, 's.fire.place.x': [-1, 0.2, 1.1][i], 's.fire.scale': [0.9, 0.35, 0.5][i] } } : n)); }
  await page.evaluate((l) => { const s = window.S(), id = s.project.clips[0].id; s.select({ kind: 'clip', id }); s.onNodes(id, () => l, undefined, 'nodes'); }, list as any);
  await page.waitForTimeout(1500); for (const detail of none ? [48] : [48, 80]) { await page.evaluate((d) => { const s = window.S(), c = s.project.clips[0]; s.onNodes(c.id, (l: any[]) => l.map((n) => (n.op === 'firesim' ? { ...n, v: { ...n.v, 's.firesim.detail': d } } : n)), undefined, 'nodes'); }, detail); const { pic, ...r } = await plays(page, 0.2, 3.5); console.log(name, 'box', detail, JSON.stringify(r)); fs.writeFileSync(`out/play-${name.replace(/ /g, '-')}-${detail}.jpg`, Buffer.from(pic, 'base64')); } await page.screenshot({ path: `out/studio-${name.replace(/ /g, '-')}.png` });
});
