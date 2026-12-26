import { type Page } from '@playwright/test';
import { got } from '../kit';
import { menu } from './kit';

export { got };
/** Saves the open project as a file, through the projects window, and closes that again. */
export async function save(page: Page) {
  await page.locator('.pj-open').first().evaluate((b) => (b as HTMLElement).click()); const card = page.locator('.pj-card.is-open'); await card.waitFor();
  const [d] = await Promise.all([page.waitForEvent('download'), menu(page, card, 'Save as a file')]), { bytes: b } = await got(d); await page.locator('.pj').getByRole('button', { name: 'Close' }).click(); return { name: d.suggestedFilename(), b };
}
