import { diffArrays, diffWordsWithSpace } from 'diff';

export interface Bit { text: string; on: boolean }
export interface Row { kind: 'same' | 'del' | 'add'; /** What stands on the line, in pieces: `on` marks the words that differ. */ bits: Bit[]; a?: number; b?: number }
export interface Loose { spaces?: boolean; caps?: boolean }
export interface Compared { rows: Row[]; gone: number; added: number; /** The texts have too little in common to say line by line, so all of it counts as changed. */ far?: boolean }

const linesOf = (text: string) => { const l = text.split(/\r\n|\r|\n/); if (l.at(-1) === '') l.pop(); return l; };
const whole = (text: string): Bit[] => [{ text, on: false }];
/** How long the search for the shortest list of changes may take. */
const PATIENCE = 4000;

/** The words that differ between two versions of a line, or nothing where the lines have hardly a word in common. */
function words(a: string, b: string, loose: Loose): [Bit[], Bit[]] | null {
  if (a.length + b.length > 4000) return null;
  const parts = diffWordsWithSpace(a, b, { ignoreCase: loose.caps }), kept = parts.reduce((n, p) => n + (p.added || p.removed ? 0 : p.value.trim().length), 0);
  if (kept * 4 < Math.max(a.trim().length, b.trim().length)) return null;
  // A piece both have in common comes as the new text writes it, so each side is cut out of its own line.
  const side = (line: string, skip: 'added' | 'removed'): Bit[] | null => { let at = 0; const out = parts.filter((p) => !p[skip]).map((p) => ({ text: line.slice(at, (at += p.value.length)), on: !!(p.added || p.removed) && !(loose.spaces && !p.value.trim()) })); return at === line.length ? out : null; };
  const old = side(a, 'added'), fresh = side(b, 'removed'); return old && fresh && [old, fresh];
}

export function compare(before: string, after: string, loose: Loose = {}, patience = PATIENCE): Compared {
  const a = linesOf(before), b = linesOf(after), key = (l: string) => { const s = loose.spaces ? l.trim().replace(/\s+/g, ' ') : l; return loose.caps ? s.toLowerCase() : s; };
  const parts = diffArrays(a.map(key), b.map(key), { timeout: patience }) as { value: string[]; count?: number; added?: boolean; removed?: boolean }[] | undefined;
  const runs = parts ?? [{ value: a, removed: true }, { value: b, added: true }], rows: Row[] = []; let i = 0, j = 0, gone = 0, added = 0;
  for (let n = 0; n < runs.length; n++) {
    const p = runs[n], len = p.value.length;
    if (!p.added && !p.removed) { for (let k = 0; k < len; k++) rows.push({ kind: 'same', bits: whole(b[j]), a: ++i, b: ++j }); continue; }
    // What went and what came in its place stand together, and the lines are held against each other in turn.
    const next = runs[n + 1], pair = next && (next.added || next.removed) ? next : undefined; if (pair) n++;
    const dels = (p.removed ? len : 0) + (pair?.removed ? pair.value.length : 0), adds = (p.added ? len : 0) + (pair?.added ? pair.value.length : 0), old: Row[] = [], fresh: Row[] = [];
    for (let k = 0; k < Math.max(dels, adds); k++) { const x = k < dels ? a[i + k] : undefined, y = k < adds ? b[j + k] : undefined, w = parts && x !== undefined && y !== undefined ? words(x, y, loose) : null; if (x !== undefined) old.push({ kind: 'del', bits: w?.[0] ?? whole(x), a: i + k + 1 }); if (y !== undefined) fresh.push({ kind: 'add', bits: w?.[1] ?? whole(y), b: j + k + 1 }); }
    for (const r of [...old, ...fresh]) rows.push(r); i += dels; j += adds; gone += dels; added += adds;
  }
  return { rows, gone, added, far: !parts || undefined };
}
