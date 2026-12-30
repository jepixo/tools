import fs from 'node:fs';
import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
test('places', async ({ page }) => {
  test.setTimeout(170_000); fs.mkdirSync('out', { recursive: true }); page.on('pageerror', (e) => console.log('CON page', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 400)); }); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  await page.evaluate(async () => { const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); await L().camera(); await L().camera(); await L().camera(); await wait(300); L().edit(L().shots[2].id); await wait(100); L().green([...L().director.assets.values()].find((a: any) => a.id === L().shots[2].project.clips[0].asset), true); await wait(300); });
  for (const id of ['soft', 'news', 'burst']) { await page.evaluate(async (id) => { const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); await L().addPlace(id); await wait(500); L().goLive(L().shots.at(-1).id, true); await wait(3500); }, id); await page.locator('.lv-air .lv-frame').first().screenshot({ path: `out/place-${id}.png` }); }
  await page.screenshot({ path: 'out/places.png' });
});
test('stage', async ({ page }) => {
  test.setTimeout(170_000); fs.mkdirSync('out', { recursive: true }); page.on('pageerror', (e) => console.log('CON page', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 400)); }); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  await page.evaluate(async () => { const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); await L().camera(); await L().camera(); await L().camera(); await wait(300); L().edit(L().shots[2].id); await wait(100); L().green([...L().director.assets.values()].find((a: any) => a.id === L().shots[2].project.clips[0].asset), true); await wait(300); });
  await page.evaluate(async () => { const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 4; i++) { await L().addPlace('stage'); await wait(700); } });
  for (let i = 0; i < 4; i++) { await page.evaluate((i) => { const l = (window as any).L(); l.setLive({ way: { kind: 'move', long: 1 } }); l.goLive(l.shots.at(i - 4).id, true); }, i); await wait(9000); await page.locator('.lv-air .lv-frame').first().screenshot({ path: `out/stage-${i}.png` }); }
  await page.evaluate(() => { const l = (window as any).L(); l.goLive(l.shots.at(-4).id, true); }); await wait(1500); await page.evaluate(() => { const l = (window as any).L(); l.director.bar(l.shots.at(-2).id, 0.5); }); await wait(9000); await page.locator('.lv-air .lv-frame').first().screenshot({ path: 'out/stage-mid.png' }); await page.screenshot({ path: 'out/stage-all.png' });
});
