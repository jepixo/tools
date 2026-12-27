import JSZip from 'jszip';
import { writePsdBuffer } from 'ag-psd';
import * as D from 'docx';
import { PDFDocument, rgb } from 'pdf-lib';
import * as X from 'xlsx';

/* Office files made on the spot, so that nothing has to be downloaded. */
export type Made = { name: string; bytes: Buffer };
/** A Word document with a heading, paragraphs, a table and a list, and a second page. */
export async function word(name = 'report.docx', paragraphs = 12): Promise<Made> {
  const p = (t: string, o: Partial<D.IParagraphOptions> = {}) => new D.Paragraph({ ...o, children: [new D.TextRun(t)] }), cell = (t: string) => new D.TableCell({ children: [p(t)] });
  const doc = new D.Document({ sections: [{ children: [p('Quarterly report', { heading: D.HeadingLevel.HEADING_1 }), ...Array.from({ length: paragraphs }, (_, i) => p(`Paragraph ${i + 1} about the harvest of apples.`)), new D.Table({ rows: [0, 1].map((r) => new D.TableRow({ children: [0, 1, 2].map((c) => cell(`R${r + 1}C${c + 1}`)) })) }), p('A pear', { bullet: { level: 0 } }), p('The last page', { pageBreakBefore: true })] }] });
  return { name, bytes: await D.Packer.toBuffer(doc) };
}
/** A workbook with formulas, a zip code that begins with zeros, two sheets and a merged cell. */
export function book(name = 'book.xlsx', rows = 60): Made {
  const kind = name.split('.').pop() as 'xlsx', w = X.utils.book_new(), a = X.utils.aoa_to_sheet([['Item', 'Qty', 'Price', 'Total'], ...Array.from({ length: rows }, (_, i) => [`Thing ${i + 1}`, i + 1, 1.5, (i + 1) * 1.5])]);
  for (let r = 2; r <= rows + 1; r++) a[`D${r}`] = { t: 'n', f: `B${r}*C${r}`, v: (r - 1) * 1.5 }; a.F1 = { t: 's', v: 'Sum' }; a.F2 = { t: 'n', f: `SUM(D2:D${rows + 1})`, v: (rows * (rows + 1) / 2) * 1.5 }; a['!ref'] = `A1:F${rows + 1}`; a['!merges'] = [{ s: { r: 4, c: 4 }, e: { r: 5, c: 5 } }]; a.E5 = { t: 's', v: 'Merged' };
  const b = X.utils.aoa_to_sheet([['Zip', 'Name'], ['00123', 'Smith, "Jo"'], ['04567', 'हिन्दी']]); X.utils.book_append_sheet(w, a, 'Sales'); X.utils.book_append_sheet(w, b, 'Codes'); return { name, bytes: Buffer.from(X.write(w, { type: 'buffer', bookType: kind })) };
}
/** A presentation; every other slide has something for the speaker. */
export async function deck(name = 'deck.pptx', slides = 4): Promise<Made> {
  const z = new JSZip(), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', N = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006';
  const rels = (l: [string, string, string][]) => `${H}<Relationships xmlns="${PK}/relationships">${l.map(([id, type, to]) => `<Relationship Id="${id}" Type="${R}/${type}" Target="${to}"/>`).join('')}</Relationships>`, list = Array.from({ length: slides }, (_, i) => i + 1), text = (t: string) => t.split('\n').map((l) => `<a:p><a:r><a:rPr lang="en-US" sz="4000"/><a:t>${l}</a:t></a:r></a:p>`).join('');
  const shape = (id: number, t: string, y: number, ph = '') => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="T${id}"/><p:cNvSpPr/><p:nvPr>${ph}</p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="600000" y="${y}"/><a:ext cx="8000000" cy="1200000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/>${text(t)}</p:txBody></p:sp>`, tree = (x: string) => `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${x}</p:spTree></p:cSld>`;
  z.file('[Content_Types].xml', `${H}<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>${list.map((i) => `<Override PartName="/ppt/slides/slide${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels', rels([['r1', 'officeDocument', 'ppt/presentation.xml']])); z.file('ppt/presentation.xml', `${H}<p:presentation ${N}><p:sldIdLst>${list.map((i) => `<p:sldId id="${255 + i}" r:id="s${i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`); z.file('ppt/_rels/presentation.xml.rels', rels(list.map((i) => [`s${i}`, 'slide', `slides/slide${i}.xml`])));
  for (const i of list) { z.file(`ppt/slides/slide${i}.xml`, `${H}<p:sld ${N}>${tree(shape(2, `Slide number ${i}`, 500000) + `<p:sp><p:nvSpPr><p:cNvPr id="9" name="Box"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="6000000" y="3000000"/><a:ext cx="2000000" cy="1500000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="E03030"/></a:solidFill></p:spPr></p:sp>`)}</p:sld>`); if (i % 2) { z.file(`ppt/slides/_rels/slide${i}.xml.rels`, rels([['n', 'notesSlide', `../notesSlides/notesSlide${i}.xml`]])); z.file(`ppt/notesSlides/notesSlide${i}.xml`, `${H}<p:notes ${N}>${tree(shape(3, `Say hello ${i}\nThen breathe &amp; go`, 0, '<p:ph type="body" idx="1"/>'))}</p:notes>`); } }
  return { name, bytes: await z.generateAsync({ type: 'nodebuffer' }) };
}
export const RTF: Made = { name: 'letter.rtf', bytes: Buffer.from('{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}\\f0\\fs24 Dear {\\b reader},\\par this is an old letter with caf\\\'e9.\\par}') };
export const CSV: Made = { name: 'people.csv', bytes: Buffer.from('Zip,Name,Amount\r\n00123,"Smith, John",1234567890123456789\r\n04567,"She said ""hi""",12.50\r\n') };
export const MD: Made = { name: 'readme.md', bytes: Buffer.from('# Hello\n\nSome **bold** text and a [link](https://example.com).\n\n- one\n- two\n\n| a | b |\n|---|---|\n| 1 | 2 |\n') };
export const HTML: Made = { name: 'site.html', bytes: Buffer.from('<html><body><h1>Title here</h1><p>A <b>strong</b> word.</p><script>window.hacked = 1</script><img src=x onerror="window.hacked=1"></body></html>') };
export const SVG: Made = { name: 'two.svg', bytes: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><rect x="20" y="20" width="80" height="80" fill="#e03030"/><circle cx="110" cy="60" r="40" fill="#3030e0"/></svg>') };
/** An Illustrator file is a PDF inside: a red triangle and a blue box. */
export async function ai(name = 'art.ai'): Promise<Made> { const d = await PDFDocument.create(), p = d.addPage([200, 120]); p.drawSvgPath('M 0 0 L 60 0 L 30 60 Z', { x: 20, y: 100, color: rgb(0.88, 0.19, 0.19) }); p.drawRectangle({ x: 120, y: 30, width: 50, height: 50, color: rgb(0.19, 0.19, 0.88) }); return { name, bytes: Buffer.from(await d.save()) }; }
/** A Photoshop file with two layers. */
export function psd(name = 'layers.psd'): Made { const fill = (w: number, h: number, c: number[]) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4).map((_, i) => c[i % 4]) }); return { name, bytes: writePsdBuffer({ width: 120, height: 80, imageData: fill(120, 80, [224, 48, 48, 255]), children: [{ name: 'Red', left: 0, top: 0, imageData: fill(120, 80, [224, 48, 48, 255]) }, { name: 'Blue', left: 40, top: 20, imageData: fill(40, 40, [48, 48, 224, 255]) }] }) }; }
