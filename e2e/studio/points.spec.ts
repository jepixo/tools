import { type Page } from '@playwright/test';
import { inside, keep } from './designs';
import { enter, expect, test } from './kit';

/* Several points at once, exact lengths, and edges that are bent and made straight, on every path. */
type XY = [number, number];
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const tool = (page: Page, name: string) => page.getByRole('toolbar', { name: 'Tools', exact: true }).getByRole('button', { name, exact: true }).first(), bar = (page: Page) => page.locator('.im-opts');
const path = async (page: Page) => { const d = inside((await keep(page)).b).design.doc; await page.waitForTimeout(300); const n = d.pages.flatMap((p: any) => p.nodes).find((q: any) => q.type === 'path'); return { n, pts: n.subs[0].pts.map((p: any) => ({ ...p, x: n.x + p.x, y: n.y + p.y })) as { x: number; y: number; ix?: number; ox?: number }[] }; };
const hand = async (page: Page) => { const b = (await page.locator('.stage').boundingBox())!, at = (p: XY): XY => [b.x + p[0], b.y + p[1]], pull = async (p: XY, q: XY) => { await page.mouse.move(...at(p)); await page.mouse.down(); await page.mouse.move(...at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])); await page.mouse.move(...at(q)); await page.mouse.up(); await page.waitForTimeout(80); }; return { pull, tap: async (p: XY, keys: string[] = []) => { for (const k of keys) await page.keyboard.down(k); await page.mouse.move(...at(p)); await page.mouse.down(); await page.mouse.up(); for (const k of keys) await page.keyboard.up(k); await page.waitForTimeout(80); } }; };
/** Where a point of the open path stands on the stage. */
const knob = async (page: Page, i: number, s = 0): Promise<XY> => { const a = (await page.locator(`[data-h="pt:${s}:${i}:p"]`).boundingBox())!, b = (await page.locator('.stage').boundingBox())!; return [a.x + a.width / 2 - b.x, a.y + a.height / 2 - b.y]; };
const between = (a: XY, b: XY, t = 0.5): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const typed = async (page: Page, name: string, v: string) => { const f = bar(page).getByRole('textbox', { name }); await f.fill(v); await f.press('Enter'); await page.waitForTimeout(120); };

test('lengths are typed, and edges bent, straightened and split', async ({ page }) => {
  await enter(page, 'vector-studio'); const { tap, pull } = await hand(page); await tool(page, 'Rectangle').click(); await pull([330, 220], [630, 420]); await bar(page).getByRole('button', { name: 'Points', exact: true }).click(); await expect(page.locator('[data-h^="pt:"]')).toHaveCount(4);
  // An edge is as long as it is told to be, and the end that stays is where it was.
  const a = await knob(page, 0), b = await knob(page, 1); await tap(between(a, b)); await expect(bar(page).getByRole('textbox', { name: 'How long the edge is' })).toBeVisible(); let was = await path(page); await typed(page, 'How long the edge is', '250'); let now = await path(page);
  expect(now.pts[1].x - now.pts[0].x).toBeCloseTo(250, 1); expect(now.pts[0]).toEqual({ ...was.pts[0], x: expect.closeTo(was.pts[0].x, 3), y: expect.closeTo(was.pts[0].y, 3) }); expect(now.pts[2].x).toBeCloseTo(was.pts[2].x, 2); await shot(page, 'points-long');
  // Its knob bends it, and it can be made straight again.
  const k = (await page.locator('[data-h=bow]').boundingBox())!, st = (await page.locator('.stage').boundingBox())!, m: XY = [k.x + k.width / 2 - st.x, k.y + k.height / 2 - st.y]; await pull(m, [m[0], m[1] - 40]); now = await path(page); expect(now.pts[0].ox).toBeDefined(); expect(now.pts[1].ix).toBeDefined(); await shot(page, 'points-bent');
  await typed(page, 'How long the edge is', '300'); await expect(bar(page).getByRole('textbox', { name: 'How long the edge is' })).toHaveValue(/^300 /); await bar(page).getByRole('button', { name: 'Straighten' }).click(); now = await path(page); expect(now.pts[0].ox).toBeUndefined(); await expect(bar(page).getByRole('button', { name: 'Bend' })).toBeVisible();
  // New points at even distances.
  await bar(page).getByRole('button', { name: 'Split' }).click(); await page.getByText('In 4 parts').click(); now = await path(page); expect(now.pts).toHaveLength(7); const w = [0, 1, 2, 3].map((i) => now.pts[i + 1].x - now.pts[i].x); for (const x of w) expect(x).toBeCloseTo(w[0], 1); await expect(bar(page)).toContainText('3 points');
  // They are moved together, by hand and by key, and taken away together.
  await page.keyboard.press('Shift+ArrowUp'); let next = await path(page); expect(next.pts.slice(1, 4).map((p) => p.y)).toEqual(now.pts.slice(1, 4).map((p) => expect.closeTo(p.y - 10, 2))); expect(next.pts[0].y).toBeCloseTo(now.pts[0].y, 2);
  const h = await knob(page, 2); await pull(h, [h[0], h[1] - 30]); now = await path(page); expect(new Set(now.pts.slice(1, 4).map((p) => Math.round(p.y * 10))).size).toBe(1); expect(now.pts[2].y).toBeLessThan(next.pts[2].y - 10); await shot(page, 'points-three'); await page.keyboard.press('Delete'); next = await path(page); expect(next.pts).toHaveLength(4);
});
test('points are picked with a frame and with shift, and brought to a distance', async ({ page }) => {
  await enter(page, 'image-studio'); const { tap, pull } = await hand(page); await tool(page, 'Rectangle').click(); await pull([330, 220], [530, 420]); await bar(page).getByRole('button', { name: 'Points', exact: true }).click(); const [a, , c, d] = [await knob(page, 0), await knob(page, 1), await knob(page, 2), await knob(page, 3)];
  await pull([a[0] - 40, a[1] - 40], [a[0] + 40, d[1] + 40]); await expect(bar(page)).toContainText('2 points'); await typed(page, 'How far the two points are apart', '100'); let now = await path(page); const far = (p: any, q: any) => Math.hypot(p.x - q.x, p.y - q.y); expect(far(now.pts[0], now.pts[3])).toBeCloseTo(100, 1);
  // One more with shift, one less with shift. A plain press picks one again, and that one is moved alone, as before.
  await tap(c, ['Shift']); await expect(bar(page)).toContainText('3 points'); await tap(c, ['Shift']); await expect(bar(page)).toContainText('2 points'); await tap(c); await expect(bar(page)).not.toContainText('points'); const was = await path(page); await pull(c, [c[0] + 30, c[1] + 30]); now = await path(page); expect(now.pts[2].x).toBeGreaterThan(was.pts[2].x + 5); for (const i of [0, 1, 3]) expect(far(now.pts[i], was.pts[i])).toBeLessThan(0.01);
  // A press on nothing leaves the points, as before.
  await tap([a[0] - 60, a[1] - 60]); await expect(page.locator('[data-h^="pt:"]')).toHaveCount(0);
});
test('a sewn edge gets a new length and stays sewn', async ({ page }) => {
  await enter(page, 'image-studio'); await page.getByRole('button', { name: 'Add a canvas' }).first().click(); await page.getByRole('button', { name: /^Sewing pattern/ }).click(); await expect(page.locator('.im-boards [aria-selected=true]')).toHaveText('Pattern'); await page.waitForTimeout(400); const { tap, pull } = await hand(page);
  await tool(page, 'Rectangle').click(); await pull([250, 200], [400, 450]); await tool(page, 'Rectangle').click(); await pull([520, 200], [680, 450]); await tool(page, 'Sew').click(); await tap([400, 315]); await tap([520, 315]); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '1');
  await page.keyboard.press('v'); await tap([320, 330]); await bar(page).getByRole('button', { name: 'Points', exact: true }).click(); await expect(page.locator('.pn-long')).toHaveCount(4); await tap(between(await knob(page, 1), await knob(page, 2))); await typed(page, 'How long the edge is', '41'); await expect(page.locator('.pn-long.is-on')).toHaveText('41 cm'); await expect(page.locator('.pt-seams')).toHaveAttribute('data-seams', '1'); await shot(page, 'points-pattern');
});
