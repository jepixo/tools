import { degrees, PDFDocument, StandardFonts, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import { shown, stampText } from '../parts/pdfPages';

export type Place = 'tl' | 't' | 'tr' | 'bl' | 'b' | 'br';
export type Count = '1' | 'i' | 'I' | 'a' | 'A';
export interface Numbers { is: 'numbers'; /** With {n} and {total} in it. */ text: string; place: Place; first: number; /** Pages at the beginning that get no number. */ skip: number; as: Count; size: number; /** Left and right change places on every other page. */ mirror: boolean }
export interface Bates { is: 'bates'; before: string; after: string; first: number; digits: number; place: Place; size: number }
export interface Water { is: 'watermark'; text: string; logo: Uint8Array | null; colour: string; strength: number; angle: number; size: number; all: boolean; /** Page indexes, or all of them. */ pages: number[] | null }
export type Stamp = Numbers | Bates | Water;

/** A number the way books write it: 4, iv, IV, d or D. */
export function counted(n: number, as: Count): string {
  if (as === '1' || n < 1) return String(n); if (as === 'a' || as === 'A') { let s = '', k = n; while (k > 0) { k--; s = String.fromCharCode(97 + (k % 26)) + s; k = Math.floor(k / 26); } return as === 'A' ? s.toUpperCase() : s; }
  if (n > 3999) return String(n); let s = '', k = n; for (const [v, r] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const) while (k >= v) { s += r; k -= v; } return as === 'I' ? s.toUpperCase() : s;
}
/** What stands on a page, or nothing. */
export function labelOf(s: Numbers | Bates, page: number, total: number, before = 0): string {
  if (s.is === 'bates') return `${s.before}${String(s.first + before + page).padStart(s.digits, '0')}${s.after}`; if (page < s.skip) return '';
  return s.text.replaceAll('{n}', counted(s.first + page - s.skip, s.as)).replaceAll('{total}', counted(total - s.skip + s.first - 1, s.as));
}
const rgbOf = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number];

/** Puts numbers or a watermark on the pages of a PDF, which is changed. `before` says how many pages came in the files before it. */
export async function stamp(doc: PDFDocument, s: Stamp, before = 0) {
  const font: PDFFont = await doc.embedFont(s.is === 'watermark' ? StandardFonts.HelveticaBold : StandardFonts.Helvetica), pages = doc.getPages(), total = pages.length;
  if (s.is !== 'watermark') {
    for (const [i, p] of pages.entries()) {
      const label = labelOf(s, i, total, before); if (!label.trim()) continue; const { width, height, turn, at } = shown(p), line = await stampText(doc, font, label, [0.13, 0.13, 0.13]), size = Math.min(s.size, (width - 48) / line.width(1)), w = line.width(size), edge = Math.max(18, Math.min(width, height) * 0.045);
      let place = s.place as string; if (s.is === 'numbers' && s.mirror && (i - s.skip) % 2 === 1) place = place.replace(/[lr]$/, (c) => (c === 'l' ? 'r' : 'l')); const x = /l$/.test(place) ? edge : /r$/.test(place) ? width - edge - w : (width - w) / 2, y = place[0] === 't' ? height - edge - size * 0.72 : edge; line.draw(p, at(x, y), size, turn, 1);
    }
    return;
  }
  const words = s.text.trim(), logo: PDFImage | null = s.logo ? (s.logo[0] === 0x89 ? await doc.embedPng(s.logo) : await doc.embedJpg(s.logo)) : null; if (!logo && !words) return; const line = logo ? null : await stampText(doc, font, words, rgbOf(s.colour)), some = s.pages && new Set(s.pages), rad = (s.angle * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);
  for (const [i, p] of pages.entries()) {
    if (some && !some.has(i)) continue; const { width, height, turn, at } = shown(p), side = Math.min(width, height);
    // `size` is how wide it is, out of 100 of the page. Turned, it still has to fit.
    let w = (width * s.size) / 100, h = logo ? (w * logo.height) / logo.width : 0, size = 0; if (line) { size = w / line.width(1); h = size * 0.72; } if (s.all) { const k = Math.min(1, (side * 0.45) / Math.max(w, 1)); w *= k; h *= k; size *= k; }
    const bw = Math.abs(w * cos) + Math.abs(h * sin), bh = Math.abs(w * sin) + Math.abs(h * cos), k = Math.min(1, (width * 0.97) / bw, (height * 0.97) / bh); w *= k; h *= k; size *= k;
    const put = (cx: number, cy: number) => { const x = cx - (cos * w) / 2 + (sin * h) / 2, y = cy - (sin * w) / 2 - (cos * h) / 2, o = at(x, y); if (line) line.draw(p, o, size, s.angle + turn, s.strength / 100); else p.drawImage(logo!, { ...o, width: w, height: h, rotate: degrees(s.angle + turn), opacity: s.strength / 100 }); };
    if (!s.all) { put(width / 2, height / 2); continue; }
    const reach = Math.hypot(width, height) / 2 + w, dx = w * 1.35, dy = Math.max(h * 3.2, side * 0.16); for (let v = -Math.ceil(reach / dy) * dy, row = 0; v <= reach; v += dy, row++) for (let u = -Math.ceil(reach / dx) * dx + (row % 2 ? dx / 2 : 0); u <= reach; u += dx) { const cx = width / 2 + u * cos - v * sin, cy = height / 2 + u * sin + v * cos; if (cx > -bw / 2 && cx < width + bw / 2 && cy > -bh / 2 && cy < height + bh / 2) put(cx, cy); }
  }
}
export type { PDFPage };
