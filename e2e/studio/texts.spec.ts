import { type Page } from '@playwright/test';
import { ALL, at, expect, finger, still, test } from './kit';

/* Texts in the picture, effects on them, scrubbing, and the two themes. */
const HELLO = { text: 'HELLO', size: 160, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 };
/** How much of the picture is brighter than the ground. */
const lit = (page: Page) => page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; g.drawImage(window.S().engine.picture, 0, 0, 96, 96); const d = g.getImageData(0, 0, 96, 96).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 240) n++; return n; });
const write = async (page: Page) => { await still(page, '#101010'); await page.evaluate((t) => window.S().addText(t), HELLO); await page.evaluate(() => { const s = window.S(); s.onText(s.project.texts[0].id, { start: 0, duration: 3 }); s.engine.seek(1); }); await expect.poll(() => lit(page)).toBeGreaterThan(100); };
at(ALL, () => {
  test('a text is in the picture, only in its time, and an effect works on it alone', async ({ vid: page }) => {
    await write(page); const n = await lit(page); await page.evaluate(() => { const s = window.S(); s.onNodes(s.project.texts[0].id, () => [{ id: 'f1', v: {}, fx: 'invert', from: ['in'], out: true }], 'e', 'nodes'); }); await expect.poll(() => lit(page)).toBeLessThan(n / 3); expect((await page.evaluate(() => window.seen(0.02, 0.02)))[0]).toBeLessThan(60);
    await page.evaluate(() => { const s = window.S(); s.onNodes(s.project.texts[0].id, () => [], 'e2', 'nodes'); s.engine.seek(3.5); }); await expect.poll(() => lit(page)).toBeLessThan(5);
  });
  test('dragging through the time shows the picture all the while', async ({ vid: page, film, size }) => {
    const path = await film('short', { seconds: 12 }), { give } = await import('./kit'); await give(page, path); await page.waitForTimeout(500); await page.evaluate(() => { window.S().select(null); }); const lane = page.locator('.ms-item.is-clip, .ms-lines .ms-item').first(), r = (await lane.boundingBox())!, dark: number[] = [];
    if (size === 'desktop') { for (let i = 0; i < 12; i++) { await page.evaluate((t) => window.S().engine.seek(t), 1 + i * 0.4); await page.waitForTimeout(60); if ((await page.evaluate(() => window.second())) === 0) dark.push(i); } } else { const h = await finger(page); const swipe = h.swipe(r.x + 200, r.y + r.height + 14, -150, 0); for (let i = 0; i < 6; i++) { await page.waitForTimeout(30); if ((await page.evaluate(() => Math.max(...window.seen(0.5, 0.6).slice(0, 3), ...window.seen(0.3, 0.12).slice(0, 3), ...window.seen(0.05, 0.12).slice(0, 3)))) < 8) dark.push(i); } await swipe; }
    expect(dark).toEqual([]);
  });
});
test('light and dark: the letters stand out from what is behind them', async ({ vid: page }) => {
  await still(page); const poor = () => page.evaluate(() => {
    const rgb = (c: string) => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; }, lum = (c: number[]) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('.ms button:not(:disabled), .ms [role=tab]')) { const r = el.getBoundingClientRect(); if (!r.width || !el.textContent!.trim() || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) continue; let up: HTMLElement | null = el, on = [0, 0, 0, 0], plain = true; for (; up; up = up.parentElement) { const s = getComputedStyle(up); if (Number(s.opacity) < 1 || s.backgroundImage !== 'none') plain = false; const c = rgb(s.backgroundColor); if (c[3] > 250) { on = c; break; } if (c[3] > 0) plain = false; } if (!up || !plain) continue; const a = lum(rgb(getComputedStyle(el).color)), b = lum(on), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 3) bad.push(`${el.textContent!.trim().slice(0, 20)} ${k.toFixed(1)}`); } return bad;
  }), theme = () => page.evaluate(() => getComputedStyle(document.querySelector('.ms')!).backgroundColor);
  expect(await poor()).toEqual([]); const was = await theme(); const b = page.locator('button[aria-label^="Light"], button[aria-label^="Dark"], button[data-tip^="Light"], button[data-tip^="Dark"]').first(); await b.click(); await page.waitForTimeout(400); expect(await theme()).not.toBe(was); expect(await poor()).toEqual([]);
});
