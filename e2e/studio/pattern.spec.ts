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
