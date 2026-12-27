import { at, expect, give, test } from './kit';

/* The tracker: boxes over parts of the picture that do not count for the camera. That the camera is found is in solver.spec. */
at(['desktop', 'upright'], () => {
  test('an area is left out, moved, sized and taken away again', async ({ vid: page, film }) => {
    page.setDefaultTimeout(15_000); await give(page, await film('tracked', { seconds: 2, w: 320, h: 180 })); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1); await page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips[0].id }); s.show('track'); });
    const more = page.getByRole('button', { name: /^Leave out an(other)? area$/ }).first(), box = page.locator('.tk-out:visible'); await more.click(); await expect(box).toHaveCount(1); await expect(more).toHaveText('Leave out another area'); const a = (await box.boundingBox())!;
    const pull = async (x: number, y: number, dx: number, dy: number) => { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(200); };
    await pull(a.x + a.width / 2, a.y + a.height / 2, 24, -12); const b = (await box.boundingBox())!; expect(Math.abs(b.x - a.x - 24)).toBeLessThan(4); expect(Math.abs(b.y - a.y + 12)).toBeLessThan(4); expect(Math.abs(b.width - a.width)).toBeLessThan(2);
    await pull(b.x + b.width - 1, b.y + b.height - 1, 20, 10); const c = (await box.boundingBox())!; expect(c.width).toBeGreaterThan(b.width + 14); expect(Math.abs(c.x - b.x)).toBeLessThan(2); await more.click(); await expect(box).toHaveCount(2); await page.getByRole('button', { name: 'Take area 1 away' }).click(); await expect(box).toHaveCount(1);
  });
});
