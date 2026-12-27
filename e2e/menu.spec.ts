import type { Page } from '@playwright/test';
import { expect, test } from './kit';

/* The All tools menu and what is pressed on the home page. */
const menu = async (page: Page) => { await page.goto('/'); await page.getByRole('button', { name: 'All tools' }).first().click(); const m = page.getByRole('dialog', { name: 'All tools' }); await expect(m).toBeVisible(); return m; };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

for (const [name, use] of [['desktop', {}], ['phone', PHONE]] as const) test.describe(name, () => {
  test.use(use);
  test('every tool is in the menu once, and the numbers say how many', async ({ page }) => {
    const m = await menu(page), rows = m.locator('.sheet-row'), sections = m.locator('.sheet-list section');
    const names = await rows.allTextContents(); expect(names.length).toBeGreaterThan(200); expect(new Set(names).size).toBe(names.length);
    await expect(m.locator('header .sheet-count')).toHaveText(`${names.length} tools`);
    let sum = await m.locator('.sheet-studios .sheet-row').count(); const seen: string[] = [];
    for (const s of await sections.all()) { const n = await s.locator('.sheet-row').count(); await expect(s.locator('h3 .sheet-count')).toHaveText(String(n)); seen.push((await s.locator('h3').textContent())!.replace(/\s*\d+$/, '')); sum += n; }
    expect(sum).toBe(names.length); expect(seen).toContain('Video'); for (const n of ['Reverb', 'Trim Video', 'Word Viewer', 'Color Grade a Photo', 'Document Studio', 'Merge PDFs']) expect(names, n).toContain(n);
  });
  test('it opens at once, scrolls to its end, and the last tool opens', async ({ page }) => {
    await page.goto('/'); const button = page.getByRole('button', { name: 'All tools' }).first(); await expect(button).toBeVisible();
    const took = await button.evaluate(async (b: HTMLElement) => { const t = performance.now(); b.click(); await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); return performance.now() - t; }); expect(took).toBeLessThan(1500);
    const list = page.locator('.sheet-list'); await expect(list).toBeVisible(); await list.evaluate((l) => l.scrollTo(0, l.scrollHeight)); const last = page.locator('.sheet-row').last(); await expect(last).toBeInViewport(); expect(await list.evaluate((l) => l.scrollWidth <= l.clientWidth + 1)).toBe(true);
    await last.click(); await expect(page.locator('.tool-view')).toBeVisible();
  });
});

test('the number is written in the language of the page', async ({ page }) => {
  for (const [l, word] of [['hi', 'टूल'], ['mr', 'टूल्स'], ['ta', 'கருவிகள்'], ['de', 'Tools'], ['es', 'herramientas'], ['ml', 'ടൂളുകൾ']]) { await page.goto('/'); await page.evaluate((v) => localStorage.setItem('jpxo_locale', v), l); await page.reload(); await page.locator('.toolbox, .landing-links button').locator('visible=true').first().click(); await expect(page.locator('.sheet-tools header .sheet-count'), l).toHaveText(new RegExp(`^\\S+ ${word}$`)); }
});

test.describe('a finger on the names', () => {
  test.use(PHONE);
  const chosen = (page: Page) => page.evaluate(() => getSelection()!.toString());
  /** A finger that stays down for as long as it takes to select a word. */
  const hold = async (page: Page, q: string) => { const b = (await page.locator(q).first().boundingBox())!, c = await page.context().newCDPSession(page), at = [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at }); await page.waitForTimeout(900); const s = await chosen(page); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return s; };
  test('TOOLS is not selected by a tap, two taps or a long press, and a tap still plays', async ({ page }) => {
    await page.goto('/'); const word = page.locator('.t-tools'); await expect(word).toBeVisible(); await page.waitForTimeout(1500);
    const b = (await word.boundingBox())!, x = b.x + b.width * 0.7, y = b.y + b.height * 0.5; await page.touchscreen.tap(x, y); await expect(word.locator('canvas')).toHaveCount(1); expect(await chosen(page)).toBe('');
    await page.touchscreen.tap(x, y); await page.touchscreen.tap(x, y); expect(await chosen(page)).toBe(''); await page.mouse.dblclick(x, y); expect(await chosen(page)).toBe(''); expect(await hold(page, '.t-tools')).toBe('');
    expect(await word.evaluate((e) => getComputedStyle(e).userSelect)).toBe('none');
  });
  test('neither are the names of tools, but what a tool gives can be', async ({ page }) => {
    await page.goto('/'); await page.getByRole('textbox').first().fill('merge pdf'); await expect(page.locator('.ask-name')).toBeVisible(); expect(await page.locator('.ask-name').evaluate((e) => getComputedStyle(e).userSelect)).toBe('none');
    await page.goto('/#/percentage-calculator'); await expect(page.locator('.tool-body')).toBeVisible(); expect(await page.locator('.landing-title').evaluate((e) => getComputedStyle(e).userSelect)).toBe('none'); expect(await page.locator('.tool-body').evaluate((e) => getComputedStyle(e).userSelect)).not.toBe('none');
  });
});
