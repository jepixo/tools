import { type Page } from '@playwright/test';
import { ALL, at, choose, expect, menu, seek, still, test, undo } from './kit';

/* Groups in the node editor: nodes are put into one and taken out again without the picture changing, it opens and closes, dials and sockets stand on its outside, it is copied and deleted as a whole. */
type Node = { id: string; [k: string]: any };
const fx = (id: string, from: string, more: object = {}): Node => ({ id, v: {}, from: [from], ...more });
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => JSON.parse(JSON.stringify(window.S().project.clips.at(-1)?.nodes ?? [])));
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
const drawn = (page: Page) => page.locator('.ng-view:visible .ng-node').evaluateAll((l) => l.map((x) => (x as HTMLElement).dataset.node ?? '').sort());
const mean = async (page: Page, t = 0): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 8; c.height = 8; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 8, 8); return [...g.getImageData(4, 4, 1, 1).data].slice(0, 3); }); };
const near = (a: number[], b: number[]) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
const ROW: Node[] = [fx('a', 'in', { v: { 'gain.r': 0.4 } }), fx('b', 'a', { v: { 'gain.b': -0.3 } }), fx('c', 'b', { v: { 'gain.g': 0.2 }, out: true })];
const tap = async (page: Page, id: string, shift = false) => box(page, id).locator('.ng-b').click({ modifiers: shift ? ['Shift'] : [], position: { x: 20, y: 30 } });
const way = (page: Page) => page.locator('.ng-way:visible').first();

test.beforeEach(({ vid: page }) => { page.setDefaultTimeout(15_000); });

test('nodes chosen together become a group, and the picture stays the same, also when it is taken apart', async ({ vid: page }) => {
  await still(page, '#406080'); await lay(page, ROW); await show(page); const was = await mean(page);
  await tap(page, 'a'); await tap(page, 'b', true); await way(page).getByRole('button', { name: 'Group' }).click(); await expect.poll(async () => (await nodes(page)).filter((n) => n.kind === 'group').length).toBe(1);
  const g = (await nodes(page)).find((n) => n.kind === 'group')!; expect((await nodes(page)).filter((n) => n.within === g.id).map((n) => n.id).sort()).toEqual(['a', 'b']); expect(await drawn(page)).toEqual(['c', g.id].sort()); expect(near(await mean(page), was)).toBeLessThan(2);
  await page.keyboard.press('Escape'); await menu(page, box(page, g.id)); await choose(page, 'Take the group apart'); await expect.poll(async () => (await nodes(page)).some((n) => n.kind === 'group' || n.within)).toBe(false); expect(await drawn(page)).toEqual(['a', 'b', 'c']); expect(near(await mean(page), was)).toBeLessThan(2);
  await undo(page); await expect.poll(async () => (await nodes(page)).filter((n) => n.within).length).toBe(2);
});

at(ALL, () => {
  test('a group opens and shows what is in it, and there is a way back', async ({ vid: page }) => {
    await still(page, '#406080'); await lay(page, [...ROW.map((n) => (n.id === 'c' ? n : { ...n, within: 'g' })), { id: 'g', kind: 'group', name: 'Two', v: {}, from: [] }]); await show(page); await expect.poll(() => drawn(page)).toEqual(['c', 'g']);
    await box(page, 'g').getByRole('button', { name: 'Open the group' }).evaluate((b) => (b as HTMLElement).click()); await expect.poll(() => drawn(page)).toEqual(['a', 'b']); await expect(way(page)).toContainText('Two'); await expect(page.locator('.ng-view:visible .ng-gate')).toHaveCount(4);
    await way(page).getByRole('button', { name: 'Back out of the group' }).click(); await expect.poll(() => drawn(page)).toEqual(['c', 'g']); await expect(page.locator('.ng-way:visible')).toHaveCount(0);
  });
});

test('what is added while a group is open goes into it', async ({ vid: page }) => {
  await still(page, '#406080'); await lay(page, [...ROW.map((n) => (n.id === 'c' ? n : { ...n, within: 'g' })), { id: 'g', kind: 'group', v: {}, from: [] }]); await show(page); await page.evaluate(() => window.S().setColour({ into: 'g', node: 'b' })); await expect.poll(() => drawn(page)).toEqual(['a', 'b']);
  await menu(page, box(page, 'b')); await choose(page, 'Duplicate'); await expect.poll(async () => (await nodes(page)).filter((n) => n.within === 'g').length).toBe(3); expect((await drawn(page)).length).toBe(3);
});

test('a socket put on the outside stays there without a wire, and a wire to it goes to the node inside', async ({ vid: page }) => {
  const blend: Node = { id: 'm', kind: 'merge', how: 'over', v: {}, from: ['in'], out: true, within: 'g' }; await still(page, '#406080');
  await lay(page, [blend, { id: 'free', v: { 'gain.r': 0.5 }, from: ['in'] }, { id: 'g', kind: 'group', v: {}, from: [], face: { ins: ['m|from|0', 'm|from|1'], outs: ['m'] } }]); await show(page); const socks = box(page, 'g').locator('.ng-rows .ng-port:not(.is-end):not(.is-num)'); await expect(socks).toHaveCount(2); await expect(socks.nth(1)).not.toHaveClass(/has/);
  const a = (await box(page, 'free').locator('.ng-port.is-end').first().boundingBox())!, b = (await socks.nth(1).boundingBox())!; await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 3, b.y + b.height / 2 + 3, { steps: 8 }); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.up();
  await expect.poll(async () => (await nodes(page)).find((n) => n.id === 'm')!.from).toEqual(['in', 'free']); await undo(page); await expect.poll(async () => (await nodes(page)).find((n) => n.id === 'm')!.from).toEqual(['in']); await expect(socks).toHaveCount(2);
});

test('a dial on the outside works on top of what is set inside, and takes keyframes', async ({ vid: page }) => {
  await still(page, '#404040'); await lay(page, [{ id: 'a', v: { 'gain.y': 1.5 }, from: ['in'], out: true, within: 'g' }, { id: 'g', kind: 'group', v: {}, from: [], face: { knobs: [{ id: 'g.strength', to: [{ node: 'a', dial: 'gain.y', at: [[0, 0.5], [1, 1], [2, 2]] }] }] } }]); await show(page);
  const rest = (await mean(page))[0]; const sel = await page.evaluate(() => ({ kind: 'clip' as const, id: window.S().project.clips[0].id })); await page.evaluate((sel) => window.S().turn(sel, { 'n:g:g.strength': 2 }), sel); const more = (await mean(page))[0]; expect(more).toBeGreaterThan(rest + 10); expect((await nodes(page)).find((n) => n.id === 'a')!.v['gain.y']).toBe(1.5);
  await page.evaluate((sel) => window.S().setKeys(sel, 'n:g:g.strength', [{ t: 0, v: 0, how: 'line' }, { t: 1, v: 2, how: 'line' }]), sel); expect((await mean(page, 0))[0]).toBeLessThan(rest - 5); expect(Math.abs((await mean(page, 1))[0] - more)).toBeLessThan(6);
  await expect(box(page, 'g').getByRole('slider', { name: 'Strength' })).toBeAttached();
});

test('a group is copied with everything in it and deleted as a whole, each in one step', async ({ vid: page }) => {
  await still(page, '#406080'); await lay(page, [...ROW.map((n) => (n.id === 'c' ? n : { ...n, within: 'g' })), { id: 'g', kind: 'group', name: 'Two', v: {}, from: [], face: { ins: ['a|from|0'], outs: ['b'] } }]); await show(page);
  await menu(page, box(page, 'g')); await choose(page, 'Duplicate'); await expect.poll(async () => (await nodes(page)).length).toBe(7); const l = await nodes(page), two = l.filter((n) => n.kind === 'group'); expect(new Set(l.map((n) => n.id)).size).toBe(7); for (const g of two) expect(l.filter((n) => n.within === g.id).length).toBe(2); const other = two.find((n) => n.id !== 'g')!; expect(l.find((n) => n.within === other.id && `${n.id}|from|0` === other.face.ins[0])!.from).toEqual(['b']); expect(l.find((n) => n.id === 'c')!.from).toEqual([other.face.outs[0]]);
  await undo(page); await expect.poll(async () => (await nodes(page)).length).toBe(4); await menu(page, box(page, 'g')); await choose(page, 'Delete'); await expect.poll(async () => (await nodes(page)).map((n) => n.id)).toEqual(['c']); expect((await nodes(page))[0].from).toEqual(['in']); await undo(page); await expect.poll(async () => (await nodes(page)).length).toBe(4);
});

at(['desktop', 'upright'], () => {
  test('a fire opens at a size that can be read, at the node that makes its picture', async ({ vid: page }) => {
    test.setTimeout(120_000); await still(page, '#000000'); await page.evaluate(() => { const s = window.S(); s.engine.seek(0); s.fire(); }); await expect.poll(async () => (await nodes(page)).some((n) => n.kind === 'group')).toBe(true); await show(page); const l = await nodes(page), g = l.find((n) => n.kind === 'group')!, pic = l.find((n) => n.op === 'fire')!, sim = l.find((n) => n.op === 'firesim')!;
    await box(page, g.id).getByRole('button', { name: 'Open the group' }).evaluate((b) => (b as HTMLElement).click()); await expect.poll(async () => (await box(page, pic.id).boundingBox())?.width ?? 0).toBeGreaterThan(80); expect(await page.evaluate(() => window.S().colour.node)).toBe(pic.id);
    const view = (await page.locator('.ng-view:visible').first().boundingBox())!; for (const n of [pic, sim]) { const b = (await box(page, n.id).boundingBox())!; expect(b.x).toBeGreaterThan(view.x - 2); expect(b.x + b.width).toBeLessThan(view.x + view.width + 2); }
  });
});
