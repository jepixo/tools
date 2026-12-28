import { PDFDocument } from 'pdf-lib';
import { expect, open, run, save, test, warn } from './kit';
import { drop } from './kit';
import { type Page } from '@playwright/test';

const lock = async (page: Page, name: string, password: string) => {
  await open(page, 'protect-pdf'); await drop(page, name);
  for (const box of await page.locator('input[type=password]').all()) await box.fill(password); await run(page); return save(page);
};
const encrypted = (b: Buffer) => b.includes('/Encrypt');
const attach = (page: Page, name: string, buffer: Buffer) => page.locator('.dropzone input[type=file]').first().setInputFiles({ name, mimeType: 'application/pdf', buffer });
const fresh = async (page: Page, slug: string) => { await page.context().clearCookies(); await page.evaluate(async () => { localStorage.clear(); for (const d of await indexedDB.databases()) indexedDB.deleteDatabase(d.name!); }); await page.goto('about:blank'); await open(page, slug); };

for (const password of ['hunter2', 'p@ss "w=rd" -- \\ %', 'pässwörd हिन्दी', 'x'.repeat(100)]) {
  test(`protect, then unlock with ${password.slice(0, 20)}`, async ({ page }) => {
    const locked = await lock(page, 'three.pdf', password);
    expect(locked.name).toBe('three-protect.pdf'); expect(encrypted(locked.bytes)).toBe(true);
    await fresh(page, 'unlock-pdf'); await attach(page, 'locked.pdf', locked.bytes);
    await page.locator('input[type=password]').fill('wrong'); await run(page);
    await expect(warn(page)).toContainText('Wrong password');
    await page.locator('input[type=password]').fill(''); await run(page);
    await expect(warn(page)).toContainText('Wrong password');
    await page.locator('input[type=password]').fill(password); await run(page);
    const out = await save(page);
    expect(out.name).toBe('locked-unlock.pdf'); expect(encrypted(out.bytes)).toBe(false);
    expect((await PDFDocument.load(out.bytes)).getPageCount()).toBe(3);
    await expect(warn(page)).toHaveCount(0);
  });
}

test('protect wants a password', async ({ page }) => {
  await open(page, 'protect-pdf'); await drop(page, 'three.pdf'); const go = page.locator('.tool-body button.btn').first(), [one, two] = await page.locator('input[type=password]').all(); await expect(go).toBeDisabled(); await one.fill('abc'); await expect(go).toBeDisabled(); await two.fill('abd'); await expect(warn(page)).toContainText('not the same'); await expect(go).toBeDisabled(); await two.fill('abc'); await expect(warn(page)).toHaveCount(0); await expect(go).toBeEnabled(); await two.fill(''); await page.getByRole('button', { name: 'Show the password' }).click(); await expect(go).toBeEnabled();
});
test('unlocking an open PDF gives it back', async ({ page }) => {
  await open(page, 'unlock-pdf'); await drop(page, 'three.pdf'); await run(page);
  expect((await PDFDocument.load((await save(page)).bytes)).getPageCount()).toBe(3);
});
test('repair rebuilds a cut-off PDF', async ({ page }) => {
  await open(page, 'repair-pdf'); await drop(page, 'damaged.pdf'); await run(page);
  const out = await save(page); expect(out.bytes.includes('xref') || out.bytes.includes('/XRef')).toBe(true);
  expect((await PDFDocument.load(out.bytes)).getPageCount()).toBe(3);
});
for (const slug of ['protect-pdf', 'unlock-pdf', 'repair-pdf']) for (const name of ['broken.pdf', 'empty.pdf']) {
  test(`${slug} says what is wrong with ${name}`, async ({ page }) => {
    await open(page, slug); await drop(page, name); for (const pw of await page.locator('input[type=password]').all()) await pw.fill('a');
    await run(page); await expect(warn(page)).toBeVisible(); await expect(warn(page)).not.toHaveText('');
  });
}
test('a failed library download can be tried again', async ({ page }) => {
  let fail = true; await page.route('**/qpdf.js', (r) => (fail ? r.abort() : r.continue()));
  await open(page, 'protect-pdf'); await drop(page, 'three.pdf'); for (const pw of await page.locator('input[type=password]').all()) await pw.fill('a'); await run(page); await expect(warn(page)).toBeVisible();
  fail = false; await run(page); await save(page);
});
test('big file @stress', async ({ page }) => {
  const out = await lock(page, 'big.pdf', 'a'); expect(encrypted(out.bytes)).toBe(true);
});
