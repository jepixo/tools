import { mkdirSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { enter, press, reach } from './kit';
import { cameras, live } from './cameras';
const L = (page: any, fn: (l: any) => any) => page.evaluate(`(${fn.toString()})(window.L())`);
for (const [name, v, phone] of [['desktop', { width: 1440, height: 860 }, false], ['phone', { width: 412, height: 915 }, true], ['phone-sideways', { width: 915, height: 412 }, true]] as const) test.describe(name, () => {
  test.use({ viewport: v, hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1 });
  test(`help ${name}`, async ({ page }) => {
    test.setTimeout(180_000); mkdirSync('out', { recursive: true }); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio'); await L(page, (l) => l.camera()); await L(page, (l) => l.camera()); await expect.poll(() => L(page, (l) => l.shots.length)).toBe(2); await L(page, (l) => l.goLive(l.shots[0].id, true)); await page.waitForTimeout(800);
    if (phone) await press(page, 'Send', true); else await page.getByRole('tab', { name: 'Send', exact: true }).click(); await page.waitForTimeout(700); await page.screenshot({ path: `out/send-${name}.png` });
    await page.getByText(phone ? 'How to stream from a phone' : 'How to stream with OBS').click(); await page.getByText(phone ? 'How to stream from a phone' : 'How to stream with OBS').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: `out/help-${name}.png` });
    await page.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('none')); }); await page.getByRole('button', { name: 'Show only the picture' }).click(); await page.waitForTimeout(900); await page.screenshot({ path: `out/only-${name}.png` }); await page.evaluate(() => document.querySelector('.lv-bare')!.classList.add('is-filled')); await page.waitForTimeout(300); await page.screenshot({ path: `out/filled-${name}.png` });
  });
});
