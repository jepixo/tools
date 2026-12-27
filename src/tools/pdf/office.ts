import { renderPdfPageToCanvas, type pdfjsLib } from '../../utils/pdfCore';
import { canvasToBlob } from '../../utils/imageCodecs';
import { addCanvas, assets } from '../../studio/assets';
import { documentOf, tableOf, Words, type Look as MarkLook } from '../../studio/io/writing';
import { make, type Cell, type Node, type TextNode } from '../../studio/model';
import { asBlock, para } from '../../studio/written';
import { flowOf, heads, usual, type Bit, type Flow, type Run } from './flow';
import { gather, wordless, type Gathered } from './gather';
import { linesOf } from './tables';

type Pdf = pdfjsLib.PDFDocumentProxy;
/** Called before each page; throws to stop. */
export type Step = (page: number, of: number) => Promise<void> | void;
const pale = (c?: string) => !!c && [1, 3, 5].every((k) => parseInt(c.slice(k, k + 2), 16) > 225);

/** What stands at the same place on most pages, such as a page number or the name of a chapter, is kept once. */
export function repeated(pages: { h: number; bits: Bit[] }[]): Set<Bit> {
  const out = new Set<Bit>(); if (pages.length < 3) return out; const by = new Map<string, { page: number; bit: Bit }[]>();
  pages.forEach((p, page) => p.bits.forEach((bit) => { if (!bit.text.trim() || (bit.y > p.h * 0.09 && bit.y < p.h * 0.915)) return; const k = `${Math.round(bit.y / 4)}|${bit.text.trim().replace(/\d+/g, '#')}`; by.set(k, [...(by.get(k) ?? []), { page, bit }]); }));
  for (const [k, l] of by) if (new Set(l.map((x) => x.page)).size >= Math.max(3, pages.length * 0.6)) { const digits = /\|[\W_]*(page|seite|página|पृष्ठ)?\s*#[\W_]*(of|von|de|\/)?\s*#?[\W_]*$/i.test(k); l.forEach((x, i) => { if (digits || i) out.add(x.bit); }); }
  return out;
}

/** Stands before the names of the letters while the pages are laid out, so that none is looked for on the web, and is taken out at the end. */
const HUSH = '\u2060', plainly = async (blob: Blob, format: 'docx' | 'html') => {
  if (format === 'html') return new Blob([(await blob.text()).replaceAll(HUSH, '')], { type: 'text/html' }); const { default: Zip } = await import('jszip'), z = await Zip.loadAsync(blob);
  for (const f of Object.values(z.files)) if (/\.xml$/.test(f.name)) { const s = await f.async('string'); if (s.includes(HUSH)) z.file(f.name, s.replaceAll(HUSH, '')); } return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: blob.type });
};

/** Word, or a web page: headings, paragraphs, lists, tables and pictures, each as what it is. */
export async function written(doc: Pdf, name: string, format: 'docx' | 'html', step: Step): Promise<{ blob: Blob; counts: { tables: number; pictures: number } }> {
  const had = new Set(assets.keys());
  try {
    const pages: Gathered[] = []; for (let i = 1; i <= doc.numPages; i++) { await step(i, doc.numPages); pages.push(await gather(doc, i, (k) => renderPdfPageToCanvas(doc, i, k))); }
    const again = repeated(pages); for (const p of pages) p.bits = p.bits.filter((b) => !again.has(b));
    const every = pages.map((p) => p.bits), body = usual(every), big = heads(every), blocks: Node[] = [], first = pages[0], counts = { tables: 0, pictures: 0 };
    const inked = every.flat().filter((b) => b.text.trim()), xs = inked.map((b) => b.x).sort((a, b) => a - b), ends = inked.map((b) => b.x + b.w).sort((a, b) => a - b), left = Math.min(110, Math.max(28, xs[Math.floor(xs.length * 0.02)] ?? 72)), right = Math.min(110, Math.max(28, first.w - (ends[Math.floor(ends.length * 0.98)] ?? first.w - 72))), room = first.w - left - right;
    const look = (r: Run, size: number): MarkLook => ({ font: HUSH + (r.font ?? 'Arial'), weight: r.bold ? 700 : undefined, italic: r.italic, fill: pale(r.color) ? undefined : r.color, k: Math.abs(r.size / size - 1) > 0.06 ? Math.round((r.size / size) * 100) / 100 : undefined });
    const text = (f: Extract<Flow, { is: 'text' }>, fresh: boolean): TextNode => {
      const by = new Map<number, number>(); for (const r of f.runs) by.set(r.size, (by.get(r.size) ?? 0) + r.text.length); const size = Math.round([...by].sort((a, b) => b[1] - a[1])[0][0] * 2) / 2, w = new Words(); for (const r of f.runs) w.add(r.text, look(r, size));
      return para(f.level ? (`h${f.level}` as 'h1') : f.list ? 'list' : 'p', w.text, { size, line: 1.25, align: f.align, ...(f.level && { weight: 400 }), ...(f.list && { list: f.list, ...(f.no !== undefined && { first: f.no }) }), ...w.own }, { ...(fresh && { fresh: true }) });
    };
    let short = false;
    for (const p of pages) {
      const flows = flowOf(p.bits, p, body, big, p.pictures); let fresh = short;
      for (const f of flows) {
        if (f.is === 'text') {
          const last = blocks.at(-1); // a sentence that goes on over the page
          if (f === flows[0] && !fresh && last?.type === 'text' && last.block?.is === 'p' && !f.level && !f.list && /[\p{Ll},]$/u.test(last.text) && /^\p{Ll}/u.test(f.runs[0].text)) { const w = new Words(); w.add(`${last.text} `); w.marks = [...(last.marks ?? [])]; for (const r of f.runs) w.add(r.text, look(r, last.size)); blocks[blocks.length - 1] = { ...last, text: w.text, marks: w.marks.length ? w.marks : undefined }; } else blocks.push(text(f, fresh));
        } else if (f.is === 'table') {
          counts.tables++; const size = Math.max(6, Math.min(16, Math.round(usual([f.rows.flat(2).map((r) => ({ ...r, x: 0, y: 0, w: 0, h: 0 }))]) * 2) / 2));
          const cells: Cell[][] = f.rows.map((r) => r.map((c) => { const w = new Words(); for (const x of c) w.add(x.text, look(x, size)); const { weight, italic, fill, font, marks } = w.own; return { t: w.text, ...(weight === 700 && { bold: true }), ...(italic && { italic }), ...(fill && { color: fill as string }), ...(font && { font }), ...(marks && { marks }), ...(/^[-+(₹$€£]*[\d.,]+[%)]*$/.test(w.text.trim()) && { align: 'right' as const }) }; }));
          const t = tableOf(cells, { size, head: cells[0].some((c) => c.bold) && cells.length > 1, pad: 4, line: 1.2 }), k = room / t.cols.reduce((a, b) => a + b, 0); blocks.push({ ...t, cols: t.cols.map((c) => c * k), w: room, block: { ...t.block!, ...(fresh && { fresh: true }) } } as Node);
        } else { counts.pictures++; const s = p.pictures[f.at], k = Math.min(1, room / s.w), a = addCanvas(s.canvas, 'Picture'); blocks.push(asBlock(make.image({ x: 0, y: 0, w: s.w * k, h: s.h * k }, a.id, { name: 'Picture' }), 'image', { ...(fresh && { fresh: true }), ...(Math.abs(s.x + s.w / 2 - p.w / 2) < 12 && s.w < room * 0.9 && { align: 'center' }) })); }
        fresh = false;
      }
      const low = Math.max(0, ...p.bits.map((b) => b.y), ...p.pictures.map((s) => s.y + s.h)); short = low < p.h * 0.72;
    }
    await step(doc.numPages, doc.numPages); const { wordsFile } = await import('../../studio/io/writes'), d = documentOf(name, blocks, { w: first.w, h: first.h, room: [56, right, 56, left] });
    return { blob: await plainly(await wordsFile(d, format, d.pages[0].id, 'all', []), format), counts };
  } finally { for (const k of assets.keys()) if (!had.has(k)) assets.delete(k); }
}

interface Box { x: number; y: number; w: number; size: number; step: number; lines: { bits: Bit[] }[] }
/** Lines that stand under one another make one box of words. */
export function boxes(bits: Bit[]): Box[] {
  const out: Box[] = [], pool = bits.filter((b) => b.text.trim());
  for (const l of linesOf(pool)) for (const c of l.cells) {
    const mine = pool.filter((b) => Math.abs(b.y - l.y) <= Math.max(1.6, Math.min(l.h, b.h) * 0.5) && b.x < c.end + 0.6 && b.x + b.w > c.x - 0.6).sort((a, b) => a.x - b.x); if (!mine.length) continue; const size = Math.max(...mine.map((b) => b.size)), w = c.end - c.x;
    const up = [...out].reverse().find((o) => Math.abs(o.x - c.x) < 2 && Math.abs(o.size - size) < 0.6 && l.y - (o.y + (o.lines.length - 1) * o.step) > 0 && l.y - (o.y + (o.lines.length - 1) * o.step) < size * 1.7 && (o.lines.length < 2 || Math.abs(l.y - (o.y + o.lines.length * o.step)) < size * 0.12));
    if (up) { if (up.lines.length === 1) up.step = l.y - up.y; up.lines.push({ bits: mine }); up.w = Math.max(up.w, w); } else out.push({ x: c.x, y: l.y, w, size, step: size * 1.2, lines: [{ bits: mine }] });
  }
  return out;
}

/** PowerPoint: each page as it looks, with its words on top, ready to change. */
export async function slides(doc: Pdf, step: Step): Promise<Blob> {
  const { default: Pptx } = await import('pptxgenjs'), deck = new Pptx(), one = (await doc.getPage(1)).getViewport({ scale: 1 }), k = Math.min(1, 4032 / Math.max(one.width, one.height)), W = (one.width * k) / 72, H = (one.height * k) / 72; deck.defineLayout({ name: 'PAGE', width: W, height: H }); deck.layout = 'PAGE';
  for (let i = 1; i <= doc.numPages; i++) {
    await step(i, doc.numPages); const p = await gather(doc, i, () => renderPdfPageToCanvas(doc, i, 1), false), s = deck.addSlide(), f = Math.min((W * 72) / p.w, (H * 72) / p.h), ox = (W * 72 - p.w * f) / 2, oy = (H * 72 - p.h * f) / 2, inch = (v: number) => (v * f) / 72;
    const back = await wordless(doc, i, Math.min(2, 2600 / Math.max(p.w, p.h))), px = back.getContext('2d')!.getImageData(0, 0, back.width, back.height).data; let plain = true; for (let q = 0; q < px.length; q += 4) if (px[q] < 252 || px[q + 1] < 252 || px[q + 2] < 252) { plain = false; break; }
    if (!plain) { const png = await canvasToBlob(back, 'image/png'), blob = png.size < 350_000 ? png : await canvasToBlob(back, 'image/jpeg', 0.88), data = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(blob); }); s.addImage({ data, x: ox / 72, y: oy / 72, w: inch(p.w), h: inch(p.h) }); } back.width = 0;
    const look = (b: Bit) => ({ fontSize: Math.max(1, Math.round(b.size * f * 10) / 10), fontFace: b.font ?? 'Arial', bold: !!b.bold, italic: !!b.italic, color: (b.color ?? '#000000').slice(1).toUpperCase() });
    for (const b of boxes(p.bits)) {
      const runs = b.lines.flatMap(({ bits }, n) => bits.map((t, at) => { const next = bits[at + 1], gap = next ? next.x - t.x - t.w : 0; return { text: t.text + (next && gap > t.size * 0.12 && !/\s$/.test(t.text) && !/^\s/.test(next.text) ? ' ' : ''), options: { ...look(t), breakLine: at === bits.length - 1 && n < b.lines.length - 1 } }; }));
      s.addText(runs, { x: ox / 72 + inch(b.x), y: oy / 72 + inch(b.y - b.size * 0.95), w: inch(b.w * 1.04 + b.size * 0.4), h: inch((b.lines.length - 1) * b.step + b.size * 1.25), margin: 0, valign: 'top', wrap: false, fit: 'none', ...(b.lines.length > 1 && { lineSpacing: Math.round(b.step * f * 10) / 10 }) });
    }
    for (const b of p.tilted) { const r = (b.deg * Math.PI) / 180, h = b.size * 1.2, cx = b.x + (Math.cos(r) * b.w) / 2 + Math.sin(r) * b.size * 0.35, cy = b.y + (Math.sin(r) * b.w) / 2 - Math.cos(r) * b.size * 0.35; s.addText(b.text, { ...look(b), x: ox / 72 + inch(cx - b.w / 2), y: oy / 72 + inch(cy - h / 2), w: inch(b.w), h: inch(h), margin: 0, align: 'center', valign: 'middle', wrap: false, rotate: (Math.round(b.deg) + 360) % 360 }); }
  }
  return (await deck.write({ outputType: 'blob' })) as Blob;
}
