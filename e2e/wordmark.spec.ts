import { expect, test } from '@playwright/test';

/** How many pixels of the canvas over TOOLs have something on them. */
const drawn = () => { const c = document.querySelector<HTMLCanvasElement>('.t-scene')!; return c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.filter((v, i) => i % 4 === 3 && v > 0).length; };

test('the letters come alive on the landing page and are plain once a tool is open', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(drawn), { timeout: 20_000 }).toBeGreaterThan(2000);
  await page.locator('.t-scene').click({ position: { x: 10, y: 5 } });
  await expect.poll(() => page.evaluate(drawn)).toBeGreaterThan(2000);
  await page.getByRole('textbox').first().fill('merge pdf'); await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(drawn)).toBe(0);
});

test('nothing moves in the letters for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/'); await expect(page.locator('.t-tools')).toBeVisible();
  await page.waitForTimeout(6000); expect(await page.evaluate(drawn)).toBe(0);
});
