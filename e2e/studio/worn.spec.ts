import { type Page } from '@playwright/test';
import { make, pathFrom, uid, type Page as Sheet } from '../../src/studio/model';
import { gown, tunic } from '../../src/tools/video/cloth/drawn';
import { sewnUp } from '../../src/tools/video/cloth/own';
import { drawnOut, ownOf } from '../../src/tools/video/cloth/paper';
import { flatten } from '../../src/tools/video/cloth/pattern';
import { readyMade } from '../../src/tools/video/cloth/ready';
import { jacket, trousers } from '../../src/tools/video/cloth/wear';
import { choose, expect, menu, seek, shut, still, test } from './kit';

/* Sewing patterns of the shared canvas in a video: a Pattern node points at one, and a person wears it. */
type Node = { id: string; [k: string]: any };
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => (window.S().project.clips.at(-1)?.nodes ?? []).map(({ baked: _, ...n }: any) => n));
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const exact = async (page: Page, t: number): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
const apart = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
const cut = async (page: Page) => (await nodes(page)).find((n) => n.op === 'clothcut');

test('a dress is opened as a pattern on the canvas, and is worn as it is drawn there', async ({ vid: page }) => {
  test.setTimeout(400_000); page.setDefaultTimeout(60_000); await still(page, '#000000'); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500);
  await menu(page, page.locator('.ng-node[data-node="z"]').first()); await choose(page, 'Add a node', 'Cloth', 'Mannequin in a drawn dress'); await expect.poll(async () => (await nodes(page)).some((n) => n.op === 'clothbody'), { timeout: 60_000 }).toBe(true); await shut(page);
  const l = await nodes(page); await lay(page, l.map((n) => (n.op === 'clothpiece' ? { ...n, v: { ...n.v, 's.clothpiece.detail': 20 } } : n))); const before = await exact(page, 2);
  await page.getByRole('button', { name: 'Open the pattern' }).first().click(); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '18'); await expect.poll(async () => !!(await cut(page))?.asset).toBe(true); await page.waitForTimeout(1500); await shot(page, 'worn-canvas');
  const same = await exact(page, 2); expect(apart(before, same)).toBeLessThan(1.5); await shot(page, 'worn-same');
  // Everything is taken off the canvas, and then put back.
  await page.locator('.stage').first().click({ position: { x: 90, y: 30 } }); await page.keyboard.press('v'); await page.keyboard.press('Control+a'); await page.keyboard.press('Delete'); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '0'); await page.waitForTimeout(800); const bare = await exact(page, 2); expect(apart(bare, same)).toBeGreaterThan(2); await shot(page, 'worn-bare');
  await page.keyboard.press('Control+z'); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '18'); await page.waitForTimeout(800); expect(apart(await exact(page, 2), same)).toBeLessThan(0.5);
  // The Pattern node shows the pieces. Chosen, they stand around the body, and one is moved: its place is kept in the node.
  const c = (await cut(page))!, put = async () => JSON.parse((await cut(page))!.say.put || '{}'); await page.evaluate((id) => window.S().setColour({ node: id, board: 'nodes' }), c.id); await expect(page.locator('.pt-stand path')).toHaveCount(6); await seek(page, 0); await page.waitForTimeout(800); await shot(page, 'worn-stand');
  const back = page.locator('.pt-stand path[data-piece="Skirt front"]'), b = (await back.boundingBox())!, was = Object.values(await put()).length; expect(was).toBe(6); const first = JSON.stringify(await put());
  await page.mouse.move(b.x + b.width / 2, b.y + b.height * 0.7); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 20, b.y + b.height * 0.7 + 4); await page.mouse.move(b.x + b.width / 2 + 40, b.y + b.height * 0.7 + 10); await page.mouse.up(); await expect(page.locator('.pt-spots')).toContainText('Skirt front'); expect(JSON.stringify(await put())).not.toBe(first); await page.waitForTimeout(600); await shot(page, 'worn-moved');
  await page.locator('.pt-spots').getByRole('button', { name: 'By its seams' }).click(); expect(Object.values(await put()).length).toBe(5); await page.locator('.pt-spots').getByRole('button', { name: 'Back', exact: true }).click(); expect(Object.values(await put()).filter((p: any) => p.on === 'body' && p.turn === 180).length).toBe(3); await page.locator('.pt-spots').getByRole('button', { name: 'By its seams' }).click();
  expect(apart(await exact(page, 2), same)).toBeLessThan(6);
});

test('a pattern that is laid on the canvas is the same cloth as before, and its seams say where its pieces belong', () => {
  for (const o of [tunic(), gown()]) {
    const { nodes, seams, put } = drawnOut(o, (r, subs, name) => ({ ...make.path(r, []), ...pathFrom(subs), name }), uid), page = { ...make.page(1, 1), loose: true, nodes, seams } as Sheet, gap = 0.9 / 80, a = sewnUp(o, gap), b = sewnUp(ownOf(page, JSON.stringify(put))!, gap);
    expect(b.x.length).toBe(a.x.length); expect(b.quads).toEqual(a.quads); expect(b.sewn).toHaveLength(a.sewn!.length); expect(a.x.reduce((m, v, i) => Math.max(m, Math.abs(v - b.x[i])), 0)).toBeLessThan(0.01);
    ownOf({ ...page })!.parts.forEach((p, i) => { const { on, turn, high } = o.parts[i].place; expect(p.place).toMatchObject({ on, turn }); expect(Math.abs(p.place.high - high)).toBeLessThan(0.03); });
  }
});

test('jeans and a jacket are opened as patterns: their pieces and seams, left and right as pairs, lying where they are worn', () => {
  for (const [kind, dials, many, sewn, pairs] of [['trousers', [1, 1, 0], 4, 6, 4], ['trousers', [1.4, 0.5, 1], 4, 6, 4], ['jacket', [1, 1, 0.85, 0, 1, 0], 6, 14, 4], ['jacket', [1.3, 0.9, 0.98, 1, 0.6, 1], 6, 14, 4]] as const) {
    const o = readyMade(kind, [...dials]), l = kind === 'trousers' ? trousers(dials[0], dials[1], dials[2], 40) : jacket(dials[0], dials[1], dials[2], dials[3]!, 40, dials[4], !!dials[5]); expect(o.parts.map((p) => p.title)).toEqual(flatten(l).map((p) => p.name)); expect(o.parts).toHaveLength(many);
    const { nodes, seams, put } = drawnOut(o, (r, subs, name) => ({ ...make.path(r, []), ...pathFrom(subs), name }), uid), page = { ...make.page(1, 1), loose: true, nodes, seams } as Sheet; expect(nodes.filter((n) => n.type === 'path' && n.twin)).toHaveLength(pairs);
    const again = ownOf(page, JSON.stringify(put))!, bad: never[] = []; expect(again.seams).toHaveLength(sewn); const w = sewnUp(again, 0.022, bad); expect(bad).toEqual([]);
    // It stands where the ready-made one does, so nothing jumps when it is opened.
    const ys = (x: number[]) => { const a = x.filter((_, i) => i % 3 === 1); return [Math.min(...a), Math.max(...a)]; }, a = ys(Array.from(l.x)), b = ys(Array.from(w.x)); expect(Math.abs(a[0] - b[0])).toBeLessThan(0.03); expect(Math.abs(a[1] - b[1])).toBeLessThan(0.03);
    expect(w.ends[1].length > 10).toBe(kind === 'trousers');
  }
});
test('the pattern of jeans that somebody wears opens on the canvas, and they look the same', async ({ vid: page }) => {
  test.setTimeout(400_000); page.setDefaultTimeout(60_000); await still(page, '#000000'); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500);
  await menu(page, page.locator('.ng-node[data-node="z"]').first()); await choose(page, 'Add a node', 'Cloth', 'Mannequin in trousers'); await expect.poll(async () => (await nodes(page)).some((n) => n.op === 'clothbody'), { timeout: 60_000 }).toBe(true); await shut(page);
  const piece = async () => (await nodes(page)).find((n) => n.op === 'clothpiece')!; await lay(page, (await nodes(page)).map((n) => (n.op === 'clothpiece' ? { ...n, v: { ...n.v, 's.clothpiece.detail': 20 } } : n))); const before = await exact(page, 2);
  await page.getByRole('button', { name: 'Open the pattern' }).first().click(); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '4'); expect((await piece()).v['s.clothpiece.kind']).toBe(13); await page.waitForTimeout(1500); await shot(page, 'jeans-canvas'); const same = await exact(page, 2); expect(apart(before, same)).toBeLessThan(6); await shot(page, 'jeans-same');
});
