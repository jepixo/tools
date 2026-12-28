import { type Page } from '@playwright/test';
import { ALL, at, choose, expect, menu, seek, shut, still, test, undo } from './kit';

/* Water in the node editor: every ready-made one runs, it is the same every time, liquids can be changed, what is behind is seen through it, and it can be made ahead.
   A machine for tests has no graphics card, so the boxes are small, and a whole water may take it half a minute before it is made small too. */
const LONG = { timeout: 60_000 };
type Node = { id: string; [k: string]: any };
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
/** Calm water, and a ball of it that falls in. */
const WATER = (sim: Record<string, number> = {}, look: Record<string, number> = {}): Node[] => [sh('ball', 'fireshape', {}, { kind: 0, 'pos.y': 0.75, 'size.x': 0.16, 'size.y': 0.16, 'size.z': 0.16 }), sh('still', 'wateremit', {}, { kind: 3, high: 0.4 }), sh('drop', 'wateremit', { shape: 'ball' }), sh('sim', 'watersim', { e1: 'still', e2: 'drop' }, { 'size.x': 1.2, 'size.y': 1, 'size.z': 0.8, detail: 24, foam: 0, rate: 0, ...sim }), sh('look', 'waterlook', {}, look), sh('water', 'water', { sim: 'sim', look: 'look' }, { smooth: 1 })];
const OVER: Node = { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['in', 'water'], out: true };
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => (window.S().project.clips.at(-1)?.nodes ?? []).map(({ baked, ...n }: any) => ({ ...n, baked: baked && Object.fromEntries(Object.entries(baked.shows).map(([k, l]: any) => [k, l.length])) })));
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
/** The picture at a time, once the water has flowed up to there. */
const exact = async (page: Page, t: number): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
const apart = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
/** Red, green and blue of a part of such a picture, on the average. */
const part = (d: number[], x0: number, y0: number, x1: number, y1: number) => { const o = [0, 0, 0]; let n = 0; for (let y = Math.round(y0 * 36); y < y1 * 36; y++) for (let x = Math.round(x0 * 64); x < x1 * 64; x++, n++) for (let k = 0; k < 3; k++) o[k] += d[(y * 64 + x) * 4 + k]; return o.map((v) => v / n); };
const start = async (page: Page, colour = '#808080') => { test.setTimeout(400_000); page.setDefaultTimeout(60_000); await still(page, colour); /* A small film is drawn much faster here. */ await page.evaluate(() => { const s = window.S(), p = s.project; s.onProject({ ...p, aspect: 'own', set: { ...p.set, own: [320, 180] } }); }); await page.waitForTimeout(400); };
/** Without a graphics card for water it only gets its nodes: a whole one would keep this machine busy for minutes. */
const dry = (page: Page) => page.evaluate(() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, o: any) { return k === 'webgl2' && o?.depth === false && o?.preserveDrawingBuffer ? null : (was as any).call(this, k, o); } as any; (window as any).wet = () => { HTMLCanvasElement.prototype.getContext = was; }; });
const wet = (page: Page) => page.evaluate(() => (window as any).wet());
/** Makes the ready-made one small enough for a machine without a graphics card. */
const tiny = (l: Node[]) => l.map((n) => (n.op === 'watersim' ? { ...n, v: { ...n.v, 's.watersim.detail': 24, 's.watersim.flakes': 2, 's.watersim.before': 0 } } : n.op === 'watersea' ? { ...n, v: { ...n.v, 's.watersea.fine': 6, 's.watersea.before': 0.2 } } : n));

/** From a layer as large as a full film onto the small picture, where it is drawn a hundred times faster. */
const move = async (page: Page) => { const l = tiny(await nodes(page)); await page.evaluate(() => { const s = window.S(), p = s.project; s.onProject({ ...p, clips: p.clips.slice(0, 1) }); }); await page.waitForTimeout(300); await lay(page, l); };

at(ALL, () => {
  test('"New water" lays a tap that runs into a basin over the video', async ({ vid: page }) => {
    await start(page, '#000000'); await dry(page); await page.evaluate(() => { const s = window.S(); s.engine.seek(0); s.water(); }); await expect.poll(async () => (await nodes(page)).map((n) => n.op).filter(Boolean).sort(), { timeout: 150_000 }).toEqual(['firelamp', 'fireshape', 'fireshape', 'water', 'wateremit', 'wateremit', 'waterlook', 'watersim']); expect((await nodes(page)).filter((n) => n.kind === 'group').map((n) => n.name)).toEqual(['Tap into a basin']);
    await move(page); await wet(page); const d = await exact(page, 0.4); const [r, , b] = part(d, 0.3, 0.6, 0.7, 1); expect(b).toBeGreaterThan(40); expect(b).toBeGreaterThan(r);
  });
  test('the Add menu has whole waters in it, and one step takes them back', async ({ vid: page }) => {
    await start(page); await dry(page); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await show(page); await menu(page, box(page, 'z')); await choose(page, 'Add a node', 'Water', 'Splash'); await expect.poll(async () => (await nodes(page)).filter((n) => n.op === 'watersim').length, LONG).toBe(1); await shut(page); await undo(page); await expect.poll(async () => (await nodes(page)).length, LONG).toBe(1);
  });
});
for (const [id, t] of [['beach', 0.3], ['sea', 0.3], ['drop', 0.4], ['honey', 0.6], ['tap', 0.2]] as const) test(`the ready-made ${id} runs and can be seen`, async ({ vid: page }) => {
  await start(page); const plain = await exact(page, t); await dry(page); await page.evaluate((id) => { const s = window.S(); s.engine.seek(0); s.water(id); }, id); await expect.poll(async () => (await nodes(page)).some((n) => n.op === 'water'), { timeout: 150_000 }).toBe(true); await move(page); await wet(page); const d = await exact(page, t); expect(apart(d, plain)).toBeGreaterThan(id === 'honey' ? 1 : 3);
});
test('water is the same every time it gets to a moment', async ({ vid: page }) => {
  await start(page); await lay(page, [...WATER(), OVER]); const a = await exact(page, 0.4); await exact(page, 0.1); const b = await exact(page, 0.4); expect(apart(a, b)).toBeLessThan(0.5);
});
/** What the preview shows now, small, once nothing is drawn any more, and how many times something was drawn on the way. */
const settled = async (page: Page, t: number): Promise<{ d: number[]; draws: number }> => {
  await page.evaluate(() => { const w = window as any; if (w.draws === undefined) { w.draws = 0; for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced'] as const) { const was = WebGL2RenderingContext.prototype[k] as any; (WebGL2RenderingContext.prototype as any)[k] = function (...a: any[]) { w.draws++; return was.apply(this, a); }; } } w.draws = 0; }); await seek(page, t); let was = -1; for (let i = 0, same = 0; i < 400 && same < 4; i++) { await page.waitForTimeout(250); const n = await page.evaluate(() => (window as any).draws); same = n === was ? same + 1 : 0; was = n; }
  const spot = await page.evaluate(() => { const l = [...document.querySelectorAll('canvas')].map((c) => c.getBoundingClientRect()).filter((r) => r.width > 200 && r.height > 100 && Math.abs(r.width / r.height - 16 / 9) < 0.05).sort((a, b) => b.width - a.width)[0]; return { x: l.x + 4, y: l.y + 4, width: l.width - 8, height: l.height - 8 }; }), b = (await page.screenshot({ clip: spot })).toString('base64');
  return { draws: was, d: await page.evaluate(async (b) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${b}`)).blob()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(i, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }, b) };
};
test('after a jump back water goes on from the last moment that was kept, and looks the same', async ({ vid: page }) => {
  await start(page); await lay(page, [...WATER(), OVER]); const a = await settled(page, 1.3); await settled(page, 2.2); const b = await settled(page, 1.3); console.log('jump back', a.draws, b.draws, apart(a.d, b.d).toFixed(3)); expect(apart(a.d, b.d)).toBeLessThan(0.5); expect(b.draws).toBeGreaterThan(5); expect(b.draws).toBeLessThan(a.draws * 0.6);
});
test('a layer turns to liquid in the shape of its own picture', async ({ vid: page }) => {
  await start(page); await lay(page, [sh('ball', 'fireshape', { pic: 'in' }, { kind: 5, deep: 0.1 }), sh('fill', 'wateremit', { shape: 'ball' }), sh('sim', 'watersim', { e1: 'fill' }, { 'size.x': 1.6, 'size.y': 0.9, 'size.z': 0.4, detail: 32, foam: 0, gravity: 0, rate: 0 }), sh('look', 'waterlook', {}, { metal: 1, 'body.r': 1, 'body.g': 0.1, 'body.b': 0.1 }), sh('water', 'water', { sim: 'sim', look: 'look' }), { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['water'], out: true }]); const d = await exact(page, 0.1), [r, g] = part(d, 0.4, 0.4, 0.6, 0.6); expect(r).toBeGreaterThan(20); expect(r).toBeGreaterThan(g * 1.5);
});
test('what lies under the water is seen through it, and milk hides it', async ({ vid: page }) => {
  await start(page, '#d02020'); await lay(page, [...WATER(), OVER]); const clear = part(await exact(page, 0.1), 0.35, 0.7, 0.65, 0.85); expect(clear[0]).toBeGreaterThan(clear[1] * 1.5); await lay(page, [...WATER({}, { murk: 80 }), OVER]); const milk = part(await exact(page, 0.1), 0.35, 0.7, 0.65, 0.85); expect(milk[1]).toBeGreaterThan(milk[0] * 0.7);
});
test('a look from the menu turns the water that is there into another liquid', async ({ vid: page }) => {
  await start(page); await lay(page, [...WATER(), OVER]); await show(page); await menu(page, box(page, 'water')); await choose(page, 'Add a node', 'Water', 'Water looks', 'Honey look'); await expect.poll(async () => { const l = await nodes(page), k = l.find((n) => n.op === 'water')!.ins.look; return l.find((n) => n.id === k)?.name; }).toBe('Honey look');
});
test('water is made ahead, plays from its pictures, and says when it changed', async ({ vid: page }) => {
  await start(page); test.setTimeout(200_000); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { to: 0.4 }); }); await lay(page, [...WATER(), OVER]); const live = await exact(page, 0.3); await show(page); const b = box(page, 'water'), un = b.getByRole('button', { name: 'Unfold', exact: true }).first(); if (await un.count()) await un.evaluate((x) => (x as HTMLElement).click()); await page.waitForTimeout(300);
  await b.getByRole('button', { name: 'Bake', exact: true }).evaluate((x) => (x as HTMLElement).click()); await expect(b.getByRole('button', { name: 'Baked', exact: true })).toBeAttached({ timeout: 120_000 }); await seek(page, 0.3); await page.waitForTimeout(500); expect(apart(live, await exact(page, 0.3))).toBeLessThan(4);
  await page.evaluate(() => { const s = window.S(); s.turn({ kind: 'clip', id: s.project.clips[0].id }, { 'n:sim:s.watersim.gravity': 3 }); }); await expect(b.getByRole('button', { name: 'Changed, bake again' })).toBeAttached();
});
