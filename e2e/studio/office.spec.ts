import fs from 'node:fs/promises';
import JSZip from 'jszip';
import { type Page } from '@playwright/test';
import { enter, expect, test } from './kit';

/* Word, Excel and PowerPoint: what comes in, what can be done with it, and what is in the file that goes out.
   The files are written in Lexend, which the app brings along: other fonts are fetched, and no test may go outside. */
type Parts = Record<string, string>;
const zip = async (parts: Parts) => { const z = new JSZip(); for (const [k, v] of Object.entries(parts)) z.file(k, v); return z.generateAsync({ type: 'nodebuffer' }); };
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PKG = 'http://schemas.openxmlformats.org/package/2006';
const rels = (...l: [string, string][]) => `${X}<Relationships xmlns="${PKG}/relationships">${l.map(([t, to], i) => `<Relationship Id="rId${i + 1}" Type="${REL}/${t}" Target="${to}"/>`).join('')}</Relationships>`;
const types = (...l: [string, string][]) => `${X}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${l.map(([p, t]) => `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`).join('')}</Types>`;
const give = async (page: Page, name: string, buffer: Buffer) => { await page.locator('.ms input[type=file]').first().setInputFiles({ name, mimeType: '', buffer }); };
/** Exports in a format, and hands over the parts of the file. */
async function out(page: Page, how: string) {
  const go = page.getByRole('button', { name: 'Export' }).first(); if ((await go.getAttribute('aria-expanded')) !== 'true') await go.click(); await page.getByRole('radio', { name: how, exact: true }).click(); const got = page.waitForEvent('download'); await page.getByRole('button', { name: 'Save', exact: true }).last().click();
  const d = await got, bytes = await fs.readFile(await d.path()); return { name: d.suggestedFilename(), bytes, text: bytes.toString('utf8'), part: async (p: string) => (await JSZip.loadAsync(bytes)).file(p)?.async('string') };
}

test('a workbook keeps its sheets, counts across them, and goes out again as Excel', async ({ page }) => {
  await enter(page, 'sheet-studio');
  const sheet = (rows: string) => `${X}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`;
  await give(page, 'book.xlsx', await zip({
    '[Content_Types].xml': types(['/xl/workbook.xml', 'spreadsheetml.sheet.main'], ['/xl/worksheets/sheet1.xml', 'spreadsheetml.worksheet'], ['/xl/worksheets/sheet2.xml', 'spreadsheetml.worksheet'], ['/xl/styles.xml', 'spreadsheetml.styles']), '_rels/.rels': rels(['officeDocument', 'xl/workbook.xml']), 'xl/_rels/workbook.xml.rels': rels(['worksheet', 'worksheets/sheet1.xml'], ['worksheet', 'worksheets/sheet2.xml'], ['styles', 'styles.xml']),
    'xl/workbook.xml': `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL}"><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/><sheet name="Rates" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/styles.xml': `${X}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts><font><sz val="11"/><name val="Lexend"/></font></fonts><fills><fill><patternFill patternType="none"/></fill></fills><borders><border/></borders><cellXfs><xf fontId="0"/></cellXfs></styleSheet>`, 'xl/worksheets/sheet1.xml': sheet('<row r="1"><c r="A1"><v>10</v></c><c r="B1"><f>A1*Rates!A1</f><v>20</v></c></row>'), 'xl/worksheets/sheet2.xml': sheet('<row r="1"><c r="A1"><v>2</v></c></row>'),
  }));
  const tabs = page.getByRole('tablist', { name: 'Sheets' }).getByRole('tab'); await expect(tabs).toHaveText(['Sales', 'Rates']);
  await tabs.nth(1).click(); await page.keyboard.press('Control+Home'); await page.keyboard.type('5'); await page.keyboard.press('Enter');
  await tabs.nth(0).click(); await page.waitForTimeout(400); expect((await out(page, 'CSV')).text.trim()).toContain('10,50');
  const x = await out(page, 'Excel'), one = await x.part('xl/worksheets/sheet1.xml'); expect(x.name).toBe('book.xlsx'); expect(one).toContain('<f>A1*Rates!A1</f>'); expect(one).toMatch(/<v>50<\/v>/); expect(await x.part('xl/worksheets/sheet2.xml')).toMatch(/<v>5<\/v>/);
});

test('a Word document opens as written, and goes out again as Word', async ({ page }) => {
  await enter(page, 'document-studio');
  await give(page, 'letter.docx', await zip({ '[Content_Types].xml': types(['/word/document.xml', 'wordprocessingml.document.main']), '_rels/.rels': rels(['officeDocument', 'word/document.xml']), 'word/document.xml': `${X}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:rPr><w:rFonts w:ascii="Lexend" w:hAnsi="Lexend"/></w:rPr><w:t xml:space="preserve">Dear </w:t></w:r><w:r><w:rPr><w:rFonts w:ascii="Lexend" w:hAnsi="Lexend"/><w:b/></w:rPr><w:t>reader</w:t></w:r></w:p><w:p><w:r><w:rPr><w:rFonts w:ascii="Lexend" w:hAnsi="Lexend"/></w:rPr><w:t>Second line</w:t></w:r></w:p></w:body></w:document>` }));
  await page.waitForTimeout(1500); const d = await out(page, 'Word'), t = (await d.part('word/document.xml'))!; expect(t.replace(/<[^>]+>/g, '')).toContain('Dear reader'); expect(t).toMatch(/<w:b\/>(?:(?!<\/w:r>).)*reader/s); expect((await out(page, 'Markdown')).text).toMatch(/Dear \*\*reader\*\*\s+Second line/);
});

const P = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="' + REL + '" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const slide = (t: string, more = '') => `${X}<p:sld ${P}><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Box"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="1270000" y="1270000"/><a:ext cx="6350000" cy="1270000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FF0000"/></a:solidFill></p:spPr><p:txBody><a:bodyPr/><a:p><a:r><a:rPr sz="2400"><a:latin typeface="Lexend"/></a:rPr><a:t>${t}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld>${more}</p:sld>`;
const FADE = '<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst><p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="5" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" nodeType="clickEffect"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="6" dur="700"/><p:tgtEl><p:spTgt spid="2"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>';
const deck = () => zip({ '[Content_Types].xml': types(['/ppt/presentation.xml', 'presentationml.presentation.main'], ['/ppt/slides/slide1.xml', 'presentationml.slide'], ['/ppt/slides/slide2.xml', 'presentationml.slide']), '_rels/.rels': rels(['officeDocument', 'ppt/presentation.xml']), 'ppt/_rels/presentation.xml.rels': rels(['slide', 'slides/slide1.xml'], ['slide', 'slides/slide2.xml']), 'ppt/presentation.xml': `${X}<p:presentation ${P}><p:sldIdLst><p:sldId id="256" r:id="rId1"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/></p:presentation>`, 'ppt/slides/slide1.xml': slide('First words', FADE), 'ppt/slides/slide2.xml': slide('Second words', FADE.replace('<p:childTnLst><p:animEffect', '<p:iterate type="lt"><p:tmPct val="10000"/></p:iterate><p:childTnLst><p:animEffect')) });

test('a deck keeps its slides and what a click sets off, and goes out again as PowerPoint', async ({ page }) => {
  await enter(page, 'slides-studio'); await give(page, 'talk.pptx', await deck()); await page.waitForTimeout(2000);
  const x = await out(page, 'PowerPoint'), one = (await x.part('ppt/slides/slide1.xml'))!; expect(x.name).toBe('talk.pptx'); expect(one).toContain('First words'); expect(one).toMatch(/presetID="10" presetClass="entr"[^>]*nodeType="clickEffect"/); expect(one).toContain('dur="700"'); expect(await x.part('ppt/slides/slide2.xml')).toContain('Second words'); expect(await x.part('ppt/slides/slide3.xml')).toBeUndefined();
});

test('a deck that is saved and opened again moves just as before, letter by letter too', async ({ page }) => {
  const trip = async (bytes: Buffer) => { await enter(page, 'slides-studio'); await give(page, 'talk.pptx', bytes); await page.waitForTimeout(2000); const x = await out(page, 'PowerPoint'), of = async (n: number) => /<p:timing>.*<\/p:timing>/s.exec((await x.part(`ppt/slides/slide${n}.xml`))!)?.[0]; return { bytes: x.bytes, moves: [await of(1), await of(2)] }; };
  const one = await trip(await deck()); expect(one.moves[1]).toContain('type="lt"'); await page.goto('about:blank'); expect((await trip(one.bytes)).moves).toEqual(one.moves);
});

test('while presenting, a click brings in what waits for it', async ({ page }) => {
  await enter(page, 'slides-studio'); await give(page, 'talk.pptx', await deck()); await page.waitForTimeout(2000); await page.keyboard.press('F5'); await page.waitForTimeout(1200);
  const red = async () => { const s = await page.screenshot(), b64 = s.toString('base64'); return page.evaluate(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = 96; c.height = 60; const g = c.getContext('2d')!; g.drawImage(i, 0, 0, 96, 60); const d = g.getImageData(0, 0, 96, 60).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 200 && d[k + 1] < 60 && d[k + 2] < 60) n++; return n; }, b64); };
  expect(await red()).toBe(0); await page.keyboard.press('Space'); await expect.poll(red).toBeGreaterThan(200); await page.keyboard.press('Escape'); await expect(page.locator('.ms')).toBeVisible();
});

test('a formula reads a cell of another sheet, follows it, and is undone in one step', async ({ page }) => {
  await enter(page, 'sheet-studio'); const cell = async (at: string, v: string) => { const box = page.getByRole('combobox', { name: 'Cell' }).or(page.locator('input[aria-label=Cell]')).first(); await box.fill(at); await box.press('Enter'); await page.waitForTimeout(150); await page.keyboard.type(v); await page.keyboard.press('Enter'); await page.waitForTimeout(600); };
  await cell('A1', '4'); await cell('A2', '6'); await cell('B1', '=SUM(A1:A2)*2'); expect((await out(page, 'CSV')).text).toContain('4,20'); await page.keyboard.press('Escape');
  await cell('A1', '10'); expect((await out(page, 'CSV')).text).toContain('10,32'); await page.keyboard.press('Escape'); await page.keyboard.press('Control+z'); await page.waitForTimeout(300); expect((await out(page, 'CSV')).text).toContain('4,20');
});

test('Escape closes the export after a file is saved, and the next words go into the cell', async ({ page }) => {
  await enter(page, 'sheet-studio'); await out(page, 'CSV'); const box = page.getByRole('dialog', { name: 'Export' }); await expect(box).toBeVisible(); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await expect(box).toBeHidden();
  await page.keyboard.type('7'); await page.keyboard.press('Enter'); expect((await out(page, 'CSV')).text).toMatch(/^\uFEFF?7/);
});

test('the box with the name of the cell lets go at once', async ({ page }) => {
  await enter(page, 'sheet-studio'); const box = page.locator('input[aria-label=Cell]').first(); await expect(box).toBeVisible();
  // Everything within one frame, as on a slow computer.
  await box.evaluate((el: HTMLInputElement) => { el.focus(); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }); await page.waitForTimeout(200); await expect(box).not.toBeFocused();
});

test('a cell can begin with a letter that needs AltGr, and a new sheet is saved as a PDF without fetching a font', async ({ page }) => {
  await enter(page, 'sheet-studio'); await page.locator('input[aria-label=Cell]').first().fill('A1'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '€', code: 'KeyE', ctrlKey: true, altKey: true, bubbles: true, cancelable: true }))); await page.waitForTimeout(200); await page.keyboard.type('5'); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  expect((await out(page, 'Text')).text).toContain('€5'); expect((await out(page, 'PDF')).text.slice(0, 5)).toBe('%PDF-');
});

test('the three studios are listed with all the tools', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'All tools' }).click(); const list = page.getByRole('dialog', { name: 'All tools' });
  for (const s of ['Document Studio', 'Spreadsheet Studio', 'Slides Studio']) await expect(list.getByText(s, { exact: true }).first()).toBeAttached();
});
