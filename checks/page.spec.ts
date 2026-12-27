import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('out', { recursive: true });
for (const [name, w, h, touch] of [['phone', 390, 780, true], ['pc', 1366, 768, false], ['test', 360, 640, true]] as const) test(name, async ({ browser }) => {
  test.setTimeout(280_000); const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 1.5 : 1, colorScheme: name === 'pc' ? 'dark' : 'light' }), page = await c.newPage(), bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(m.text().slice(0, 400)); });
  await page.goto(`file://${path.resolve('checks/page/index.html')}`); const look = async (n: string, ms: number) => { await page.waitForTimeout(ms); console.log(name, n, await page.locator('.fps b').allInnerTexts(), await page.locator('#says').innerText(), await page.locator('#say').innerText().catch(() => '')); await page.screenshot({ path: `out/${name}-${n}.png`, timeout: 60_000 }); };
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(await page.locator('button:visible').evaluateAll((l) => l.filter((b) => b.getBoundingClientRect().height < 44).length)).toBe(0);
  if (name === 'phone') for (const [i, n] of ['tap', '', '', '', 'honey', 'letters'].entries()) { if (!n) continue; await page.locator('article').nth(i).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 60)); await look(n, n === 'tap' ? 25000 : 40000); }
  if (name === 'pc') { page.setDefaultTimeout(90_000); await page.locator('#pause').click(); await page.locator('canvas').nth(1).click(); await page.locator('#solo').click(); await page.locator('#pause').click(); await page.evaluate(() => scrollTo(0, 0)); await look('wall', 25000); await page.getByRole('button', { name: 'Chocolate' }).click(); await page.locator('#d-waves').fill('1.5'); await look('choc', 6000); }
  if (name === 'test') { await page.locator('#pause').click(); await page.locator('#test').click(); await expect(page.locator('#test')).toHaveText('Run the speed test again', { timeout: 230_000 }); console.log(await page.locator('#text').innerText()); await page.locator('#result').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'out/test.png' }); }
  expect(bad).toEqual([]); await c.close();
});
