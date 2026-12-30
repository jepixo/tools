import fs from 'node:fs';
import type { Page } from '@playwright/test';
import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
const L = <T,>(page: Page, fn: (l: any) => T) => page.evaluate(`(${fn.toString()})(window.L())`) as Promise<T>;
const S = <T,>(page: Page, fn: (s: any) => T) => page.evaluate(`(${fn.toString()})(window.S())`) as Promise<T>;
const go = async (page: Page) => { fs.mkdirSync('out', { recursive: true }); page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 600)); }); page.on('pageerror', (e) => console.log('PAGE', e.message)); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio'); };
const snap = (page: Page, n: string) => page.screenshot({ path: `out/${n}.png` });
const title = (page: Page, name: string) => page.locator('.lv-add button').filter({ hasText: new RegExp(`^${name}$`) }).evaluate((b: HTMLElement) => b.click());
const build = async (page: Page) => {
  await L(page, (l) => l.camera()); await L(page, (l) => l.camera()); await L(page, (l) => l.screen()); await page.waitForTimeout(300);
  // The third shot: the screen with the camera small beside it.
  await S(page, (s) => { const l = s.root.lines[2], a = s.assets.find((x: any) => x.live === 'camera'); s.openLine(l.id); }); await page.waitForTimeout(200); await L(page, (l) => l.edit(l.shots[2].id)); await page.waitForTimeout(200); await L(page, (l) => l.put([...l.director.assets.values()].find((x: any) => x.live === 'camera'))); await L(page, (l) => l.write(l.shots[2].id, (p: any) => ({ ...p, stage: { x: 0, y: 0, near: 0.25, sway: 0.3, pace: 0.25, shade: 0.7 } }))); await page.waitForTimeout(200);
};
test.describe('desktop', () => {
  test.use({ size: 'desktop' });
  test('pictures desktop', async ({ page }) => {
    test.setTimeout(240_000); await go(page); await snap(page, 'pc-0-empty'); await build(page);
    await title(page, 'Name'); await page.waitForTimeout(200); await title(page, 'Score'); await page.waitForTimeout(200); await L(page, (l) => { l.goLive(l.shots[0].id, true); l.overs.forEach((o: any) => l.director.over(o.id, true)); l.edit(l.shots[2].id); }); await page.waitForTimeout(2500); await snap(page, 'pc-1-live');
    for (const w of ['cube', 'swap', 'flip', 'doors', 'bars', 'slide', 'burn']) { await L(page, new Function('l', `l.setLive({ way: { kind: '${w}', long: 1 } })`) as any); await page.waitForTimeout(150); await L(page, (l) => l.director.bar(l.shots[1].id, 0.42)); await page.waitForTimeout(400); await page.locator('.lv-air .lv-frame').first().screenshot({ path: `out/way-${w}.png` }); if (w === 'cube') await snap(page, 'pc-2-cube'); await L(page, (l) => l.director.bar(l.shots[1].id, 0)); }
    await title(page, '3D title'); await page.waitForTimeout(2500); await L(page, (l) => { const o = l.overs.at(-1); l.overs.slice(0, 1).forEach((x: any) => l.director.over(x.id, false)); l.director.over(o.id, true); }); await page.waitForTimeout(3000); await snap(page, 'pc-3-title'); await page.locator('.lv-air .lv-frame').first().screenshot({ path: 'out/title-3d.png' });
    for (const n of ['Build', 'Nodes', 'Sound', 'Send']) { await page.getByRole('tab', { name: n, exact: true }).click(); if (n === 'Build') { await L(page, (l) => l.edit(l.shots[2].id)); await page.waitForTimeout(200); await S(page, (s) => s.select({ kind: 'clip', id: s.project.clips[1].id })); } await page.waitForTimeout(900); await snap(page, `pc-4-${n.toLowerCase()}`); }
  });
  test('speed desktop', async ({ page }) => {
    test.setTimeout(300_000); await go(page); await build(page); const rows: unknown[] = []; const gl = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2')!, x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; });
    const cdp = await page.context().newCDPSession(page);
    for (const slow of [1, 4]) for (const [fps, short] of [[30, 720], [60, 720], [60, 1080]]) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
      const got = await page.evaluate(async ([fps, short]) => { const L = () => (window as any).L(), l = L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), d = l.director; d.want(short, fps); d.goes = 0;
        const run = async (name: string, more?: () => void) => { d.want(short, fps); const t: number[] = [], ms: number[] = [], was = d.frame; (d as any).frame = function (n: number) { const a = performance.now(); was.call(this, n); t.push(a); ms.push(performance.now() - a); }; const w = more ? setInterval(more, 1100) : 0; await wait(5000); clearInterval(w); delete (d as any).frame; const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); return { name, fps: +(((t.length - 1) * 1000) / (t.at(-1)! - t[0])).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), worst: +gaps.at(-1)!.toFixed(1), work: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), drawn: d.short }; };
        const out = []; l.goLive(l.shots[0].id, true); await wait(500); out.push(await run('one camera')); return out; }, [fps, short]); rows.push({ slow, asked: `${fps} at ${short}`, ...got[0] });
      if (slow === 1 && fps === 30) { await title(page, 'Name'); await page.waitForTimeout(150); await title(page, 'Score'); await page.waitForTimeout(150); }
      const more = await page.evaluate(async ([fps, short]) => { const L = () => (window as any).L(), l = L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), d = l.director;
        const run = async (name: string, more?: () => void) => { d.want(short, fps); const t: number[] = [], ms: number[] = [], was = Object.getPrototypeOf(d).frame; d.frame = function (n: number) { const a = performance.now(); was.call(this, n); t.push(a); ms.push(performance.now() - a); }; const w = more ? setInterval(more, 1100) : 0; more?.(); await wait(5500); clearInterval(w); delete d.frame; const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); return { name, fps: +(((t.length - 1) * 1000) / (t.at(-1)! - t[0])).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), worst: +gaps.at(-1)!.toFixed(1), work: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1), drawn: d.short }; };
        const out = []; l.overs.forEach((o: any) => d.over(o.id, true)); await wait(1200); out.push(await run('camera, two titles of 6 texts')); let i = 0; for (const way of ['dissolve', 'cube', 'swap']) out.push(await run(`the same, ${way} each second`, () => d.take(L().shots[++i % 2].id, { kind: way, long: 1 }))); out.push(await run('the same, Move between screen shot and camera', () => d.take(L().shots[i++ % 2 ? 2 : 0].id, { kind: 'move', long: 1 }))); l.overs.forEach((o: any) => d.over(o.id, false)); return out; }, [fps, short]); more.forEach((r) => rows.push({ slow, asked: `${fps} at ${short}`, ...r }));
    }
    fs.writeFileSync('out/speed.json', JSON.stringify({ gl, rows }, null, 1)); console.log(gl); console.log(rows.map((r) => JSON.stringify(r)).join('\n'));
  });
});
test.describe('phone', () => {
  test.use({ size: 'upright' });
  test('pictures phone', async ({ page }) => {
    test.setTimeout(180_000); await go(page); await snap(page, 'phone-0-empty'); await build(page); await snap(page, 'phone-1-shots');
    const key = (n: string) => page.evaluate((n) => { [...document.querySelectorAll<HTMLElement>('.ms-keys button')].find((x) => x.textContent!.trim() === n)!.click(); }, n);
    await key('Titles'); await page.waitForTimeout(500); await title(page, 'Name'); await page.waitForTimeout(300); await L(page, (l) => { l.goLive(l.shots[0].id, true); l.director.over(l.overs[0].id, true); l.edit(l.shots[0].id); }); await key('Titles'); await page.waitForTimeout(1500); await snap(page, 'phone-2-titles'); for (const n of ['Switch', 'Sources', 'Send', 'Depth', 'Shots']) { await key(n); await page.waitForTimeout(700); await snap(page, `phone-3-${n.toLowerCase()}`); }
    await L(page, (l) => { l.setLive({ way: { kind: 'swap', long: 1 } }); l.director.bar(l.shots[1].id, 0.45); }); await page.waitForTimeout(500); await snap(page, 'phone-4-swap');
  });
});
test.describe('lying', () => { test.use({ size: 'sideways' }); test('pictures lying', async ({ page }) => { test.setTimeout(120_000); await go(page); await build(page); await L(page, (l) => l.goLive(l.shots[0].id, true)); await page.waitForTimeout(800); await snap(page, 'side-1'); }); });
