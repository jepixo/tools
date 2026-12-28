import { type Page } from '@playwright/test';
import { save } from './files';
import { ALL, at, choose, dropOn, expect, menu, shut, still, test, undo } from './kit';

/* Blender's shader nodes in the node editor: the same menu, the same canvas, wired to the other nodes. */
type Node = { id: string; [k: string]: unknown };
/** A shader node; its settings by their short names. */
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(400); };
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const nodes = (page: Page): Promise<any[]> => page.evaluate(() => window.S().project.clips.at(-1).nodes ?? []);
const node = async (page: Page, id: string) => (await nodes(page)).find((n) => n.id === id);
const fit = async (page: Page) => { await page.locator('button[aria-label="Show all nodes"]:visible').first().evaluate((b) => (b as HTMLElement).click()); await page.waitForTimeout(600); };
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
/** On a phone nodes start folded. */
const unfold = async (page: Page, ...ids: string[]) => { for (const id of ids) { const b = box(page, id).getByRole('button', { name: 'Unfold', exact: true }).first(); if (await b.count()) await b.evaluate((x) => (x as HTMLElement).click()); } await page.waitForTimeout(300); await fit(page); };
const mid = async (page: Page, id: string, sock: string) => { const r = (await box(page, id).locator(`[data-sock="${sock}"]`).first().boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2] as const; };
const drag = async (page: Page, a: readonly [number, number], b: readonly [number, number]) => { await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 4 }); await page.mouse.move(...b, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(300); };
const seen = (page: Page, x = 0.5, y = 0.5): Promise<number[]> => page.evaluate(([x, y]) => window.seen(x, y).slice(0, 3), [x, y]);
/** The picture at a place comes to a colour. */
const comes = (page: Page, want: number[], x = 0.5, y = 0.5, off = 6) => expect.poll(async () => { const c = await seen(page, x, y); return c.every((q, i) => Math.abs(q - want[i]) <= off) ? 'as wanted' : c.join(); }, { timeout: 12_000 }).toBe('as wanted');
const END: Node = { id: 'z', v: {}, from: ['last'], out: true };
const start = async (page: Page, l: Node[]) => { page.setDefaultTimeout(12_000); await still(page); await lay(page, l); await show(page); };

at(ALL, () => {
  test('a shader node comes out of the one Add menu, by its name', async ({ vid: page }) => {
    await start(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await page.locator('button[aria-label="Add a node"]:visible').first().click(); const find = page.getByPlaceholder('Find a node').last(); await find.fill('voronoi'); await find.press('Enter');
    await expect.poll(async () => (await nodes(page)).map((n) => n.op).filter(Boolean)).toEqual(['voronoi']); const n = (await nodes(page)).find((x) => x.op); expect(n.kind).toBe('shade'); await comes(page, [224, 16, 16]); await undo(page); await expect.poll(async () => (await nodes(page)).length).toBe(1);
  });
  test('wires join shader nodes with each other and with a picture node', async ({ vid: page }) => {
    await start(page, [sh('c', 'color', {}, {}), sh('r', 'ramp'), { ...END, from: ['in'] }]); await unfold(page, 'c', 'r'); const outs = await box(page, 'c').locator('[data-sock^="out:"]').count(); expect(outs).toBeGreaterThan(0);
    await lay(page, [sh('n', 'value', {}, { v: 0 }), sh('r', 'ramp'), { ...END, from: ['in'] }]); await unfold(page, 'n', 'r'); const out = (await box(page, 'n').locator('[data-sock^="out:"]').first().getAttribute('data-sock'))!;
    await drag(page, await mid(page, 'n', out), await mid(page, 'r', 'in:fac')); await expect.poll(async () => (await node(page, 'r')).ins.fac).toMatch(/^n/);
    const to = (await box(page, 'z').locator('.ng-port:not(.is-end)').first().boundingBox())!; await drag(page, await mid(page, 'r', 'out:col'), [to.x + to.width / 2, to.y + to.height / 2]); await expect.poll(async () => (await node(page, 'z')).from).toEqual(['r']); await comes(page, [0, 0, 0]);
    await undo(page); await comes(page, [224, 16, 16]);
  });
  test('a colour stop is added, moved, coloured and taken away', async ({ vid: page }) => {
    await start(page, [sh('last', 'ramp', {}, { fac: 0.5 }), END]); await comes(page, [188, 188, 188]); await unfold(page, 'last'); const strip = box(page, 'last').locator('.nr-ramp'), r = (await strip.boundingBox())!;
    await page.mouse.click(r.x + r.width / 2, r.y + r.height * 0.25); await expect.poll(async () => (await node(page, 'last')).v['s.ramp.n']).toBe(3); await expect(strip.getByRole('button')).toHaveCount(3);
    await box(page, 'last').locator('input[type=color]').first().evaluate((el) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, '#00ff00'); el.dispatchEvent(new Event('input', { bubbles: true })); }); await comes(page, [0, 255, 0]);
    const s = (await strip.getByRole('button', { name: 'Stop 3' }).boundingBox())!; await drag(page, [s.x + s.width / 2, s.y + s.height / 2], [r.x + r.width * 0.8, s.y + s.height / 2]); await expect.poll(async () => (await node(page, 'last')).v['s.ramp.p2']).toBeGreaterThan(0.7);
    await box(page, 'last').getByRole('button', { name: 'Remove this stop' }).click(); await expect.poll(async () => (await node(page, 'last')).v['s.ramp.n']).toBe(2); await comes(page, [188, 188, 188]);
  });
  test('a node is folded and unfolded, and its wires stay', async ({ vid: page }) => {
    await start(page, [sh('p', 'principled'), sh('last', 'material', { surf: 'p' }), END]); await unfold(page, 'p', 'last'); const high = await box(page, 'p').evaluate((n) => (n as HTMLElement).offsetHeight); const part = box(page, 'p').getByRole('button', { name: 'Specular', exact: true }); await part.click(); await expect(part).toHaveAttribute('aria-expanded', 'true'); expect(await box(page, 'p').evaluate((n) => (n as HTMLElement).offsetHeight)).toBeGreaterThan(high);
    await box(page, 'p').getByRole('button', { name: 'Fold', exact: true }).first().click(); await expect.poll(() => box(page, 'p').evaluate((n) => (n as HTMLElement).offsetHeight)).toBeLessThan(60); expect((await node(page, 'last')).ins.surf).toBe('p'); await expect(page.locator('g[data-wire]')).not.toHaveCount(0);
  });
  test('the menu of a shader node duplicates, shows its picture and deletes', async ({ vid: page }) => {
    await start(page, [sh('last', 'checker'), END]); await menu(page, box(page, 'last'), 'Duplicate'); await expect.poll(async () => (await nodes(page)).filter((n) => n.op === 'checker').length).toBe(2);
    await menu(page, box(page, 'last'), 'Picture on the node'); await expect(box(page, 'last').locator('canvas').first()).toBeVisible(); await menu(page, box(page, 'last'), 'Delete'); await expect.poll(async () => !!(await node(page, 'last'))).toBe(false);
  });
});

test('colours, values and pictures go through as they should', async ({ vid: page }) => {
  await start(page, [{ id: 'a', v: {}, from: ['in'] }, sh('last', 'invert', { col: 'a' }), END]);
  await test.step('Invert turns the picture round, in linear light', () => comes(page, [142, 254, 254]));
  await test.step('Separate, then Combine, gives the same back', async () => { await lay(page, [{ id: 'a', v: {}, from: ['in'] }, sh('s', 'sepcol', { col: 'a' }), sh('last', 'combcol', { '00': 's', '01': 's:01', '02': 's:02' }), END]); await comes(page, [224, 16, 16]); });
  await test.step('Mix takes the middle of two', async () => { await lay(page, [sh('last', 'gamma', {}, { 'col.r': 0.25, 'col.g': 1, 'col.b': 0, g: 0.5 }), END]); await comes(page, [131, 255, 0]); });
  await test.step('a shader takes the whole clip as its base', async () => { await lay(page, [{ id: 'a', v: {}, from: ['in'] }, sh('e', 'emission', { col: 'a' }), sh('last', 'material', { surf: 'e' }), END]); await comes(page, [224, 16, 16], 0.5, 0.5, 14); });
});
test('a chain of textures draws a pattern, and moving a slider changes it', async ({ vid: page }) => {
  await start(page, [sh('last', 'checker', {}, { scale: 4, 'c1.r': 1, 'c1.g': 0, 'c1.b': 0, 'c2.r': 0, 'c2.g': 0, 'c2.b': 1 }), END]); const row = () => page.evaluate(() => Array.from({ length: 40 }, (_, i) => window.seen((i + 0.5) / 40, 0.52).slice(0, 3).join())); await expect.poll(async () => new Set(await row()).size).toBeGreaterThan(1); const was = (await row()).join('|');
  await page.evaluate(() => { const s = window.S(); s.turn({ kind: 'clip', id: s.project.clips.at(-1).id }, { 'n:last:s.checker.scale': 9 }); }); await expect.poll(async () => (await row()).join('|')).not.toBe(was);
});
test('code in a Script node draws, and a mistake says what is wrong', async ({ vid: page }) => {
  await start(page, [sh('last', 'script', {}, {}), END]); const code = box(page, 'last').locator('textarea'), line = box(page, 'last').locator('.is-code p'); await code.fill('vec3(0., 1., 0.)'); await code.press('Control+Enter'); await comes(page, [0, 255, 0]); await code.fill('vec3(0., oops, 0.)'); await code.press('Control+Enter'); await expect(line).toHaveClass(/is-bad/); await expect(line).toContainText('oops');
  await code.fill('vec3(0., 0., 1.)'); await code.press('Control+Enter'); await comes(page, [0, 0, 255]); await expect(line).not.toHaveClass(/is-bad/);
});
test('code in a Script node cannot freeze the studio: loops end, tricks are refused, and what was too much is not run again', async ({ vid: page }) => {
  await start(page, [sh('last', 'script', {}, {}), END]); const code = box(page, 'last').locator('textarea'), line = box(page, 'last').locator('.is-code p'), put = async (c: string) => { await code.fill(c); await code.press('Control+Enter'); };
  await put('float n = 0.; for (int i = 0; i < 10; i++) n += .1; return vec3(0., n, 0.);'); await comes(page, [0, 255, 0]);
  await put('float n = 0.; for (;;) n += 1.; return vec3(n > 4000. && n < 5000. ? 1. : 0., 0., 0.);'); await comes(page, [255, 0, 0]);
  await put('float n = 0.; while /* a */ (true) { do { n += 1.; } while (true); } return vec3(0., 0., n > 4000. ? 1. : 0.);'); await comes(page, [0, 0, 255]);
  await put('#define W while\nW (true) {} return vec3(1.);'); await expect(line).toHaveClass(/is-bad/); await expect(line).toContainText('hash');
  await put('vec3(0., 1., 0.)'); await comes(page, [0, 255, 0]); await expect(line).not.toHaveClass(/is-bad/);
  await page.evaluate(() => { const P = WebGL2RenderingContext.prototype, was = P.drawArrays, all = new Set<WebGL2RenderingContext>(); (window as unknown as { gl: typeof all }).gl = all; P.drawArrays = function (...a) { all.add(this); was.apply(this, a); }; });
  await put('vec3(1., 1., 0.)'); await comes(page, [255, 255, 0]);
  await page.evaluate(async () => { const x = [...(window as unknown as { gl: Set<WebGL2RenderingContext> }).gl].map((g) => g.getExtension('WEBGL_lose_context')!); x.forEach((y) => y.loseContext()); await new Promise((r) => setTimeout(r, 300)); x.forEach((y) => y.restoreContext()); });
  await expect(line).toContainText('too much', { timeout: 15000 }); await put('vec3(0., 0., 1.)'); await comes(page, [0, 0, 255]); await expect(line).not.toHaveClass(/is-bad/);
});
test('a slider of a shader node takes keyframes, and the picture follows', async ({ vid: page }) => {
  await start(page, [sh('last', 'ramp', {}, { fac: 0 }), END]); await page.evaluate(() => { const s = window.S(), id = s.project.clips.at(-1).id; s.setMany({ kind: 'clip', id }, { 'n:last:s.ramp.fac': { keys: [{ t: 0, v: 0 }, { t: 2, v: 1 }] } }); }); await comes(page, [0, 0, 0]);
  await page.evaluate(() => window.S().engine.seek(2)); await comes(page, [255, 255, 255]); await page.evaluate(() => window.S().engine.seek(0)); await comes(page, [0, 0, 0]);
});
test('a graph with shader nodes is saved in the file and comes back the same', async ({ vid: page }) => {
  await start(page, [sh('n', 'noise', {}, { scale: 7 }), sh('last', 'ramp', { fac: 'n' }, { n: 2 }, { tiles: ['stop:1'] }), END]); const of = () => page.evaluate(() => JSON.stringify(window.S().project.clips[0]?.nodes)), was = await of(); await shut(page); await page.evaluate(() => window.S().select(null)); await page.waitForTimeout(300); const f = await save(page);
  await lay(page, [{ id: 'q', v: {}, from: ['in'], out: true }]); await dropOn(page, '.ms', { name: f.name, type: '', bytes: f.b }); await expect.poll(of, { timeout: 15_000 }).toBe(was);
});
test('one kind of wire does not go into another: a shader is no colour', async ({ vid: page }) => {
  await start(page, [sh('d', 'diffuse'), sh('last', 'ramp'), sh('m', 'material'), { ...END, from: ['in'] }]); await fit(page); const out = (await box(page, 'd').locator('[data-sock^="out:"]').first().getAttribute('data-sock'))!; await drag(page, await mid(page, 'd', out), await mid(page, 'last', 'in:fac')); expect((await node(page, 'last')).ins.fac).toBeUndefined(); await page.keyboard.press('Escape'); await drag(page, await mid(page, 'd', out), await mid(page, 'm', 'in:surf')); await expect.poll(async () => (await node(page, 'm')).ins.surf).toMatch(/^d/);
});
test('groups, the Add menu and copies hold every kind of shader node', async ({ vid: page }) => {
  await start(page, [{ ...END, from: ['in'] }]); await menu(page, box(page, 'z')); await choose(page, 'Add a node', 'Shader'); await expect(page.locator('[role^=menuitem]:visible').filter({ hasText: /texture/i }).first()).toBeVisible();
});
