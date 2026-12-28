import { bandsOf, linesOf, rowsFrom, type Line, type Piece } from './tables';

/*
 * A PDF knows only where each piece of text stands. This works out what it was: headings, paragraphs whose lines belong together,
 * lists, tables, and columns that are read one after the other.
 */
export interface Look { bold?: boolean; italic?: boolean; color?: string; font?: string }
export interface Bit extends Piece, Look { /** The size of its letters. */ size: number }
export interface Run extends Look { text: string; size: number }
export type Flow =
  | { is: 'text'; level: 0 | 1 | 2 | 3; runs: Run[]; align: 'left' | 'center' | 'right' | 'justify'; list?: 'bullet' | 'number'; no?: number; y: number }
  | { is: 'table'; rows: Run[][][]; y: number }
  | { is: 'picture'; at: number; y: number };
interface Row extends Line { bits: Bit[]; x: number; end: number; size: number }

const BULLET = /^[•◦▪■●○‣⁃·\uf0b7\uf0a7]\s*|^[-–—*]\s+/, NUMBER = /^\(?(\d{1,3})[.)]\s+/;
const sizeOf = (l: { bits: Bit[] }) => { const by = new Map<number, number>(); for (const b of l.bits) { const k = Math.round(b.size * 2) / 2; by.set(k, (by.get(k) ?? 0) + b.text.length); } return [...by].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10; };
/** The size most letters of the document have. */
export const usual = (pages: Bit[][]) => sizeOf({ bits: pages.flat() });
/** The larger sizes, largest first: these are its headings. */
export function heads(pages: Bit[][]): number[] { const body = usual(pages), by = new Map<number, number>(); for (const b of pages.flat()) { const k = Math.round(b.size * 2) / 2; if (k >= body * 1.14) by.set(k, (by.get(k) ?? 0) + b.text.trim().length); } return [...by].filter(([, n]) => n > 2).map(([k]) => k).sort((a, b) => b - a).slice(0, 6); }

const same = (a: Run, b: Run) => a.bold === b.bold && a.italic === b.italic && a.color === b.color && a.font === b.font && Math.abs(a.size - b.size) < 0.6;
const join = (into: Run[], more: Run[]) => { for (const r of more) { const last = into.at(-1); if (last && (same(last, r) || !r.text.trim())) last.text += r.text; else into.push({ ...r }); } return into; };
/** The pieces of a line as words with their looks, and the spaces that were only gaps. */
function wordsOf(bits: Bit[]): Run[] {
  const out: Run[] = []; let end = NaN; for (const b of [...bits].sort((p, q) => p.x - q.x)) { const gap = b.x - end, last = out.at(-1), space = last && !/\s$/.test(last.text) && !/^\s/.test(b.text) && gap > b.size * 0.12 ? ' ' : ''; join(out, [{ text: space + b.text, size: b.size, bold: b.bold, italic: b.italic, color: b.color, font: b.font }]); end = b.x + b.w; }
  if (out[0]) out[0].text = out[0].text.trimStart(); const z = out.at(-1); if (z) z.text = z.text.trimEnd(); return out.filter((r) => r.text);
}
const textOf = (runs: Run[]) => runs.map((r) => r.text).join('');

/** Whether two bands side by side are columns of running text and not a table: long lines that fill their band. */
function columns(rows: Row[], bands: [number, number][]): boolean {
  if (bands.length < 2 || bands.length > 3) return false; const full = rows.filter((r) => r.cells.length > 1); if (full.length < 4) return false;
  return bands.every(([a, z]) => { const l = rows.flatMap((r) => r.cells.filter((c) => c.x < z && c.end > a)), wide = z - a, whole = l.filter((c) => c.end - c.x > wide * 0.75).length; return l.length > 3 && whole >= l.length * 0.55 && l.reduce((n, c) => n + c.text.length, 0) / l.length > 16; });
}

/** Lines of one column as paragraphs. `left` and `right` are where it begins and ends. */
function paragraphs(rows: Row[], left: number, right: number, body: number, big: number[]): Flow[] {
  const out: Flow[] = []; let now: { rows: Row[]; runs: Run[] } | null = null; const wide = Math.max(1, right - left);
  const shut = () => {
    if (!now) return; const { rows: l } = now, runs = now.runs, size = sizeOf({ bits: l.flatMap((r) => r.bits) }), words = textOf(runs); now = null; if (!words.trim()) return;
    const at = big.findIndex((s) => size >= s - 0.26), level = (at >= 0 && words.length < 160 && l.length < 4 && size >= body * 1.14 ? Math.min(3, at + 1) : 0) as 0 | 1 | 2 | 3;
    const mid = l.every((r) => { const a = r.x - left, b = right - r.end; return a > wide * 0.06 && Math.abs(a - b) < Math.max(8, wide * 0.04); }), far = l.every((r) => right - r.end < 4 && r.x - left > wide * 0.35), flush = l.length > 2 && l.slice(0, -1).every((r) => right - r.end < Math.max(2.5, wide * 0.008));
    const bullet = BULLET.exec(words), no = bullet ? null : NUMBER.exec(words); let cut = (bullet ?? no)?.[0].length ?? 0;
    if (cut && !level && words.length > cut) while (cut) { const n = Math.min(cut, runs[0].text.length); runs[0].text = runs[0].text.slice(n); cut -= n; if (!runs[0].text) runs.shift(); }
    const list = level || words.length === (bullet ?? no)?.[0].length ? undefined : bullet ? 'bullet' : no ? 'number' : undefined;
    out.push({ is: 'text', level, runs, align: list ? 'left' : mid ? 'center' : far ? 'right' : flush ? 'justify' : 'left', list, no: list === 'number' ? Number(no![1]) : undefined, y: l[0].y });
  };
  for (const r of rows) {
    const runs = wordsOf(r.bits), words = textOf(runs), prev = now?.rows.at(-1);
    if (now && prev) {
      const step = r.y - prev.y, apart = now.rows.length > 1 ? (prev.y - now.rows[0].y) / (now.rows.length - 1) : prev.size * 1.35, begins = BULLET.test(words) || NUMBER.test(words), listed = BULLET.test(textOf(wordsOf(now.rows[0].bits))) || NUMBER.test(textOf(wordsOf(now.rows[0].bits)));
      const bold = (l: Row) => l.bits.every((b) => b.bold || !b.text.trim()), head = r.size >= body * 1.14 || prev.size >= body * 1.14;
      // A line that stops well before the edge ends its paragraph, unless the next word would not have fitted.
      const first = words.split(/\s/)[0].length * r.size * 0.5, ended = right - prev.end > Math.max(first + r.size * 0.6, wide * 0.03) && !(head && Math.abs(prev.x + prev.end - r.x - r.end) < 12) && !listed, set = r.x - prev.x > r.size * 0.9 && now.rows.length > 1 && !listed;
      if (Math.abs(r.size - prev.size) > 0.8 || bold(r) !== bold(prev) || step > Math.max(apart * 1.28, prev.size * 1.05) + 0.5 || step > prev.size * 2.3 || step <= 0 || begins || ended || set || (listed && r.x < now.rows[0].x + r.size * 0.4)) shut();
    }
    if (!now) { now = { rows: [r], runs }; continue; }
    // A word cut in two at the end of a line is put together again.
    const last = now.runs.at(-1)!, cut = /[\p{Ll}]-$/u.test(last.text) && /^\p{Ll}/u.test(words) || /\u00ad$/.test(last.text); if (cut) last.text = last.text.slice(0, -1); else if (runs[0] && !/\s$/.test(last.text)) runs[0].text = (/[\u3000-\u9fff\uff00-\uffef]$/.test(last.text) ? '' : ' ') + runs[0].text;
    join(now.runs, runs); now.rows.push(r);
  }
  shut(); return out;
}

/** What stands on a page, in the order it is read. */
export function flowOf(bits: Bit[], page: { w: number }, body: number, big: number[], pictures: { x: number; y: number; w: number; h: number }[] = []): Flow[] {
  const inked = bits.filter((b) => b.text.trim()); const lines = linesOf(inked), left = Math.min(page.w, ...inked.map((b) => b.x)), right = Math.max(0, ...inked.map((b) => b.x + b.w)), pool = new Set(inked);
  const rows: Row[] = lines.map((l) => { const mine = [...pool].filter((b) => Math.abs(b.y - l.y) <= Math.max(1.6, Math.min(l.h, b.h) * 0.5) && l.cells.some((c) => b.x < c.end + 0.6 && b.x + b.w > c.x - 0.6)); mine.forEach((b) => pool.delete(b)); return { ...l, bits: mine, x: Math.min(...l.cells.map((c) => c.x)), end: Math.max(...l.cells.map((c) => c.end)), size: sizeOf({ bits: mine }) }; }).filter((r) => r.bits.length);
  const out: Flow[] = []; let plain: Row[] = []; const flush = () => { if (plain.length) out.push(...paragraphs(plain, left, Math.max(right, ...plain.map((r) => r.end)), body, big)); plain = []; };
  // A list item is a sign and its words with a gap between them, not a table of two columns.
  const listed = (r: Row) => r.cells.length === 2 && (/^[•◦▪■●○‣⁃·\uf0b7\uf0a7–-]$/.test(r.cells[0].text) || /^\(?[\da-zA-Z]{1,3}[.)]$/.test(r.cells[0].text)), many = (r: Row) => r.cells.length > 1 && !listed(r);
  for (let i = 0; i < rows.length;) {
    if (!many(rows[i])) { plain.push(rows[i++]); continue; }
    let part = [rows[i]], bands = bandsOf(part), j = i + 1, gap = 0;
    for (; j < rows.length; j++) {
      const r = rows[j], step = r.y - rows[j - 1].y;
      if (many(r)) { if (step > Math.max(60, r.size * 5) || (part.length > 1 && step > Math.max(gap * 2.4, r.size * 2.6))) break; const next = bandsOf([...part, r]); if (next.length < Math.max(2, Math.min(bands.length, 3) - 1) && !columns([...part, r], bands)) break; bands = next; part.push(r); gap = Math.max(gap, step); continue; }
      // One cell alone: a second line of a cell, a heading inside a table, or the longer one of two columns.
      const on = bands.findIndex(([a, z]) => r.x >= a - 2 && r.end <= z + 2), near = step <= Math.max(gap, r.size * 1.6) * 1.15; if (on < 0 || !near || !(columns(part, bands) || rows.slice(j + 1, j + 4).some((q) => many(q) && q.y - r.y < Math.max(gap, r.size * 1.6) * 3))) break; part.push(r);
    }
    if (columns(part, bands)) {
      flush(); for (const [a, z] of bands) { const l = part.flatMap((r) => { const bits = r.bits.filter((b) => { const m = b.x + b.w / 2; return m >= a - 2 && m <= z + 2; }); return bits.length ? [{ ...r, bits, x: Math.min(...bits.map((b) => b.x)), end: Math.max(...bits.map((b) => b.x + b.w)), size: sizeOf({ bits }) }] : []; }); out.push(...paragraphs(l, a, z, body, big).map((f) => ({ ...f, y: f.y }))); }
      i = j; continue;
    }
    // A single line with a gap, such as a name on the left and a date on the right, stays a line.
    const full = part.filter(many); if (full.length < 2 || bands.length < 2) { plain.push(...part); i = j; continue; }
    flush(); while (part.length && !many(part.at(-1)!) && !(part.at(-1)!.y - part.at(-2)!.y < part.at(-1)!.size * 1.5)) { part = part.slice(0, -1); j--; }
    const grid = rowsFrom({ lines: part, bands }), cells: Run[][][] = [];
    part.forEach((r, k) => {
      const row: Run[][] = grid[k].map(() => []); for (const b of [...r.bits].sort((p, q) => p.x - q.x)) { let best = 0, most = -Infinity; const cell = r.cells.find((c) => b.x < c.end + 0.6 && b.x + b.w > c.x - 0.6) ?? { x: b.x, end: b.x + b.w }; bands.forEach(([a, z], c) => { const share = Math.min(z, cell.end) - Math.max(a, cell.x); if (share > most + 0.01) { most = share; best = c; } }); row[best].push({ text: (row[best].length ? ' ' : '') + b.text, size: b.size, bold: b.bold, italic: b.italic, color: b.color, font: b.font }); }
      const tidy = row.map((c, at) => { const bits = r.bits.filter((b) => { const m = b.x + b.w / 2; return m >= bands[at][0] - 3 && m <= bands[at][1] + 3; }), t = grid[k][at].replace(/\s+/g, ''); const w = wordsOf(bits); return textOf(w).replace(/\s+/g, '') === t ? w : join([], c.map((x) => ({ ...x }))); });
      const above = cells.at(-1), alone = !many(r) || !tidy[0].length; const close = k > 0 && r.y - part[k - 1].y < r.size * 1.5;
      // Words that go on under a cell belong into it.
      if (above && alone && close && part.length > 2 && gap > r.size * 1.5) tidy.forEach((c, at) => { if (c.length) { if (above[at].length) c[0].text = ` ${c[0].text}`; join(above[at], c); } }); else cells.push(tidy);
    });
    out.push({ is: 'table', rows: cells, y: part[0].y }); i = j;
  }
  flush();
  // Pictures come in where they stand; beside columns, after what is higher up.
  for (const [at, p] of pictures.map((q, k) => [k, q] as const).sort((a, b) => a[1].y - b[1].y)) { let k = out.findIndex((f) => f.y > p.y + Math.min(p.h * 0.5, 40)); if (k < 0) k = out.length; out.splice(k, 0, { is: 'picture', at, y: p.y }); }
  return out;
}
