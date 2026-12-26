import { type Page } from '@playwright/test';
import { ALL, at, expect, finger, menu, still, test, undo } from './kit';

/* The two graphs of a layer, the numbers that drive them, and what they do to the picture. */
type Node = { id: string; [k: string]: unknown };
const lay = (page: Page, board: 'comp' | 'nodes' | 'nums', l: Node[]) => page.evaluate(({ board, l }) => { const s = window.S(), k = `${board} ${Math.random()}`; s.onNodes(s.project.clips.at(-1).id, () => l, k, board); }, { board, l });
const of = (page: Page, board: 'comp' | 'nodes' = 'comp') => page.evaluate((b) => window.S().project.clips.at(-1)[b]?.map((n: any) => n.id) ?? [], board);
const colour = (page: Page, x = 0.5, y = 0.5) => page.evaluate(([x, y]) => window.seen(x, y).slice(0, 3), [x, y]);
const show = async (page: Page, mode: 'comp' | 'nodes' | 'whole') => { await page.evaluate((mode) => window.S().show('nodes', { mode }), mode); await page.waitForTimeout(700); };
const blank = async (page: Page) => { const r = (await page.locator('.ng-view').boundingBox())!; await page.locator('.ng-view').dispatchEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width - 24, clientY: r.y + r.height - 24 }); };
const item = (page: Page, name: string) => page.locator('[role^=menuitem]').filter({ hasText: new RegExp(`^\\s*${name}`) }).last();

at(ALL, () => {
  test('an effect changes the picture, off and on again, and undo', async ({ vid: page }) => {
    await still(page); await lay(page, 'comp', [{ id: 'fx1', v: {}, fx: 'invert', from: ['in'], out: true }]); await expect.poll(async () => (await colour(page))[0]).toBeLessThan(60);
    await lay(page, 'comp', [{ id: 'fx1', v: {}, fx: 'invert', from: ['in'], out: true, off: true }]); await expect.poll(async () => (await colour(page))[0]).toBeGreaterThan(200); await undo(page); await expect.poll(async () => (await colour(page))[0]).toBeLessThan(60);
  });
  test('a node opens in the canvas, and its buttons get the press', async ({ vid: page, size }) => {
    await still(page); await lay(page, 'comp', [{ id: 'a1', v: {}, from: ['in'] }, { id: 'b2', v: {}, fx: 'blur', from: ['a1'] }, { id: 'c3', v: {}, from: ['in'] }, { id: 'd4', v: {}, kind: 'merge', how: 'layers', from: ['b2', 'c3'], out: true }]); await show(page, 'comp'); await expect(page.locator('.ng-node')).not.toHaveCount(0);
    const on = async (l: import('@playwright/test').Locator) => l.evaluate((el) => { const r = el.getBoundingClientRect(), v = document.querySelector('.ng-view')!.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return x < v.left || x > v.right || y < v.top || y > v.bottom ? 'away' : el.contains(document.elementFromPoint(x, y)) ? 'on' : 'covered'; });
    expect(await Promise.all((await page.locator('.ng-foot button').all()).map(on))).not.toContain('covered'); const b = page.locator('[data-node=b2] .ng-b'), r = (await b.boundingBox())!, x = r.x + r.width / 2, y = r.y + r.height / 2; if (size === 'desktop' && (await on(b)) !== 'on') await page.getByRole('button', { name: 'Show all nodes' }).click();
    const q = (await b.boundingBox())!; if (size === 'desktop') await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2); else await (await finger(page)).tap(x, y);
    await expect(b).toHaveAttribute('aria-pressed', 'true'); await page.waitForTimeout(500); expect(await Promise.all((await page.locator('[data-node=b2] .ng-foot button').all()).map(on))).not.toContain('covered');
  });
  test('nothing of the graph sticks out of its panel', async ({ vid: page }) => { await still(page); await show(page, 'nodes'); expect(await page.evaluate(() => [document.documentElement.scrollWidth <= innerWidth, document.querySelector('.ng-view')!.getBoundingClientRect().right <= innerWidth + 1])).toEqual([true, true]); });
});

test('merge of two, with one of them under a mask of brightness', async ({ vid: page }) => {
  await still(page); await lay(page, 'comp', [{ id: 'a1', v: {}, fx: 'invert', from: ['in'] }, { id: 'c3', v: {}, from: ['in'] }, { id: 'd4', v: {}, kind: 'merge', how: 'layers', from: ['c3', 'a1'], out: true }]); await page.waitForTimeout(400); const c = await colour(page); expect(Math.max(...c)).toBeGreaterThan(100); expect(await page.evaluate(() => window.S().project.clips[0].comp.length)).toBe(3);
});
test('colour nodes come after effects', async ({ vid: page }) => {
  await still(page, '#808080'); await lay(page, 'nodes', [{ id: 'c1', v: { sat: 0 }, from: ['in'], out: true }]); await lay(page, 'comp', [{ id: 'f1', v: {}, fx: 'invert', from: ['in'], out: true }]); await expect.poll(async () => { const c = await colour(page); return Math.max(...c) - Math.min(...c); }).toBeLessThan(6);
});
test('keys on a node move its picture over time', async ({ vid: page }) => {
  await still(page, '#808080'); await lay(page, 'nodes', [{ id: 'k1', v: {}, from: ['in'], out: true }]); await page.evaluate(() => { const s = window.S(); s.setKeys({ kind: 'clip', id: s.project.clips[0].id }, 'n:k1:gain.y', [{ t: 0, v: 0.5, ease: 'linear' }, { t: 3, v: 1.5, ease: 'linear' }]); }); await page.waitForTimeout(300);
  const at = async (t: number) => { await page.evaluate((t) => window.S().engine.seek(t), t); await page.waitForTimeout(250); return (await colour(page))[0]; }; const a = await at(0.1), b = await at(1.5), c = await at(2.9); expect(b).toBeGreaterThan(a + 4); expect(c).toBeGreaterThan(b + 4);
});
test('a number node drives a dial', async ({ vid: page }) => {
  await still(page, '#808080'); await lay(page, 'nodes', [{ id: 'k1', v: {}, from: ['in'], out: true }]); await lay(page, 'nums', [{ id: 'nT', num: 'time', v: {}, home: 'nodes' }]); await page.evaluate(() => { const s = window.S(); s.feed(s.project.clips[0].id, 'n:k1:gain.y', 'nT'); }); await expect.poll(() => page.evaluate(() => Object.keys(window.S().project.clips[0].drives ?? {}))).toEqual(['n:k1:gain.y']);
});
test('a node is copied from one graph into the other', async ({ vid: page }) => {
  await still(page); await lay(page, 'nodes', [{ id: 'a1', v: { 'gain.y': 1.4 }, from: ['in'] }, { id: 'b2', v: {}, from: ['a1'], out: true }]); await show(page, 'nodes'); await menu(page, page.locator('[data-node=a1]').first(), 'Copy'); const n = (await of(page)).length; await show(page, 'comp'); await blank(page); await item(page, 'Paste the copied node').click(); await expect.poll(async () => (await of(page)).length).toBeGreaterThan(n); expect(await page.evaluate(() => window.S().project.clips[0].comp.some((x: any) => x.v['gain.y'] === 1.4))).toBe(true); await undo(page); await expect.poll(async () => (await of(page)).length).toBe(n);
});
test('the strip of the whole video copies, pastes, and is deleted by its key', async ({ vid: page }) => {
  await still(page); const whole = () => page.evaluate(() => window.S().project.whole?.nodes?.map((n: any) => n.id) ?? []), put = (id: string, sat: number) => page.evaluate(({ id, sat }) => window.S().onNodes('whole', () => [{ id, v: { sat }, from: ['in'], out: true }], id, 'nodes'), { id, sat }); await put('w1', 0.5); const strip = page.locator('.ms-item').filter({ hasText: /^Whole video/ }).last();
  await menu(page, strip, 'Copy its nodes'); await put('q9', 1.5); await menu(page, strip, 'Paste nodes'); await expect.poll(() => page.evaluate(() => window.S().project.whole.nodes.some((n: any) => n.v.sat === 0.5))).toBe(true); await strip.click(); await page.keyboard.press('Delete'); await expect.poll(whole).toEqual([]);
});
