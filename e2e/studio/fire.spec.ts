import { type Page } from '@playwright/test';
import { save } from './files';
import { ALL, at, choose, dropOn, expect, menu, seek, shut, still, test, undo } from './kit';

/* Fire and smoke in the node editor: they burn, they are the same every time, they can be made ahead, they take the colours and lights they are given, sparks fly out of them, and they can be pulled around in the player.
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
    test.setTimeout(120_000); await black(page); await page.evaluate(() => { const s = window.S(); s.engine.seek(0); s.fire(); }); await expect.poll(async () => (await nodes(page)).map((n) => n.op).filter(Boolean).sort()).toEqual(['fire', 'firedye', 'fireemit', 'firelamp', 'fireshape', 'firesim', 'firespark']);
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
  test.setTimeout(180_000); await black(page); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { to: 0.5 }); }); await lay(page, [...FIRE(), OVER]); const live = await exact(page, 0.4); await show(page); await unfold(page, 'fire'); const b = box(page, 'fire');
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
test('nodes colour a fire at every place: a ramp by heat, and a picture on the smoke', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); const ramp = sh('ramp', 'ramp', { fac: 'info:heat' }, { n: 2, p0: 0, r0: 0, g0: 0.02, b0: 0.2, p1: 0.6, r1: 0, g1: 0.1, b1: 1 }), lit = (l: Node[], ins: object) => l.map((n) => (n.id === 'fire' ? { ...n, ins: { ...n.ins, ...ins } } : n));
  await lay(page, [sh('info', 'fireinfo'), ramp, sh('dye', 'firedye', { flame: 'ramp' }, { by: 2 }), ...lit(FIRE(), { dye: 'dye' }), OVER]); await exact(page, 0.8); const [r, , b] = await sum(page, 0.35, 0.4, 0.65, 1); expect(b).toBeGreaterThan(15); expect(b).toBeGreaterThan(r * 2);
  // Green on the left and red on the right, laid over the box from the front.
  await lay(page, [sh('uv', 'uvmap'), sh('cut', 'sepxyz', { vec: 'uv' }), sh('two', 'ramp', { fac: 'cut:o0' }, { n: 2, int: 4, p0: 0, r0: 0, g0: 1, b0: 0, p1: 0.5, r1: 1, g1: 0, b1: 0 }), sh('dye', 'firedye', { smoke: 'two' }), ...lit(FIRE({}, { fuel: 0, smoke: 2, heat: 0.6 }), { dye: 'dye' }), OVER]); await exact(page, 0.8); const left = await sum(page, 0.42, 0.4, 0.49, 1), right = await sum(page, 0.51, 0.4, 0.58, 1); expect(left[1]).toBeGreaterThan(left[0] * 2); expect(right[0]).toBeGreaterThan(right[1] * 2);
});
const LIT = (): Node[] => [sh('blue', 'firelamp', {}, { kind: 1, 'pos.x': -1, 'pos.y': 0.8, 'pos.z': 0.6, 'col.r': 0.05, 'col.g': 0.1, 'col.b': 1, power: 4 }), sh('red', 'firelamp', {}, { kind: 1, 'pos.x': 1, 'pos.y': 0.8, 'pos.z': 0.6, 'col.r': 1, 'col.g': 0.1, 'col.b': 0.05, power: 4 }), sh('eye', 'firecam'), ...FIRE({}, { fuel: 0, smoke: 2, heat: 0.6 }).map((n) => (n.id === 'fire' ? { ...n, ins: { ...n.ins, lamp: 'blue', lamp2: 'red', eye: 'eye' } } : n)), OVER];
test('two lamps light the smoke from their own sides', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, LIT()); await exact(page, 0.8); const left = await sum(page, 0.4, 0.4, 0.49, 1), right = await sum(page, 0.51, 0.4, 0.6, 1); expect(left[2]).toBeGreaterThan(left[0] * 1.3); expect(right[0]).toBeGreaterThan(right[2] * 1.3);
});
at(ALL, () => {
  test('lamps, shapes and the fire itself can be pulled in the player', async ({ vid: page }) => {
    test.setTimeout(120_000); await black(page); await lay(page, LIT()); await seek(page, 0.3); const pick = (node: string) => page.evaluate((node) => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips[0].id }); s.setColour({ board: 'nodes', node }); }, node), of = async (id: string) => (await nodes(page)).find((n) => n.id === id)!.v, grip = (name: string) => page.locator('.fv-over:visible').getByRole('button', { name, exact: true });
    await pick('z'); await expect(page.locator('.fv-over')).toHaveCount(0); await expect(page.locator('.ms-gizmo:visible')).toHaveCount(1); await pick('red'); await expect(grip('Move Light 2')).toBeVisible(); await expect(page.locator('.ms-gizmo')).toHaveCount(0);
    /** Pulls with a finger, or with two. */
    const drag = (sel: string, paths: [number, number][][]) => page.evaluate(async ([sel, paths]) => { const el = [...document.querySelectorAll(sel as string)].find((x) => x.getClientRects().length)!, r = el.getBoundingClientRect(), x0 = r.x + r.width / 2, y0 = r.y + r.height / 2, go = (type: string, i: number, [dx, dy]: number[]) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 11 + i, pointerType: 'touch', isPrimary: !i, button: type === 'pointermove' ? -1 : 0, buttons: 1, clientX: x0 + dx, clientY: y0 + dy })), l = paths as number[][][]; for (const [i, p] of l.entries()) go('pointerdown', i, p[0]); for (let k = 1; k < l[0].length; k++) { for (const [i, p] of l.entries()) go('pointermove', i, p[k]); await new Promise((ok) => setTimeout(ok, 60)); } for (const [i, p] of l.entries()) go('pointerup', i, p.at(-1)!); await new Promise((ok) => setTimeout(ok, 120)); }, [sel, paths] as const);
    const at0 = await grip('Move Light 2').boundingBox(), was = await of('red'); await drag('.fv-grip.is-lamp.is-on', [[[0, 0], [-10, -6], [-24, -18]]]); const now = await of('red'), at1 = await grip('Move Light 2').boundingBox(); expect(now['s.firelamp.pos.x']).toBeLessThan(was['s.firelamp.pos.x'] - 0.05); expect(now['s.firelamp.pos.y']).toBeGreaterThan(was['s.firelamp.pos.y'] + 0.03); expect(at1!.x - at0!.x).toBeGreaterThan(-27); expect(at1!.x - at0!.x).toBeLessThan(-21); expect(at1!.y - at0!.y).toBeLessThan(-15);
    await undo(page); await expect.poll(async () => (await of('red'))['s.firelamp.pos.x']).toBe(1);
    await drag('.fv-grip.is-shape', [[[0, 0], [12, 0], [24, 0]]]); expect((await of('shape'))['s.fireshape.pos.x']).toBeGreaterThan(0.05);
    // The fire itself: moved, turned and scaled with one finger, and all of it with two.
    const tool = (name: string) => page.locator('.fv-ways:visible').getByRole('button', { name, exact: true }).click(), own = async (k: string) => (await of('fire'))[`s.fire.${k}`] ?? (k === 'scale' ? 1 : 0); await tool('Move the fire'); await drag('.fv-body', [[[0, 0], [12, 0], [30, -10]]]); expect(await own('place.x')).toBeGreaterThan(0.05); expect(await own('place.y')).toBeGreaterThan(0.02); const flat = await own('place.x'); await drag('.fv-tip', [[[0, 0], [10, 0], [20, 12]]]); expect(await own('place.x')).toBeGreaterThan(flat + 0.03); expect(await own('place.z')).toBeCloseTo(0, 1);
    await tool('Turn the fire'); await drag('.fv-body', [[[0, 0], [15, 0], [40, 0]]]); expect(await own('turn.y')).toBeGreaterThan(10); await tool('Scale the fire'); await drag('.fv-tip.is-scale', [[[0, 0], [10, -10], [25, -25]]]); const big = await own('scale'); expect(big).toBeGreaterThan(1.2); await drag('.fv-body', [[[-40, 0], [-30, 0], [-20, 0]], [[40, 0], [30, 0], [20, 0]]]); expect(await own('scale')).toBeLessThan(big * 0.7);
    await page.evaluate(() => { const s = window.S(); s.setKeys({ kind: 'clip', id: s.project.clips[0].id }, 'n:red:s.firelamp.pos.x', [{ t: 0, v: 1, how: 'smooth' }, { t: 2, v: 1, how: 'smooth' }]); }); await pick('red'); await drag('.fv-grip.is-lamp.is-on', [[[0, 0], [-10, 0], [-20, 0]]]); expect(await page.evaluate(() => window.S().project.clips[0].keys['n:red:s.firelamp.pos.x'].length)).toBe(3);
  });
});
test('a sun is pulled around the box', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [sh('sun', 'firelamp', {}, { round: 20, up: 20 }), ...FIRE().map((n) => (n.id === 'fire' ? { ...n, ins: { ...n.ins, lamp: 'sun' } } : n)), OVER]); await seek(page, 0.3); await page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips[0].id }); s.setColour({ board: 'nodes', node: 'sun' }); });
  const g = page.locator('.fv-over:visible').getByRole('button', { name: 'Move Light 1', exact: true }), b = (await g.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 20, y - 10, { steps: 4 }); await page.mouse.move(x + 40, y - 25, { steps: 4 }); await page.mouse.up(); const v = (await nodes(page)).find((n) => n.id === 'sun')!.v; expect(v['s.firelamp.round']).toBeGreaterThan(25); expect(v['s.firelamp.up']).toBeGreaterThan(22); const c = (await g.boundingBox())!; expect(Math.hypot(c.x - b.x - 40, c.y - b.y + 25)).toBeLessThan(4);
  await g.press('ArrowRight'); expect((await nodes(page)).find((n) => n.id === 'sun')!.v['s.firelamp.round']).toBeCloseTo(v['s.firelamp.round'] + 1, 1);
});
test('a fire that is turned right round shows its other side and does not start anew', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, LIT().map((n) => (n.id === 'shape' ? { ...n, v: { ...n.v, 's.fireshape.pos.x': 0.4 } } : n))); await exact(page, 0.6); const side = async () => { const a = await sum(page, 0.3, 0.3, 0.5, 1), b = await sum(page, 0.5, 0.3, 0.7, 1); return a[0] + a[2] - b[0] - b[2]; }, was = await side(); expect(was).toBeLessThan(-5); await page.evaluate(() => { const s = window.S(); s.turn({ kind: 'clip', id: s.project.clips[0].id }, { 'n:fire:s.fire.turn.y': 180 }); }); await expect.poll(side, { timeout: 5_000 }).toBeGreaterThan(5);
});
test('sparks fly out of a shape, alone and with a fire, and smoke hides them', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); const spray = (v = {}) => sh('spray', 'firespark', { shape: 'shape' }, { rate: 1500, speed: 1.5, spread: 40, life: 1, follow: 0, fall: 0, size: 0.012, blink: 0, vary: 0.3, cool: 0.2, ...v }), alone = (smoke: number): Node[] => [spray(), ...FIRE({}, { fuel: 0, heat: 0.4, smoke }).map((n) => (n.id === 'sim' ? { ...n, ins: { ...(smoke ? { e1: 'emit' } : {}), k1: 'spray' } } : n)), OVER];
  await lay(page, alone(0)); await exact(page, 0.8); const [r, , b] = await sum(page, 0.35, 0.3, 0.65, 1); expect(r).toBeGreaterThan(8); expect(r).toBeGreaterThan(b * 1.4); const a = await exact(page, 0.6); await exact(page, 0.1); expect(apart(a, await exact(page, 0.6))).toBeLessThan(0.5);
  await lay(page, alone(0).map((n) => (n.id === 'spray' ? { ...n, v: { ...n.v, 's.firespark.rate': 0 } } : n))); await exact(page, 0.8); expect((await sum(page))[0]).toBeLessThan(0.5);
  await lay(page, [...alone(3), { id: 'z', v: {}, from: ['fire:spark'], out: true }].filter((n) => n !== OVER)); await exact(page, 0.8); const free = (await sum(page, 0.35, 0.3, 0.65, 1))[0]; expect(free).toBeGreaterThan(8);
});
test('a look from the menu dresses the fire that is there', async ({ vid: page }) => {
  await black(page); await lay(page, [sh('dye', 'firedye'), ...FIRE().map((n) => (n.id === 'fire' ? { ...n, ins: { ...n.ins, dye: 'dye' } } : n)), OVER]); await show(page); await menu(page, box(page, 'fire')); await choose(page, 'Add a node', 'Fire and smoke', 'Fire looks', 'Petrol fire look'); await expect.poll(async () => { const l = await nodes(page), f = l.find((n) => n.id === 'fire')!; return l.find((n) => n.id === f.ins.dye)?.name; }).toBe('Petrol fire look'); await shut(page); await undo(page); await expect.poll(async () => (await nodes(page)).find((n) => n.id === 'fire')!.ins.dye).toBe('dye');
});
test('while a wire is dragged, only the sockets it fits stay lit', async ({ vid: page }) => {
  await black(page); await lay(page, [...FIRE(), sh('noise', 'noise'), OVER]); await show(page); await page.getByRole('button', { name: 'Show all nodes' }).first().evaluate((b) => (b as HTMLElement).click()); for (const id of ['emit', 'sim', 'fire']) await unfold(page, id); await page.getByRole('button', { name: 'Show all nodes' }).first().evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(300);
  const lit = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.ng-port.is-fit:not(.is-end)')].map((x) => `${x.closest<HTMLElement>('[data-node]')?.dataset.node ?? 'end'} ${x.className.match(/is-s-./)?.[0] ?? ''}`).sort());
  const pull = async (id: string, sock: string) => { const r = (await box(page, id).locator(`.ng-port[data-sock="${sock}"]`).boundingBox())!; await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + 12, r.y + r.height / 2 + 4, { steps: 3 }); };
  const out = await box(page, 'emit').locator('.ng-port.is-end').first().getAttribute('data-sock'); await pull('emit', out!); const l = await lit(); expect(l.length).toBeGreaterThan(1); expect(new Set(l)).toEqual(new Set(['sim is-s-e'])); await page.mouse.move(2, 2); await page.mouse.up(); await page.keyboard.press('Escape'); await expect(page.locator('.ng-port.is-fit')).toHaveCount(0);
});
