import { type Page } from '@playwright/test';
import { save } from './files';
import { ALL, at, choose, dropOn, expect, menu, seek, shut, still, test, undo } from './kit';

/* Fire and smoke in the node editor: they burn, they are the same every time, they can be made ahead, and they take the colours they are given.
   A machine for tests has no graphics card, so these fires are small. */
type Node = { id: string; [k: string]: any };
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
/** A small fire at the bottom of the picture. */
const FIRE = (sim: Record<string, number> = {}, emit: Record<string, number> = {}): Node[] => [sh('shape', 'fireshape'), sh('emit', 'fireemit', { shape: 'shape' }, emit), sh('sim', 'firesim', { e1: 'emit' }, { detail: 32, fine: 0, ...sim }), sh('fire', 'fire', { sim: 'sim' })];
const OVER: Node = { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['in', 'fire'], out: true };
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => (window.S().project.clips.at(-1)?.nodes ?? []).map(({ baked, ...n }: any) => ({ ...n, baked: baked && Object.fromEntries(Object.entries(baked.shows).map(([k, l]: any) => [k, l.length])) })));
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
const unfold = async (page: Page, id: string) => { const b = box(page, id).getByRole('button', { name: 'Unfold', exact: true }).first(); if (await b.count()) await b.evaluate((x) => (x as HTMLElement).click()); await page.waitForTimeout(300); };
/** How much of red, green and blue is in a part of the picture, on the average. */
const sum = (page: Page, x0 = 0, y0 = 0, x1 = 1, y1 = 1): Promise<number[]> => page.evaluate(([x0, y0, x1, y1]) => { const c = window.S().engine.picture as HTMLCanvasElement, x = Math.round(x0 * c.width), y = Math.round(y0 * c.height), w = Math.max(1, Math.round((x1 - x0) * c.width)), h = Math.max(1, Math.round((y1 - y0) * c.height)), d = c.getContext('2d')!.getImageData(x, y, w, h).data, o = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) o[k] += d[i + k]; return o.map((v) => v / (w * h)); }, [x0, y0, x1, y1]);
/** The picture at a time, once every fire in it has burned up to there. */
const exact = async (page: Page, t: number): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
const apart = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
const black = async (page: Page) => { page.setDefaultTimeout(15_000); await still(page, '#000000'); };

at(ALL, () => {
  test('"New fire" lays a burning campfire over the video', async ({ vid: page }) => {
    test.setTimeout(120_000); await black(page); await page.evaluate(() => { const s = window.S(); s.engine.seek(0); s.fire(); }); await expect.poll(async () => (await nodes(page)).map((n) => n.op).filter(Boolean).sort()).toEqual(['fire', 'firecam', 'firedye', 'fireemit', 'firelamp', 'fireshape', 'firesim']);
    const l = await nodes(page), sim = l.find((n) => n.op === 'firesim')!; await lay(page, l.map((n) => (n === sim ? { ...n, v: { ...n.v, 's.firesim.detail': 32, 's.firesim.fine': 0 } } : n))); await exact(page, 0.8); const [r, g, b] = await sum(page, 0.35, 0.4, 0.65, 1); expect(r).toBeGreaterThan(20); expect(r).toBeGreaterThan(g * 1.15); expect(g).toBeGreaterThan(b);
  });
  test('the Add menu has whole fires in it, and one step takes them back', async ({ vid: page }) => {
    await black(page); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await show(page); await menu(page, box(page, 'z')); await choose(page, 'Add a node', 'Fire and smoke', 'Torch in the wind'); await expect.poll(async () => (await nodes(page)).filter((n) => n.op === 'fireforce').length).toBe(1); await shut(page); await undo(page); await expect.poll(async () => (await nodes(page)).length).toBe(1);
  });
});

test('a fire is the same every time it gets to a moment', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...FIRE(), OVER]); const a = await exact(page, 0.7); await exact(page, 0.2); const b = await exact(page, 0.7); expect(Math.max(...a.filter((_, i) => i % 4 === 0))).toBeGreaterThan(120); expect(apart(a, b)).toBeLessThan(0.5);
  await seek(page, 0.7); await page.evaluate(() => window.S().engine.draw()); await expect.poll(() => sum(page, 0.35, 0.4, 0.65, 1).then((x) => x[0]), { timeout: 30_000 }).toBeGreaterThan(20);
});
test('without fuel there is only smoke, and without an emitter there is nothing', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...FIRE({}, { fuel: 0, smoke: 2, heat: 0.6 }), OVER]); await exact(page, 0.8); const [r, g, b] = await sum(page, 0.35, 0.3, 0.65, 1); expect(r).toBeGreaterThan(8); expect(Math.abs(r - b)).toBeLessThan(r * 0.25); expect(g).toBeGreaterThan(8);
  await lay(page, [...FIRE().map((n) => (n.id === 'sim' ? { ...n, ins: {} } : n)), OVER]); await exact(page, 0.8); expect((await sum(page))[0]).toBeLessThan(0.5);
});
test('flames alone go through a Colour Ramp and come out blue', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); const ramp = sh('ramp', 'ramp', { fac: 'fire:flame' }, { n: 2, p0: 0, r0: 0, g0: 0, b0: 0, p1: 0.5, r1: 0, g1: 0.1, b1: 1 }); await lay(page, [...FIRE(), ramp, { id: 'z', v: {}, from: ['ramp'], out: true }]); await exact(page, 0.8); const [r, , b] = await sum(page, 0.35, 0.4, 0.65, 1); expect(b).toBeGreaterThan(15); expect(b).toBeGreaterThan(r * 4);
});
test('a layer burns in the shape of its own picture', async ({ vid: page }) => {
  test.setTimeout(120_000); page.setDefaultTimeout(15_000); await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d')!; g.fillStyle = '#204080'; g.fillRect(80, 220, 130, 60); await window.S().take([new File([await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!)))], 'bar.png', { type: 'image/png' })], true); }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1);
  await lay(page, [sh('shape', 'fireshape', { pic: 'in' }, { kind: 5, deep: 0.08, rough: 0.2 }), ...FIRE({ 'size.x': 3.2, 'size.y': 1.8, 'size.z': 0.7, detail: 64 }).slice(1), OVER]); await exact(page, 0.8); const over = (await sum(page, 0.12, 0.3, 0.34, 0.58))[0], beside = (await sum(page, 0.66, 0.3, 0.88, 0.58))[0]; expect(over).toBeGreaterThan(12); expect(beside).toBeLessThan(over / 5);
});
test('a fire is baked, plays from its pictures, and says when it changed', async ({ vid: page }) => {
  test.setTimeout(180_000); await black(page); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { to: 0.5 }); }); await lay(page, [...FIRE(), OVER]); const live = await exact(page, 0.4); await show(page); await unfold(page, 'fire'); await page.locator('button[aria-label="Show all nodes"]:visible').first().evaluate((x) => (x as HTMLElement).click()); await page.waitForTimeout(600); const b = box(page, 'fire'); console.log('NODE', await b.innerText().catch(() => 'none'));
  await b.getByRole('button', { name: 'Bake', exact: true }).evaluate((x) => (x as HTMLElement).click()); await expect(b.getByRole('button', { name: 'Baked', exact: true })).toBeAttached({ timeout: 120_000 }); const fps = await page.evaluate(() => window.S().project.set?.fps ?? 30); expect((await nodes(page)).find((n) => n.id === 'fire')!.baked).toEqual({ picture: Math.ceil(0.5 * fps) });
  await seek(page, 0.4); await page.waitForTimeout(500); const kept = await exact(page, 0.4); expect(apart(live, kept)).toBeLessThan(4);
  await page.evaluate(() => { const s = window.S(); s.turn({ kind: 'clip', id: s.project.clips[0].id }, { 'n:sim:s.firesim.lift': 30 }); }); await expect(b.getByRole('button', { name: 'Changed, bake again' })).toBeAttached(); await undo(page); await expect(b.getByRole('button', { name: 'Baked', exact: true })).toBeAttached();
  await page.evaluate(() => window.S().select(null)); const f = await save(page), was = await nodes(page); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await dropOn(page, '.ms', { name: f.name, type: '', bytes: f.b }); await expect.poll(async () => JSON.stringify((await nodes(page)).map((n) => [n.id, n.op, n.baked]).sort()), { timeout: 20_000 }).toBe(JSON.stringify(was.map((n) => [n.id, n.op, n.baked]).sort()));
});
test('a slider of a fire takes keyframes', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...FIRE(), OVER]); await page.evaluate(() => { const s = window.S(); s.setKeys({ kind: 'clip', id: s.project.clips[0].id }, 'n:emit:s.fireemit.fuel', [{ t: 0, v: 0, how: 'hold' }, { t: 0.5, v: 0.8, how: 'hold' }]); }); await exact(page, 0.4); const early = (await sum(page, 0.35, 0.4, 0.65, 1))[0]; await exact(page, 1.2); expect((await sum(page, 0.35, 0.4, 0.65, 1))[0]).toBeGreaterThan(early + 15);
});
test('a fire burns on while the film plays, and starts anew when it begins again', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...FIRE(), OVER]); await exact(page, 0); const cold = (await sum(page, 0.35, 0.4, 0.65, 1))[0]; await page.evaluate(() => { const e = window.S().engine; e.quality = 0.5; e.play(); }); await expect.poll(() => sum(page, 0.35, 0.4, 0.65, 1).then((x) => x[0]), { timeout: 30_000, intervals: [100] }).toBeGreaterThan(cold + 15);
  await page.evaluate(() => window.S().engine.pause()); expect((await exact(page, 0)).length).toBe(64 * 36 * 4); expect((await sum(page, 0.35, 0.4, 0.65, 1))[0]).toBeLessThan(cold + 2);
});
