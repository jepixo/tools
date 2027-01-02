import { mkdirSync } from 'node:fs';
import { enter, reach, test, type Size } from './kit';
mkdirSync('out', { recursive: true });
for (const size of ['desktop', 'upright', 'sideways'] as Size[]) test.describe(size, () => { test.use({ size, ...(size !== 'desktop' && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) });
  test(`edit: ${size}`, async ({ page }) => {
    test.setTimeout(900_000); page.setDefaultTimeout(30_000); page.on('pageerror', (e) => console.log('threw', e.message, (e.stack ?? '').slice(0, 600))); page.on('console', (m) => { if (m.type() === 'error') console.log('said', m.text().slice(0, 300)); }); await page.addInitScript(reach); await page.addInitScript(() => { (window as any).tellGame = true; }); await enter(page, 'game-studio' as never); await page.waitForFunction(() => { try { return window.S().project.clips.length > 0; } catch { return false; } });
    let n = 0; const shot = async (name: string) => { await page.waitForTimeout(900); await page.screenshot({ path: `out/${size}-${++n}-${name}.png` }); }, step = async (name: string, f: () => Promise<unknown>) => { try { await f(); } catch (e) { console.log('failed', name, String(e).slice(0, 300)); } }, phone = size !== 'desktop';
    for (const [i, name] of [[5, '2d'], [6, '2dtop'], [4, '25d'], [3, 'iso'], [2, 'above'], [1, 'first']] as [number, string][]) {
      await step('again', async () => { await (phone ? page.locator('.ms-keys button:has-text("Settings")').first() : page.locator('[aria-label="Game settings"]').first()).click(); await page.locator('button:has-text("Begin another game")').click(); }); if (i === 5) await shot('new');
      await step(`kind ${name}`, () => page.locator('.gd-kinds button').nth(i).click()); await page.waitForTimeout(2500); await shot(`${name}-edit`); await step('play', () => (phone ? page.locator('.ms-keys button:has-text("Play")').first() : page.locator('[aria-label="Play the game"]')).click()); await page.waitForTimeout(4000); await shot(`${name}-plays`); await step('stop', () => (phone ? page.locator('.ms-keys button:has-text("Stop")').first() : page.locator('[aria-label="Stop"]').first()).click({ timeout: 6000 })); if (phone) await step('back', () => page.locator('.ms-back').first().click({ timeout: 2500 }));
    }
  }); });
