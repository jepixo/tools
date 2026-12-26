import fs from 'node:fs';
import { expect, open, test } from './kit';

/** Every tool in the registry opens, has a title and throws nothing, on a computer and on a phone. */
const slugs = [...fs.readFileSync('src/registry/tools.tsx', 'utf8').matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
test('the registry is read', () => { expect(new Set(slugs).size).toBe(slugs.length); expect(slugs.length).toBeGreaterThan(100); });
for (const slug of slugs) test(`opens ${slug}`, async ({ page }) => {
  await open(page, slug); await expect(page).toHaveTitle(/\S/); await expect(page.locator('body')).not.toContainText(/\b(undefined|NaN|\[object Object\])\b/);
  await page.setViewportSize({ width: 375, height: 740 }); await page.waitForTimeout(150);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'wider than a phone').toBeLessThanOrEqual(1);
});
