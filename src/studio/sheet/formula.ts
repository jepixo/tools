import { AndFunction, BiStatFunction, MapFunction, NotFunction, OrFunction, SwitchFunction, TextAfterFunction, TextBeforeFunction, UniStatFunction, UniqueFunction, XORFunction, decimalAdd, decimalDiv, decimalMul, decimalSub, formatExactNumber, numberToWords, toTruthy } from './functions';
import { more, type Grid, type Kit, type V } from './more';
import { toSerial } from './format';
import { FormulaError, book, fieldOf, here, onPage, refer, setWork, sheetOf } from '../../tools/media/links';
import type { Cell, Field } from '../model';

/** What the formula of a dial is given on top: its own value, its time, and what only a dial can do. */
export interface Dial { value: number; time: number; call: (name: string, a: (() => number)[], text: () => string) => number | undefined }
interface Ctx { cells?: Cell[][]; fields: Field[]; busy: Set<string>; sheet?: string; /** A spreadsheet goes on for ever: what lies outside is empty. */ endless?: boolean; dial?: Dial }
/** What cells came to, kept for as long as the file they read from stays the same. */
type Memo = WeakMap<Cell[][], Map<string, { v: V } | { e: unknown }>>; const kept = new WeakMap<object, Memo>(); let loose: Memo = new WeakMap(), looseOf: unknown;
const memoOf = (c: Ctx): Memo => { const b = book(); if (!b) { if (looseOf !== c.fields) { looseOf = c.fields; loose = new WeakMap(); } return loose; } let m = kept.get(b); if (!m) kept.set(b, (m = new WeakMap())); return m; };
const TOK = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|"((?:[^"\\]|\\.|"")*)"|'((?:[^'\\]|\\.|'')*)'|@([\p{L}_][\p{L}\p{N}_]*)|(\$?[A-Za-z]{1,3}\$?\d+(?![\p{L}\p{N}_.])|\$[A-Za-z]{1,3}|[\p{L}_][\p{L}\p{N}_.]*)|(<=|>=|<>|!=|==|[-+*/^&%(),:<>=!.;]))/uy;
type T = { k: 'n' | 's' | 'f' | 'id' | 'op' | 'end'; v: string; /** In single quotes, so it may be a name. */ q?: boolean };
function lex(src: string): T[] {
  const out: T[] = []; TOK.lastIndex = 0;
  while (TOK.lastIndex < src.trimEnd().length) {
    const m = TOK.exec(src); if (!m) throw new FormulaError('#SYNTAX');
    out.push(m[1] !== undefined ? { k: 'n', v: m[1] } : m[2] !== undefined ? { k: 's', v: m[2].replace(/""/g, '"') } : m[3] !== undefined ? { k: 's', v: m[3].replace(/''/g, "'"), q: true } : m[4] ? { k: 'f', v: m[4] } : m[5] ? { k: 'id', v: m[5].replace(/\$/g, '') } : { k: 'op', v: m[6] === ';' ? ',' : m[6] });
  }
  return [...out, { k: 'end', v: '' }];
}
const num = (v: V): number => { if (Array.isArray(v)) return num(v[0] ?? 0); if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const n = parseFloat(v.replace(/[^\d.eE+-]/g, '')); return Number.isFinite(n) ? n : 0; };
const str = (v: V): string => (Array.isArray(v) ? v.map(str).join(', ') : typeof v === 'number' ? formatExactNumber(v) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v);
const flat = (a: V[]): V[] => a.flatMap((v) => (Array.isArray(v) ? flat(v) : [v]));
const numeric = (v: V) => typeof v === 'number' || (typeof v === 'string' && /\d/.test(v) && Number.isFinite(Number(v.replace(/[,\s\p{Sc}]/gu, ''))));
const colAt = (s: string) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
export const colName = (i: number): string => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

function cell(ref: string, c: Ctx): V {
  const m = /^([A-Z]+)(\d+)$/.exec(ref)!; const x = colAt(m[1]), y = Number(m[2]) - 1; const t = c.cells?.[y]?.[x]?.t;
  if (t === undefined) { if (c.endless) return ''; throw new FormulaError('#REF'); }
  if (!t.startsWith('=')) return numeric(t) ? num(t) : expand(t, c);
  const key = `${c.sheet ?? ''}!${ref}`; if (c.busy.has(key)) throw new FormulaError('#LOOP');
  const memo = memoOf(c); let m0 = memo.get(c.cells!); if (!m0) memo.set(c.cells!, (m0 = new Map())); const had = m0.get(ref); if (had) { if ('e' in had) throw had.e; return had.v; }
  c.busy.add(key); try { const v = run(t.slice(1), c); m0.set(ref, { v }); return v; } catch (e) { if (e instanceof FormulaError && e.message !== '#LOOP') m0.set(ref, { e }); throw e; } finally { c.busy.delete(key); }
}
const kit: Kit = { num, str, flat, numeric, fail: (m) => { throw new FormulaError(m); } };
function call(name: string, raw: (() => V)[]): V {
  if (name === 'DATE' && raw.length === 3) { const [y, m, d] = raw.map((f) => num(f())); return toSerial(y, m, d); }
  if (!(name in UniStatFunction) && !(name in BiStatFunction)) { const v = more(name.replace(/^_XLFN\./, ''), raw, kit); if (v !== undefined) return v; }
  if (name === 'IF') return toTruthy(str(raw[0]?.() ?? '')) ? raw[1]?.() ?? '' : raw[2]?.() ?? '';
  const a = raw.map((f) => f()); const s = (i: number) => str(a[i] ?? '');
  if (name in UniStatFunction) return UniStatFunction[name as 'SUM'](flat(a).filter(numeric).map(num));
  if (name in BiStatFunction) return BiStatFunction[name as 'ADD'](num(a[0] ?? 0), num(a[1] ?? 0));
  switch (name) {
    case 'AND': return AndFunction.eval(flat(a).map(str)); case 'OR': return OrFunction.eval(flat(a).map(str)); case 'NOT': return NotFunction.eval(s(0)); case 'XOR': return XORFunction.eval(flat(a).map(str));
    case 'SWITCH': return SwitchFunction.eval(s(0), a.slice(1).map(str)); case 'MAP': return MapFunction.eval(num(a[0]), num(a[1]), num(a[2]), num(a[3]), num(a[4]));
    case 'UNIQUE': return UniqueFunction.eval(flat(a).map(str)); case 'TEXTBEFORE': return TextBeforeFunction.eval(s(0), s(1)); case 'TEXTAFTER': return TextAfterFunction.eval(s(0), s(1));
    case 'CONCAT': return flat(a).map(str).join(''); case 'UPPER': return s(0).toUpperCase(); case 'LOWER': return s(0).toLowerCase(); case 'TRIM': return s(0).trim(); case 'LEN': return s(0).length;
    case 'WORDS': case 'INWORDS': return numberToWords(num(a[0] ?? 0)); case 'DATE': return new Date().toLocaleDateString(); case 'TIME': return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  throw new FormulaError('#NAME');
}
function run(src: string, c: Ctx): V {
  const t = lex(src); let i = 0;
  const is = (...v: string[]) => t[i].k === 'op' && v.includes(t[i].v); const eat = (v: string) => { if (!is(v)) throw new FormulaError('#SYNTAX'); i++; };
  const bin = (next: () => V, ops: string[], f: (o: string, a: V, b: V) => V) => () => { let a = next(); while (is(...ops)) { const o = t[i++].v; a = f(o, a, next()); } return a; };
  const atom = (): V => {
    const k = t[i++];
    if (k.k === 'n') return Number(k.v);
    if ((k.k === 's' || k.k === 'id') && is('!')) {
      i++; const s = sheetOf(k.v); if (!s) throw new FormulaError('#REF'); const keep = c, r = { ...c, cells: s.cells as Cell[][], sheet: k.v, dial: undefined }; return onPage(s.where, () => { c = r; try { return atom(); } finally { c = keep; } });
    }
    if (k.k === 's') return k.q && is('.') ? refer(path(k.v)) : k.v.replace(/\\(.)/g, '$1');
    if (k.k === 'f') { const v = fieldOf(c.fields, k.v), f = c.fields.find((x) => x.name === k.v); return typeof v === 'string' && numeric(v) && f?.type !== 'text' ? num(v) : v; }
    if (k.k === 'op' && k.v === '(') { const v = expr(); eat(')'); return v; }
    if (k.k === 'op' && k.v === '-') return -num(power()); if (k.k === 'op' && k.v === '+') return num(power());
    if (k.k !== 'id') throw new FormulaError('#SYNTAX');
    const id = k.v.toUpperCase();
    if (is('(')) {
      i++; const args: (() => V)[] = []; const at: number[] = [];
      if (!is(')')) do { if (is(',')) i++; const start = i; let depth = 0; at.push(start); while (t[i].k !== 'end' && !(depth === 0 && is(',', ')'))) { if (is('(')) depth++; else if (is(')')) depth--; i++; } args.push(() => { const keep = i; i = start; const v = expr(); i = keep; return v; }); } while (is(','));
      eat(')'); const own = c.dial?.call(k.v, args.map((f) => () => num(f())), () => str(args[0]?.() ?? '')); return own ?? call(id, args);
    }
    if (id === 'TRUE') return true; if (id === 'FALSE') return false; if (id === 'VALUE' && c.dial) return c.dial.value; if (id === 'TIME') return c.dial?.time ?? book()?.time ?? 0;
    if (is(':') && /^[A-Z]{1,3}$/.test(id) && t[i + 1].k === 'id') { i++; const a = colAt(id), b = colAt(t[i++].v.toUpperCase()), lo = Math.min(a, b), hi = Math.max(a, b), out: Grid = []; (c.cells ?? []).forEach((_, y) => { for (let x = lo; x <= hi; x++) out.push(x < c.cells![y].length ? cell(colName(x) + (y + 1), c) : ''); }); out.wide = hi - lo + 1; return out; }
    if (!/^[A-Z]{1,3}\d+$/.test(id) || is('.') || !c.cells) return refer(path(k.v));
    if (is(':')) {
      i++; const b = /^([A-Z]+)(\d+)$/.exec(t[i++].v.toUpperCase()), a = /^([A-Z]+)(\d+)$/.exec(id)!; if (!b) throw new FormulaError('#REF');
      const out: Grid = []; out.wide = Math.abs(colAt(a[1]) - colAt(b[1])) + 1; for (let y = Math.min(+a[2], +b[2]); y <= Math.max(+a[2], +b[2]); y++) for (let x = Math.min(colAt(a[1]), colAt(b[1])); x <= Math.max(colAt(a[1]), colAt(b[1])); x++) out.push(cell(colName(x) + y, c)); return out;
    }
    return cell(id, c);
  };
  /** The rest of a path: names with dots between them, in quotes where they hold anything else. */
  const path = (first: string): string[] => { const l = first.split('.'); if (l[l.length - 1] === '') { l.pop(); if (t[i].k !== 's') throw new FormulaError('#SYNTAX'); l.push(t[i++].v); } while (is('.')) { i++; const k = t[i]; if (k.k !== 'id' && k.k !== 's') throw new FormulaError('#SYNTAX'); i++; l.push(...(k.k === 's' ? [k.v] : k.v.split('.'))); if (l[l.length - 1] === '') { l.pop(); if (t[i].k !== 's') throw new FormulaError('#SYNTAX'); l.push(t[i++].v); } } return l; };
  const post = (): V => { let v = atom(); while (is('%')) { i++; v = decimalDiv(num(v), 100); } return v; };
  const power = (): V => { const a = post(); if (is('^')) { i++; return num(a) ** num(power()); } return a; };
  const mul = bin(power, ['*', '/'], (o, a, b) => { if (o === '/' && !num(b)) throw new FormulaError('#DIV/0'); return o === '*' ? decimalMul(num(a), num(b)) : decimalDiv(num(a), num(b)); });
  const add = bin(mul, ['+', '-'], (o, a, b) => (o === '+' ? decimalAdd(num(a), num(b)) : decimalSub(num(a), num(b))));
  const cat = bin(add, ['&'], (_, a, b) => str(a) + str(b));
  const expr: () => V = bin(cat, ['=', '==', '!=', '<>', '<', '>', '<=', '>='], (o, a, b) => {
    const n = numeric(a) && numeric(b); const l = n ? num(a) : str(a), r = n ? num(b) : str(b);
    return o === '=' || o === '==' ? l === r : o === '<>' || o === '!=' ? l !== r : o === '<' ? l < r : o === '>' ? l > r : o === '<=' ? l <= r : l >= r;
  });
  const v = expr(); if (t[i].k !== 'end') throw new FormulaError('#SYNTAX'); return v;
}
function expand(t: string, c: Ctx): string { return t.includes('{{') ? t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (all, k: string) => { if (k.startsWith('=')) return said(() => run(k.slice(1), c)); return c.fields.some((f) => f.name === k) ? said(() => fieldOf(c.fields, k)) || all : all; }) : t; }
/** Whether a text is worked out rather than plain. */
export const formed = (t: string) => (t.length > 1 && t[0] === '=') || t.includes('{{');
const said = (f: () => V) => { try { return str(f()); } catch (e) { if (e instanceof FormulaError) return e.message; throw e; } };
setWork((t) => run(t.slice(1), { fields: book()?.fields as Field[] ?? [], busy: new Set() }));
/** What the formula of a dial comes to. Errors are for whoever asks. */
export const forDial = (t: string, dial: Dial): number => { const v = run(t.replace(/^\s*=/, ''), { fields: book()?.fields as Field[] ?? [], busy: new Set(), dial }); if (Array.isArray(v) ? !v.length : typeof v === 'string' && !numeric(v)) throw new FormulaError('#VALUE'); return num(v); };
/** The text to draw for a cell or text layer: a formula result, or the text with {{fields}} and {{= formulas}} filled in. */
export function show(t: string, fields: Field[], cells?: Cell[][], self?: string): string { const v = value(t, fields, cells, self); return typeof v === 'string' ? v : str(v); }
/** The same before it is written out, so that a number is still a number. */
export function value(t: string, fields: Field[], cells?: Cell[][], self?: string, endless = false): string | number | boolean {
  if (!t.startsWith('=') || t.length < 2) return expand(t, { fields, cells, busy: new Set() });
  const c = (): Ctx => ({ fields, cells, endless, busy: new Set(self ? [`!${self}`] : []) }), out = (v: V) => (Array.isArray(v) ? (endless ? out(v[0] ?? '') : str(v)) : v) as string | number | boolean;
  const once = () => out(self && cells ? cell(self, { ...c(), busy: new Set() }) : run(t.slice(1), c()));
  try { return self && cells?.[+/\d+$/.exec(self)![0] - 1]?.[colAt(/^[A-Z]+/.exec(self)![0])]?.t === t ? once() : out(run(t.slice(1), c())); } catch (e) {
    if (e instanceof FormulaError) return e.message;
    // A long chain of cells runs too deep: work it out from the top, so that each finds the one before it done.
    if (e instanceof RangeError && cells && self) { try { const to = +/\d+$/.exec(self)![0]; for (let y = 0; y < to; y++) for (let x = 0; x < cells[y].length; x++) if (cells[y][x].t.startsWith('=')) try { cell(colName(x) + (y + 1), { ...c(), busy: new Set() }); } catch { /* it says so itself */ } return once(); } catch { /* below */ } }
    return '#ERROR';
  }
}
/** Rewrites the cells a formula points at. A dollar sign keeps its part in place. */
export function refs(f: string, to: (r: { col: number; row: number; fixC: boolean; fixR: boolean; sheet?: string }) => { col: number; row: number } | null): string {
  return f.replace(/"(?:[^"]|"")*"|((?:'(?:[^']|'')+'|[\p{L}_][\p{L}\p{N}_.]*)!)?(?<![\p{L}\p{N}_.$])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\p{L}\p{N}_.(])/gu, (all, sh: string | undefined, a: string, col: string, b: string, row: string) => { if (!col) return all; const r = to({ col: colAt(col.toUpperCase()), row: +row - 1, fixC: !!a, fixR: !!b, sheet: sh?.slice(0, -1).replace(/^'|'$/g, '') }); return r ? `${sh ?? ''}${a}${colName(r.col)}${b}${r.row + 1}` : '#REF'; });
}
const RANGE = /"(?:[^"]|"")*"|((?:'(?:[^']|'')+'|[\p{L}_][\p{L}\p{N}_.]*)!)?(?<![\p{L}\p{N}_.$])(\$?[A-Za-z]{1,3}\$?\d+):(\$?[A-Za-z]{1,3}\$?\d+)(?![\p{L}\p{N}_.(])/gu;
/** A formula as it reads after rows or columns came, went or moved. `to` says where each one is now, or null where it is gone. Ranges stretch and shrink with what is in them, and stay as they are while things only trade places. */
export function relined(f: string, down: boolean, to: (i: number) => number | null, mine: (sheet?: string) => boolean, trade = false): string {
  type R = { col: number; row: number }; const of = (r: R) => (down ? r.row : r.col), put = (r: R, i: number) => (down ? { col: r.col, row: i } : { col: i, row: r.row }), name = (s?: string) => s?.replace(/!$/, '').replace(/^'|'$/g, '').replace(/''/g, "'"), kept: string[] = [];
  const s = f.replace(RANGE, (all, sh: string | undefined, a: string, b: string) => {
    if (!a) return all; let out = all;
    if (!trade && mine(name(sh))) { let x = 0, y = 0; refs(a, (r) => ((x = of(r)), r)); refs(b, (r) => ((y = of(r)), r)); let lo = Math.min(x, y), hi = Math.max(x, y); while (lo <= hi && to(lo) === null) lo++; while (hi >= lo && to(hi) === null) hi--; out = lo > hi ? '#REF' : `${sh ?? ''}${refs(a, (r) => put(r, to(x <= y ? lo : hi)!))}:${refs(b, (r) => put(r, to(x <= y ? hi : lo)!))}`; }
    kept.push(out); return `\u0001${kept.length - 1}\u0002`;
  });
  return refs(s, (r) => { if (!mine(name(r.sheet))) return r; const i = to(of(r)); return i === null ? null : put(r, i); }).replace(/\u0001(\d+)\u0002/g, (_, i: string) => kept[+i]);
}
/** A formula as it reads after it was copied to another cell. */
export const carried = (f: string, dr: number, dc: number) => (f.startsWith('=') ? refs(f, (r) => { const col = r.fixC ? r.col : r.col + dc, row = r.fixR ? r.row : r.row + dr; return col < 0 || row < 0 ? null : { col, row }; }) : f);
