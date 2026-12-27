// Passport sheets, and the PDF tools that were rewritten: what comes out is opened and looked at.
import fs from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { PDFDocument, PDFName, PDFNumber, PDFRawStream, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import { body, drop, expect, file, got, open, run, save, test, warn } from './kit';
import { layout, PAPERS, PHOTOS, withDpi } from '../src/tools/image/passport/sheet';
import { clear } from './media-read';
import { load, texts, unzip } from './pdf-read';

const pick = async (page: Page, label: string | RegExp, option: string | RegExp) => { await body(page).getByRole('combobox', { name: label }).click(); await body(page).locator('.pick[data-open] [role=option]').filter({ hasText: option }).first().click(); };
const give = (page: Page, ...files: [string, Uint8Array][]) => page.locator('.dropzone input[type=file]').first().setInputFiles(files.map(([name, b]) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(b) })));
const press = async (page: Page, name: RegExp) => { const [d] = await Promise.all([page.waitForEvent('download'), body(page).getByRole('button', { name }).click()]); return got(d); };
/** The size of a picture and some of its dots, as the browser reads them. */
const dots = (page: Page, bytes: Buffer, ...at: [number, number][]) => page.evaluate(async ([b64, at]) => { const b = await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${b64}`)).blob()), c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d')!; g.drawImage(b, 0, 0); return { w: b.width, h: b.height, at: at.map(([x, y]) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3)) }; }, [bytes.toString('base64'), at] as const);

test.describe('passport sheet', () => {
  test('every photo at its size, on every paper', () => {
    for (const [size, photo] of Object.entries(PHOTOS)) for (const paper of Object.keys(PAPERS) as (keyof typeof PAPERS)[]) { const s = layout(photo as [number, number], paper)!; expect(s, `${size} ${paper}`).toBeTruthy(); for (const [i, [x, y]] of s.at.entries()) { expect(x >= -0.01 && y >= -0.01 && x + photo[0] <= s.paper[0] + 0.01 && y + photo[1] <= s.paper[1] + 0.01, `${size} ${paper} ${i}`).toBe(true); for (const [a, b] of s.at.slice(i + 1)) expect(Math.abs(a - x) >= photo[0] - 0.01 || Math.abs(b - y) >= photo[1] - 0.01).toBe(true); } }
    expect([layout([35, 45], '4x6')!.at.length, layout([50.8, 50.8], '4x6')!.at.length, layout([35, 45], 'a4')!.at.length]).toEqual([8, 6, 32]); expect(layout([300, 300], 'a4')).toBeNull(); expect(layout([0, 45], 'a4')).toBeNull(); expect(layout([NaN, 45], 'a4')).toBeNull();
    const plain = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 1, 2]); expect([...withDpi(plain).slice(0, 6)]).toEqual([0xff, 0xd8, 0xff, 0xe0, 0, 16]); expect([...withDpi(withDpi(plain))]).toEqual([...withDpi(plain)]);
  });
  test('a sheet for a photo shop, and one for a printer', async ({ page }) => {
    await open(page, 'passport-photo-sheet'); await drop(page, 'photo.png'); await expect(body(page)).toContainText('8 photos'); const jpg = await press(page, /Download JPG/); expect(jpg.name).toBe('photo-35x45-sheet.jpg'); expect([...jpg.bytes.subarray(13, 18)]).toEqual([1, 1, 44, 1, 44]);
    const s = layout([35, 45], '4x6')!, px = (mm: number) => Math.round((mm / 25.4) * 300), [x, y] = s.at[0], p = await dots(page, jpg.bytes, [2, 2], [px(x + 3), px(y + 3)], [px(x + 36), px(y + 20)]); expect([p.w, p.h]).toEqual([1800, 1200]); expect(p.at[0].every((v) => v > 245)).toBe(true); expect(p.at[1].every((v) => v > 245)).toBe(false); expect(p.at[2].every((v) => v > 235)).toBe(true);
    const pdf = await press(page, /Download PDF/), sheet = (await load(pdf.bytes)).getPage(0); expect([Math.round(sheet.getWidth()), Math.round(sheet.getHeight())]).toEqual([432, 288]);
    await pick(page, 'Photo size', '2 × 2'); await expect(body(page)).toContainText('6 photos'); await pick(page, 'Paper', 'A4'); await expect(body(page)).toContainText('20 photos'); expect((await dots(page, (await press(page, /Download JPG/)).bytes)).w % 1240).toBeLessThan(3600);
  });
  test('the photo is moved, zoomed, and kept inside', async ({ page }) => {
    await open(page, 'passport-photo-sheet'); await drop(page, 'photo.png'); const frame = body(page).locator('.pass-frame'), seen = () => frame.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL()); await expect(frame).toBeVisible(); const first = await seen(); await body(page).locator('input[type=range]').fill('2'); await expect.poll(async () => (await seen()) !== first, 'zoomed').toBe(true); const was = await seen();
    await frame.scrollIntoViewIfNeeded(); const b = (await frame.boundingBox())!; await page.mouse.move(b.x + 80, b.y + 80); await page.mouse.down(); await page.mouse.move(b.x + 40, b.y + 60, { steps: 4 }); await page.mouse.up(); await expect.poll(async () => (await seen()) !== was, `dragged from ${b.x + 80}, ${b.y + 80}`).toBe(true);
    // The picture is drawn just after the key, so it is waited for.
    await frame.focus(); for (let i = 0; i < 90; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); const edge = await seen(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300); expect((await seen()) === edge, 'stays at the edge').toBe(true); await page.keyboard.press('ArrowLeft'); await expect.poll(async () => (await seen()) !== edge, 'back from the edge').toBe(true);
  });;
  test('own sizes, small photos and broken ones', async ({ page }) => {
    await open(page, 'passport-photo-sheet'); await drop(page, 'dot.png'); await expect(body(page)).toContainText('This part of the picture is small'); await pick(page, 'Photo size', 'Own size'); const [w, h] = [0, 1].map((n) => body(page).locator('input[inputmode=decimal]').nth(n)); await w.fill('30'); await h.fill('40'); await expect(body(page)).toContainText('9 photos');
    for (const odd of ['', '0', '-5', '900', 'x']) { await w.fill(odd); await expect(body(page), odd).toContainText('does not fit'); } await w.fill('25.4'); await expect(body(page)).toContainText('photos');
  });
});

/** A page of text with a big photo standing small on it, a see-through picture, and a field to fill in. */
async function heavy(pages = 1) {
  const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica), jpg = await d.embedJpg(await fs.readFile(file('noise.jpg'))), png = await d.embedPng(await fs.readFile(file('clear.png')));
  for (let i = 0; i < pages; i++) { const p = d.addPage([595, 842]); p.drawText(`Words that stay words ${i + 1}`, { x: 50, y: 780, size: 14, font }); p.drawImage(jpg, { x: 50, y: 500, width: 200, height: 150 }); p.drawImage(png, { x: 300, y: 500, width: 160, height: 100 }); }
  const f = d.getForm().createTextField('name'); f.setText('Asha'); f.addToPage(d.getPage(0), { x: 50, y: 700, width: 200, height: 20 }); return d.save();
}
const pictures = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).context.enumerateIndirectObjects().flatMap(([, o]) => (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image') ? [(o.dict.get(PDFName.of('Width')) as PDFNumber).asNumber()] : []));

test.describe('compress', () => {
  test('pictures get smaller, words and fields stay', async ({ page }) => {
    const was = await heavy(); await open(page, 'compress-pdf'); await give(page, ['heavy.pdf', was]); await run(page, 'Compress PDF'); await expect(body(page).locator('.notice')).toContainText('% smaller'); const out = await save(page); expect(out.name).toBe('heavy-compressed.pdf'); expect(out.bytes.length).toBeLessThan(was.length * 0.5);
    expect((await texts(out.bytes))[0]).toContain('Words that stay words 1'); expect((await load(out.bytes)).getForm().getTextField('name').getText()).toBe('Asha'); expect(Math.max(...(await pictures(out.bytes)))).toBeLessThan(700);
  });
  test('each step is smaller than the one before', async ({ page }) => {
    const was = await heavy(); await open(page, 'compress-pdf'); await give(page, ['heavy.pdf', was]); let last = was.length; for (const step of ['A little', 'Balanced', 'Very small']) { await pick(page, 'How small', step); await run(page, 'Compress PDF'); const n = (await save(page)).bytes.length; expect(n, step).toBeLessThan(last); last = n; }
  });
  test('under a size, and honest about what that costs', async ({ page }) => {
    const was = await heavy(4); await open(page, 'compress-pdf'); await give(page, ['heavy.pdf', was]); await pick(page, 'How small', 'Under a size'); const kb = body(page).locator('input[inputmode=decimal]'); await kb.fill('60'); await run(page, 'Compress PDF'); const out = await save(page); expect(out.bytes.length).toBeLessThanOrEqual(60 * 1024); expect((await texts(out.bytes))[3]).toContain('Words that stay words 4'); await expect(body(page).locator('.notice')).not.toContainText('pictures');
    await kb.fill('1'); await expect(page.locator('.dl-link')).toHaveCount(0); await run(page, 'Compress PDF'); await expect(warn(page)).toContainText('1.0 KB cannot be reached', { timeout: 45_000 }); await kb.fill('99999'); await run(page, 'Compress PDF'); expect((await save(page)).bytes.length).toBe(was.length);
  });
  test('several at once, one of them broken', async ({ page }) => {
    await open(page, 'compress-pdf'); await give(page, ['a.pdf', await heavy()], ['a.pdf', await heavy(2)], ['bad.pdf', Buffer.from('%PDF-1.7 nonsense')]); await run(page, 'Compress PDF'); await expect(body(page).locator('.notice')).toHaveCount(3, { timeout: 45_000 }); await expect(warn(page)).toContainText('bad.pdf'); const z = await unzip((await save(page)).bytes); expect(Object.keys(z).sort()).toEqual(['a-compressed 2.pdf', 'a-compressed.pdf']);
  });
  test('the size asked for in the search box', async ({ page }) => { await page.goto('/#/'); await expect(page.locator('#splash')).toHaveCount(0); await page.getByLabel('Find a tool or describe a task').fill('compress pdf under 2 mb'); await expect(page.locator('.ask-name')).toHaveText('Compress PDF'); await page.keyboard.press('Enter'); await drop(page, 'one.pdf'); await expect(page.getByRole('combobox', { name: 'How small' }).first()).toHaveValue('Under a size'); await expect(page.locator('.tool-body input[inputmode=decimal]').first()).toHaveValue('2048'); });
});

/** A bank statement of several pages, with the columns where a bank puts them. */
async function statement(pages = 2) {
  const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica), right = (s: string, x: number) => x - font.widthOfTextAtSize(s, 9);
  for (let n = 0; n < pages; n++) { const p = d.addPage([595, 842]), put = (s: string, x: number, y: number) => p.drawText(s, { x, y, size: 9, font }); put('Statement of account 919876543210', 40, 800); ['Date', 'Details'].forEach((s, i) => put(s, [40, 110][i], 770)); ['Debit', 'Credit', 'Balance'].forEach((s, i) => put(s, right(s, [380, 460, 550][i]), 770));
    for (let i = 0; i < 20; i++) { const y = 752 - i * 16, m = i % 2 ? '1,250.00' : '99,00,000.50'; put(`${String(i + 1).padStart(2, '0')}/12/2026`, 40, y); put(i % 3 ? 'UPI/Asha' : 'NEFT transfer to someone with a long name', 110, y); put(m, right(m, i % 2 ? 380 : 460), y); put(`${n + 1}${i},000.00`, right(`${n + 1}${i},000.00`, 550), y); } }
  return d.save();
}
test.describe('tables out of a PDF', () => {
  const rows = (bytes: Buffer, n = 0) => { const wb = XLSX.read(bytes); return { names: wb.SheetNames, all: XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[n]], { header: 1, blankrows: false }) }; };
  test('rows, columns and real numbers', async ({ page }) => {
    await open(page, 'pdf-to-excel'); await give(page, ['bank.pdf', await statement()]); await run(page); const out = await save(page); expect(out.name).toBe('bank.xlsx'); const { names, all } = rows(out.bytes); expect(names).toEqual(['PDF']); expect(all).toHaveLength(44); expect(all[1]).toEqual(['Date', 'Details', 'Debit', 'Credit', 'Balance']); expect(all[2]).toEqual(['01/12/2026', 'NEFT transfer to someone with a long name', undefined, 9900000.5, 10000]); expect(all[3]).toEqual(['02/12/2026', 'UPI/Asha', 1250, undefined, 11000]);
    await expect(body(page).locator('.pdf-grid tr')).toHaveCount(15); await expect(body(page)).toContainText('and 29 more rows'); await body(page).getByLabel('A sheet for each page').check(); await run(page); const each = rows((await save(page)).bytes, 1); expect(each.names).toEqual(['Page 1', 'Page 2']); expect(each.all).toHaveLength(22);
  });
  test('as CSV too', async ({ page }) => { await open(page, 'pdf-to-excel'); await give(page, ['bank.pdf', await statement(1)]); await pick(page, /format/i, 'CSV'); await pick(page, /format/i, 'Excel'); await page.keyboard.press('Escape'); await run(page); const out = await save(page); expect(out.name).toBe('bank.csv'); expect(out.bytes.toString()).toContain('\r\n02/12/2026,UPI/Asha,"1,250.00",,"11,000.00"\r\n'); });
  test('a scan says that it holds no text', async ({ page }) => { const d = await PDFDocument.create(); d.addPage().drawImage(await d.embedJpg(await fs.readFile(file('photo.jpg')))); await open(page, 'pdf-to-excel'); await give(page, ['scan.pdf', await d.save()]); await run(page); await expect(warn(page)).toContainText('pictures of pages'); await expect(page.locator('.dl-link')).toHaveCount(0); await body(page).getByRole('button', { name: 'Open OCR' }).click(); await expect(page).toHaveURL(/ocr-image-to-text/); });
});

const book = async (words: string[]) => { const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica); for (const w of words) d.addPage([400, 500]).drawText(w, { x: 40, y: 400, size: 16, font }); return d; };
test.describe('comparing PDFs', () => {
  test('a change on a later page is found and marked', async ({ page }) => {
    await open(page, 'compare-pdfs'); await give(page, ['old.pdf', await (await book(['One', 'The price is 100', 'Three'])).save()], ['new.pdf', await (await book(['One', 'The price is 900', 'Three'])).save()]); await run(page, /compare/i); await expect(body(page).locator('.notice')).toHaveText('1 of 3 pages differs. Lines of text: 1 removed, 1 added.'); await expect(body(page).locator('.cmp-pages button')).toHaveCount(1); await expect(body(page).locator('.cmp-pic')).toBeVisible(); await expect(body(page).locator('.is-add mark')).toHaveText('900');
    const red = await body(page).locator('.cmp-pic').evaluate(async (i: HTMLImageElement) => { await i.decode(); const c = new OffscreenCanvas(i.naturalWidth, i.naturalHeight), g = c.getContext('2d')!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 190 && d[k + 1] < 110 && d[k + 2] < 110) n++; return n; }); expect(red).toBeGreaterThan(100);
  });
  test('a page put in does not make the rest look changed', async ({ page }) => { await open(page, 'compare-pdfs'); await give(page, ['old.pdf', await (await book(['One', 'Two', 'Three', 'Four'])).save()], ['new.pdf', await (await book(['One', 'Extra', 'Two', 'Three', 'Four'])).save()]); await run(page, /compare/i); await expect(body(page).locator('.notice')).toContainText('1 of 5 pages differs.'); await expect(body(page).locator('.cmp-pages')).toHaveText('New: 2'); });
  test('what differs only to the eye', async ({ page }) => { const a = await book(['One', 'Two']), b = await book(['One', 'Two']); b.getPage(1).drawRectangle({ x: 200, y: 100, width: 30, height: 30, color: rgb(0, 0.6, 0) }); await open(page, 'compare-pdfs'); await give(page, ['a.pdf', await a.save()], ['b.pdf', await b.save()]); await run(page, /compare/i); await expect(body(page).locator('.notice')).toHaveText('1 of 2 pages differs.'); await expect(body(page).locator('.diff')).toHaveCount(0); });
});

test('page tools keep a form that can be filled in', async ({ page }) => {
  test.slow();
  const f = await heavy(3); for (const slug of ['reverse-pdf-pages', 'rotate-pdf', 'merge-pdfs', 'crop-pdf-pages']) { await open(page, slug); await give(page, ...(slug === 'merge-pdfs' ? [['a.pdf', f], ['b.pdf', f]] : [['a.pdf', f]]) as [string, Uint8Array][]); await run(page); const d = await load((await save(page)).bytes), names = d.getForm().getFields().map((x) => x.getName()); expect(names, slug).toEqual(slug === 'merge-pdfs' ? ['name', 'name 2'] : ['name']); expect(d.getForm().getTextField('name').getText()).toBe('Asha'); await clear(page); }
});

for (const l of ['en', 'hi', 'mr', 'ta', 'de', 'es', 'ml']) test(`on a phone in ${l}, nothing sticks out`, async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 780 }); await page.addInitScript((v) => { if (location.protocol.startsWith('http')) localStorage.setItem('jpxo_locale', v); }, l); const two = [await (await book(['One', 'Two'])).save(), await (await book(['One', '2'])).save()];
  const make: Record<string, () => Promise<void>> = {
    'passport-photo-sheet': async () => { await drop(page, 'tall.jpg'); await expect(body(page).locator('.pass')).toBeVisible(); },
    'compress-pdf': async () => { await give(page, ['a rather long name of a file that goes on and on.pdf', await heavy()]); await body(page).locator('button.btn').click(); await expect(page.locator('.dl-link')).toBeVisible(); },
    'pdf-to-excel': async () => { await give(page, ['bank.pdf', await statement()]); await body(page).locator('button.btn').click(); await expect(body(page).locator('.pdf-grid')).toBeVisible(); },
    'compare-pdfs': async () => { await give(page, ['a.pdf', two[0]], ['b.pdf', two[1]]); await body(page).locator('button.btn').click(); await expect(body(page).locator('.cmp-pic')).toBeVisible(); },
  };
  for (const [slug, go] of Object.entries(make)) {
    await open(page, slug); await go(); await expect(body(page)).not.toContainText(/\bq\.[a-z]/);
    expect(await body(page).evaluate((b) => [...b.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && !e.closest('.diff, .pdf-grid, .hide, .pick-fold') && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => `${e.tagName}.${e.className}`)), slug).toEqual([]);
    if (process.env.SHOTS && l === 'en') { await fs.mkdir('shots', { recursive: true }); await page.waitForTimeout(1500); await page.screenshot({ path: `shots/phone-${slug}.png` }); } await clear(page);
  }
});
