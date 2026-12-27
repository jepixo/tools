/** Rows and columns out of a page that knows only where each piece of text stands. */
export interface Piece { text: string; x: number; y: number; w: number; /** The height of its letters. */ h: number }
interface Cell { text: string; x: number; end: number }
export interface Line { y: number; h: number; cells: Cell[] }

/** Pieces of text that stand on one height make a line, and those with hardly a gap between them make one cell of it. */
export function linesOf(pieces: Piece[]): Line[] {
  const some = pieces.flatMap((p) => {
    // A program may write a whole row in one go, with the columns held apart by spaces.
    if (!/\S\s{3,}\S/.test(p.text)) return p.text.trim() ? [p] : []; const each = p.w / p.text.length; return [...p.text.matchAll(/\S+(?:\s{1,2}\S+)*/g)].map((m) => ({ ...p, text: m[0], x: p.x + m.index * each, w: m[0].length * each }));
  }).sort((a, b) => a.y - b.y || a.x - b.x), rows: Piece[][] = [];
  let at = -Infinity, tall = 0;
  for (const p of some) { if (rows.length && Math.abs(p.y - at) <= Math.max(1.5, Math.min(tall, p.h) * 0.45)) { rows.at(-1)!.push(p); tall = Math.max(tall, p.h); } else { rows.push([p]); at = p.y; tall = p.h; } }
  return rows.map((row) => {
    const cells: Cell[] = []; row.sort((a, b) => a.x - b.x);
    for (const p of row) { const last = cells.at(-1), gap = last ? p.x - last.end : 0, lead = p.x + (p.text.length - p.text.trimStart().length) * (p.w / p.text.length), text = p.text.trim(); if (last && gap < p.h * 0.75) { last.text += (gap > p.h * 0.12 || /\s$/.test(last.text) || /^\s/.test(p.text) ? ' ' : '') + text; last.end = Math.max(last.end, p.x + p.w); } else cells.push({ text, x: lead, end: p.x + p.w }); }
    return { y: row[0].y, h: Math.max(...row.map((p) => p.h)), cells };
  });
}

/** The bands that columns stand in: where hardly any line has something, one column ends and the next begins. */
export function bandsOf(lines: Line[]): [number, number][] {
  const full = lines.filter((l) => l.cells.length > 1), few = Math.floor(full.length * 0.04), edges = full.flatMap((l) => l.cells.flatMap((c) => [[c.x, 1], [Math.max(c.x + 0.5, c.end - 0.5), -1]] as [number, number][])).sort((a, b) => a[0] - b[0] || a[1] - b[1]), out: [number, number][] = [];
  let n = 0, from = 0; for (const [x, by] of edges) { const was = n; n += by; if (was <= few && n > few) from = x; if (was > few && n <= few) out.push([from, x]); }
  return out;
}
/** Whether these lines keep their cells apart in such bands. */
const holds = (lines: Line[], bands: [number, number][]) => { const full = lines.filter((l) => l.cells.length > 1), bad = full.filter((l) => { const at = l.cells.map((c) => bands.findIndex(([a, z]) => (c.x + c.end) / 2 >= a && (c.x + c.end) / 2 <= z)); return new Set(at).size < at.length; }); return bad.length <= full.length * 0.04; };
interface Block { lines: Line[]; bands: [number, number][] }
const LOOK = 300;
/** Lines that share the same columns belong together, also from one page to the next. Another table with other columns starts a block of its own. */
export function blocksOf(lines: Line[]): Block[] {
  const small: Line[][] = []; for (const l of lines) { const last = small.at(-1); if (!last || (l.cells.length > 1) !== (last[0].cells.length > 1)) small.push([l]); else last.push(l); }
  const out: Block[] = [];
  for (const s of small) {
    const last = out.at(-1); if (!last) { out.push({ lines: s, bands: bandsOf(s) }); continue; }
    if (s[0].cells.length < 2) { last.lines.push(...s); continue; }
    const near = last.lines.slice(-LOOK), joint = bandsOf([...near, ...s]); if (!last.bands.length || (holds(near, joint) && holds(s, joint))) { last.lines.push(...s); last.bands = joint; } else out.push({ lines: s, bands: bandsOf(s) });
  }
  for (const b of out) b.bands = bandsOf(b.lines); return out;
}
/** Every line as a row, each cell in the column it stands in. What runs across several columns goes into the first of them. */
export function rowsFrom({ lines, bands }: Block): string[][] {
  if (!bands.length) return lines.map((l) => [l.cells.map((c) => c.text).join(' ')]);
  return lines.map((l) => {
    const row: string[] = [];
    if (l.cells.length === 1) { const c = l.cells[0], over = bands.flatMap(([a, z], i) => (c.x < z && c.end > a ? [i] : [])); row[over.length === 1 ? over[0] : 0] = c.text; }
    else for (const c of l.cells) { let best = 0, most = -Infinity; bands.forEach(([a, z], i) => { const share = Math.min(z, c.end) - Math.max(a, c.x); if (share > most + 0.01) { most = share; best = i; } }); row[best] = row[best] ? `${row[best]} ${c.text}` : c.text; }
    return Array.from({ length: Math.max(bands.length, row.length) }, (_, i) => row[i] ?? '');
  });
}
/** All pages as rows. An empty row stands between tables that have other columns. */
export function tableOf(pages: Piece[][]): { all: string[][]; pages: string[][][] } {
  const lines = pages.map(linesOf), owner = new Map(lines.flatMap((l, i) => l.map((x) => [x, i] as const))), each: string[][][] = pages.map(() => []), all: string[][] = [];
  for (const b of blocksOf(lines.flat())) { const rows = rowsFrom(b); if (all.length) all.push([]); const fresh = new Set<number>(); rows.forEach((r, i) => { const p = owner.get(b.lines[i])!; if (!fresh.has(p)) { fresh.add(p); if (each[p].length) each[p].push([]); } each[p].push(r); all.push(r); }); }
  return { all, pages: each };
}

export interface Value { v: number | string; /** How a spreadsheet should show it. */ z?: string }
/** A cell as a number where it plainly is one, shown as it was. Account numbers, phone numbers and codes with a leading zero stay text. */
export function valueOf(text: string): Value {
  const m = /^(\()?([-+−])?\s?([₹$€£])?\s?([-−])?((?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?|\.(\d+))(\s?%)?(\))?(-)?$/.exec(text.trim()); if (!m || !!m[1] !== !!m[9]) return { v: text };
  const digits = m[5].replace(/,/g, ''), whole = digits.split('.')[0], after = (m[6] ?? m[7] ?? '').length, comma = m[5].includes(','); if (/^0\d/.test(whole) || digits.length > 16 || (!comma && !after && whole.length > 9)) return { v: text };
  const n = Number(digits) * (m[1] || m[2] === '-' || m[2] === '−' || m[4] || m[10] ? -1 : 1), z = `${comma ? '#,##0' : '0'}${after ? `.${'0'.repeat(after)}` : ''}`; if (m[8]) return { v: Number((n / 100).toPrecision(15)), z: `${z}%` };
  return { v: n, z: m[3] ? `"${m[3]}"${z}` : comma || after ? z : undefined };
}
