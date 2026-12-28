import { degrees, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, PDFStream, pushGraphicsState, popGraphicsState, concatTransformationMatrix, drawObject, rgb, type PDFObject, type PDFPage } from 'pdf-lib';
import { embedShown, shown } from '../parts/pdfPages';

export const MM = 72 / 25.4;
export const PAPERS = { A3: [841.89, 1190.55], A4: [595.28, 841.89], A5: [419.53, 595.28], Letter: [612, 792], Legal: [612, 1008] } as const;
export type Paper = keyof typeof PAPERS;

/** Pages as people write them: “1-3, 5”. `list` holds page indexes. */
export function rangeOf(list: number[]): string { const l = [...new Set(list)].sort((a, b) => a - b), out: string[] = []; for (let i = 0; i < l.length;) { let j = i; while (l[j + 1] === l[j] + 1) j++; out.push(i === j ? `${l[i] + 1}` : j === i + 1 ? `${l[i] + 1}, ${l[j] + 1}` : `${l[i] + 1}-${l[j] + 1}`); i = j + 1; } return out.join(', '); }

/** Draws what lies over the pages, such as form fields, highlights and signatures, onto them. Without this it would be lost when a page is drawn onto another one. */
export function burn(doc: PDFDocument) {
  const N = (s: string) => PDFName.of(s), c = doc.context, nums = (a: unknown) => (a instanceof PDFArray ? a.asArray().map((x) => { const n = c.lookup(x); return n instanceof PDFNumber ? n.asNumber() : 0; }) : []);
  for (const page of doc.getPages()) {
    const list = c.lookup(page.node.get(N('Annots'))); if (!(list instanceof PDFArray)) continue; const ops = [];
    for (const a of list.asArray()) {
      const d = c.lookup(a); if (!(d instanceof PDFDict)) continue; const kind = d.get(N('Subtype')), flags = c.lookup(d.get(N('F'))), hidden = flags instanceof PDFNumber && (flags.asNumber() & (2 | 32)) !== 0; if (hidden || kind === N('Popup') || kind === N('Link')) continue;
      const ap = c.lookup(d.get(N('AP'))); if (!(ap instanceof PDFDict)) continue; let ref: PDFObject | undefined = ap.get(N('N')), look = c.lookup(ref); if (look instanceof PDFDict && !(look instanceof PDFStream)) { const as = d.get(N('AS')); ref = as instanceof PDFName ? look.get(as) : undefined; look = c.lookup(ref); }
      if (!(look instanceof PDFStream)) continue; if (!(ref instanceof PDFRef)) ref = c.register(look); const dict = look.dict, form = ref as PDFRef, [x1, y1, x2, y2] = nums(c.lookup(d.get(N('Rect')))), [l, b, r, t] = nums(c.lookup(dict.get(N('BBox')))), m = nums(c.lookup(dict.get(N('Matrix')))), [ma, mb, mc, md, me, mf] = m.length === 6 ? m : [1, 0, 0, 1, 0, 0]; if (x2 === undefined || t === undefined) continue;
      const pts = [[l, b], [r, b], [r, t], [l, t]].map(([x, y]) => [ma * x + mc * y + me, mb * x + md * y + mf]), bx = Math.min(...pts.map((p) => p[0])), by = Math.min(...pts.map((p) => p[1])), bw = Math.max(...pts.map((p) => p[0])) - bx, bh = Math.max(...pts.map((p) => p[1])) - by; if (!(bw > 0) || !(bh > 0)) continue;
      const sx = Math.abs(x2 - x1) / bw, sy = Math.abs(y2 - y1) / bh; dict.set(N('Type'), N('XObject')); dict.set(N('Subtype'), N('Form')); const name = page.node.newXObject('Over', form);
      ops.push(pushGraphicsState(), concatTransformationMatrix(sx, 0, 0, sy, Math.min(x1, x2) - bx * sx, Math.min(y1, y2) - by * sy), drawObject(name), popGraphicsState());
    }
    if (ops.length) page.pushOperators(...ops); page.node.delete(N('Annots'));
  }
  doc.catalog.delete(N('AcroForm'));
}

/** How many pages stand side by side and under one another on a sheet, and which way it lies, so that they come out as large as they can. */
export function laid(n: number, page: { w: number; h: number }, paper: readonly [number, number], gap: number, /** The paper stays as it lies. */ fixed = false): { cols: number; rows: number; w: number; h: number } {
  let best = { cols: 1, rows: n, w: paper[0], h: paper[1] }, most = 0;
  for (const [w, h] of fixed ? [paper] : [paper, [paper[1], paper[0]]]) for (let cols = 1; cols <= n; cols++) { if (n % cols) continue; const rows = n / cols, k = Math.min((w - gap * (cols + 1)) / cols / page.w, (h - gap * (rows + 1)) / rows / page.h); if (k > most + 1e-6) { most = k; best = { cols, rows, w, h }; } }
  return best;
}
/** The order of pages for a booklet: sheets printed on both sides, put in a pile and folded in the middle. -1 is an empty page. */
export function booklet(count: number): number[] { const n = Math.ceil(count / 4) * 4, out: number[] = [], at = (i: number) => (i < count ? i : -1); for (let s = 0; s < n / 2; s += 2) out.push(at(n - 1 - s), at(s), at(s + 1), at(n - 2 - s)); return out; }

export interface Sheets { each: number; paper: Paper; gap: number; lines: boolean; booklet: boolean }
/** Several pages on each sheet. */
export async function sheets(src: PDFDocument, o: Sheets): Promise<PDFDocument> {
  burn(src); const out = await PDFDocument.create(), pages = src.getPages(), draw = await embedShown(out, pages), first = shown(pages[0]), n = o.booklet ? 2 : o.each, order = o.booklet ? booklet(pages.length) : pages.map((_, i) => i), gap = o.gap * MM, l = laid(n, { w: first.width, h: first.height }, PAPERS[o.paper], o.booklet ? 0 : gap), edge = o.booklet ? 0 : gap;
  if (o.booklet) Object.assign(l, { cols: 2, rows: 1, w: PAPERS[o.paper][1], h: PAPERS[o.paper][0] }); const cw = (l.w - edge * (l.cols + 1)) / l.cols, ch = (l.h - edge * (l.rows + 1)) / l.rows;
  for (let i = 0; i < order.length; i += n) {
    const sheet = out.addPage([l.w, l.h]);
    for (let j = 0; j < n && i + j < order.length; j++) {
      const p = order[i + j]; if (p < 0) continue; const c = j % l.cols, r = Math.floor(j / l.cols), cell = { x: edge + c * (cw + edge), y: l.h - (r + 1) * (ch + edge), width: cw, height: ch }; draw[p](sheet, cell);
      if (o.lines) { const s = shown(pages[p]), k = Math.min(cw / s.width, ch / s.height), w = s.width * k, h = s.height * k; sheet.drawRectangle({ x: cell.x + (cw - w) / 2, y: cell.y + (ch - h) / 2, width: w, height: h, borderColor: rgb(0.55, 0.55, 0.55), borderWidth: 0.6 }); }
    }
  }
  return out;
}

/** All pages on one kind of paper. A sideways page gets sideways paper. */
export async function resized(src: PDFDocument, paper: readonly [number, number], margin: number): Promise<PDFDocument> {
  burn(src); const out = await PDFDocument.create(), pages = src.getPages(), draw = await embedShown(out, pages), [a, b] = [Math.min(...paper), Math.max(...paper)], square = a === b;
  pages.forEach((p, i) => { const s = shown(p), [w, h] = square ? paper : s.width > s.height * 1.02 ? [b, a] : [a, b], m = Math.min(margin, w / 3, h / 3); draw[i](out.addPage([w, h]), { x: m, y: m, width: w - m * 2, height: h - m * 2 }); }); return out;
}

export interface Edges { t: number; r: number; b: number; l: number }
/** Hides what lies outside these margins, as the page is seen. At least a small piece of every page stays. */
export function cropped(page: PDFPage, m: Edges) {
  const s = shown(page), fit = (a: number, b: number, of: number) => { const x = Math.max(0, a), y = Math.max(0, b), k = Math.min(1, (of - Math.min(24, of)) / Math.max(1e-6, x + y)); return [x * k, y * k]; }, [l, r] = fit(m.l, m.r, s.width), [t, b] = fit(m.t, m.b, s.height), p = s.at(l, b), q = s.at(s.width - r, s.height - t);
  page.setCropBox(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(p.x - q.x), Math.abs(p.y - q.y));
}
export const turnBy = (page: PDFPage, by: number) => page.setRotation(degrees((((page.getRotation().angle + by) % 360) + 360) % 360));

/** The share of a page that is printed on. The color of the paper itself and single specks of dust do not count. `box` is where the print lies, from 0 to 1. */
export function printed(px: Uint8ClampedArray, w: number, h: number): { ink: number; box: { x: number; y: number; w: number; h: number } | null } {
  const l = new Uint8Array(w * h), many = new Uint32Array(256); for (let i = 0; i < l.length; i++) { const v = (px[i * 4] * 77 + px[i * 4 + 1] * 151 + px[i * 4 + 2] * 28) >> 8; l[i] = v; many[v]++; }
  let paper = 255, sum = 0; for (let v = 255; v >= 0; v--) { sum += many[v]; if (sum > l.length * 0.35) { paper = v; break; } } const low = paper - Math.max(14, paper * 0.09), dark = (i: number) => l[i] < low; let ink = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!dark(i)) continue; let near = 0; for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) if (dark(j)) near++; if (near < 2) continue; ink++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { ink: ink / Math.max(1, l.length), box: x1 < 0 ? null : { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h } };
}
/** Nothing but dust: less than a single short word. */
export const BLANK = 0.00006;

/** As many pages in each part as fit under a size. `size` says how large pages from one to another come out. A page too large on its own goes alone. */
export async function partsUnder<T extends { length: number }>(total: number, most: number, make: (from: number, count: number) => Promise<T>): Promise<{ from: number; count: number; made: T; over: boolean }[]> {
  const out: { from: number; count: number; made: T; over: boolean }[] = []; let guess = 1;
  for (let from = 0; from < total;) {
    const left = total - from; let fits = 0, best: T | null = null, over = left + 1, n = Math.min(left, guess);
    // The part before is a good guess for this one; from there it doubles up, then halves the gap.
    for (;;) { const m = await make(from, n); if (m.length <= most) { fits = n; best = m; } else over = n; if (fits === left || over - fits <= 1) break; n = over > left ? Math.min(left, fits * 2) : Math.max(1, (fits + over) >> 1); if (n === fits) break; }
    if (!best) { best = await make(from, 1); fits = 1; } out.push({ from, count: fits, made: best, over: best.length > most }); from += fits; guess = fits;
  }
  return out;
}

