import { cellOf, nameOf, readJson, writeJson, type Json } from './json';

export type Mark = ',' | ';' | '\t' | '|';
export const MARKS: Mark[] = [',', ';', '\t', '|'];

/** The sign between the cells: the one that cuts the first rows into the same number of cells, and into the most. */
export function markIn(text: string): Mark {
  const head = text.slice(0, 20_000); let best: Mark = ',', score = 0;
  for (const m of MARKS) {
    const rows = readCsv(head, m).slice(0, 20); if (rows.length > 2 && head.length < text.length) rows.pop();
    const n = rows[0]?.length ?? 0, even = rows.filter((r) => r.length === n).length / (rows.length || 1), s = n > 1 ? n * even * even : 0; if (s > score) { score = s; best = m; }
  }
  return best;
}

export function readCsv(source: string, mark: string): string[][] {
  const s = source.replace(/^\ufeff/, ''), rows: string[][] = []; let row: string[] = [], i = 0;
  while (i < s.length) {
    let cell = '';
    if (s[i] === '"') {
      // Quoted: everything up to the closing quote belongs to it, and two quotes stand for one.
      for (i++; ;) { const q = s.indexOf('"', i); if (q < 0) { cell += s.slice(i); i = s.length; break; } cell += s.slice(i, q); if (s[q + 1] === '"') { cell += '"'; i = q + 2; } else { i = q + 1; break; } }
    }
    const from = i; while (i < s.length && s[i] !== mark && s[i] !== '\n' && s[i] !== '\r') i++;
    row.push(cell + s.slice(from, i));
    if (s[i] === mark) { i++; if (i >= s.length) row.push(''); continue; }
    if (s[i] === '\r' && s[i + 1] === '\n') i++;
    i++; rows.push(row); row = [];
  }
  if (row.length) rows.push(row);
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}

export function writeCsv(rows: string[][], mark: string): string {
  const quote = (c: string) => (c.includes(mark) || /["\r\n]|^\s|\s$/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
  // A row of one empty cell would read as no row at all.
  return rows.map((r) => (r.length === 1 && r[0] === '' ? '""' : r.map(quote).join(mark))).join('\n');
}

export const looksJson = (text: string) => /^[\s\ufeff]*[[{]/.test(text);

export function jsonToCsv(text: string, mark: string): { text: string; rows: number } {
  const top = readJson(text), list = top.k === 'a' ? top.items : [top];
  // A list of lists is a table already.
  if (list.length && list.every((r) => r.k === 'a')) return { text: writeCsv(list.map((r) => (r as Extract<Json, { k: 'a' }>).items.map(cellOf)), mark), rows: list.length };
  const names = new Map<string, number>(), at = (n: string) => { if (!names.has(n)) names.set(n, names.size); return names.get(n)!; };
  const rows = list.map((r) => { const cells: string[] = []; if (r.k === 'o') for (const [raw, v] of r.entries) cells[at(nameOf(raw))] = cellOf(v); else cells[at('value')] = cellOf(r); return cells; });
  const head = [...names.keys()];
  return { text: head.length ? writeCsv([head, ...rows.map((c) => head.map((_, i) => c[i] ?? ''))], mark) : '', rows: list.length };
}

/** A cell as JSON: a number or true and false only where that loses nothing. 0123, 1.50 and very long numbers stay text. */
const typed = (s: string) => (/^(true|false)$/i.test(s) ? s.toLowerCase() : /^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) && String(Number(s)) === s ? s : JSON.stringify(s));
export function csvToJson(text: string, mark: string): { text: string; rows: number } {
  const [head = [], ...rows] = readCsv(text, mark), wide = rows.reduce((n, r) => Math.max(n, r.length), head.length), had = new Set<string>();
  const names = Array.from({ length: wide }, (_, i) => { const first = head[i]?.trim() || `column ${i + 1}`; let name = first; for (let n = 2; had.has(name); n++) name = `${first} ${n}`; had.add(name); return JSON.stringify(name); });
  const top: Json = { k: 'a', items: rows.map((r) => ({ k: 'o', entries: r.map((c, i) => [names[i], { k: 'v', raw: typed(c) }]) })) };
  return { text: writeJson(top, '  '), rows: rows.length };
}
