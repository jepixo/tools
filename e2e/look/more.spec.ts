import { test, type Page } from '@playwright/test';
import { S, enter, say, shot } from './kit';
test.use({ headless: false, launchOptions: { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } });
test.describe('desktop', () => { test.use({ viewport: { width: 1440, height: 860 }, colorScheme: 'dark' });
  test('more', async ({ page }) => { test.setTimeout(200000); await enter(page);
    await S(page, (s) => { s.acts.addThing(s.desk, 'body', 1); s.fit(true); }); await page.waitForTimeout(600); const c = page.locator('.sc-stage canvas').first(); await c.hover();
    for (const k of ['w', 'e', 'r']) { await page.keyboard.press(k); await page.waitForTimeout(250); await shot(page, `handle-${k}`); } await page.keyboard.press('q'); await S(page, (s) => s.show('keys')); await page.waitForTimeout(400); await shot(page, 'keys'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.keyboard.press('Space'); await page.waitForTimeout(300); await shot(page, 'quick'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); await shot(page, 'after-escape');
    for (const w of ['Form', 'Paint', 'Detail', 'Files']) { const b = page.getByRole('tab', { name: w }).or(page.getByRole('button', { name: w, exact: true })).first(); if (await b.count()) { await b.click(); await page.waitForTimeout(500); await shot(page, `space-${w}`); } }
    say(JSON.stringify(await S(page, async (s) => { const d = s.desk, out: Record<string, unknown> = {}; for (const n of [1, 2, 3]) { s.acts.addThing(d, 'ball', 1); const t0 = performance.now(); for (let i = 0; i < n + 1 && d.thing.form.many < 5e6; i++) d.divide(); s.redraw(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out[d.thing.form.many] = Math.round(performance.now() - t0); s.acts.dropThing(d); } return out; }))); });
});
test.describe('side', () => { test.use({ viewport: { width: 780, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark' }); test('side', async ({ page }) => { await enter(page); await shot(page, 'phone-side'); }); });
