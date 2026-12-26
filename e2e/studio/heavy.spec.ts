import { type Page } from '@playwright/test';
import { EFFECTS } from '../../src/tools/video/effects';
import { after, apart, beside, connect, firm, remove } from '../../src/tools/video/graph';
import { OPS, type ColourNode, type Join } from '../../src/tools/video/nodes';
import { expect, seek, still, test, undo } from './kit';

/* Far more than anyone would do by hand. These run once a week, and on request. */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const HOWS = OPS.flatMap(([, l]) => l.map(([id]) => id as Join));
/** A graph by chance: effects, colours, merges and masks. */
const wild = (seed: number, size: number): ColourNode[] => {
  const r = dice(seed), pick = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)]; let k = 0, l: ColourNode[] = [{ id: `w${seed}_0`, v: {} }];
  const fresh = (): ColourNode => { const id = `w${seed}_${++k}`; if (r() < 0.5) { const e = pick(EFFECTS); return { id, fx: e.id, v: Object.fromEntries(e.dials.map((d) => [d.id, d.min + (d.max - d.min) * r()])) }; } return { id, v: { 'gain.y': 0.6 + r() * 0.8, sat: r() * 2, mix: r() }, ...(r() < 0.3 && { window: 'circle' as const }) }; };
  for (let i = 0; i < size * 3 && l.length < size; i++) { const at = pick(l).id, q = r(); l = q < 0.45 ? after(l, at, fresh()) : q < 0.75 ? beside(l, at, fresh(), pick(HOWS)) : q < 0.8 ? apart(l, at) : q < 0.9 ? connect(l, pick(l).id, at, 'mask') ?? l : l.length > 3 ? remove(l, at) : l; } return firm(l.length > 128 ? l.slice(0, 128) : l);
};
const lay = (page: Page, l: unknown[], id?: string) => page.evaluate(({ l, id }) => { const s = window.S(); s.onNodes(id ?? s.project.clips[0].id, () => l, `h${Math.random()}`, 'nodes'); }, { l, id });
const complaints = (page: Page) => { const l: string[] = []; page.on('console', (m) => { if (m.type() === 'error') l.push(m.text().slice(0, 200)); }); return l; };
const seen = (page: Page) => page.evaluate(() => [[0.2, 0.2], [0.5, 0.5], [0.8, 0.8]].flatMap(([x, y]) => window.seen(x, y).slice(0, 3)));
/** The picture is right again once the graph is empty. */
const well = async (page: Page, want: number[]) => { await lay(page, [{ id: 'end', v: {}, from: ['in'], out: true }]); await expect.poll(async () => (await seen(page)).every((x, i) => Math.abs(x - want[i]) <= 2), { timeout: 30_000 }).toBe(true); };

for (let part = 0; part < 3; part++) test(`thirty graphs by chance are drawn without a fault, part ${part + 1} @stress`, async ({ vid: page }) => {
  const bad = complaints(page); await still(page, '#4080c0'); const was = await seen(page); for (let i = 0; i < 30; i++) { await lay(page, wild(part * 30 + i + 1, 6 + i)); await seek(page, (i % 9) / 3); await page.waitForTimeout(150); expect((await seen(page)).every(Number.isFinite)).toBe(true); } await well(page, was); expect(bad).toEqual([]);
});
test('a graph of 128 nodes is drawn, shown, changed and undone @stress', async ({ vid: page }) => {
  const bad = complaints(page); await still(page, '#808080'); const was = await seen(page), l = Array.from({ length: 128 }, (_, i) => ({ id: `n${i}`, v: { 'gain.y': i % 2 ? 1.25 : 0.8 }, from: [i ? `n${i - 1}` : 'in'], ...(i === 127 && { out: true }) })); await lay(page, l); await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await expect(page.locator('.ng-node[data-node=n127]')).toBeAttached();
  await expect.poll(async () => Math.abs((await seen(page))[0] - 128), { timeout: 30_000 }).toBeLessThan(12); const t = Date.now(); for (let i = 0; i < 40; i++) await page.evaluate((i) => { const s = window.S(); s.onNodes(s.project.clips[0].id, (l: any[]) => l.map((n) => (n.id === `n${i}` ? { ...n, v: { sat: 0 } } : n)), `c${i}`, 'nodes'); }, i); await page.waitForTimeout(100); expect(Date.now() - t, 'forty changes, in milliseconds').toBeLessThan(40_000);
  for (let i = 0; i < 40; i++) await undo(page); expect(await page.evaluate(() => window.S().project.clips[0].nodes.every((n: any) => n.v.sat === undefined))).toBe(true); await well(page, was); expect(bad).toEqual([]);
});
test('three hundred clips and a hundred texts, each with a graph @stress', async ({ vid: page }) => {
  const bad = complaints(page); await still(page, '#808080'); await page.evaluate(() => window.S().addText({ text: 'Hello', font: 'Lexend', size: 80, color: '#ffffff', x: 0, y: 0 })); await expect.poll(() => page.evaluate(() => window.S().project.texts.length)).toBe(1);
  await page.evaluate(() => { const s = window.S(), p = s.project, c = p.clips[0], x = p.texts[0], g = (i: number) => [{ id: `a${i}`, v: { 'gain.y': 0.7 + (i % 6) / 10 }, from: ['in'] }, { id: `b${i}`, v: {}, fx: i % 2 ? 'invert' : 'gauss', from: [`a${i}`], out: true }]; s.setProject({ ...p, clips: Array.from({ length: 300 }, (_, i) => ({ ...c, id: `c${i}`, nodes: g(i) })), texts: Array.from({ length: 100 }, (_, i) => ({ ...x, id: `t${i}`, start: i * 3, nodes: g(1000 + i) })) }); });
  await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(300); const all = await page.evaluate(() => window.S().total), one = all / 300; const seenAt = new Set<number>(); for (let i = 0; i < 24; i++) { await seek(page, one * (i * 11 + 0.5)); await page.waitForTimeout(250); seenAt.add((await seen(page))[0]); } expect(seenAt.size).toBeGreaterThan(3); expect(bad).toEqual([]);
  await page.evaluate(() => window.S().engine.seek(0)); await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(6000); const t = await page.evaluate(() => { const e = window.S().engine; e.pause(); return e.clock.t; }); expect(t).toBeGreaterThan(3);
});
test('a graph by chance is exported the way the player shows it @stress', async ({ vid: page }) => {
  await still(page, '#4080c0'); for (const seed of [3, 11, 29]) {
    // Effects that move by themselves would differ between two moments, so only colours and merges are used here.
    await lay(page, wild(seed, 24).map(({ fx, ...n }) => (fx ? { ...n, v: { 'gain.y': 1.1 } } : n))); await seek(page, 1); await page.waitForTimeout(800); const far = await page.evaluate(async () => {
      const at = (c: CanvasImageSource) => { const k = document.createElement('canvas'); k.width = 16; k.height = 9; const q = k.getContext('2d')!; q.drawImage(c, 0, 0, 16, 9); return q.getImageData(0, 0, 16, 9).data; }, a = at(window.S().engine.picture), blob: Blob = await window.S().engine.film({ what: 'video', ext: 'webm', short: 360, fps: 10, bits: 8e6, from: 0, to: 2 }), v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(blob); await new Promise((r) => { v.onloadeddata = r; }); v.currentTime = 1; await new Promise((r) => { v.onseeked = r; }); const b = at(v); let sum = 0; for (let i = 0; i < a.length; i++) if (i % 4 < 3) sum += Math.abs(a[i] - b[i]); return sum / (a.length * 0.75);
    }); expect(far, `graph ${seed}`).toBeLessThan(10);
  }
});
