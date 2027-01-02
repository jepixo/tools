import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { enter, reach, test } from './kit';

/* The Game Studio in a browser: a new game of a kind, playing it, drawing a level, writing a script. */
const open = async (page: Page) => { await page.addInitScript(reach); await page.addInitScript(() => { (window as { tellGame?: boolean }).tellGame = true; }); await enter(page, 'game-studio' as never); await page.waitForFunction(() => { try { return window.S().project.clips.length > 0; } catch { return false; } }); };
const begin = async (page: Page, kind: string, phone = false) => { await (phone ? page.locator('.ms-keys button', { hasText: 'Settings' }) : page.getByRole('button', { name: 'Game settings' })).first().click(); await page.getByRole('button', { name: 'Begin another game' }).click(); await page.locator('.gd-kinds button').filter({ has: page.getByText(kind, { exact: true }) }).click(); await expect(page.locator('.gd-kinds')).toHaveCount(0); await page.waitForTimeout(600); };
const shown = (page: Page) => page.waitForFunction(() => (window as any).game?.show.ready, undefined, { timeout: 60_000 });
const where = (page: Page, name: string) => page.evaluate((name) => { const k = (window as any).game.games[0], n = k.raw.nodes.find((x: any) => x.name === name && x.op === 'object3d'), p = k.nodes.get(n.id).global_position; return [p.x, p.y, p.z] as number[]; }, name);
const wrong: string[] = []; test.beforeEach(({ page }) => { wrong.length = 0; page.on('pageerror', (e) => wrong.push(e.message)); }); test.afterEach(() => { expect(wrong).toEqual([]); });
const mark = async (page: Page, x: number, y: number) => page.evaluate(([x, y]) => { const c = document.querySelector('.gd-paper canvas')!.getBoundingClientRect(); return [c.left + c.width * x, c.top + c.height * y] as const; }, [x, y] as const);

for (const kind of ['3D', 'Isometric', '2D side-on']) test(`a game of the kind ${kind} begins, plays and stops`, async ({ page }) => {
  test.setTimeout(240_000); await open(page); await begin(page, kind); const play = page.locator('.gd-play'); await play.getByRole('button', { name: 'Play the game' }).click(); await shown(page); await page.waitForTimeout(800); const a = await where(page, 'Player');
  await page.keyboard.down('KeyD'); await expect.poll(async () => { const b = await where(page, 'Player'); return Math.hypot(b[0] - a[0], b[2] - a[2]); }, { timeout: 60_000 }).toBeGreaterThan(1.5); await page.keyboard.up('KeyD'); expect(await page.evaluate(() => (window as any).game.show.log.filter((x: any) => x.bad))).toEqual([]);
  await play.getByRole('button', { name: 'Stop' }).click(); await expect(play.getByRole('button', { name: 'Stop' })).toBeDisabled(); await expect(page.getByRole('region', { name: 'Viewport' }).locator('canvas').first()).toBeVisible();
});
test('a script is written with the help of the editor, and runs', async ({ page }) => {
  test.setTimeout(240_000); await open(page); await begin(page, 'Empty'); await page.evaluate(() => { window.S().show('script3d'); }); const code = page.getByRole('combobox', { name: 'Code' }), list = page.getByRole('listbox', { name: 'What may come next' });
  await code.click(); await page.keyboard.press('ControlOrMeta+a'); await page.keyboard.type('extends Node3D\n\nfunc _rea'); await expect(list.getByRole('option').first()).toContainText('_ready'); await page.keyboard.press('Enter'); await page.keyboard.type('prin'); await expect(list.getByRole('option').first()).toContainText('print'); await page.keyboard.press('Tab'); await page.keyboard.type('"seven ", 3 + 4');
  await expect(code).toHaveValue('extends Node3D\n\nfunc _ready():\n\tprint("seven ", 3 + 4)'); await expect(list).toHaveCount(0); await page.waitForTimeout(600); await page.locator('.gd-play').getByRole('button', { name: 'Play the game' }).click(); await shown(page); await expect.poll(() => page.evaluate(() => JSON.stringify((window as any).game.show.log)), { timeout: 30_000 }).toContain('seven 7');
});
test.describe('on a phone', () => {
  test.use({ size: 'sideways' });
  test('a level is painted over the whole screen, and a finger plays it', async ({ page }) => {
    test.setTimeout(240_000); await open(page); await begin(page, '2D side-on', true); const keys = page.locator('.ms-keys button'), tap = async (l: Locator) => { await l.first().scrollIntoViewIfNeeded(); await l.first().tap(); }, tiles = () => page.evaluate(() => window.S().project.clips[0].nodes!.find((n: any) => n.op === 'tiles3d')!.say!.map.replace(/[^#]/g, '').length);
    await tap(page.locator('.ms-keys button', { hasText: 'Scene' })); await tap(page.getByText('Level', { exact: true })); await tap(page.getByRole('button', { name: 'Close' })); await tap(keys.filter({ hasText: /^2D$/ })); const paper = page.locator('.gd-paper canvas'); await expect(paper).toBeVisible(); expect((await paper.boundingBox())!.width).toBeGreaterThan(500);
    await tap(page.getByRole('option', { name: 'Ground' })); const had = await tiles(), [x, y] = await mark(page, 0.5, 0.2); await page.touchscreen.tap(x, y); await expect.poll(tiles).toBe(had + 1); await tap(page.getByRole('button', { name: 'Close' })); await tap(keys.filter({ hasText: 'Play' })); await shown(page); await page.waitForTimeout(600);
    const a = await where(page, 'Player'), stick = (await page.locator('.gm-stick').boundingBox())!; await page.evaluate(([x, y]) => { const el = document.querySelector('.gm-stick')!, at = (type: string, dx: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x + dx, clientY: y })); el.setPointerCapture = () => undefined; at('pointerdown', 0); at('pointermove', 60); }, [stick.x + stick.width / 2, stick.y + stick.height / 2] as const);
    await expect.poll(async () => (await where(page, 'Player'))[0] - a[0], { timeout: 60_000 }).toBeGreaterThan(1.5);
  });
});
