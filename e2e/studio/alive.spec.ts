import { type Page } from '@playwright/test';
import { design, inside, keep } from './designs';
import { at, choose, enter, expect, test } from './kit';

/* A page stays a page. Once something on it moves it gets a timeline over it, and gives that back when nothing does. */
const box = (id: string, name: string, x: number, fill: string, more = {}) => ({ id, name, type: 'rect', x, y: 100, w: 200, h: 200, rot: 0, opacity: 1, blend: 'normal', stroke: null, strokeW: 1, radius: 0, fill, ...more });
const pack = (b: Buffer, fn: (d: any) => void) => { const n = b.readUInt32BE(15), h = JSON.parse(b.subarray(19, 19 + n).toString('utf8')), body = JSON.parse(h.body); fn(body.designs[0]); h.body = JSON.stringify(body); const t = Buffer.from(JSON.stringify(h)), len = Buffer.alloc(4); len.writeUInt32BE(t.length); return Buffer.concat([b.subarray(0, 15), len, t, b.subarray(19 + n)]); };
const fx = (id: string) => ({ nodes: [{ id: `n${id}`, v: {}, fx: id, from: ['in'], out: true }] });
async function start(page: Page, blue = {}, more = {}) {
  await enter(page, 'image-studio'); const f = await keep(page);
  await design(page, { name: 'two.jpxo', b: pack(f.b, (d) => { const p = d.doc ?? d, q = p.pages.find((x: any) => !x.loose); Object.assign(q, { nodes: [box('blue', 'Blue', 100, '#2040ff', blue), box('red', 'Red', 500, '#ff3020')], ...more }); p.name = 'Two'; }) }); await expect(row(page, 'Blue')).toBeVisible();
}
const row = (page: Page, name: string) => page.locator('.im-row.is-node').filter({ hasText: name }).first(), time = (page: Page) => page.locator('.im-row.is-time');
const doc = async (page: Page) => { const d = inside((await keep(page)).b).design.doc as any; return { d, p: d.pages.find((x: any) => !x.loose) }; };
const effect = async (page: Page, on: string, group: string, name: string) => { await row(page, on).getByRole('button', { name: 'Colour and effects' }).click(); await choose(page, 'Add an effect', group, name); await page.waitForTimeout(300); };
const back = async (page: Page) => { await page.keyboard.press('Control+z'); await page.waitForTimeout(300); };

at(['desktop'], () => {
  test('an effect that stands still leaves a page a page', async ({ page }) => {
    await start(page); await effect(page, 'Blue', 'Paper and print', 'Engrav'); await expect(time(page)).toHaveCount(0); const { d, p } = await doc(page); expect(p.nodes[0].nodes[0].fx).toBe('engrave'); expect(p.time).toBeUndefined(); expect(d.clips ?? []).toHaveLength(0);
  });
  test('one that moves by itself brings a timeline, and takes it along', async ({ page }) => {
    await start(page); await effect(page, 'Blue', 'Old film and faults', 'Glitch\\s*$'); await expect(time(page)).toHaveCount(1); const list = await page.locator('.im-row').evaluateAll((l) => l.map((x) => [x.className.match(/is-(board|time|page|node)/)?.[1], x.getAttribute('aria-level')])), i = list.findIndex((x) => x[0] === 'time'); expect(list[i + 1]).toEqual(['page', String(Number(list[i][1]) + 1)]);
    const one = await doc(page); expect(one.p.time).toMatchObject({ auto: true }); expect(one.d.clips).toHaveLength(1);
    await back(page); await expect(time(page)).toHaveCount(0); await page.keyboard.press('Control+Shift+z'); await expect(time(page)).toHaveCount(1);
    await row(page, 'Blue').click(); await page.keyboard.press('Delete'); await expect(row(page, 'Blue')).toHaveCount(0); await expect(time(page)).toHaveCount(0); const two = await doc(page); expect(two.p.time).toBeUndefined(); expect(two.p.arrive).toBeUndefined(); expect(two.d.clips ?? []).toHaveLength(0);
    await back(page); await expect(time(page)).toHaveCount(1);
  });
  test('it plays: the picture changes from one moment to the next', async ({ page }) => {
    await start(page); await effect(page, 'Blue', 'Old film and faults', 'Glitch\\s*$'); await time(page).click({ button: 'right' }); await choose(page, 'Play'); const seen = new Set<string>(); for (let i = 0; i < 6; i++) { seen.add((await page.locator('canvas').evaluateAll((l) => (l as HTMLCanvasElement[]).sort((a, b) => b.width * b.height - a.width * a.height)[0].toDataURL())).slice(-4000)); await page.waitForTimeout(180); } expect(seen.size).toBeGreaterThan(1);
  });
  test('turned off, it keeps the timeline, as it may be turned on again', async ({ page }) => {
    await start(page); await effect(page, 'Blue', 'Old film and faults', 'Glitch\\s*$'); await row(page, 'Blue').getByRole('button', { name: 'Colour and effects' }).click(); await choose(page, 'Turn them off'); await expect(time(page)).toHaveCount(1);
  });
  test('a timeline that somebody asked for stays', async ({ page }) => {
    await start(page, {}, { time: { len: 3, fps: 24 } }); await expect(time(page)).toHaveCount(1); await effect(page, 'Blue', 'Old film and faults', 'Glitch\\s*$'); await row(page, 'Blue').click(); await page.keyboard.press('Delete'); await expect(row(page, 'Blue')).toHaveCount(0); await expect(time(page)).toHaveCount(1);
  });
  test('an old file with such an effect stays as it was', async ({ page }) => {
    await start(page, fx('glitch')); await expect(time(page)).toHaveCount(0); await row(page, 'Red').click(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); await expect(time(page)).toHaveCount(0); expect((await doc(page)).p.time).toBeUndefined();
  });
  test('the row folds, gets a name, and takes all movement off', async ({ page }) => {
    await start(page); await effect(page, 'Blue', 'Old film and faults', 'Glitch\\s*$'); const pages = page.locator('.im-row.is-page'), n = await pages.count(); await time(page).getByRole('button', { name: 'Close' }).click(); await expect(pages).toHaveCount(n - 1); await time(page).getByRole('button', { name: 'Open' }).click(); await expect(pages).toHaveCount(n);
    await time(page).dblclick(); await time(page).getByLabel('Name').fill('Flicker'); await page.keyboard.press('Enter'); await expect(time(page)).toContainText('Flicker'); expect((await doc(page)).d.clips[0].name).toBe('Flicker');
    await time(page).click({ button: 'right' }); await choose(page, 'Take all movement off'); await expect(time(page)).toHaveCount(0); expect((await doc(page)).p.nodes[0].nodes[0].fx).toBe('glitch');
  });
  test('a double press names the page too, though the first press moves the list', async ({ page }) => {
    await start(page); await row(page, 'Blue').click(); const it = page.locator('.im-row.is-page').first(); await it.dblclick(); await it.getByLabel('Name').fill('Cover'); await page.keyboard.press('Enter'); await expect(it).toContainText('Cover');
  });
});
