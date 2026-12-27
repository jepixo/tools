import { pdfjsLib } from '../../utils/pdfCore';
import { assets } from '../../studio/assets';
import { pageLayers } from '../../studio/io/ai';
import type { Node } from '../../studio/model';
import type { Bit } from './flow';

type Pdf = pdfjsLib.PDFDocumentProxy;
export interface Shot { x: number; y: number; w: number; h: number; canvas: HTMLCanvasElement }
export interface Gathered { w: number; h: number; bits: Bit[]; /** Words that do not run straight across, and how far they are turned. */ tilted: (Bit & { deg: number })[]; pictures: Shot[] }

const KNOWN: [RegExp, string][] = [[/^(arial|helvetica|liberationsans|arimo)/i, 'Arial'], [/^(times|liberationserif|tinos|nimbusrom|cmr|cmb|cmti|sfrm|lmroman)/i, 'Times New Roman'], [/^(courier|liberationmono|cousine|cmtt)/i, 'Courier New'], [/^(calibri|carlito)/i, 'Calibri'], [/^(cambria|caladea)/i, 'Cambria']];
/** The name a word processor knows the letters by. */
export function family(raw: string): string | undefined { const n = raw.replace(/^[A-Z]{6}\+/, '').split(/[-,]/)[0].replace(/(PSMT|MT|PS)$/, ''); if (!n || /^(g_d|f\d|t\d|font|ttf|cid)/i.test(n)) return undefined; return KNOWN.find(([r]) => r.test(n))?.[1] ?? n.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim(); }

const flat = (l: Node[], out: Node[] = []): Node[] => { for (const n of l) if (n.type === 'group') flat(n.kids, out); else out.push(n); return out; };
interface Box { x: number; y: number; w: number; h: number }
const meets = (a: Box, b: Box, by: number) => a.x < b.x + b.w + by && b.x < a.x + a.w + by && a.y < b.y + b.h + by && b.y < a.y + a.h + by;
const both = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };

/** Everything on a page: its words with their looks, and its pictures. A drawing made of many lines, such as a chart, counts as one picture. */
export async function gather(doc: Pdf, number: number, draw: (scale: number) => Promise<HTMLCanvasElement>, pics = true): Promise<Gathered> {
  const page = await doc.getPage(number), view = page.getViewport({ scale: 1 }), v = view.transform, had = new Set(assets.keys());
  const { items } = await page.getTextContent(), layers = await pageLayers(page, () => undefined), nodes = flat(layers.nodes), side = page.rotate % 180 !== 0;
  const fonts = new Map<string, { font?: string; bold: boolean; italic: boolean }>();
  const fontOf = (id: string) => { let f = fonts.get(id); if (!f) { let o: { name?: string; loadedName?: string; fallbackName?: string; bold?: boolean; black?: boolean; italic?: boolean } | null = null; try { o = page.commonObjs.get(id); } catch { /* its look stays unknown */ } const n = o?.name ?? ''; f = { font: family(n || o?.loadedName || '') ?? ({ serif: 'Times New Roman', monospace: 'Courier New' } as Record<string, string>)[o?.fallbackName ?? ''], bold: !!(o?.bold || o?.black) || /bold|black|heavy|semibd/i.test(n), italic: !!o?.italic || /italic|oblique/i.test(n) }; fonts.set(id, f); } return f; };
  const said = page.rotate ? [] : nodes.filter((n) => n.type === 'text' && n.fill);
  const inkAt = (x: number, y: number, size: number) => { const n = said.find((s) => x >= s.x - 2 && x <= s.x + s.w + 2 && y - size * 0.3 >= s.y - 2 && y - size * 0.3 <= s.y + s.h + 2), c = n?.fill?.slice(0, 7); if (!c) return undefined; const [r, g, b] = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)); return Math.max(r, g, b) < 48 ? undefined : c; };
  const tilted: (Bit & { deg: number })[] = []; let bits: Bit[] = items.flatMap((it) => {
    if (!('str' in it) || !it.str) return []; const [a, b, c, d, e, f] = it.transform, x = v[0] * e + v[2] * f + v[4], y = v[1] * e + v[3] * f + v[5], size = Math.hypot(c, d) || Math.hypot(a, b) || 10, dx = v[0] * a + v[2] * b, dy = v[1] * a + v[3] * b; const { font, bold, italic } = fontOf(it.fontName), bit: Bit = { text: it.str, x, y, w: it.width, h: size, size, font, bold: bold || undefined, italic: italic || undefined, color: inkAt(x, y, size) };
    if (dx <= 0 || Math.abs(dy) > dx * 0.05) { if (it.str.trim()) tilted.push({ ...bit, deg: (Math.atan2(dy, dx) * 180) / Math.PI }); return []; } return [bit];
  });
  const pictures: Shot[] = [], whole = view.width * view.height;
  if (pics && !side && !page.rotate) {
    const off = (b: Box) => ({ x: b.x, y: b.y, w: b.w, h: b.h }), images = nodes.filter((n) => n.type === 'image' && n.w > 6 && n.h > 6).map(off).filter((b) => b.w * b.h < whole * 0.85 || !bits.length);
    // Lines and boxes that lie upright are rules and the frames of tables; anything else is drawn.
    const drawn = nodes.filter((n) => n.type === 'path' && !n.hidden && n.w > 1.5 && n.h > 1.5).map(off), groups: { box: Box; n: number }[] = [];
    for (const b of drawn) { let g = { box: b, n: 1 }; for (let i = 0; i < groups.length;) if (meets(groups[i].box, g.box, 8)) { g = { box: both(groups[i].box, g.box), n: groups[i].n + g.n }; groups.splice(i, 1); i = 0; } else i++; groups.push(g); }
    const boxes = images.map((b) => ({ ...b, drawn: false })); for (const { box, n } of groups) if (n > 2 && box.w > 40 && box.h > 40 && box.w * box.h < whole * 0.85) { for (let i = 0; i < boxes.length;) if (meets(boxes[i], box, 0)) Object.assign(box, both(box, boxes.splice(i, 1)[0])); else i++; boxes.push({ ...box, drawn: true }); }
    if (boxes.length) {
      const k = Math.min(3, 4000 / Math.max(view.width, view.height)), shot = await draw(k); // words that lie on a picture are part of it
      for (const b of boxes.slice(0, 200)) { const x = Math.max(0, b.x - (b.drawn ? 4 : 0)), y = Math.max(0, b.y - (b.drawn ? 4 : 0)), w = Math.min(view.width, b.x + b.w + (b.drawn ? 4 : 0)) - x, h = Math.min(view.height, b.y + b.h + (b.drawn ? 4 : 0)) - y; if (w < 4 || h < 4) continue; const inside = (t: Bit) => { const cx = t.x + t.w / 2, cy = t.y - t.size * 0.3; return cx > x && cx < x + w && cy > y && cy < y + h; }; if (w * h > whole * 0.4 && bits.filter(inside).length > bits.length * 0.3) continue; const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d')!.drawImage(shot, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height); pictures.push({ x, y, w, h, canvas: c }); bits = bits.filter((t) => !inside(t)); }
      shot.width = 0;
    }
  }
  for (const k of assets.keys()) if (!had.has(k)) assets.delete(k); page.cleanup();
  return { w: view.width, h: view.height, bits, tilted, pictures };
}

/** A page as it looks, without its words. */
export async function wordless(doc: Pdf, number: number, scale: number): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(number), viewport = page.getViewport({ scale }), c = document.createElement('canvas'); c.width = Math.max(1, Math.floor(viewport.width)); c.height = Math.max(1, Math.floor(viewport.height)); const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.fillText = () => undefined; g.strokeText = () => undefined; await page.render({ canvasContext: g, viewport, canvas: c, intent: document.hidden ? 'print' : 'display' }).promise; return c;
}
