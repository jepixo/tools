import type { Page } from '@playwright/test';
import { body, drop, expect, open, run, save, test, warn } from './kit';
import { load, texts, unzip } from './pdf-read';

const pick = async (page: Page, n: number, option: string | RegExp) => { const p = body(page).locator('.pick').nth(n); await p.locator('input[role=combobox]').click(); await p.locator('[role=option]').filter({ hasText: option }).first().click(); };
const make = async (page: Page, slug: string, ...names: string[]) => { await open(page, slug); await drop(page, ...names); await run(page); return save(page); };
const size = async (bytes: Uint8Array, n = 0) => { const p = (await load(bytes)).getPage(n); return [Math.round(p.getWidth()), Math.round(p.getHeight())]; };

test.describe('stamps', () => {
  test('page numbers', async ({ page }) => { const out = await make(page, 'add-page-numbers', 'three.pdf'); expect(out.name).toBe('three-numbers.pdf'); expect((await texts(out.bytes))[1]).toContain('Page 2 of 3'); });
  test('a number used twice', async ({ page }) => { await open(page, 'add-page-numbers'); await drop(page, 'three.pdf'); await body(page).locator('input.input').fill('{n}/{total} - {n}'); await run(page); expect((await texts((await save(page)).bytes))[1]).toContain('2/3 - 2'); });
  test('Bates numbers', async ({ page }) => { expect((await texts((await make(page, 'bates-numbering-pdf', 'three.pdf')).bytes))[2]).toContain('EX-00003'); });
  test('watermark', async ({ page }) => { expect((await texts((await make(page, 'watermark-pdf', 'one.pdf')).bytes))[0]).toContain('CONFIDENTIAL'); });
  test('long text stays on the page', async ({ page }) => {
    await open(page, 'add-page-numbers'); await drop(page, 'one.pdf'); await body(page).locator('input.input').fill('A fairly long header line that names the document, page {n} of {total}'); await pick(page, 1, 'Bottom Right'); await run(page); const bytes = (await save(page)).bytes;
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs'); const it = (await (await (await getDocument({ data: new Uint8Array(bytes), verbosity: 0 }).promise).getPage(1)).getTextContent()).items.find((i) => 'str' in i && i.str.startsWith('A fairly')) as { transform: number[]; width: number }; expect(it.transform[4]).toBeGreaterThanOrEqual(0); expect(it.transform[4] + it.width).toBeLessThanOrEqual(595);
  });
  for (const text of ['गोपनीय', '机密 ✓']) test(`watermark in another script: ${text}`, async ({ page }) => { await open(page, 'watermark-pdf'); await drop(page, 'one.pdf'); await body(page).locator('input.input').fill(text); await run(page); expect((await load((await save(page)).bytes)).getPageCount()).toBe(1); });
  for (const slug of ['add-page-numbers', 'watermark-pdf']) test(`${slug} says so when the file is broken`, async ({ page }) => { await open(page, slug); await drop(page, 'broken.pdf'); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('compress', () => {
  test('keeps the page size', async ({ page }) => { const out = await make(page, 'compress-pdf', 'three.pdf'); expect(out.name).toBe('three-compressed.pdf'); expect(await size(out.bytes)).toEqual([595, 842]); });
  test('never hands back a bigger file', async ({ page }) => { await open(page, 'compress-pdf'); await drop(page, 'one.pdf'); const { statSync } = await import('node:fs'); const { file } = await import('./fixtures'); await run(page); expect((await save(page)).bytes.length).toBeLessThanOrEqual(statSync(file('one.pdf')).size); });
  test('says so when the file is broken', async ({ page }) => { await open(page, 'compress-pdf'); await drop(page, 'broken.pdf'); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('PDF to other formats', () => {
  test('pictures', async ({ page }) => {
    const out = await make(page, 'pdf-to-images', 'three.pdf'); expect(out.name).toBe('three-images.zip'); const z = await unzip(out.bytes); expect(Object.keys(z)).toEqual(['three-p001.png', 'three-p002.png', 'three-p003.png']);
    expect([z['three-p001.png'].readUInt32BE(16), z['three-p001.png'].readUInt32BE(20)]).toEqual([1190, 1684]);
  });
  const text = async (page: Page, slug: string) => (await make(page, slug, 'three.pdf'));
  test('text', async ({ page }) => { const o = await text(page, 'pdf-to-text'); expect(o.name).toBe('three.txt'); expect(o.bytes.toString()).toContain('Test page 3'); });
  test('JSON', async ({ page }) => { const o = await text(page, 'pdf-to-json'); const j = JSON.parse(o.bytes.toString()); expect(j.pages[2]).toEqual({ page: 3, text: 'Test page 3' }); });
  test('HTML', async ({ page }) => { const o = await text(page, 'pdf-to-html'); expect(o.bytes.toString()).toContain('<p>Test page 2</p>'); });
  test('HTML from a name with a tag in it', async ({ page }) => {
    await open(page, 'pdf-to-html'); const { readFileSync } = await import('node:fs'); const { pdf } = await import('./fixtures'); void readFileSync;
    await page.locator('.dropzone input[type=file]').first().setInputFiles({ name: 'a </title><script>x</script> & b.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf(1, () => 'Fish &amp; <b>chips</b>')) }); await run(page); const h = (await save(page)).bytes.toString(); expect(h).not.toContain('<script>'); expect(h).toContain('Fish &amp;amp; &lt;b');
  });
  for (const [slug, ext, part] of [['pdf-to-word', 'docx', 'word/document.xml'], ['pdf-to-powerpoint', 'pptx', 'ppt/slides/slide3.xml']] as const) test(ext, async ({ page }) => { const o = await text(page, slug); expect(o.name).toBe(`three.${ext}`); expect((await unzip(o.bytes))[part].toString()).toContain('Test page 3'); });
  test('xlsx', async ({ page }) => { const o = await text(page, 'pdf-to-excel'); const X = await import('xlsx'); const wb = X.read(o.bytes); expect(X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 })).toEqual([['Test page 1'], ['Test page 2'], ['Test page 3']]); });
  test('a page with a lot of text, line by line', async ({ page }) => {
    await open(page, 'pdf-to-excel'); const { pdf } = await import('./fixtures'); await page.locator('.dropzone input[type=file]').first().setInputFiles({ name: 'long.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await pdf(1, () => `${'word '.repeat(20)}\n`.repeat(400), [2000, 12000])) }); await run(page);
    const X = await import('xlsx'); const wb = X.read((await save(page)).bytes); const rows = X.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], { header: 1 }); expect(rows.map((r) => r.join(' ')).join(' ').match(/word/g)!.length).toBe(8000);
  });
  for (const slug of ['pdf-to-images', 'pdf-to-text', 'pdf-to-word']) for (const bad of ['broken.pdf', 'empty.pdf']) test(`${slug} says so for ${bad}`, async ({ page }) => { await open(page, slug); await drop(page, bad); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('pictures to PDF', () => {
  for (const name of ['photo.png', 'photo.jpg', 'photo.webp', 'tall.jpg', 'clear.png', 'dot.png', 'pic.svg', 'four.gif']) test(name, async ({ page }) => { const o = await make(page, 'images-to-pdf', name); expect(o.name).toBe(`${name.split('.')[0]}-images.pdf`); expect(await size(o.bytes)).toEqual([595, 842]); });
  test('several, each the size of its picture', async ({ page }) => { await open(page, 'scan-to-pdf'); await drop(page, 'photo.png', 'tall.jpg'); await pick(page, 0, /match|same|image/i); await run(page); const b = (await save(page)).bytes; expect([await size(b), await size(b, 1)]).toEqual([[320, 200], [200, 500]]); });
  for (const bad of ['broken.png', 'empty.png']) test(`says so for ${bad}`, async ({ page }) => { await open(page, 'images-to-pdf'); await drop(page, bad); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('compare', () => {
  test('a file with itself', async ({ page }) => {
    await open(page, 'compare-pdfs'); const { readFileSync } = await import('node:fs'); const { file } = await import('./fixtures'); const b = readFileSync(file('three.pdf')); const f = (name: string) => ({ name, mimeType: 'application/pdf', buffer: b });
    await page.locator('.dropzone input[type=file]').first().setInputFiles([f('a.pdf'), f('b.pdf')]); await run(page, /compare/i); await expect(page.locator('.notice')).toHaveText('Every page is the same.');
  });
  test('different files', async ({ page }) => { await open(page, 'compare-pdfs'); await drop(page, 'three.pdf', 'five.pdf'); await run(page, /compare/i); await expect(body(page).locator('.notice')).toContainText('5 of 5 pages differ.'); await expect(body(page).locator('.is-add').last()).toContainText('Other page 5'); await expect(body(page).locator('.is-del').first()).toContainText('Test page 1'); });
  test('different page sizes are a difference', async ({ page }) => { await open(page, 'compare-pdfs'); await drop(page, 'one.pdf', 'wide.pdf'); await run(page, /compare/i); await expect(page.locator('.notice')).toContainText('1 of 1 pages differs.'); });
  test('says so when one is broken', async ({ page }) => { await open(page, 'compare-pdfs'); await drop(page, 'one.pdf', 'broken.pdf'); await run(page, /compare/i); await expect(warn(page)).toBeVisible(); });
});

test.describe('OCR', () => {
  test('a picture', async ({ page }) => { await open(page, 'ocr-image-to-text'); await drop(page, 'words.png'); await run(page); await expect(page.locator('textarea')).toHaveValue(/HELLO WORLD[\s\S]*invoice 12345/i, { timeout: 60_000 }); });
  test('a scanned PDF becomes searchable', async ({ page }) => { const o = await make(page, 'ocr-searchable-pdf', 'scan.pdf'); expect(o.name).toBe('scan-searchable.pdf'); expect((await texts(o.bytes))[0]).toMatch(/HELLO\s+WORLD/i); expect(await size(o.bytes)).toEqual([480, 200]); });
  for (const lang of ['Hindi', 'Marathi']) test(`${lang} loads`, async ({ page }) => { await open(page, 'ocr-image-to-text'); await drop(page, 'words.png'); await pick(page, 0, lang); await run(page); await expect(page.locator('textarea')).toBeVisible({ timeout: 60_000 }); });
  test('says so for a broken file', async ({ page }) => { await open(page, 'ocr-image-to-text'); await drop(page, 'broken.png'); await run(page); await expect(warn(page)).toBeVisible({ timeout: 45_000 }); });
});

for (const slug of ['compress-pdf', 'pdf-to-text', 'pdf-to-word', 'pdf-to-images', 'add-page-numbers']) test(`@stress ${slug} with 300 pages`, async ({ page }) => {
  test.slow(); await open(page, slug); await drop(page, 'big.pdf'); await run(page); await expect(page.locator('.dl-link')).toBeVisible({ timeout: 240_000 }); expect((await save(page)).bytes.length).toBeGreaterThan(1000);
});
test('@stress a 48 megapixel photo to PDF', async ({ page }) => { expect((await load((await make(page, 'images-to-pdf', 'huge.jpg')).bytes)).getPageCount()).toBe(1); });
