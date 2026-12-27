import { enter, expect, test } from './kit';

/* On a phone on its side the tools stand in the rail on the left, and the canvas has the room they took. */
const SIDE = { width: 812, height: 375 }, UP = { width: 375, height: 812 };
for (const studio of ['image-studio', 'pdf-studio', 'document-studio', 'sheet-studio', 'slides-studio', 'vector-studio']) test(`the tools of ${studio} stand in the rail of a phone on its side`, async ({ page }) => {
  await page.setViewportSize(SIDE); await enter(page, studio);
  const rail = page.locator('.im-top'), bar = page.getByRole('toolbar', { name: 'Tools', exact: true }), tools = bar.locator('.im-tools');
  await expect(rail.getByRole('toolbar', { name: 'Tools', exact: true })).toBeVisible(); await expect(page.locator('.im-canvas .im-strip')).toHaveCount(0);
  const r = (await rail.boundingBox())!, room = (await page.locator('.im-room').boundingBox())!; expect(room.x).toBeLessThanOrEqual(r.x + r.width + 1);
  // Everything in the rail lies in it, and nothing lies on anything else.
  const seen = await rail.evaluate((el) => [...el.querySelectorAll<HTMLElement>(':scope > *:not(.im-topmid), .im-strip > *')].map((x) => x.getBoundingClientRect()).filter((b) => b.width && b.height).map((b) => [b.top, b.bottom]).sort((a, b) => a[0] - b[0]));
  seen.forEach(([top, bottom], i) => { expect(top).toBeGreaterThanOrEqual(i ? seen[i - 1][1] - 1 : -1); expect(bottom).toBeLessThanOrEqual(SIDE.height + 1); });
  expect((await tools.boundingBox())!.height).toBeGreaterThan(80); expect(await rail.evaluate((el) => [...el.querySelectorAll('button')].filter((b) => b.offsetWidth && b.getBoundingClientRect().right > el.getBoundingClientRect().right + 1).length)).toBe(0);
  // Every tool can be reached, and the one in use is in sight.
  const last = tools.locator('.im-tool > button:first-child').last(); await last.click(); await expect(last).toHaveAttribute('aria-pressed', 'true'); await expect(last).toBeInViewport({ ratio: 0.9 });
  // Undo and redo have moved to the corner of the canvas.
  await expect(page.locator('.im-full').getByRole('button')).toHaveCount(3);
  await page.getByRole('button', { name: 'Only the canvas' }).click(); await expect(rail).toBeHidden(); await expect(page.locator('.im-strip')).toBeHidden();
  await page.getByRole('button', { name: 'Show the panels again' }).click(); await expect(rail.locator('.im-strip')).toBeVisible();
  await page.setViewportSize(UP); await expect(page.locator('.im-canvas .im-strip.is-bottom')).toBeVisible(); await expect(bar).toHaveCount(1); await expect(page.locator('.im-strip').getByRole('button', { name: 'Undo' })).toHaveCount(1);
});
