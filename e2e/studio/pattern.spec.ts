import { type Page } from '@playwright/test';
import { design, inside, keep } from './designs';
import { enter, expect, test } from './kit';

/* A sewing pattern as a canvas of its own: its pieces are drawn with the tools of any other canvas, and their edges are sewn to each other. */
type XY = [number, number];
const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const doc = async (page: Page) => inside((await keep(page)).b).design.doc, seams = (page: Page) => page.locator('.pt-seams'), tool = (page: Page, name: string) => page.getByRole('toolbar', { name: 'Tools', exact: true }).getByRole('button', { name, exact: true }).first();
const start = async (page: Page, slug = 'image-studio') => { await enter(page, slug); await page.getByRole('button', { name: 'Add a canvas' }).first().click(); await page.getByRole('button', { name: /^Sewing pattern/ }).click(); await expect(page.locator('.im-boards [aria-selected=true]')).toHaveText('Pattern'); await page.waitForTimeout(400); };
/** Places on the stage, from its top left corner. */
const hand = async (page: Page) => { const b = (await page.locator('.stage').boundingBox())!, at = (p: XY): XY => [b.x + p[0], b.y + p[1]]; return { tap: async (p: XY) => { await page.mouse.move(...at(p)); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(60); }, pull: async (p: XY, q: XY) => { await page.mouse.move(...at(p)); await page.mouse.down(); await page.mouse.move(...at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])); await page.mouse.move(...at(q)); await page.mouse.up(); await page.waitForTimeout(60); } }; };

test('two pieces are drawn and sewn, and the seams hold on to their points', async ({ page }) => {
  await start(page); const { tap, pull } = await hand(page), key = (k: string) => page.keyboard.press(k);
  await key('p'); for (const p of [[250, 200], [400, 180], [420, 450], [230, 450], [250, 200]] as XY[]) await tap(p); await key('Escape'); await key('v');
  await tool(page, 'Rectangle').click(); await pull([520, 200], [680, 450]);
  await tool(page, 'Sew').click(); await expect(page.locator('.im-opts')).toContainText('Tap an edge'); await tap([410, 315]); await expect(page.locator('.im-opts')).toContainText('Now the edge it is sewn to'); await tap([520, 300]);
  await expect(seams(page)).toHaveAttribute('data-seams', '1'); await expect(page.locator('.im-opts')).toContainText(/Seam 1.*cm to .*cm/); await shot(page, 'pattern-sewn');
  let d = await doc(page), g = d.pages.find((p: any) => p.seams); expect(d.boards.find((b: any) => b.id === g.board)).toMatchObject({ kind: 'pattern', unit: 'cm', dpi: 25.4 }); expect(g.nodes).toHaveLength(2);
  // The shoulder is pulled over from edge to edge, and one step back takes it away.
  await pull([325, 190], [600, 200]); await expect(seams(page)).toHaveAttribute('data-seams', '2'); await key('Control+z'); await expect(seams(page)).toHaveAttribute('data-seams', '1'); await key('Control+Shift+z'); await expect(seams(page)).toHaveAttribute('data-seams', '2');
  // A dart at the hem is a seam of a piece with itself.
  await tool(page, 'Dart').click(); await pull([600, 450], [600, 360]); await expect(seams(page)).toHaveAttribute('data-seams', '3'); await shot(page, 'pattern-dart');
  // A piece is moved, turned and made larger: its seams go along.
  await key('v'); await tap([330, 330]); await key('Shift+ArrowLeft'); await expect(seams(page)).toHaveAttribute('data-seams', '3'); const was = await doc(page);
  await page.locator('.im-boards [aria-selected=true]').click({ button: 'right' }); await page.getByText('Duplicate canvas').click(); await expect(page.locator('.im-boards [aria-selected=true]')).toHaveText('Pattern copy'); await tool(page, 'Sew').click(); await expect(seams(page)).toHaveAttribute('data-seams', '3'); await key('Control+z');
  // Saved, and read again in another studio.
  const f = await keep(page); await enter(page, 'vector-studio'); await design(page, f); await expect(page.locator('.im-boards button[role=tab]')).toHaveCount(2); d = await doc(page); g = d.pages.find((p: any) => p.seams); expect(g.seams).toEqual(was.pages.find((p: any) => p.seams).seams); expect(g.nodes).toEqual(was.pages.find((p: any) => p.seams).nodes);
});
test('the other canvases know nothing of sewing', async ({ page }) => {
  await enter(page, 'image-studio'); await expect(tool(page, 'Rectangle')).toBeVisible(); await expect(tool(page, 'Sew')).toHaveCount(0); await start(page); await expect(tool(page, 'Sew')).toHaveCount(1); await page.locator('.im-boards button[role=tab]').first().click(); await expect(tool(page, 'Sew')).toHaveCount(0);
});
test('half a piece on the fold, and a pair that mirrors each other', async ({ page }) => {
  await start(page); const { tap, pull } = await hand(page), key = (k: string) => page.keyboard.press(k), bar = page.locator('.im-opts'), chip = (name: string) => bar.getByRole('button', { name, exact: true }), at = async (i: number): Promise<XY> => { const a = (await page.locator(`[data-h="pt:0:${i}:p"]`).boundingBox())!, b = (await page.locator('.stage').boundingBox())!; return [a.x + a.width / 2 - b.x, a.y + a.height / 2 - b.y]; }, layers = async () => (await doc(page)).pages.find((p: any) => p.nodes.length && p.loose);
  for (const x of [330, 560]) { await tool(page, 'Rectangle').click(); await pull([x, 180], [x + 90, 420]); await chip('Points').click(); const [a, b] = [await at(0), await at(3)]; await tap([a[0], (a[1] + b[1]) / 2]); await chip('On the fold').click(); await key('v'); await expect(chip('On the fold')).toBeVisible(); }
  await expect(page.locator('.pt-half')).toHaveCount(2); await tool(page, 'Sew').click(); await tap([420, 300]); await tap([650, 300]); await expect(page.locator('.is-other')).toHaveCount(1); await shot(page, 'pattern-fold'); let g = await layers(); expect(g.seams).toHaveLength(1); expect(g.nodes.every((n: any) => n.cloth.fold.length === 2)).toBe(true);
  // Opened, both halves are there and sewn.
  await key('v'); await tap([380, 330]); await chip('On the fold').click(); await expect(page.locator('.pt-half')).toHaveCount(1); g = await layers(); expect(g.seams).toHaveLength(2); expect(g.nodes[0].subs[0].pts).toHaveLength(6); await key('Control+z'); await expect(page.locator('.pt-half')).toHaveCount(2);
  // A change to one of two is made to both, until they are let go.
  await tool(page, 'Rectangle').click(); await pull([250, 480], [330, 560]); await chip('Mirrored pair').click(); g = await layers(); expect(g.nodes).toHaveLength(4); await chip('Points').click(); const c = await at(2); await pull(c, [c[0] + 40, c[1] + 20]); await key('v'); await shot(page, 'pattern-pair'); g = await layers(); const [a, b] = g.nodes.slice(2), xs = (n: any, m: boolean) => n.subs[0].pts.map((p: any) => [Math.round((m ? n.w - p.x : p.x) * 10), Math.round(p.y * 10)]); expect(xs(b, true)).toEqual(xs(a, false));
  await chip('Mirrored pair').click(); await expect(chip('Mirrored pair')).not.toHaveAttribute('aria-pressed', 'true');
});
test('an edge with elastic in it', async ({ page }) => {
  await start(page); const { tap, pull } = await hand(page), bar = page.locator('.im-opts'), chip = (name: string) => bar.getByRole('button', { name, exact: true }), piece = async () => (await doc(page)).pages.find((p: any) => p.nodes.length && p.loose).nodes[0], at = async (i: number): Promise<XY> => { const a = (await page.locator(`[data-h="pt:0:${i}:p"]`).boundingBox())!, b = (await page.locator('.stage').boundingBox())!; return [a.x + a.width / 2 - b.x, a.y + a.height / 2 - b.y]; };
  await tool(page, 'Rectangle').click(); await pull([330, 200], [530, 420]); await chip('Points').click(); const [a, b] = [await at(0), await at(1)]; await tap([(a[0] + b[0]) / 2, a[1]]); await chip('Elastic').click(); await expect(page.locator('.pt-elastic')).toHaveCount(1); const f = bar.getByRole('textbox', { name: 'How short the band pulls the edge' }); await f.fill('60'); await f.press('Enter'); await shot(page, 'pattern-elastic'); let n = await piece(); expect(n.cloth.elastic).toEqual([{ from: n.subs[0].pts[0].id, to: n.subs[0].pts[1].id, share: 0.6 }]);
  await chip('Elastic').click(); await expect(page.locator('.pt-elastic')).toHaveCount(0); n = await piece(); expect(n.cloth.elastic).toBeUndefined();
});
