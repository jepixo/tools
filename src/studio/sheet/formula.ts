import { AndFunction, BiStatFunction, MapFunction, NotFunction, OrFunction, SwitchFunction, TextAfterFunction, TextBeforeFunction, UniStatFunction, UniqueFunction, XORFunction, decimalAdd, decimalDiv, decimalMul, decimalSub, formatExactNumber, numberToWords, toTruthy } from './functions';
import type { Cell, Field } from '../model';

type V = string | number | boolean | V[];
interface Ctx { cells?: Cell[][]; fields: Field[]; busy: Set<string>; sheet?: string }
/** Finds another table by layer name, for references such as Items!A1 or 'My items'!A1:A4. The store fills this in. */
let sheet: (name: string) => Cell[][] | undefined = () => undefined;
export const setSheets = (f: typeof sheet) => { sheet = f; };
class FormulaError extends Error {}
const TOK = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|@([\p{L}_][\p{L}\p{N}_]*)|([\p{L}_][\p{L}\p{N}_]*)|(<=|>=|<>|!=|==|[-+*/^&%(),:<>=!]))/uy;
type T = { k: 'n' | 's' | 'f' | 'id' | 'op' | 'end'; v: string };
function lex(src: string): T[] {
  const out: T[] = []; TOK.lastIndex = 0;
  while (TOK.lastIndex < src.trimEnd().length) {
    const m = TOK.exec(src); if (!m) throw new FormulaError('#SYNTAX');
    out.push(m[1] !== undefined ? { k: 'n', v: m[1] } : m[2] !== undefined ? { k: 's', v: m[2] } : m[3] !== undefined ? { k: 's', v: m[3] } : m[4] ? { k: 'f', v: m[4] } : m[5] ? { k: 'id', v: m[5] } : { k: 'op', v: m[6] });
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
  if (t === undefined) throw new FormulaError('#REF');
  if (!t.startsWith('=')) return numeric(t) ? num(t) : expand(t, c);
  const key = `${c.sheet ?? ''}!${ref}`; if (c.busy.has(key)) throw new FormulaError('#LOOP');
  c.busy.add(key); try { return run(t.slice(1), c); } finally { c.busy.delete(key); }
}
function call(name: string, raw: (() => V)[]): V {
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
      i++; const cells = sheet(k.v); if (!cells) throw new FormulaError('#REF'); const keep = c; c = { ...c, cells, sheet: k.v }; try { return atom(); } finally { c = keep; }
    }
    if (k.k === 's') return k.v.replace(/\\(.)/g, '$1');
    if (k.k === 'f') { const f = c.fields.find((x) => x.name === k.v); if (!f) throw new FormulaError('#FIELD'); return numeric(f.value) && f.type === 'number' ? num(f.value) : f.value; }
    if (k.k === 'op' && k.v === '(') { const v = expr(); eat(')'); return v; }
    if (k.k === 'op' && k.v === '-') return -num(power()); if (k.k === 'op' && k.v === '+') return num(power());
    if (k.k !== 'id') throw new FormulaError('#SYNTAX');
    const id = k.v.toUpperCase();
    if (is('(')) {
      i++; const args: (() => V)[] = []; const at: number[] = [];
      if (!is(')')) do { if (is(',')) i++; const start = i; let depth = 0; at.push(start); while (t[i].k !== 'end' && !(depth === 0 && is(',', ')'))) { if (is('(')) depth++; else if (is(')')) depth--; i++; } args.push(() => { const keep = i; i = start; const v = expr(); i = keep; return v; }); } while (is(','));
      eat(')'); return call(id, args);
    }
    if (id === 'TRUE') return true; if (id === 'FALSE') return false;
    if (!/^[A-Z]{1,2}\d+$/.test(id)) throw new FormulaError('#NAME');
    if (is(':')) {
      i++; const b = /^([A-Z]+)(\d+)$/.exec(t[i++].v.toUpperCase()), a = /^([A-Z]+)(\d+)$/.exec(id)!; if (!b) throw new FormulaError('#REF');
      const out: V[] = []; for (let y = Math.min(+a[2], +b[2]); y <= Math.max(+a[2], +b[2]); y++) for (let x = Math.min(colAt(a[1]), colAt(b[1])); x <= Math.max(colAt(a[1]), colAt(b[1])); x++) out.push(cell(colName(x) + y, c)); return out;
    }
    return cell(id, c);
  };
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
function expand(t: string, c: Ctx): string { return t.includes('{{') ? t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (all, k: string) => c.fields.find((f) => f.name === k)?.value || all) : t; }
/** The text to draw for a cell or text layer: a formula result, or the text with {{fields}} filled in. */
export function show(t: string, fields: Field[], cells?: Cell[][], self?: string): string {
  if (!t.startsWith('=') || t.length < 2) return expand(t, { fields, cells, busy: new Set() });
  try { return str(run(t.slice(1), { fields, cells, busy: new Set(self ? [`!${self}`] : []) })); } catch (e) { return e instanceof FormulaError ? e.message : '#ERROR'; }
}
