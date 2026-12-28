import { type Page } from '@playwright/test';
import { ALL, at, choose, expect, menu, seek, shut, still, test, undo } from './kit';

/* Things in space: a 3D Scene draws objects in three looks, shadows fall on real things only, footage stays what it is, and grading goes on top. A machine for tests has no graphics card, so the scenes are small. */
type Node = { id: string; [k: string]: any };
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
const RED = sh('red', 'stuff3d', {}, { 'col.r': 0.9, 'col.g': 0.05, 'col.b': 0.05, rough: 0.7 });
/** A red box in the middle of the picture, seen a little from above. */
const BOX = (scene: Record<string, number> = {}, wires: Record<string, string> = {}, ...more: Node[]): Node[] => [RED, sh('box', 'object3d', { stuff: 'red' }, { 'size.x': 0.6, 'size.y': 0.6, 'size.z': 0.6 }), ...more, sh('scene', 'scene3d', { t1: 'box', ...wires }, { 'size.x': 1.2, 'size.y': 1, 'size.z': 1.2, above: 25, back: 1.4, ...scene })];
const OVER: Node = { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['in', 'scene'], out: true }, GROUND = (as: number) => sh('ground', 'object3d', {}, { kind: 5, as, 'size.x': 8, 'size.z': 8 });
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => (window.S().project.clips.at(-1)?.nodes ?? []).map((n: any) => ({ ...n, baked: undefined })));
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const node = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
/** The picture at a time as an export has it, 64 by 36 points. */
const exact = async (page: Page, t = 0): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
const point = (d: number[], x: number, y: number) => d.slice((Math.floor(y * 36) * 64 + Math.floor(x * 64)) * 4).slice(0, 3), red = (d: number[]) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i] > d[i + 1] * 2) n++; return n; }, apart = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
/** Points that are clearly darker than an empty film. */
const dark = (d: number[], than: number) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < than && Math.abs(d[i] - d[i + 2]) < 25) n++; return n; };
/** The film is small, because here every point is worked out without a graphics chip. */
const film = async (page: Page, colour: string) => { page.setDefaultTimeout(15_000); await still(page, colour); await page.evaluate(() => window.S().onProject({ set: { short: 180 } })); };

at(ALL, () => {
  test('the Add menu has whole scenes in it, and one step takes them back', async ({ vid: page }) => {
    test.setTimeout(180_000); await film(page, '#202020'); page.setDefaultTimeout(60_000); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await show(page); await menu(page, node(page, 'z')); await choose(page, 'Add a node', '3D scene', 'Things on a floor'); await expect.poll(async () => (await nodes(page)).filter((n) => n.kind === 'group').map((n) => n.name), { timeout: 60_000 }).toEqual(['Things on a floor']); await shut(page);
    const g = (await nodes(page)).find((n) => n.kind === 'group')!; expect(g.face.knobs.map((k: { id: string }) => k.id)).toEqual(['g.look', 'g.size', 'g.turn', 'g.light', 'g.soft']); expect(red(await exact(page))).toBeGreaterThan(20); await undo(page); await expect.poll(async () => (await nodes(page)).length, { timeout: 60_000 }).toBe(1);
  });
});
test('a film without anything 3D is the same as before and never fetches the renderer', async ({ vid: page }) => {
  test.setTimeout(120_000); const got: string[] = []; page.on('request', (r) => got.push(r.url())); await film(page, '#3a7bd5'); const plain = await exact(page); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); expect(apart(plain, await exact(page))).toBe(0); expect(got.filter((u) => /\/scenes-/.test(u))).toEqual([]);
  await lay(page, [...BOX(), OVER]); expect(red(await exact(page))).toBeGreaterThan(40); expect(got.filter((u) => /\/scenes-/.test(u)).length).toBeGreaterThan(0);
});
for (const [name, look] of [['Realistic', 0], ['Ray traced', 1], ['Toon', 2], ['Anime', 3], ['Painted', 4]] as const) test(`${name}: a box stands over the film, and the film stays as it is`, async ({ vid: page }) => {
  test.setTimeout(180_000); await film(page, '#3a7bd5'); const plain = await exact(page); await lay(page, [...BOX({ look, passes: 4 }), OVER]); const d = await exact(page); expect(red(d)).toBeGreaterThan(100); expect(point(d, 0.5, 0.5)[0]).toBeGreaterThan(90);
  // Nothing falls on the film where there is nothing to catch it.
  for (const [x, y] of [[0.05, 0.05], [0.95, 0.05], [0.05, 0.95], [0.9, 0.9], [0.8, 0.7]]) expect(point(d, x, y)).toEqual(point(plain, x, y));
});
for (const [name, look] of [['Realistic', 0], ['Ray traced', 1], ['Toon', 2], ['Anime', 3], ['Painted', 4]] as const) test(`${name}: shadows fall on a plane, and on one that only catches them`, async ({ vid: page }) => {
  test.setTimeout(240_000); await film(page, '#ffffff'); await lay(page, [...BOX({ look, passes: 4 }), OVER]); const none = dark(await exact(page), 200); await lay(page, [...BOX({ look, passes: 4 }, { t2: 'ground' }, GROUND(1)), OVER]); const caught = await exact(page); expect(dark(caught, 200)).toBeGreaterThan(none + 25); expect(Math.min(...point(caught, 0.04, 0.9))).toBeGreaterThan(235);
  await lay(page, [...BOX({ look, passes: 4 }, { t2: 'ground' }, GROUND(0)), OVER]); expect(Math.min(...point(await exact(page), 0.04, 0.9))).toBeLessThan(250);
});
test('a grade goes on top of a scene without drawing it again', async ({ vid: page }) => {
  test.setTimeout(120_000); await film(page, '#ffffff'); const l = [...BOX(), { ...OVER, out: undefined }]; await lay(page, [...l, { id: 'g', v: {}, from: ['z'], out: true }]); const before = await exact(page); await seek(page, 0); await page.waitForTimeout(1500);
  await page.evaluate(() => { const w = window as any, p = HTMLCanvasElement.prototype as any; w.drawn = 0; const was = WebGL2RenderingContext.prototype.blitFramebuffer; WebGL2RenderingContext.prototype.blitFramebuffer = function (...a: any) { w.drawn++; return (was as any).apply(this, a); }; void p; });
  await lay(page, [...l, { id: 'g', v: { sat: 0 }, from: ['z'], out: true }]); await page.waitForTimeout(1500); expect(await page.evaluate(() => (window as any).drawn)).toBe(0); const after = await exact(page); expect(red(before)).toBeGreaterThan(100); expect(red(after)).toBe(0);
});
test('a ray traced scene gets cleaner while the film stands still', async ({ vid: page }) => {
  test.setTimeout(180_000); await film(page, '#ffffff'); await lay(page, [...BOX({ look: 1, passes: 6, clean: 0 }, { t2: 'ground' }, GROUND(0)), OVER]); await seek(page, 0); const now = () => page.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 90; const g = c.getContext('2d')!; g.drawImage(window.S().engine.picture, 0, 0, 160, 90); return [...g.getImageData(0, 0, 160, 90).data]; });
  await page.evaluate(() => { const e = window.S().engine; (window as any).shown = 0; const was = e.again.bind(e); e.again = () => { (window as any).shown++; was(); }; }); await expect.poll(() => page.evaluate(() => (window as any).shown), { timeout: 90_000 }).toBeGreaterThanOrEqual(4); const a = await now(); expect(a[(45 * 160 + 80) * 4]).toBeGreaterThan(80);
});
test('an export of a ray traced scene is really traced, also right after the preview showed a quick picture of it', async ({ vid: page }) => {
  test.setTimeout(180_000); await film(page, '#ffffff'); const l = (look: number) => [...BOX({ look, passes: 6, clean: 0 }, { t2: 'ground' }, GROUND(0)), OVER]; await lay(page, l(0)); const quick = await exact(page); await lay(page, l(1)); await page.waitForTimeout(600); const traced = await exact(page); expect(apart(quick, traced)).toBeGreaterThan(0.4); expect(red(traced)).toBeGreaterThan(100);
});
test('cloth that falls in a scene lies on what is there, in the light of the scene', async ({ vid: page }) => {
  test.setTimeout(180_000); await film(page, '#101418'); await lay(page, [sh('fab', 'clothfabric', {}, { 'col.r': 0.9, 'col.g': 0.05, 'col.b': 0.05, 'two.r': 0.9, 'two.g': 0.05, 'two.b': 0.05 }), sh('sheet', 'clothpiece', { fabric: 'fab' }, { wide: 0.9, high: 0.9, detail: 16, 'pos.y': 0.75, 'turn.x': -90 }), sh('round', 'fireshape', {}, { kind: 0, 'pos.y': 0.3, 'size.x': 0.3, 'size.y': 0.3, 'size.z': 0.3 }), sh('ball', 'firesolid', { shape: 'round' }), sh('sim', 'clothsim', { p1: 'sheet', x1: 'ball' }, { fine: 4 }), sh('scene', 'scene3d', { cloth: 'sim' }, { 'size.x': 1.2, 'size.y': 1, 'size.z': 1.2, above: 15, back: 1.3 }), OVER]);
  const up = await exact(page, 0), down = await exact(page, 0.7); expect(red(up)).toBeGreaterThan(20); expect(red(down)).toBeGreaterThan(100); expect(apart(up, down)).toBeGreaterThan(3); expect(apart(down, await exact(page, 0.7))).toBeLessThan(0.5);
});
test('fire in a scene burns behind what stands in front of it, and lights what is around it', async ({ vid: page }) => {
  test.setTimeout(180_000); await film(page, '#101418'); const night = sh('night', 'room3d', {}, { kind: 3, bright: 0.3 }), wide = (as: string, x: number, z: number) => sh(as, 'object3d', {}, { 'pos.x': x, 'pos.z': z, 'size.x': 0.3, 'size.y': 0.3, 'size.z': 0.3 }), floor = sh('ground', 'object3d', {}, { kind: 5, 'size.x': 6, 'size.z': 6 }), burns = [sh('low', 'fireshape', {}, { kind: 2, 'pos.y': 0.08, 'size.x': 0.14, 'size.y': 0.06, 'size.z': 0.14 }), sh('emit', 'fireemit', { shape: 'low' }), sh('sim', 'firesim', { e1: 'emit' }, { detail: 32, 'size.x': 1, 'size.y': 1.3, 'size.z': 1 })];
  const all = (wires: Record<string, string>, ...more: Node[]) => lay(page, [night, floor, wide('left', -0.5, 0), ...more, sh('scene', 'scene3d', { t1: 'ground', t2: 'left', room: 'night', ...wires }, { 'size.x': 1.6, 'size.y': 1, 'size.z': 1.6, above: 10, back: 1.2 }), OVER]), warm = (d: number[]) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 2] * 1.6 + 12) n++; return n; }, flame = (d: number[]) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i] > d[i + 2] + 60) n++; return n; };
  await all({}); const cold = await exact(page, 0.6); await all({ fire: 'sim' }, ...burns); const hot = await exact(page, 0.6); expect(warm(cold)).toBeLessThan(5); expect(flame(hot)).toBeGreaterThan(25); expect(warm(hot) - flame(hot)).toBeGreaterThan(60);
  const wall = sh('wall', 'object3d', {}, { 'pos.z': 0.55, 'size.x': 1, 'size.y': 1.6, 'size.z': 0.05 }); await all({ fire: 'sim', t3: 'wall' }, ...burns, wall); expect(flame(await exact(page, 0.6))).toBeLessThan(flame(hot) / 4);
});
test('an object is pulled around in the player', async ({ vid: page }) => {
  test.setTimeout(120_000); await film(page, '#202020'); await lay(page, [...BOX(), OVER]); await show(page); await page.evaluate(() => window.S().setColour({ node: 'box' })); const grip = page.getByRole('button', { name: 'Move Box', exact: true }).first(); await expect(grip).toBeVisible({ timeout: 15_000 }); const b = (await grip.boundingBox())!; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2, { steps: 5 }); await page.mouse.up();
  await expect.poll(async () => (await nodes(page)).find((n) => n.id === 'box')!.v['s.object3d.pos.x'] ?? 0, { timeout: 15_000 }).toBeGreaterThan(0.05);
});
test('the fifth simulation of a film gets going like the first one', async ({ vid: page }) => {
  // Only a few are kept. The newest one used to be the first to be let go, and was begun anew for every picture.
  test.setTimeout(240_000); await page.evaluate(() => { const W = window.Worker; (window as any).made = 0; window.Worker = class extends W { constructor(u: string | URL, o?: WorkerOptions) { super(u, o); if (/cloth/.test(String(u))) (window as any).made++; } }; }); await film(page, '#101418');
  for (let i = 0; i < 5; i++) { const k = (id: string) => `${id}${i}`; await lay(page, [sh(k('fab'), 'clothfabric', {}, { 'col.r': 0.9, 'col.g': 0.05, 'col.b': 0.05, 'two.r': 0.9, 'two.g': 0.05, 'two.b': 0.05 }), sh(k('sheet'), 'clothpiece', { fabric: k('fab') }, { wide: 0.9, high: 0.9, detail: 14, 'pos.y': 0.75, 'turn.x': -90 }), sh(k('sim'), 'clothsim', { p1: k('sheet') }, { fine: 4 }), sh(k('scene'), 'scene3d', { cloth: k('sim') }, { 'size.x': 1.2, 'size.y': 1, 'size.z': 1.2, above: 15, back: 1.3, look: 2 }), { ...OVER, from: ['in', k('scene')] }]); await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(4000); await page.evaluate(() => { const { engine: e } = window.S(); e.pause(); e.seek(0); }); }
  expect(await page.evaluate(() => (window as any).made)).toBeLessThanOrEqual(6); expect(await page.evaluate(() => (window as any).made)).toBeGreaterThanOrEqual(5);
});
