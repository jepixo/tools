import { colName, forDial, value as cellValue } from '../../studio/sheet/formula';
import { FormulaError, book, fieldOf, here, nested, refer, sheetOf, type V } from './links';


/** A small formula language in the manner of After Effects expressions. It is read and worked out here, never run as code. */
export interface Env { value: number; time: number; seed: number; /** The points' value at a time. */ at: (t: number) => number; loop: (way: 'repeat' | 'back' | 'on') => number }
export interface Formula { error?: string; run: (e: Env) => number }

const dice = (seed: number, i: number) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(seed | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** Smooth chance between -1 and 1 that is the same every time. `rough` adds finer and finer layers. */
export function noise(seed: number, x: number, rough = 1, mult = 0.5) {
  let sum = 0, all = 0, a = 1; for (let o = 0; o < Math.min(8, Math.max(1, Math.round(rough))); o++) {
    const i = Math.floor(x), f = x - i, s = seed + o * 131, u = f * f * f * (f * (f * 6 - 15) + 10); sum += a * ((dice(s, i) * (1 - u) + dice(s, i + 1) * u) * 2 - 1); all += a; a *= mult; x *= 2;
  } return sum / all;
}
const mix = (p: number, a: number, b: number) => a + (b - a) * p, unit = (t: number, a: number, b: number) => (a === b ? Number(t >= b) : Math.min(1, Math.max(0, (t - a) / (b - a))));
type Ctx = Env & { calls: number; vars: Record<string, number> };
type Node = (c: Ctx) => number;
const between = (f: (p: number) => number) => (_: Ctx, ...a: number[]) => (a.length > 3 ? mix(f(unit(a[0], a[1], a[2])), a[3], a[4]) : mix(f(unit(a[0], 0, 1)), a[1], a[2]));
const rad = Math.PI / 180;
const CALLS: Record<string, { n: [number, number]; f: (c: Ctx, ...a: number[]) => number }> = {
  wiggle: { n: [2, 5], f: (c, rate, amount, rough = 1, mult = 0.5, t = c.time) => c.value + amount * noise(c.seed + c.calls++ * 977, t * rate, rough, mult) },
  noise: { n: [1, 1], f: (c, x) => noise(c.seed, x) },
  random: { n: [0, 2], f: (c, a, b) => { const r = dice(c.seed + c.calls++ * 577, Math.round(c.time * 1000)); return a === undefined ? r : b === undefined ? r * a : mix(r, a, b); } },
  valueAtTime: { n: [1, 1], f: (c, t) => c.at(t) },
  linear: { n: [3, 5], f: between((p) => p) }, ease: { n: [3, 5], f: between((p) => p * p * (3 - 2 * p)) }, easeIn: { n: [3, 5], f: between((p) => p * p) }, easeOut: { n: [3, 5], f: between((p) => 1 - (1 - p) ** 2) },
  clamp: { n: [3, 3], f: (_, x, a, b) => Math.min(Math.max(a, b), Math.max(Math.min(a, b), x)) },
  degreesToRadians: { n: [1, 1], f: (_, x) => x * rad }, radiansToDegrees: { n: [1, 1], f: (_, x) => x / rad },
  min: { n: [1, 9], f: (_, ...a) => Math.min(...a) }, max: { n: [1, 9], f: (_, ...a) => Math.max(...a) }, pow: { n: [2, 2], f: (_, a, b) => a ** b }, atan2: { n: [2, 2], f: (_, a, b) => Math.atan2(a, b) }, mod: { n: [2, 2], f: (_, a, b) => a - b * Math.floor(a / b) },
};
for (const k of ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'abs', 'floor', 'ceil', 'round', 'sqrt', 'exp', 'log', 'sign'] as const) CALLS[k] = { n: [1, 1], f: (_, x) => Math[k](x) };
const WAYS: Record<string, 'repeat' | 'back' | 'on'> = { cycle: 'repeat', pingpong: 'back', offset: 'on' };

type Tok = { s: string; kind: 'num' | 'name' | 'str' | 'op'; line: boolean };
function tokens(text: string): Tok[] {
  const out: Tok[] = [], re = /(\/\/[^\n]*|\/\*[^]*?\*\/)|(\n)|([ \t\r]+)|(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+)|([\p{L}_][\p{L}\p{N}_]*)|("[^"\n]*"|'(?:[^'\n]|'')*')|(\*\*|[<>=!]==?|&&|\|\||[-+*/%^<>!?:(),;=.@$])/guy; let line = false, at = 0;
  while (at < text.length) { re.lastIndex = at; const m = re.exec(text); if (!m) throw new Error(`I can't read “${text[at]}”`); at = re.lastIndex; if (m[2]) line = true; if (m[1] || m[2] || m[3]) continue; out.push({ s: m[6] ? m[6].slice(1, -1).replace(/''/g, "'") : m[0], kind: m[4] ? 'num' : m[5] ? 'name' : m[6] ? 'str' : 'op', line }); line = false; }
  return out;
}
const LEVELS: Record<string, (a: number, b: number) => number>[] = [
  { '==': (a, b) => +(a === b), '===': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '!==': (a, b) => +(a !== b) }, { '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b) },
  { '+': (a, b) => a + b, '-': (a, b) => a - b }, { '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b },
];
/** Something from elsewhere in the file, as a number. */
function number(v: V, said: string): number { if (Array.isArray(v)) return number(v[0] ?? 0, said); if (typeof v === 'number') return v; if (typeof v === 'boolean') return +v; const n = parseFloat(v.replace(/[^\d.eE+-]/g, '')); if (!Number.isFinite(n)) throw new FormulaError(v ? `“${said}” is not a number` : `“${said}” is empty`); return n; }
/** One cell of a table, which may hold a formula of its own. */
const cellAt = (name: string, col: string, row: number): V => { const s = sheetOf(name), ref = col.toUpperCase() + row; if (!s) throw new FormulaError(`There is no table called “${name}”`); const x = [...col.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, t = s.cells[row - 1]?.[x]?.t ?? ''; const v = cellValue(t, (book()?.fields ?? []) as never, s.cells as never, colName(x) + row, true); if (typeof v === 'string' && /^#[A-Z/0]+$/.test(v)) throw new FormulaError(v); return v === '' ? 0 : number(v, `${name}!${ref}`); };
function read(text: string): Node {
  const l = tokens(text), known = new Set<string>(); let i = 0, deep = 0; const is = (s: string) => l[i]?.kind === 'op' && l[i].s === s, take = (s: string) => is(s) && !!++i;
  const need = (s: string) => { if (!take(s)) throw new Error(l[i] ? `“${s}” expected before “${l[i].s}”` : `“${s}” is missing at the end`); };
  const pick = (): Node => {
    const a = or(); if (!take('?')) return a; const b = pick(); need(':'); const c = pick(); return (e) => (a(e) ? b(e) : c(e));
  };
  const or = (): Node => { let a = and(); while (take('||')) { const x = a, b = and(); a = (e) => x(e) || b(e); } return a; };
  const and = (): Node => { let a = level(0); while (take('&&')) { const x = a, b = level(0); a = (e) => x(e) && b(e); } return a; };
  const level = (n: number): Node => { if (n === LEVELS.length) return sign(); let a = level(n + 1); while (l[i]?.kind === 'op' && LEVELS[n][l[i].s]) { const f = LEVELS[n][l[i++].s], x = a, b = level(n + 1); a = (e) => f(x(e), b(e)); } return a; };
  const sign = (): Node => { if (++deep > 200) throw new Error('This is nested too deeply'); try { if (take('-')) { const a = sign(); return (e) => -a(e); } if (take('+')) return sign(); if (take('!')) { const a = sign(); return (e) => +!a(e); } const a = atom(); if (take('**') || take('^')) { const b = sign(); return (e) => a(e) ** b(e); } return a; } finally { deep--; } };
  const atom = (): Node => {
    const k = l[i]; if (!k) throw new Error('Something is missing at the end'); i++;
    if (k.kind === 'num') { const v = Number(k.s); return () => v; } if (k.s === '(' && k.kind === 'op') { const a = pick(); need(')'); return a; }
    if (k.s === '@' && k.kind === 'op') { const f = l[i++]; if (f?.kind !== 'name') throw new Error('The name of a field belongs after “@”'); return () => number(fieldOf(book()?.fields ?? [], f.s), '@' + f.s); }
    const path = (): Node => { const p = [k.s]; while (take('.')) { const x = l[i++]; if (!x || x.kind === 'op' || x.kind === 'num') throw new Error('Something is missing after the dot'); p.push(x.s); } return () => number(refer(p), p.join('.')); };
    if ((k.kind === 'name' || k.kind === 'str') && take('!')) { take('$'); const m = /^([A-Za-z]{1,3})(\d*)$/.exec(l[i]?.kind === 'name' ? l[i++].s : ''); let row = m?.[2]; if (m && !row) { take('$'); if (l[i]?.kind === 'num') row = l[i++].s; } if (!m || !Number(row)) throw new Error('A cell such as A1 belongs after “!”'); return () => cellAt(k.s, m[1], Number(row)) as never; }
    if (k.kind === 'str') return path();
    if (k.kind !== 'name') throw new Error(`“${k.s}” is not expected here`);
    if (k.s === 'Math' && take('.')) return atom(); if (is('.')) return path(); if ((k.s === 'PI' || k.s === 'pi') && !known.has(k.s)) return () => Math.PI; if (k.s === 'E' && !known.has('E')) return () => Math.E; if (k.s === 'true') return () => 1; if (k.s === 'false') return () => 0;
    if (known.has(k.s)) return (e) => e.vars[k.s]; if (k.s === 'value') return (e) => e.value; if (k.s === 'time') return (e) => e.time;
    if (k.s === 'loopOut') { need('('); const w = l[i]?.kind === 'str' ? l[i++].s : 'cycle', way = WAYS[w]; if (!way) throw new Error(`loopOut knows "cycle", "pingpong" and "offset"`); need(')'); return (e) => e.loop(way); }
    const f = Object.hasOwn(CALLS, k.s) ? CALLS[k.s] : undefined; if (!f) { if (is('(')) throw new Error(`“${k.s}” is not known here`); return path(); }
    if (!is('(')) throw new Error(`“${k.s}” needs brackets: ${k.s}(…)`); i++; const a: Node[] = []; if (!is(')')) do a.push(pick()); while (take(',')); need(')');
    if (a.length < f.n[0] || a.length > f.n[1]) throw new Error(`“${k.s}” takes ${f.n[0] === f.n[1] ? f.n[0] : `${f.n[0]} to ${f.n[1]}`} number${f.n[1] === 1 ? '' : 's'}`); return (e) => f.f(e, ...a.map((x) => x(e)));
  };
  const lines: Node[] = []; while (take(';'));
  while (i < l.length) {
    if (l[i].kind === 'name' && ['var', 'let', 'const'].includes(l[i].s)) i++;
    if (l[i]?.kind === 'name' && l[i + 1]?.kind === 'op' && l[i + 1].s === '=') { const n = l[i].s; i += 2; const v = pick(); known.add(n); lines.push((e) => (e.vars[n] = v(e))); } else lines.push(pick());
    if (i < l.length && !is(';') && !l[i].line) throw new Error(`“${l[i].s}” is not expected here`); while (take(';'));
  }
  if (!lines.length) return (e) => e.value; return (e) => { let v = 0; for (const n of lines) v = n(e); return v; };
}
/** A dial's formula in the language of spreadsheets, once it begins with an equals sign. */
const sheetly = (text: string): Node => (c) => forDial(text, { value: c.value, time: c.time, call: (name, a, word) => {
  if (name === 'loopOut') { const way = WAYS[a.length ? word() : 'cycle']; if (!way) throw new FormulaError('#VALUE'); return c.loop(way); }
  const f = /^(?:wiggle|noise|random|valueAtTime|linear|ease|easeIn|easeOut|clamp)$/.test(name) ? CALLS[name] : undefined; if (!f) return undefined; if (a.length < f.n[0] || a.length > f.n[1]) throw new FormulaError('#VALUE'); return f.f(c, ...a.map((x) => x()));
} });
/** What is wrong with a formula right now, in words. */
const WORDS: Record<string, string> = { '#NAME': 'It names something that is not in this file', '#REF': 'It points at something that is not there', '#LOOP': 'It leads back to itself', '#FIELD': 'There is no field of that name', '#SYNTAX': 'It can’t be read as it stands', '#VALUE': 'What it comes to is not a number', '#DIV/0': 'It divides by nothing' };
export const inWords = (m: string) => WORDS[m] ?? m;
/** What goes wrong when it is worked out now, if anything. */
export const trial = (text: string): string | undefined => { const f = formula(text); if (f.error) return f.error; try { f.run({ value: 1, time: 0, seed: 1, at: () => 1, loop: () => 1 }); } catch (x) { if (x instanceof RangeError) return inWords('#LOOP'); if (x instanceof FormulaError) return inWords(x.message); throw x; } };
/** Works it out. An error keeps the value as it is, unless another formula asked. */
export function drive(f: Formula, e: Env): number { try { return f.run(e); } catch (x) { if (!(x instanceof FormulaError) && !(x instanceof RangeError)) throw x; if (nested()) throw x instanceof FormulaError ? x : new FormulaError('#LOOP'); return e.value; } }
const had = new Map<string, Formula>();
export function formula(text: string): Formula {
  let f = had.get(text); if (f) return f; if (had.size > 400) had.clear();
  try { const n = /^\s*=/.test(text) ? sheetly(text) : read(text); f = { run: (e) => n({ ...e, calls: 0, vars: Object.create(null) as Record<string, number> }) }; } catch (x) { f = { error: (x as Error).message, run: (e) => e.value }; }
  had.set(text, f); return f;
}
