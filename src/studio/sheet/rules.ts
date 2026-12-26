import type { Cell, Field, Rule, Span, TableNode } from '../model';
import { book } from '../../tools/media/links';
import { asNumber, shownOf } from '../cells';
import { carried, colName, value } from './formula';

/** The looks that cells take on while something is true of them, and what a filter lets through. */
/** The colour between two. */
const mix = (a: string, b: string, t: number) => { const of = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0), x = of(a), y = of(b); return `#${x.map((v, i) => Math.round((v + (y[i] - v) * t)).toString(16).padStart(2, '0')).join('')}`; };
type V = string | number | boolean;
export type Look = NonNullable<Rule['look']> & { bar?: { to: number; color: string } };
export const inSpan = (s: Span, r: number, c: number) => r >= s[0] && c >= s[1] && r < s[0] + s[2] && c < s[1] + s[3];
/** Everything a rule has to know about the other cells it covers, worked out once. */
interface Facts { nums: number[]; mean: number; seen: Map<string, number> }
const kept = new WeakMap<Cell[][], { of: unknown; by: Map<string, Facts> }>();
function facts(n: TableNode, x: Rule, fields: Field[]): Facts {
  const of = book() ?? fields; let k = kept.get(n.cells); if (!k || k.of !== of) kept.set(n.cells, (k = { of, by: new Map() })); const had = k.by.get(x.id); if (had) return had;
  const nums: number[] = [], seen = new Map<string, number>(); for (const [r, c, h, w] of x.at) for (let i = r; i < Math.min(n.rows.length, r + h); i++) for (let j = c; j < Math.min(n.cols.length, c + w); j++) { if (!n.cells[i][j]?.t) continue; const { v } = shownOf(n, i, j, fields); if (typeof v === 'number') nums.push(v); const s = String(v).toLowerCase(); seen.set(s, (seen.get(s) ?? 0) + 1); }
  nums.sort((a, b) => a - b); const f = { nums, mean: nums.reduce((a, b) => a + b, 0) / (nums.length || 1), seen }; k.by.set(x.id, f); return f;
}
const share = (l: number[], p: number) => { const i = (l.length - 1) * p, a = Math.floor(i); return l[a] + (l[Math.min(l.length - 1, a + 1)] - l[a]) * (i - a); };
/** Where a stop of a scale lies among the numbers. */
const stop = (s: string, l: number[], n: TableNode, fields: Field[]) => { if (s === 'min') return l[0]; if (s === 'max') return l[l.length - 1]; if (s.endsWith('%')) return share(l, Math.min(1, Math.max(0, parseFloat(s) / 100))); const v = s.startsWith('=') ? value(s, fields, n.cells, undefined, true) : s; return Number(v) || 0; };
/** Whether something is true of a value. `ask` works out what it is held against. */
export function holds(is: Rule['is'], v: V, a: V, b: V): boolean {
  const s = String(v).toLowerCase(), t = String(a).toLowerCase(), both = typeof v === 'number' && typeof a === 'number'; const cmp = both ? (v as number) - (a as number) : typeof v === 'number' && t ? -1 : typeof a === 'number' ? 1 : s < t ? -1 : s > t ? 1 : 0;
  switch (is) { case '>': return s !== '' && cmp > 0; case '<': return s !== '' && cmp < 0; case '>=': return s !== '' && cmp >= 0; case '<=': return s !== '' && cmp <= 0; case '=': return cmp === 0; case '<>': return cmp !== 0; case 'has': return s.includes(t); case 'lacks': return !s.includes(t); case 'starts': return s.startsWith(t); case 'ends': return s.endsWith(t); case 'empty': return !s.trim(); case 'full': return !!s.trim(); case 'between': case 'outside': { if (typeof v !== 'number') return false; const x = Number(a), y = Number(b), inside = v >= Math.min(x, y) && v <= Math.max(x, y); return is === 'between' ? inside : !inside; } default: return false; }
}
export function looksAt(n: TableNode, r: number, c: number, v: V, fields: Field[]): Look | undefined {
  let out: Look | undefined; for (const x of n.rules!) {
    if (!x.at.some((s) => inSpan(s, r, c))) continue; const home = x.at[0];
    if (x.is === 'scale' || x.is === 'bar') {
      if (typeof v !== 'number') continue; const l = facts(n, x, fields).nums, at = (x.stops ?? (x.inks!.length > 2 ? ['min', '50%', 'max'] : ['min', 'max'])).map((s) => stop(s, l, n, fields)), inks = x.inks!;
      if (x.is === 'bar') { const lo = x.stops ? at[0] : Math.min(0, at[0]), hi = at[1]; if (!out?.bar) out = { ...out, bar: { to: hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) : 1, color: inks[0] } }; continue; }
      let i = 0; while (i < at.length - 2 && v > at[i + 1]) i++; const w = at[i + 1] - at[i], t = w ? Math.min(1, Math.max(0, (v - at[i]) / w)) : 0; if (!out?.fill) out = { ...out, fill: mix(inks[i], inks[i + 1], t) }; continue;
    }
    const ask = (s?: string): V => { if (!s) return ''; if (!s.startsWith('=')) return asNumber(s) ?? s.replace(/^"([\s\S]*)"$/, '$1'); return value(carried(s, r - home[0], c - home[1]), fields, n.cells, undefined, true); }; let yes = false;
    if (x.is === 'formula') { const g = ask(x.a); yes = g === true || (typeof g === 'number' ? g !== 0 : String(g).toUpperCase() === 'TRUE'); }
    else if (x.is === 'twice' || x.is === 'once') yes = String(v) !== '' && ((facts(n, x, fields).seen.get(String(v).toLowerCase()) ?? 0) > 1) === (x.is === 'twice');
    else if (x.is === 'most' || x.is === 'least') { const l = facts(n, x, fields).nums, k = x.a?.endsWith('%') ? Math.max(1, Math.floor((l.length * parseFloat(x.a)) / 100)) : Math.round(Number(x.a) || 10); yes = typeof v === 'number' && !!l.length && (x.is === 'most' ? v >= l[Math.max(0, l.length - k)] : v <= l[Math.min(l.length - 1, k - 1)]); }
    else if (x.is === 'above' || x.is === 'below') yes = typeof v === 'number' && (x.is === 'above' ? v > facts(n, x, fields).mean : v < facts(n, x, fields).mean);
    else yes = holds(x.is, v, ask(x.a), ask(x.b));
    if (yes) { out = { ...x.look, ...out }; if (x.stop) break; }
  } return out;
}
/** Where a stretch is, as `B2:D9`. */
export const named = (s: Span) => `${colName(s[1])}${s[0] + 1}${s[2] * s[3] > 1 ? `:${colName(s[1] + s[3] - 1)}${s[0] + s[2]}` : ''}`;
/** Which rows below the headings a filter hides. */
export function sifted(n: TableNode, fields: Field[]): Set<number> {
  const out = new Set<number>(), b = n.band; if (!b || !n.sift?.length) return out; const tests = n.sift.map((q) => ({ ...q, set: q.has && new Set(q.has.map((x) => x.toLowerCase())) })), as = (s?: string): V => (s === undefined ? '' : asNumber(s) ?? s);
  for (let r = b[0] + 1; r < Math.min(n.rows.length, b[0] + b[2]); r++) for (const q of tests) { const g = shownOf(n, r, q.c, fields); if (q.set ? !q.set.has(g.t.toLowerCase()) : !holds(q.is!, g.v, as(q.a), as(q.b))) { out.add(r); break; } } return out;
}
