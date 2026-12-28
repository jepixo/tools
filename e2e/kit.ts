import { expect, test as base, type Download, type Locator, type Page } from '@playwright/test';
import fs from 'node:fs/promises';
import { file } from './fixtures';

export { expect, file };

/** Fails a test on any uncaught error in the page, and on any request that leaves the site. */
export const test = base.extend<{ strict: void }>({
  strict: [async ({ page }, use) => {
    const wrong: string[] = [];
    page.on('pageerror', (e) => wrong.push(`uncaught: ${e.message}`));
    page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') && u.hostname !== 'localhost') wrong.push(`went outside: ${u.origin}${u.pathname}`); });
    page.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()}: ${r.url()}`); });
    await use();
    expect(wrong).toEqual([]);
  }, { auto: true }],
});

export async function open(page: Page, slug: string) {
  await page.goto(`/#/${slug}`);
  await expect(page.locator('#splash')).toHaveCount(0);
  await expect(page.locator('.tool-body, .app-studio').first()).toBeVisible();
}

export const body = (page: Page) => page.locator('.tool-body').first();
/** The tool's own file input. */
export const drop = (page: Page, ...names: string[]) => page.locator('.dropzone input[type=file]').first().setInputFiles(names.map(file));
export const run = (page: Page, name?: string | RegExp) => (name ? body(page).getByRole('button', { name }) : body(page).locator('button.btn')).first().click();
/** Where something is once it stands still. The tool slides aside when the first file comes, so a place measured too early is somewhere else a moment later. */
export async function still(l: Locator) { await l.scrollIntoViewIfNeeded(); let was = '', b = (await l.boundingBox())!; for (let i = 0; i < 60 && JSON.stringify(b) !== was; i++) { was = JSON.stringify(b); await l.page().waitForTimeout(150); b = (await l.boundingBox())!; } return b; }
/** What a stat card says, by its label. */
export const stat = (page: Page, label: string) => page.locator('.stat-card', { has: page.locator('.stat-label', { hasText: new RegExp(`^${label}$`, 'i') }) }).locator('.stat-val');
export const warn = (page: Page) => page.locator('.notice.warn');

export async function got(d: Download) { return { name: d.suggestedFilename(), bytes: await fs.readFile(await d.path()) }; }
/** Clicks the result link and reads what it saves. */
export async function save(page: Page, link = page.locator('.dl-link').first()) {
  // A tool that says what went wrong will not make a file: fail with what it said.
  await expect(link.or(warn(page)).first()).toBeVisible({ timeout: 45_000 });
  if (!(await link.isVisible())) throw new Error(`the tool said: ${await warn(page).first().textContent()}`);
  const [d] = await Promise.all([page.waitForEvent('download'), link.click()]);
  return got(d);
}
