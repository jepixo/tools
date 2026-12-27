import fs from 'node:fs';
import { expect, open, test } from './kit';
test('pictures', async ({ page }) => {
  fs.mkdirSync('shots', { recursive: true }); const box = page.locator('.colr-in input.input');
  await page.setViewportSize({ width: 1440, height: 1010 }); await open(page, 'color-converter'); await box.fill('#1f3dff'); await expect(page.locator('.colr-card')).toHaveCount(12); await page.waitForTimeout(1500); await page.screenshot({ path: 'shots/desk.png' });
  await box.fill('oklch(70% 0.4 150 / 0.6)'); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/desk-clipped.png' }); await box.fill('nope'); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/desk-bad.png' });
  await page.setViewportSize({ width: 412, height: 915 }); await box.fill('#1f3dff'); await page.waitForTimeout(800); await page.screenshot({ path: 'shots/phone.png' }); await page.locator('[data-format=xyz]').scrollIntoViewIfNeeded(); await page.waitForTimeout(500); await page.screenshot({ path: 'shots/phone-end.png' });
});
