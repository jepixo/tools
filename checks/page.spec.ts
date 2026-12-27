import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('out', { recursive: true });
for (const [name, w, h, touch] of [['phone', 390, 780, true], ['small', 360, 640, true], ['pc', 1366, 768, false]] as const) test(name, async ({ browser }) => {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), page = await c.newPage(), bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(m.text()); });
  const step = (t: string) => console.log(name, t, new Date().toISOString().slice(14, 19)); step('open'); await page.goto(`file://${path.resolve('checks/page/index.html')}`); await page.waitForTimeout(6000); await page.screenshot({ path: `out/${name}-1.png` }); console.log(name, await page.locator('dl').innerText(), 'fps', await page.locator('#fps').innerText(), await page.locator('#pace').innerText());
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(Number(await page.locator('#fps').innerText())).toBeGreaterThan(0);
  const small = await page.locator('button:visible').evaluateAll((l) => l.filter((b) => b.getBoundingClientRect().height < 44).length); expect(small).toBe(0);
  for (const f of name === 'phone' ? ['Torch', 'Explosion', 'Smoke'] : ['Smoke']) { await page.getByRole('button', { name: f, exact: true }).click(); await page.waitForTimeout(5000); await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: `out/${name}-${f}.png` }); }
  step('pause'); await page.locator('#pause').click(); await expect(page.locator('#pause')).toHaveText('Go on'); await page.locator('#pause').click(); await page.locator('#again').click();
  step('test'); if (name !== 'small') { await page.locator('#sizes button').first().click(); await page.locator('#test').click(); await expect(page.locator('#test')).toHaveText('Run the speed test again', { timeout: 150_000 }); console.log(await page.locator('#text').innerText()); await page.screenshot({ path: `out/${name}-test.png`, fullPage: true }); }
  expect(bad).toEqual([]); await c.close();
});
