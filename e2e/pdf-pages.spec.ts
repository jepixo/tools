import type { Page } from '@playwright/test';
import { body, drop, expect, open, run, save, test, warn } from './kit';
import { load, numbers, texts, unzip } from './pdf-read';

const range = (page: Page) => body(page).locator('input.input:not([role=combobox])').first();
const some = async (o: { name: string; bytes: Buffer }) => (o.name.endsWith('.zip') ? unzip(o.bytes) : { [o.name]: o.bytes });
const pick = async (page: Page, n: number, option: string | RegExp) => { const p = body(page).locator('.pick').nth(n); await p.locator('input[role=combobox]').click(); await p.locator('[role=option]').filter({ hasText: option }).first().click(); };
const make = async (page: Page, slug: string, name: string, text?: string) => { await open(page, slug); await drop(page, name); if (text !== undefined) await range(page).fill(text); await run(page); return save(page); };

test.describe('merge', () => {
  test('two PDFs, in order', async ({ page }) => {
    await open(page, 'merge-pdfs'); await drop(page, 'three.pdf', 'five.pdf'); await run(page);
    const out = await save(page); expect(out.name).toBe('three-merged.pdf');
    expect(await texts(out.bytes)).toEqual(['Test page 1', 'Test page 2', 'Test page 3', ...[1, 2, 3, 4, 5].map((n) => `Other page ${n}`)]);
  });
  test('a PDF and a picture', async ({ page }) => {
    await open(page, 'merge-pdfs'); await drop(page, 'one.pdf', 'photo.jpg'); await run(page);
    expect((await load((await save(page)).bytes)).getPageCount()).toBe(2);
  });
  test('needs two files', async ({ page }) => { await open(page, 'merge-pdfs'); await drop(page, 'one.pdf'); await expect(body(page).locator('button.btn').first()).toBeDisabled(); });
  test('interleaves stacks of different length', async ({ page }) => {
    await open(page, 'interleave-pdfs'); await drop(page, 'three.pdf', 'five.pdf'); await run(page);
    expect(await numbers((await save(page)).bytes)).toBe('1 1 2 2 3 3 4 5');
  });
  test('interleaves with the second stack back to front', async ({ page }) => {
    await open(page, 'interleave-pdfs'); await drop(page, 'three.pdf', 'five.pdf'); await body(page).getByLabel(/revers/i).check(); await run(page);
    expect(await numbers((await save(page)).bytes)).toBe('1 5 2 4 3 3 2 1');
  });
  for (const bad of ['broken.pdf', 'empty.pdf']) test(`says so when one is ${bad}`, async ({ page }) => { await open(page, 'merge-pdfs'); await drop(page, 'one.pdf', bad); await expect(warn(page).first()).toBeVisible(); await run(page); await expect(warn(page).last()).toContainText(bad); await expect(page.locator('.dl-link')).toHaveCount(0); });
});

test.describe('split', () => {
  test('one page each', async ({ page }) => {
    const out = await make(page, 'split-pdf-into-files', 'three.pdf'); expect(out.name).toBe('three-split.zip');
    const parts = await unzip(out.bytes); expect(Object.keys(parts)).toEqual(['three-part-1.pdf', 'three-part-2.pdf', 'three-part-3.pdf']); expect(await numbers(parts['three-part-2.pdf'])).toBe('2');
  });
  for (const [n, sizes] of [['2', [2, 2, 1]], ['99', [5]], ['0', [1, 1, 1, 1, 1]], ['-3', [1, 1, 1, 1, 1]], ['1.5', [1, 1, 1, 1, 1]], ['', [1, 1, 1, 1, 1]]] as const) test(`every "${n}" pages`, async ({ page }) => {
    const parts = await some(await make(page, 'split-pdf-into-files', 'five.pdf', n));
    expect(await Promise.all(Object.values(parts).map(async (b) => (await load(b)).getPageCount()))).toEqual(sizes);
  });
  for (const [text, want] of [['1-3; 4-5', ['1 2 3', '4 5']], ['1-2, 3-4', ['1 2', '3 4']], ['5;1', ['5', '1']], ['3-1', ['3 2 1']], ['4-99', ['4 5']]] as const) test(`ranges ${text}`, async ({ page }) => {
    const parts = await some(await make(page, 'split-pdf-by-ranges', 'five.pdf', text)); expect(await Promise.all(Object.values(parts).map(numbers))).toEqual(want);
  });
  for (const text of ['abc', '7-9', '0', ';;']) test(`ranges that name no page: ${text}`, async ({ page }) => {
    await open(page, 'split-pdf-by-ranges'); await drop(page, 'five.pdf'); await range(page).fill(text); await run(page); await expect(warn(page)).toBeVisible(); await expect(page.locator('.dl-link')).toHaveCount(0);
  });
  test('by size keeps every page', async ({ page }) => {
    await open(page, 'split-pdf-by-size'); await drop(page, 'five.pdf'); await range(page).fill('0.5'); await pick(page, 1, 'KB'); await run(page); await expect(body(page).locator('.notice').first()).toContainText('Page 1 alone is'); const parts = await some(await save(page)); expect(Object.keys(parts)).toHaveLength(5); expect((await Promise.all(Object.values(parts).map(numbers))).join(' ')).toBe('1 2 3 4 5');
  });
  test('says so when the file is broken', async ({ page }) => { await open(page, 'split-pdf-into-files'); await drop(page, 'broken.pdf'); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('pages', () => {
  const cases: [slug: string, file: string, text: string | undefined, want: string][] = [
    ['extract-pdf-pages', 'five.pdf', '2, 4-5', '2 4 5'], ['extract-pdf-pages', 'five.pdf', '3-1', '3 2 1'], ['extract-pdf-pages', 'five.pdf', '5-9', '5'], ['extract-pdf-pages', 'five.pdf', '2,2,2', '2'],
    ['remove-pdf-pages', 'five.pdf', '1, 3', '2 4 5'],
    ['reorder-pdf-pages', 'three.pdf', undefined, '1 2 3'], ['reverse-pdf-pages', 'five.pdf', undefined, '5 4 3 2 1'],
    ['duplicate-pdf-pages', 'three.pdf', '2', '1 2 2 3'], ['duplicate-pdf-pages', 'three.pdf', '1-3', '1 1 2 2 3 3'], ['insert-blank-pdf-pages', 'three.pdf', '1,3', '1 - 2 3 -'],
  ];
  for (const [slug, name, text, want] of cases) test(`${slug} ${name} "${text ?? ''}"`, async ({ page }) => {
    const out = await make(page, slug, name, text); expect(out.name).toBe(`${name.slice(0, -4)}-${slug.replace(/-pdf-pages$/, '')}.pdf`); expect(await numbers(out.bytes)).toBe(want);
  });
  for (const text of ['7-9', 'abc', '0']) test(`extracting no page, ${text}, makes no file`, async ({ page }) => {
    await open(page, 'extract-pdf-pages'); await drop(page, 'five.pdf'); await range(page).fill(text); await expect(warn(page)).toBeVisible(); await expect(body(page).locator('button.btn').first()).toBeDisabled();
  });
  test('will not remove every page', async ({ page }) => { await open(page, 'remove-pdf-pages'); await drop(page, 'three.pdf'); await range(page).fill('1-3'); await expect(warn(page)).toContainText('Cannot remove all'); await expect(body(page).locator('button.btn').first()).toBeDisabled(); });
  test('removing with no range named does not empty the file', async ({ page }) => { await open(page, 'remove-pdf-pages'); await drop(page, 'three.pdf'); await expect(body(page).locator('.pg-page')).toHaveCount(3); await expect(body(page).locator('button.btn').first()).toBeDisabled(); });
  test('a duplicated page can be turned on its own', async ({ page }) => { const d = await load((await make(page, 'duplicate-pdf-pages', 'three.pdf', '1')).bytes); expect(String(d.getPage(0).ref)).not.toBe(String(d.getPage(1).ref)); });
  test('pages are moved and turned by hand', async ({ page }) => {
    await open(page, 'reorder-pdf-pages'); await drop(page, 'three.pdf'); await body(page).getByRole('button', { name: 'Page 1', exact: true }).click(); await run(page, 'Move it back'); await body(page).getByRole('button', { name: 'Page 1', exact: true }).click(); await body(page).getByRole('button', { name: 'Page 2', exact: true }).click(); await run(page, 'Turn right'); await run(page, 'Save this order');
    const out = await save(page); expect(await numbers(out.bytes)).toBe('2 1 3'); expect((await load(out.bytes)).getPages().map((p) => p.getRotation().angle)).toEqual([90, 0, 0]);
  });
  for (const [name, text, want] of [['three.pdf', '', [90, 90, 90]], ['three.pdf', '2', [0, 90, 0]], ['turned.pdf', '', [180]]] as const) test(`rotate ${name} "${text}"`, async ({ page }) => {
    expect((await load((await make(page, 'rotate-pdf', name, text)).bytes)).getPages().map((p) => p.getRotation().angle)).toEqual(want);
  });
  test('removes blank pages', async ({ page }) => { expect(await texts((await make(page, 'remove-blank-pdf-pages', 'blanks.pdf')).bytes)).toEqual(['First', 'Last']); });
  test('a blank page matches a turned page', async ({ page }) => {
    const d = await load((await make(page, 'insert-blank-pdf-pages', 'turned.pdf', '1')).bytes); const seen = d.getPages().map((p) => (p.getRotation().angle % 180 ? [p.getHeight(), p.getWidth()] : [p.getWidth(), p.getHeight()])); expect(seen[1]).toEqual(seen[0]);
  });
  for (const [size, want] of [['A4', [595, 842]], ['A3', [842, 1191]], ['A5', [420, 595]], ['US Letter', [612, 792]], ['US Legal', [612, 1008]]] as const) test(`resize to ${size}`, async ({ page }) => {
    await open(page, 'resize-pdf-pages'); await drop(page, 'wide.pdf'); await pick(page, 0, size); await run(page); const p = (await load((await save(page)).bytes)).getPage(0); expect([Math.round(p.getWidth()), Math.round(p.getHeight())]).toEqual([...want].reverse()); // a wide page gets sideways paper
  });
  test('resize keeps the text, also of blank pages\' neighbours', async ({ page }) => { expect(await texts((await make(page, 'resize-pdf-pages', 'blanks.pdf')).bytes)).toEqual(['First', '', 'Last']); });
  test('resize keeps a turned page turned', async ({ page }) => {
    const made = (await make(page, 'resize-pdf-pages', 'turned.pdf')).bytes;
    // A page shown sideways still shows sideways.
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'); const doc = await getDocument({ data: new Uint8Array(made), verbosity: 0 }).promise; const pg = await doc.getPage(1); const it = (await pg.getTextContent()).items[0] as { transform: number[] }; const v = pg.getViewport({ scale: 1 }).transform;
    expect(Math.abs(v[0] * it.transform[0] + v[2] * it.transform[1])).toBeLessThan(0.01); // reads up or down, not across
  });
  for (const [up, sheets] of [['2', 3], ['4', 2]] as const) test(`${up} pages to a sheet`, async ({ page }) => {
    await open(page, 'nup-pdf-sheet'); await drop(page, 'five.pdf'); await pick(page, 0, new RegExp(`^${up}$`)); await run(page); const t = await texts((await save(page)).bytes); expect(t).toHaveLength(sheets); for (let n = 1; n <= 5; n++) expect(t.join(' ')).toContain(`Other page ${n}`);
  });
  test('a sheet with a blank page on it', async ({ page }) => { expect((await texts((await make(page, 'nup-pdf-sheet', 'blanks.pdf')).bytes)).length).toBe(2); });
  for (const bad of ['broken.pdf', 'empty.pdf']) test(`says so when the file is ${bad}`, async ({ page }) => { await open(page, 'reverse-pdf-pages'); await drop(page, bad); await expect(warn(page)).toBeVisible(); await expect(body(page).locator('button.btn')).toBeDisabled(); await expect(page.locator('.dl-link')).toHaveCount(0); });
  test('a name with accents, brackets and Hindi', async ({ page }) => { const out = await make(page, 'reverse-pdf-pages', 'Ünï cödé (1) हिन्दी.pdf'); expect(out.name).toBe('Ünï cödé (1) हिन्दी-reverse.pdf'); expect(await numbers(out.bytes)).toBe('2 1'); });
});

for (const slug of ['reverse-pdf-pages', 'nup-pdf-sheet', 'split-pdf-into-files', 'split-pdf-by-size', 'remove-blank-pdf-pages']) test(`@stress ${slug} with 300 pages`, async ({ page }) => {
  test.slow(); await open(page, slug); await drop(page, 'big.pdf'); if (slug === 'remove-blank-pdf-pages') { await expect(body(page).getByRole('status').first()).toContainText('No empty pages', { timeout: 150_000 }); return; } await run(page); await expect(page.locator('.dl-link')).toBeVisible({ timeout: 200_000 }); const out = await save(page);
  if (out.name.endsWith('.zip')) { const parts = await unzip(out.bytes); let n = 0; for (const b of Object.values(parts)) n += (await load(b)).getPageCount(); expect(n).toBe(300); }
  else expect((await load(out.bytes)).getPageCount()).toBe(slug === 'nup-pdf-sheet' ? 150 : 300);
});
test('@stress merging 303 pages', async ({ page }) => {
  await open(page, 'merge-pdfs'); await drop(page, 'big.pdf', 'three.pdf'); await run(page); expect((await load((await save(page)).bytes)).getPageCount()).toBe(303);
});
