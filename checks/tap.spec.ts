import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
fs.mkdirSync('out', { recursive: true });
/** As a phone with little memory for one piece: every size has to draw, and the test has to come to its end. */
test('tap phone', async ({ browser }) => {
  test.setTimeout(2_700_000); const c = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: process.env.MAC ? 2 : 1 }), page = await c.newPage(), bad: string[] = [], log: string[] = [], say = (x: string) => { log.push(x); console.log(x); }; page.setDefaultTimeout(120_000); page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/Failed to load resource|ReadPixels/.test(m.text())) bad.push(m.text().slice(0, 400)); });
  await page.goto(`file://${path.resolve('checks/page/tap.html')}?limits=128,256`); await page.waitForFunction(() => !(window as any).tapPage.busy, undefined, { timeout: 600_000 }); say('ready ' + Math.round(performance.now() / 1000)); const look = async (n: string, ms: number) => { await page.waitForTimeout(process.env.MAC ? ms : ms * 6); say(`${n} fps ${await page.locator('#fps').innerText()} ${await page.locator('#slow').innerText()} ${await page.locator('#about').innerText()} stream ${await page.evaluate(() => (window as any).tapPage.stream())} ${await page.evaluate(() => (window as any).tapPage.said)}`); await page.screenshot({ path: `out/${n}.png`, timeout: 100_000 }); };
  say(String(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))); await look('first', 6000); const none: number[] = [];
  for (const d of process.env.MAC ? [32, 48, 64, 80, 96, 112] : [48]) { await page.evaluate((d) => (window as any).tapPage.set(d), d); await look(`size-${d}`, 7000); if ((await page.evaluate(() => (window as any).tapPage.stream())) < 0.6) none.push(d); }
  await page.evaluate(() => (window as any).tapPage.set(48)); for (const [n, mm, ms] of [['thin', 4, 0.8], ['thinner', 2, 0.5], ['drips', 6, 0.03]] as const) { await page.evaluate(([mm, ms]) => (window as any).tapPage.tap(mm, ms), [mm, ms] as const); await look(n, 5000); } await page.evaluate(() => (window as any).tapPage.tap(10, 1.2));
  await page.locator('#test').click(); await expect(page.locator('#test')).toHaveText('Run it again', { timeout: 1_800_000 }); say(await page.locator('#text').innerText()); await page.locator("#result").scrollIntoViewIfNeeded({ timeout: 20_000 }).catch(() => {}); await page.screenshot({ path: `out/test.png` });
  await page.locator('[data-look=space]').click(); await look('space', 7000);
  fs.writeFileSync(`out/phone.txt`, [...log, ...bad].join('\n')); await c.close(); expect(none).toEqual([]); expect(bad.filter((x) => !/different format|willReadFrequently/.test(x))).toEqual([]);
});
