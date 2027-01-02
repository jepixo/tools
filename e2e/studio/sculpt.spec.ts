import { open } from '../kit';
import { expect, test } from './kit';

/** The Sculpt Studio on its page: the clay is there, a stroke changes it and can be taken back, on a desktop and on a phone. */
for (const size of ['desktop', 'upright'] as const) test.describe(size, () => {
  test.use({ size });
  test('a stroke on the clay, and back', async ({ page }) => {
    test.setTimeout(120_000); const bad: string[] = []; page.on('pageerror', (e) => bad.push(String(e.stack).slice(0, 500))); await open(page, 'sculpt-studio');
    const clay = page.getByLabel('The clay', { exact: true }); await expect(clay).toBeVisible(); const steps = () => page.evaluate(() => (window as any).sculpt?.desk?.past?.length ?? -1); await expect.poll(steps).toBe(0);
    const b = (await clay.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x - 30, y); await page.mouse.down(); await page.mouse.move(x + 30, y + 10, { steps: 12 }); await page.mouse.up(); await expect.poll(steps).toBe(1);
    await page.keyboard.press('Control+z'); await expect.poll(steps).toBe(0); expect(bad).toEqual([]);
  });
});
