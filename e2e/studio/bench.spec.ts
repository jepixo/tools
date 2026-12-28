import fs from 'node:fs';
import path from 'node:path';
import { test } from '@playwright/test';
/* What each part of the fire costs on a real graphics chip, and the old way against the new one in turns. Only on the scratch branch. */
test('bench', async ({ page }) => {
  test.setTimeout(840_000); fs.mkdirSync('out', { recursive: true }); page.on('pageerror', (e) => console.log('error', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('says', m.text().slice(0, 300)); }); await page.goto(`file://${path.resolve('checks/page/bench.html')}`); await page.waitForFunction(() => (window as any).ready);
  const e = (fn: string) => page.evaluate(fn) as Promise<any>; await e('open_(960, 540)'); console.log(await e('(() => { const e = G.getExtension("WEBGL_debug_renderer_info"); return G.getParameter(e.UNMASKED_RENDERER_WEBGL); })()')); console.log('small', JSON.stringify(await e('small()')));
  for (const [fire, size] of (process.env.SHORT_ ? [['Campfire', 48]] : [['Campfire', 48], ['Campfire', 64], ['Campfire', 80], ['Fire tornado', 64]]) as [string, number][]) { const { pic, ...r } = await e(`turns(${JSON.stringify(fire)}, ${size}, ${process.env.SHORT_ ? 1 : 6})`); console.log(fire, size, JSON.stringify(r)); fs.writeFileSync(`out/bench-${fire.replace(' ', '-')}-${size}.jpg`, Buffer.from(pic, 'base64')); }
  for (const [fire, size] of (process.env.SHORT_ ? [['Campfire', 48]] : [['Campfire', 64], ['Fire tornado', 64]]) as [string, number][]) { const p = await e(`parts(${JSON.stringify(fire)}, ${size})`); console.log(`${fire} ${size}, empty wait ${p.empty} ms`); for (const k of ['step', 'pic']) { console.log(k); for (const [n, c, ms] of p[k]) console.log(`${String(ms).padStart(8)} ms  ${c}x  ${n}`); } }
});
