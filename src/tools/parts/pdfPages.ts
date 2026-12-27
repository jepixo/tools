import { degrees, PDFDocument, PDFFont, PDFPage, rgb } from 'pdf-lib';
import type { pdfjsLib } from '../../utils/pdfCore';
import { canvasToBlob } from '../../utils/imageCodecs';

type Say = (key: any, params?: any) => string;

/** What went wrong with a PDF, in words that say what to do about it. */
export function pdfTrouble(e: any, t: Say, otherwise: string): string {
  const said = String(e?.message ?? '');
  if (e?.name === 'PasswordException' || /encrypted/i.test(said)) return t('pdf.encryptedInput');
  if (e?.name === 'InvalidPDFException' || /parse|invalid pdf|pdf header|file is empty|traverse/i.test(said)) return t('pdf.unreadable');
  return said || otherwise;
}

/** The text of a page, with its line breaks. */
export async function pageText(doc: pdfjsLib.PDFDocumentProxy, number: number): Promise<string> {
  const { items } = await (await doc.getPage(number)).getTextContent();
  return items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : '') : '')).join('').trim();
}

/** Each piece of text on a page and where it stands, seen the way a reader turns the page, from the top down. */
export async function pagePieces(doc: pdfjsLib.PDFDocumentProxy, number: number) {
  const page = await doc.getPage(number), v = page.getViewport({ scale: 1 }).transform, { items } = await page.getTextContent();
  return items.flatMap((it) => { if (!('str' in it) || !it.str.trim()) return []; const [a, b, c, d, e, f] = it.transform; return [{ text: it.str, x: v[0] * e + v[2] * f + v[4], y: v[1] * e + v[3] * f + v[5], w: it.width, h: Math.hypot(c, d) || Math.hypot(a, b) || 10 }]; });
}

const turnOf = (page: PDFPage) => ((page.getRotation().angle % 360) + 360) % 360;

/** The page as a reader shows it: its size, and where a point of that view lies on the page itself. */
export function shown(page: PDFPage) {
  const { x, y, width: w, height: h } = page.getCropBox(), turn = turnOf(page), side = turn % 180 !== 0;
  const at = (vx: number, vy: number) => {
    const [px, py] = turn === 90 ? [w - vy, vx] : turn === 180 ? [w - vx, h - vy] : turn === 270 ? [vy, h - vx] : [vx, vy];
    return { x: x + px, y: y + py };
  };
  return { width: side ? h : w, height: side ? w : h, turn, at };
}

/** Pages of another PDF made ready to draw as they are shown; nothing for a page with nothing on it. */
export async function embedShown(out: PDFDocument, pages: PDFPage[]) {
  const full = pages.filter((p) => p.node.Contents());
  const boxes = full.map((p) => { const b = p.getCropBox(); return { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height }; });
  const made = full.length ? await out.embedPages(full, boxes) : [];
  return pages.map((page) => {
    const emb = made[full.indexOf(page)], { width, height, turn } = shown(page);
    return (sheet: PDFPage, cell: { x: number; y: number; width: number; height: number }) => {
      if (!emb) return;
      const s = Math.min(cell.width / width, cell.height / height), w = width * s, h = height * s;
      const x = cell.x + (cell.width - w) / 2, y = cell.y + (cell.height - h) / 2;
      const [ox, oy] = turn === 90 ? [0, h] : turn === 180 ? [w, h] : turn === 270 ? [w, 0] : [0, 0];
      sheet.drawPage(emb, { x: x + ox, y: y + oy, width: emb.width * s, height: emb.height * s, rotate: degrees(-turn) });
    };
  });
}

/** A line of text to stamp on pages. The PDF's own font covers Latin letters; anything else goes in as a picture. */
export async function stampText(doc: PDFDocument, font: PDFFont, text: string, shade: number) {
  try {
    font.encodeText(text);
    return {
      width: (size: number) => font.widthOfTextAtSize(text, size),
      draw: (page: PDFPage, at: { x: number; y: number }, size: number, angle: number, opacity: number) => page.drawText(text, { ...at, size, font, color: rgb(shade, shade, shade), opacity, rotate: degrees(angle) }),
    };
  } catch {
    const px = 96, face = `bold ${px}px Lexend, sans-serif`, canvas = document.createElement('canvas'), g = canvas.getContext('2d')!;
    g.font = face;
    const m = g.measureText(text), up = Math.ceil(m.actualBoundingBoxAscent) + 4, down = Math.ceil(m.actualBoundingBoxDescent) + 4;
    canvas.width = Math.min(8000, Math.max(1, Math.ceil(m.width) + 8)); canvas.height = up + down;
    g.font = face; g.fillStyle = `rgb(${shade * 255} ${shade * 255} ${shade * 255})`; g.fillText(text, 4, up, canvas.width - 8);
    const img = await doc.embedPng(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer());
    return {
      width: (size: number) => (canvas.width / px) * size,
      draw: (page: PDFPage, at: { x: number; y: number }, size: number, angle: number, opacity: number) => {
        const a = (angle * Math.PI) / 180, drop = (down / px) * size;
        page.drawImage(img, { x: at.x + Math.sin(a) * drop, y: at.y - Math.cos(a) * drop, width: (canvas.width / px) * size, height: (canvas.height / px) * size, opacity, rotate: degrees(angle) });
      },
    };
  }
}
