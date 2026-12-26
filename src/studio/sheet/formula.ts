import { AndFunction, BiStatFunction, MapFunction, NotFunction, OrFunction, SwitchFunction, TextAfterFunction, TextBeforeFunction, UniStatFunction, UniqueFunction, XORFunction, decimalAdd, decimalDiv, decimalMul, decimalSub, formatExactNumber, numberToWords, toTruthy } from './functions';
import { more, type Grid, type Kit, type V } from './more';
import { toSerial } from './format';
import { FormulaError, book, fieldOf, here, onPage, refer, setWork, sheetOf } from '../../tools/media/links';
import type { Cell, Field } from '../model';

/** What the formula of a dial is given on top: its own value, its time, and what only a dial can do. */
export interface Dial { value: number; time: number; call: (name: string, a: (() => number)[], text: () => string) => number | undefined }
interface Ctx { cells?: Cell[][]; fields: Field[]; busy: Set<string>; sheet?: string; /** A spreadsheet goes on for ever: what lies outside is empty. */ endless?: boolean; dial?: Dial; /** The cell that is worked out. */ at?: string; /** Names that LET gives. */ lets?: Map<string, V> }
/** How high the rows of a table are, for sums that leave out hidden ones. */
export const highOf = new WeakMap<object, number[]>();
/** What cells came to, kept for as long as the file they read from stays the same. */
type Memo = WeakMap<Cell[][], Map<string, { v?: V; e?: unknown }>>; const kept = new WeakMap<object, Memo>(); let loose: Memo = new WeakMap(), looseOf: unknown;
const memoOf = (c: Ctx): Memo => { const b = book(); if (!b) { if (looseOf !== c.fields) { looseOf = c.fields; loose = new WeakMap(); } return loose; } let m = kept.get(b); if (!m) kept.set(b, (m = new WeakMap())); return m; };
const TOK = /\s*(?:(\$?\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|"((?:[^"\\]|\\.|"")*)"|'((?:[^'\\]|\\.|'')*)'|@([\p{L}_][\p{L}\p{N}_]*)|(\$?[A-Za-z]{1,3}\$?\d+(?![\p{L}\p{N}_.])|\$[A-Za-z]{1,3}|[\p{L}_][\p{L}\p{N}_.]*)|(<=|>=|<>|!=|==|[-+*/^&%(),:<>=!.;{}]))/uy;
type T = { k: 'n' | 's' | 'f' | 'id' | 'op' | 'end'; v: string; /** In single quotes, so it may be a name. */ q?: boolean };
function lex(src: string): T[] {
  const out: T[] = []; TOK.lastIndex = 0;
  while (TOK.lastIndex < src.trimEnd().length) {
    const m = TOK.exec(src); if (!m) throw new FormulaError('#SYNTAX');
    out.push(m[1] !== undefined ? { k: 'n', v: m[1].replace('$', '') } : m[2] !== undefined ? { k: 's', v: m[2].replace(/""/g, '"') } : m[3] !== undefined ? { k: 's', v: m[3].replace(/''/g, "'"), q: true } : m[4] ? { k: 'f', v: m[4] } : m[5] ? { k: 'id', v: m[5].replace(/\$/g, '') } : { k: 'op', v: m[6] === ';' ? ',' : m[6], q: m[6] === ';' });
  }
  return [...out, { k: 'end', v: '' }];
}
/** While a spreadsheet is worked out: numbers keep every digit, and words are no numbers. */
let strict = false;
/** What went wrong in one cell of many, kept in its place. */
const BAD = '\u0000', bad = (v: V): boolean => typeof v === 'string' && v[0] === BAD, sound = (v: V): V => { if (bad(v)) throw new FormulaError(String(v).slice(1)); return v; };
const held = (f: () => V): V => { try { return f(); } catch (e) { if (strict && e instanceof FormulaError && e.message !== '#LOOP') return BAD + e.message; throw e; } };
/** Does something with one value, or with each of many. */
const each = (f: (...a: V[]) => V, ...a: V[]): V => {
  if (!a.some(Array.isArray)) return f(...a.map(sound)); const w = Math.max(...a.map((v) => (Array.isArray(v) ? v.wide ?? 1 : 1))), h = Math.max(...a.map((v) => (Array.isArray(v) ? Math.ceil(v.length / (v.wide ?? 1)) : 1))), out: Grid = []; out.wide = w;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push(held(() => f(...a.map((v) => { if (!Array.isArray(v)) return sound(v); const W = v.wide ?? 1, H = Math.ceil(v.length / W), q = v[(H === 1 ? 0 : y) * W + (W === 1 ? 0 : x)]; if (q === undefined) throw new FormulaError('#N/A'); return sound(q); })))); return out;
};
const num = (v: V): number => { if (Array.isArray(v)) return num(v[0] ?? 0); sound(v); if (strict && typeof v === 'string' && v.trim() && !numeric(v)) throw new FormulaError('#VALUE'); if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; const n = parseFloat(v.replace(/[^\d.eE+-]/g, '')); return Number.isFinite(n) ? n : 0; };
const str = (v: V): string => (Array.isArray(v) ? v.map(str).join(', ') : typeof v === 'number' ? (strict ? String(+v.toPrecision(15)) : formatExactNumber(v)) : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : v[0] === BAD ? v.slice(1) : v);
const flat = (a: V[]): V[] => a.flatMap((v) => (Array.isArray(v) ? flat(v) : [v]));
const numeric = (v: V) => typeof v === 'number' || (typeof v === 'string' && /\d/.test(v) && Number.isFinite(Number(v.replace(/[,\s\p{Sc}]/gu, ''))));
const colAt = (s: string) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
export const colName = (i: number): string => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));

function cell(ref: string, c: Ctx): V {
  const m = /^([A-Z]+)(\d+)$/.exec(ref)!; const x = colAt(m[1]), y = Number(m[2]) - 1; const t = c.cells?.[y]?.[x]?.t;
  if (t === undefined) { if (c.endless) return ''; throw new FormulaError('#REF'); }
  if (c.cells![y][x].num === '@') return t; if (!t.startsWith('=')) { if (c.endless) { if (/^(true|false)$/i.test(t)) return /^t/i.test(t); if (/^#(N\/A|DIV\/0!|NAME\?|REF!|VALUE!|NUM!|NULL!)$/.test(t)) throw new FormulaError(t.replace(/[!?]$/, '')); } return numeric(t) ? num(t) : expand(t, c); }
  const key = `${c.sheet ?? ''}!${ref}`; if (c.busy.has(key)) throw new FormulaError('#LOOP');
  const memo = memoOf(c); let m0 = memo.get(c.cells!); if (!m0) memo.set(c.cells!, (m0 = new Map())); const had = m0.get(ref); if (had) { if (had.e) throw had.e; return had.v!; }
  c.busy.add(key); try { const v = run(t.slice(1), { ...c, at: ref, lets: undefined }); m0.set(ref, { v }); return v; } catch (e) { if (e instanceof FormulaError && e.message !== '#LOOP') m0.set(ref, { e }); throw e; } finally { c.busy.delete(key); }
}
const kit: Kit = { num, str, flat, numeric, fail: (m) => { throw new FormulaError(m); } };
const EACH = new Set('ABS SIGN SQRT EXP LN LOG10 INT EVEN ODD ISNUMBER ISTEXT ISBLANK ISNONTEXT ISLOGICAL ISEVEN ISODD LEN UPPER LOWER PROPER TRIM CLEAN VALUE YEAR MONTH DAY HOUR MINUTE SECOND WEEKDAY WEEKNUM ISOWEEKNUM ROUND ROUNDUP ROUNDDOWN TRUNC MOD QUOTIENT POWER LEFT RIGHT MID FIND SEARCH SUBSTITUTE REPLACE REPT TEXT EXACT DATE EDATE EOMONTH SIN COS TAN DEGREES RADIANS CODE CHAR CEILING FLOOR MROUND DATEVALUE NOT'.split(' '));
const WHOLE = new Set('SUMPRODUCT SUMSQ LARGE SMALL RANK RANK.EQ PERCENTILE PERCENTILE.INC QUARTILE QUARTILE.INC STDEV.S STDEV.P STDEVP VAR.S VAR.P VARP TEXTJOIN CONCAT CONCATENATE NPV IRR GEOMEAN HARMEAN AVEDEV CORREL SLOPE INTERCEPT RSQ'.split(' '));
const near = (v: number, d: number) => { const p = 10 ** Math.min(300, Math.abs(d)), a = Math.abs(v) * (1 + 4e-16); return Math.sign(v) * (d < 0 ? Math.round(a / p) * p : a * p > 9e15 ? Math.abs(v) : Math.round(a * p) / p); };
const nothing = (v: number | null): number => { if (v === null) throw new FormulaError('#DIV/0'); return v; };
/** What Excel does otherwise than the rest of the app, for spreadsheets. */
function exact(name: string, raw: (() => V)[]): V | undefined {
  if (raw.length && EACH.has(name)) { const a = raw.map((f) => f()); if (a.some(Array.isArray)) return each((...v) => call(name, v.map((x) => () => x)), ...a); a.forEach(sound); raw = a.map((x) => () => x); }
  else if (WHOLE.has(name)) { const a = raw.map((f) => f()); flat(a).forEach(sound); raw = a.map((x) => () => x); }
  const l = () => raw.flatMap((f) => { const v = f(); return Array.isArray(v) ? flat(v).filter((x) => (sound(x), typeof x === 'number')) as number[] : typeof v === 'number' ? [v] : typeof v === 'boolean' ? [+v] : numeric(v) ? [num(v)] : []; }), sum = (a: number[]) => { let s = 0, c = 0; for (const v of a) { const t = s + v; c += Math.abs(s) >= Math.abs(v) ? s - t + v : v - t + s; s = t; } return +(s + c).toPrecision(15); };
  switch (name) {
    case 'SUM': return sum(l()); case 'AVERAGE': { const a = l(); return nothing(a.length ? sum(a) / a.length : null); } case 'COUNT': return raw.flatMap((f) => flat([held(f)])).filter((v) => typeof v === 'number').length;
    case 'MIN': return l().reduce((a, b) => Math.min(a, b), Infinity) % Infinity || 0; case 'MAX': return l().reduce((a, b) => Math.max(a, b), -Infinity) % Infinity || 0; case 'PRODUCT': { const a = l(); return a.length ? a.reduce((p, q) => p * q, 1) : 0; } case 'MEDIAN': { const a = l().sort((x, y) => x - y), m = a.length >> 1; if (!a.length) throw new FormulaError('#NUM'); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
    case 'STDEV': case 'VAR': { const a = l(), m = sum(a) / a.length, v = nothing(a.length > 1 ? sum(a.map((x) => (x - m) ** 2)) / (a.length - 1) : null); return name === 'VAR' ? v : Math.sqrt(v); } case 'MODE': return more('MODE.SNGL', raw, kit);
    case 'ROUND': return near(num(raw[0]()), Math.trunc(num(raw[1]?.() ?? 0))); case 'MOD': { const a = num(raw[0]()), b = num(raw[1]()); if (!b) throw new FormulaError('#DIV/0'); return +(a - b * Math.floor(a / b)).toPrecision(14); } case 'TRIM': return str(raw[0]()).trim().replace(/ {2,}/g, ' ');
    case 'IF': { const c = sound(raw[0]()); if (Array.isArray(c)) { const a = raw[1]?.() ?? true, b = raw[2]?.() ?? false; return each((q, x, y) => (yes(q) ? x : y), c, a, b); } return yes(c) ? raw[1]?.() ?? true : raw[2] ? raw[2]() : false; }
    case 'AND': case 'OR': { const a = flat(raw.map((f) => f())).filter((v) => sound(v) !== '').map(yes); return name === 'AND' ? a.every(Boolean) : a.some(Boolean); }
    case 'IFERROR': { const v = held(raw[0]); if (Array.isArray(v)) return v.map((x) => (bad(x) ? raw[1]?.() ?? '' : x)) as Grid; return bad(v) ? raw[1]?.() ?? '' : v; } case 'ISERROR': case 'ISNA': case 'ISERR': { const f = (v: V) => bad(v) && (name === 'ISERROR' || (v === `${BAD}#N/A`) === (name === 'ISNA')), v = held(raw[0]); if (!Array.isArray(v)) return f(v); const o: Grid = v.map(f); o.wide = v.wide; return o; } case 'IFNA': { const v = held(raw[0]); return v === `${BAD}#N/A` ? raw[1]?.() ?? '' : sound(v); }
    case 'COUNTA': return raw.flatMap((f) => flat([held(f)])).filter((v) => v !== '').length;
  } return EACH.has(name) || WHOLE.has(name) ? plain(name, raw) : undefined;
}
const yes = (v: V): boolean => { if (typeof v === 'string' && !/^(true|false|)$/i.test(v) && !numeric(v)) throw new FormulaError('#VALUE'); return toTruthy(str(v)); };
const call = (name: string, raw: (() => V)[]): V => (strict ? exact(name, raw) : undefined) ?? plain(name, raw);
function plain(name: string, raw: (() => V)[]): V {
  if (name === 'DATE' && raw.length === 3) { const [y, m, d] = raw.map((f) => num(f())); return toSerial(y, m, d); }
  if (!(name in UniStatFunction) && !(name in BiStatFunction)) { const v = more(name, raw, kit); if (v !== undefined) return v; }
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
function run(src: string, c: Ctx): V { const was = strict; strict = !!c.endless; try { return sound(read(src, c)); } finally { strict = was; } }
function read(src: string, c: Ctx): V {
  const t = lex(src); let i = 0;
  const is = (...v: string[]) => t[i].k === 'op' && v.includes(t[i].v); const eat = (v: string) => { if (!is(v)) throw new FormulaError('#SYNTAX'); i++; };
  const bin = (next: () => V, ops: string[], f: (o: string, a: V, b: V) => V) => () => { let a = next(); while (is(...ops)) { const o = t[i++].v; a = f(o, a, next()); } return a; };
  const atom = (): V => {
    const k = t[i++];
    if (k.k === 'n' && is(':') && t[i + 1].k === 'n' && c.cells && /^\d+$/.test(k.v)) { i++; const a = +k.v, b = +t[i++].v, out: Grid = []; out.wide = Math.max(...c.cells.map((r) => r.length)); for (let y = Math.min(a, b); y <= Math.max(a, b); y++) for (let x = 0; x < out.wide; x++) out.push(held(() => cell(colName(x) + y, c))); return out; }
    if (k.k === 'n') return Number(k.v);
    if (k.k === 'op' && k.v === '{') { const out: Grid = []; let n = 0; while (!is('}')) { if (t[i].k === 'end') throw new FormulaError('#SYNTAX'); if (is(',')) { if (t[i].q) out.wide ??= n; i++; } out.push(expr()); n++; } i++; out.wide ??= n; return out; }
    if ((k.k === 's' || k.k === 'id') && is('!')) {
      i++; const s = sheetOf(k.v); if (!s) throw new FormulaError('#REF'); const keep = c, r = { ...c, cells: s.cells as Cell[][], sheet: k.v, dial: undefined, endless: s.endless }; return onPage(s.where, () => { c = r; try { return atom(); } finally { c = keep; } });
    }
    if (k.k === 's') return k.q && is('.') ? refer(path(k.v)) : k.v.replace(/\\(.)/g, '$1');
    if (k.k === 'f') { const v = fieldOf(c.fields, k.v), f = c.fields.find((x) => x.name === k.v); return typeof v === 'string' && numeric(v) && f?.type !== 'text' ? num(v) : v; }
    if (k.k === 'op' && k.v === '(') { const v = expr(); eat(')'); return v; }
    if (k.k === 'op' && k.v === '-') return each((v) => -num(v), strict ? post() : power()); if (k.k === 'op' && k.v === '+') return strict ? post() : num(power());
    if (k.k !== 'id') throw new FormulaError('#SYNTAX');
    const id = k.v.toUpperCase().replace(/^_XLFN\.(_XLWS\.)?/, ''); if (c.lets?.has(id) && !is('(')) return c.lets.get(id)!;
    if (is('(')) {
      i++; const args: (() => V)[] = []; const at: number[] = [];
      if (!is(')')) do { if (is(',')) i++; const start = i; let depth = 0; at.push(start); while (t[i].k !== 'end' && !(depth === 0 && is(',', ')'))) { if (is('(', '{')) depth++; else if (is(')', '}')) depth--; i++; } args.push(() => { const keep = i; i = start; try { return expr(); } finally { i = keep; } }); } while (is(','));
      eat(')'); const got = places(id, args, at); if (got !== undefined) return got; const own = c.dial?.call(k.v, args.map((f) => () => num(f())), () => str(args[0]?.() ?? '')); return own ?? sound(call(id, args));
    }
    if (id === 'TRUE') return true; if (id === 'FALSE') return false; if (id === 'VALUE' && c.dial) return c.dial.value; if (id === 'TIME') return c.dial?.time ?? book()?.time ?? 0;
    if (is(':') && /^[A-Z]{1,3}$/.test(id) && t[i + 1].k === 'id') { i++; const a = colAt(id), b = colAt(t[i++].v.toUpperCase()), lo = Math.min(a, b), hi = Math.max(a, b), out: Grid = []; (c.cells ?? []).forEach((_, y) => { for (let x = lo; x <= hi; x++) out.push(x < c.cells![y].length ? held(() => cell(colName(x) + (y + 1), c)) : ''); }); out.wide = hi - lo + 1; return out; }
    if (!/^[A-Z]{1,3}\d+$/.test(id) || is('.') || !c.cells) { const f = is('.') ? undefined : c.fields.find((x) => x.name.toUpperCase() === id); if (f) { const v = fieldOf(c.fields, f.name); return typeof v === 'string' && numeric(v) ? num(v) : v; } return refer(path(k.v)); }
    if (is(':')) {
      i++; const b = /^([A-Z]+)(\d+)$/.exec(t[i++].v.toUpperCase()), a = /^([A-Z]+)(\d+)$/.exec(id)!; if (!b) throw new FormulaError('#REF');
      const out: Grid = []; out.wide = Math.abs(colAt(a[1]) - colAt(b[1])) + 1; for (let y = Math.min(+a[2], +b[2]); y <= Math.max(+a[2], +b[2]); y++) for (let x = Math.min(colAt(a[1]), colAt(b[1])); x <= Math.max(colAt(a[1]), colAt(b[1])); x++) out.push(held(() => cell(colName(x) + y, c))); return out;
    }
    return cell(id, c);
  };
  /** The cells an argument names, rather than what is in them. */
  const spot = (j: number): { c: Ctx; r0: number; c0: number; h: number; w: number } | null => {
    let k = c, q = j; if ((t[q].k === 's' || t[q].k === 'id') && t[q + 1].v === '!' && t[q + 1].k === 'op') { const s = sheetOf(t[q].v); if (!s) throw new FormulaError('#REF'); k = { ...c, cells: s.cells as Cell[][], sheet: t[q].v, endless: s.endless }; q += 2; }
    const of = (x: T) => (x.k === 'id' ? /^([A-Z]{1,3})(\d+)$/.exec(x.v.toUpperCase()) : null), a = of(t[q]); if (!a) { const f = t[q].k === 'id' && t[q].v.toUpperCase() === 'OFFSET' ? 1 : 0; return f ? moved(q + 2) : null; } const b = t[q + 1].k === 'op' && t[q + 1].v === ':' ? of(t[q + 2]) : a; if (!b) return null;
    const x0 = colAt(a[1]), x1 = colAt(b[1]), y0 = +a[2] - 1, y1 = +b[2] - 1; return { c: k, r0: Math.min(y0, y1), c0: Math.min(x0, x1), h: Math.abs(y1 - y0) + 1, w: Math.abs(x1 - x0) + 1 };
  };
  const moved = (j: number) => { const a = spot(j); if (!a) return null; const keep = i, l: (number | undefined)[] = []; i = j; let depth = 0; while (t[i].k !== 'end' && !(depth === 0 && is(',', ')'))) { if (is('(')) depth++; else if (is(')')) depth--; i++; } while (is(',')) { i++; l.push(is(',', ')') ? undefined : Math.trunc(num(expr()))); } i = keep; const o = { ...a, r0: a.r0 + (l[0] ?? 0), c0: a.c0 + (l[1] ?? 0), h: l[2] ?? a.h, w: l[3] ?? a.w }; if (o.r0 < 0 || o.c0 < 0 || o.h < 1 || o.w < 1) throw new FormulaError('#REF'); return o; };
  const readAt = (s: NonNullable<ReturnType<typeof spot>>, skip?: (r: number, c: number) => boolean): V => { if (!skip && s.h * s.w === 1) return cell(colName(s.c0) + (s.r0 + 1), s.c); const out: Grid = []; out.wide = s.w; for (let y = s.r0; y < s.r0 + s.h; y++) for (let x = s.c0; x < s.c0 + s.w; x++) if (!skip?.(y, x)) out.push(held(() => cell(colName(x) + (y + 1), s.c))); return out; };
  /** Functions that ask where a cell is, not only what it holds. */
  const places = (id: string, args: (() => V)[], at: number[]): V | undefined => {
    switch (id) {
      case 'LET': { const keep = c; c = { ...c, lets: new Map(c.lets) }; try { for (let j = 0; j + 1 < args.length; j += 2) c.lets!.set(t[at[j]].v.toUpperCase(), args[j + 1]()); return args[args.length - 1](); } finally { c = keep; } }
      case 'ROW': case 'COLUMN': { const s = args.length ? spot(at[0]) : null; if (s) return (id === 'ROW' ? s.r0 : s.c0) + 1; if (args.length || !c.at) throw new FormulaError('#VALUE'); return id === 'ROW' ? +/\d+$/.exec(c.at)![0] : colAt(/^[A-Z]+/.exec(c.at)![0]) + 1; }
      case 'OFFSET': { const s = moved(at[0]); if (!s) throw new FormulaError('#REF'); return readAt(s); }
      case 'INDIRECT': return run(str(args[0]()), c);
      case 'ISFORMULA': case 'FORMULATEXT': { const s = spot(at[0]), x = s?.c.cells?.[s.r0]?.[s.c0]?.t ?? ''; if (id === 'ISFORMULA') return x.startsWith('='); if (!x.startsWith('=')) throw new FormulaError('#N/A'); return x; }
      case 'SUBTOTAL': case 'AGGREGATE': { const NAMES = ['', 'AVERAGE', 'COUNT', 'COUNTA', 'MAX', 'MIN', 'PRODUCT', 'STDEV.S', 'STDEV.P', 'SUM', 'VAR.S', 'VAR.P', 'MEDIAN'], f = NAMES[num(args[0]()) % 100], from = id === 'AGGREGATE' ? 2 : 1; if (!f) throw new FormulaError('#VALUE'); const l = args.slice(from).map((a, j) => { const s = spot(at[j + from]); if (!s) return a(); const high = highOf.get(s.c.cells!); return readAt(s, (y, x) => high?.[y] === 0 || /^=\s*(SUBTOTAL|AGGREGATE)\(/i.test(s.c.cells![y]?.[x]?.t ?? '')); }); return call(f, l.map((v) => () => v)); }
    } return undefined;
  };
  /** The rest of a path: names with dots between them, in quotes where they hold anything else. */
  const path = (first: string): string[] => { const l = first.split('.'); if (l[l.length - 1] === '') { l.pop(); if (t[i].k !== 's') throw new FormulaError('#SYNTAX'); l.push(t[i++].v); } while (is('.')) { i++; const k = t[i]; if (k.k !== 'id' && k.k !== 's') throw new FormulaError('#SYNTAX'); i++; l.push(...(k.k === 's' ? [k.v] : k.v.split('.'))); if (l[l.length - 1] === '') { l.pop(); if (t[i].k !== 's') throw new FormulaError('#SYNTAX'); l.push(t[i++].v); } } return l; };
  const post = (): V => { let v = atom(); while (is('%')) { i++; v = each((q) => (strict ? num(q) / 100 : decimalDiv(num(q), 100)), v); } return v; };
  const power = (): V => { let a = post(); const up = (x: V, y: V) => { const v = num(x) ** num(y); if (!Number.isFinite(v)) throw new FormulaError('#NUM'); return v; }; if (strict) { while (is('^')) { i++; a = each(up, a, post()); } return a; } if (is('^')) { i++; return each(up, a, power()); } return a; };
  const mul = bin(power, ['*', '/'], (o, p, q) => each((a, b) => { if (o === '/' && !num(b)) throw new FormulaError('#DIV/0'); if (strict) return o === '*' ? num(a) * num(b) : num(a) / num(b); return o === '*' ? decimalMul(num(a), num(b)) : decimalDiv(num(a), num(b)); }, p, q));
  const add = bin(mul, ['+', '-'], (o, p, q) => each((a, b) => { if (strict) { const x = num(a), y = o === '+' ? num(b) : -num(b), v = x + y; return Math.abs(v) < Math.abs(x) * 2e-15 ? 0 : v; } return o === '+' ? decimalAdd(num(a), num(b)) : decimalSub(num(a), num(b)); }, p, q));
  const cat = bin(add, ['&'], (_, p, q) => (strict ? each((a, b) => str(a) + str(b), p, q) : str(p) + str(q)));
  const expr: () => V = bin(cat, ['=', '==', '!=', '<>', '<', '>', '<=', '>='], (o, p, q) => each((a, b) => {
    const n = strict ? (typeof a === 'number' || a === '') && (typeof b === 'number' || b === '') && a !== b : numeric(a) && numeric(b); if (strict && !n && (typeof a === 'number') !== (typeof b === 'number') && a !== '' && b !== '') { const less = typeof a === 'number'; return o === '<>' || o === '!=' || (o[0] === '<' ? less : o[0] === '>' ? !less : false); } let l = n ? num(a) : str(a), r = n ? num(b) : str(b); if (!n && c.cells) { l = String(l).toLowerCase(); r = String(r).toLowerCase(); if (o[0] === '=' || o === '<>' || o === '!=') { /* An empty cell counts as nothing at all. */ if (l === '' && b === 0) r = ''; if (r === '' && a === 0) l = ''; } }
    return o === '=' || o === '==' ? l === r : o === '<>' || o === '!=' ? l !== r : o === '<' ? l < r : o === '>' ? l > r : o === '<=' ? l <= r : l >= r;
  }, p, q));
  const v = expr(); if (t[i].k !== 'end') throw new FormulaError('#SYNTAX'); return v;
}
function expand(t: string, c: Ctx): string { return t.includes('{{') ? t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (all, k: string) => { if (k.startsWith('=')) return said(() => run(k.slice(1), c)); return c.fields.some((f) => f.name === k) ? said(() => fieldOf(c.fields, k)) || all : all; }) : t; }
/** Whether a text is worked out rather than plain. */
export const formed = (t: string) => (t.length > 1 && t[0] === '=') || t.includes('{{');
const said = (f: () => V) => { try { return str(f()); } catch (e) { if (e instanceof FormulaError) return e.message; throw e; } };
setWork((t) => run(t.slice(1), { fields: book()?.fields as Field[] ?? [], busy: new Set() }));
/** What the formula of a dial comes to. Errors are for whoever asks. */
export const forDial = (t: string, dial: Dial): number => { const v = run(t.replace(/^\s*=/, ''), { fields: book()?.fields as Field[] ?? [], busy: new Set(), dial }); if (Array.isArray(v) ? !v.length : typeof v === 'string' && !numeric(v)) throw new FormulaError('#VALUE'); return num(v); };
/** Errors as spreadsheets write them. */
const said4 = (m: string) => ({ '#NAME': '#NAME?', '#SYNTAX': '#NAME?', '#LOOP': '#LOOP', '#N/A': '#N/A' })[m] ?? (m.endsWith('!') ? m : `${m}!`);
/** The text to draw for a cell or text layer: a formula result, or the text with {{fields}} and {{= formulas}} filled in. */
export function show(t: string, fields: Field[], cells?: Cell[][], self?: string): string { const v = value(t, fields, cells, self); return typeof v === 'string' ? v : str(v); }
/** The same before it is written out, so that a number is still a number. */
export function value(t: string, fields: Field[], cells?: Cell[][], self?: string, endless = false): string | number | boolean {
  if (!t.startsWith('=') || t.length < 2) return expand(t, { fields, cells, busy: new Set() });
  const c = (): Ctx => ({ fields, cells, endless, busy: new Set(self ? [`!${self}`] : []) }), out = (v: V) => (Array.isArray(v) ? (endless ? out(v[0] ?? '') : str(v)) : v) as string | number | boolean;
  const once = () => out(self && cells ? cell(self, { ...c(), busy: new Set() }) : run(t.slice(1), c()));
  try { return self && cells?.[+/\d+$/.exec(self)![0] - 1]?.[colAt(/^[A-Z]+/.exec(self)![0])]?.t === t ? once() : out(run(t.slice(1), c())); } catch (e) {
    if (e instanceof FormulaError) return endless ? said4(e.message) : e.message;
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
