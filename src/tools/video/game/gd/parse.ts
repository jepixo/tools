import { Bad, lex, type Tok } from './lex';

/** GDScript as a tree. */
export type Ex = { line: number } & (
  | { k: 'num'; v: number; int: boolean } | { k: 'str'; v: string; of?: 'name' | 'path' } | { k: 'id'; v: string } | { k: 'lit'; v: 'true' | 'false' | 'null' } | { k: 'self' } | { k: 'super'; name?: string; args: Ex[] } | { k: 'node'; path: string }
  | { k: 'un'; op: string; a: Ex } | { k: 'bin'; op: string; a: Ex; b: Ex } | { k: 'if'; c: Ex; a: Ex; b: Ex } | { k: 'dot'; a: Ex; name: string } | { k: 'at'; a: Ex; i: Ex } | { k: 'call'; f: Ex; args: Ex[] } | { k: 'list'; l: Ex[] } | { k: 'dict'; l: [Ex, Ex][] } | { k: 'fn'; f: Fn } | { k: 'wait'; a: Ex } | { k: 'is'; a: Ex; type: string; not: boolean } | { k: 'as'; a: Ex; type: string });
export type Pat = { k: 'any' } | { k: 'bind'; name: string } | { k: 'val'; e: Ex } | { k: 'list'; l: Pat[]; rest: boolean } | { k: 'dict'; l: [Ex, Pat | undefined][]; rest: boolean };
export type St = { line: number } & (
  | { k: 'ex'; e: Ex } | { k: 'set'; to: Ex; op: string; e: Ex } | Var | { k: 'if'; l: { c: Ex; b: St[] }[]; no?: St[] } | { k: 'while'; c: Ex; b: St[] } | { k: 'for'; name: string; type?: string; of: Ex; b: St[] } | { k: 'match'; e: Ex; l: { pats: Pat[]; when?: Ex; b: St[] }[] } | { k: 'return'; e?: Ex } | { k: 'break' } | { k: 'continue' } | { k: 'pass' } | { k: 'assert'; e: Ex; said?: Ex });
export interface Var { k: 'var'; line: number; name: string; type?: string; e?: Ex; /** Its type is that of its value. */ infer?: boolean; fixed?: boolean; own?: boolean; notes: { name: string; args: Ex[] }[]; get?: St[] | string; set?: { arg: string; b: St[] } | string }
export interface Arg { name: string; type?: string; e?: Ex; infer?: boolean }
export interface Fn { name: string; line: number; args: Arg[]; type?: string; b: St[]; own?: boolean }
export interface Class { name?: string; line: number; base?: string; vars: Var[]; fns: Fn[]; signals: { name: string; args: string[] }[]; enums: { name?: string; l: { name: string; e?: Ex }[]; line: number }[]; classes: Class[] }

const BIN: [string[], number, boolean?][] = [[['or', '||'], 1], [['and', '&&'], 2], [['in'], 4], [['==', '!=', '<', '>', '<=', '>='], 5], [['|'], 6], [['^'], 7], [['&'], 8], [['<<', '>>'], 9], [['+', '-'], 10], [['*', '/', '%'], 11], [['**'], 13]];
const RANK = new Map(BIN.flatMap(([l, n]) => l.map((o) => [o, n] as const))), SETS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '**=', '&=', '|=', '^=', '<<=', '>>=']);
const KEY = new Set(['if', 'elif', 'else', 'for', 'while', 'match', 'break', 'continue', 'pass', 'return', 'class', 'class_name', 'extends', 'is', 'in', 'as', 'self', 'signal', 'func', 'static', 'const', 'enum', 'var', 'await', 'super', 'and', 'or', 'not', 'true', 'false', 'null', 'assert', 'breakpoint', 'void', 'yield', 'preload']);

export function parse(src: string): Class {
  const l = lex(src); let i = 0, /** How many functions without a name one is in. */ free = 0; const x = () => l[i], is = (v: string, t: Tok['t'] = 'op') => x().t === t && x().v === v, word = (v: string) => is(v, 'name'), bad = (m: string, t = x()): never => { throw new Bad(m, t.line, t.col); };
  const said = (t: Tok) => (t.t === 'line' || t.t === 'end' ? 'the end of the line' : t.t === 'in' ? 'a line that is further in' : t.t === 'out' ? 'a line that is less far in' : `“${t.v}”`), eat = (v: string) => { if (!is(v)) bad(`Here should be “${v}”, not ${said(x())}`); return l[i++]; }, take = (v: string) => is(v) && !!++i, name = (what = 'a name'): string => { if (x().t !== 'name' || KEY.has(x().v)) bad(`Here should be ${what}, not ${said(x())}`); return l[i++].v; };
  const type = (): string => { let t = x().t === 'name' && x().v === 'void' ? l[i++].v : name('a type'); while (take('.')) t += `.${name('a type')}`; if (take('[')) { const a = [type()]; while (take(',')) a.push(type()); eat(']'); return `${t}[${a.join()}]`; } return t; };
  /** Within a function that is written on one line, whose end is that of the line around it too. */ let stay = false;
  const done = () => { if (l[i - 1]?.t === 'out') return; if (x().t === 'line') { if (!stay) i++; return; } if (take(';')) { if (x().t === 'line') i++; return; } if (x().t === 'end' || x().t === 'out') return; /* A function that is written inside brackets may end with them. */ if (free && x().t === 'op' && ')]},'.includes(x().v)) return; bad(`The line should end here, before ${said(x())}`); };
  const list = (end: string): Ex[] => { const o: Ex[] = []; while (!is(end)) { o.push(ex()); if (!take(',')) break; } eat(end); return o; };
  const args = (): Arg[] => { eat('('); const o: Arg[] = []; while (!is(')')) { const n = name(); let ty: string | undefined, e: Ex | undefined, infer = false; if (take(':=')) { e = ex(); infer = true; } else { if (take(':')) ty = type(); if (take('=')) e = ex(); } o.push({ name: n, type: ty, e, infer }); if (!take(',')) break; } eat(')'); return o; };
  /** A body: on the same line, or further in below. */
  const body = (fn = false): St[] => { eat(':'); const was = stay; if (x().t !== 'line') { stay ||= fn; const o: St[] = []; do o.push(...one()); while (l[i - 1].v === ';' && l[i - 1].t === 'op' && x().t !== 'line' && x().t !== 'out'); stay = was; return o; } stay = false; i++; if (x().t !== 'in') bad('What belongs to this line has to be further in below it'); i++; const o: St[] = []; while (x().t !== 'out' && x().t !== 'end') o.push(...one()); if (x().t === 'out') i++; stay = was; return o; };

  /* ---------- values ---------- */
  function ex(): Ex { const line = x().line, a = up(0); if (word('if')) { i++; const c = up(0); if (!word('else')) bad('A choice in a value needs “else” too'); i++; return { k: 'if', c, a, b: ex(), line }; } return cast(a); }
  function cast(a: Ex): Ex { while (word('as')) { const { line } = l[i++]; a = { k: 'as', a, type: type(), line }; } return a; }
  function up(low: number): Ex {
    const t = x(); let a: Ex; if (word('not') || is('!')) { i++; a = { k: 'un', op: '!', a: up(3), line: t.line }; if (low > 3) return a; } else a = front();
    for (;;) {
      const o = x(); if (word('is')) { if (12 < low) return a; i++; const not = word('not') && !!++i; a = { k: 'is', a, type: type(), not, line: o.line }; continue; } if (word('as') && low <= 0) { a = cast(a); continue; }
      if (word('not') && l[i + 1]?.v === 'in' && 4 >= low) { i += 2; a = { k: 'un', op: '!', a: { k: 'bin', op: 'in', a, b: up(5), line: o.line }, line: o.line }; continue; } if (o.t !== 'op' && o.t !== 'name') return a; const n = RANK.get(o.v); if (n === undefined || n < low || (o.t === 'name' && !['and', 'or', 'in'].includes(o.v))) return a; if (n === low && low > 0) return a; i++; a = { k: 'bin', op: o.v === 'and' ? '&&' : o.v === 'or' ? '||' : o.v, a, b: up(n), line: o.line };
    }
  }
  function front(): Ex { const t = x(); if (is('-') || is('+') || is('~')) { i++; return { k: 'un', op: t.v, a: up(12), line: t.line }; } if (word('await')) { i++; return { k: 'wait', a: front(), line: t.line }; } return after(atom()); }
  function after(a: Ex): Ex { for (;;) { const { line } = x(); if (take('.')) { if (x().t !== 'name') bad(`Here should be a name, not ${said(x())}`); a = { k: 'dot', a, name: l[i++].v, line }; } else if (is('[')) { i++; const e = ex(); eat(']'); a = { k: 'at', a, i: e, line }; } else if (is('(')) { i++; a = { k: 'call', f: a, args: list(')'), line }; } else return a; } }
  function atom(): Ex {
    const t = l[i++], { line } = t; if (t.t === 'num') return { k: 'num', v: Number(t.v), int: t.k === 'int', line }; if (t.t === 'str') { let v = t.v; while (x().t === 'str' && !x().k && !t.k) v += l[i++].v; return { k: 'str', v, of: t.k as 'name' | undefined, line }; } if (t.t === 'node') return { k: 'node', path: t.v, line };
    if (t.t === 'op') { if (t.v === '(') { const e = ex(); eat(')'); return e; } if (t.v === '[') return { k: 'list', l: list(']'), line }; if (t.v === '{') { const o: [Ex, Ex][] = []; while (!is('}')) { if (x().t === 'name' && l[i + 1]?.v === '=' && l[i + 1].t === 'op') { const n = l[i]; i += 2; o.push([{ k: 'str', v: n.v, line: n.line }, ex()]); } else { const k = ex(); eat(':'); o.push([k, ex()]); } if (!take(',')) break; } eat('}'); return { k: 'dict', l: o, line }; } i--; bad(`Here should be a value, not ${said(t)}`); }
    if (t.t !== 'name') { i--; bad(`Here should be a value, not ${said(t)}`); }
    if (t.v === 'true' || t.v === 'false' || t.v === 'null') return { k: 'lit', v: t.v, line }; if (t.v === 'self') return { k: 'self', line }; if (t.v === 'super') { let n: string | undefined; if (take('.')) n = name(); eat('('); return { k: 'super', name: n, args: list(')'), line }; }
    if (t.v === 'func') { const n = x().t === 'name' ? l[i++].v : '', a = args(), ty = take('->') ? type() : undefined; free++; const b = body(true); free--; return { k: 'fn', f: { name: n, line, args: a, type: ty, b }, line }; }
    if (t.v === 'preload') return { k: 'id', v: 'load', line }; if (KEY.has(t.v)) { i--; bad(`“${t.v}” cannot stand here`); } return { k: 'id', v: t.v, line };
  }

  /* ---------- steps ---------- */
  function variable(fixed: boolean, own: boolean, notes: Var['notes']): Var {
    const { line } = x(), n = name(), v: Var = { k: 'var', line, name: n, fixed, own, notes }; if (take(':=')) { v.e = ex(); v.infer = true; } else { if (is(':') && l[i + 1]?.t !== 'line' && l[i + 1]?.v !== 'get' && l[i + 1]?.v !== 'set') { i++; v.type = type(); } if (take('=')) v.e = ex(); }
    if (fixed && !v.e) bad(`${n} never changes, so it needs its value here`); if (fixed && !v.type) v.infer = true; if (!is(':')) { done(); return v; } i++; const inner = x().t === 'line'; if (inner) { i++; if (x().t !== 'in') bad('What belongs to this line has to be further in below it'); i++; }
    while (word('get') || word('set')) { const w = l[i++].v; if (take('=')) { const f = name(); if (w === 'get') v.get = f; else v.set = f; if (!inner) take(','); else if (!take(',')) done(); continue; } if (w === 'get') { if (take('(')) eat(')'); v.get = body(); } else { eat('('); const arg = name(); eat(')'); v.set = { arg, b: body() }; } } if (inner) { if (x().t !== 'out') bad(`Only get and set can stand here, not ${said(x())}`); i++; } else if (x().t === 'line') i++; return v;
  }
  const pattern = (): Pat => { if (word('_')) { i++; return { k: 'any' }; } if (word('var')) { i++; return { k: 'bind', name: name() }; } if (take('[')) { const o: Pat[] = []; let rest = false; while (!is(']')) { if (take('..')) { rest = true; take(','); break; } o.push(pattern()); if (!take(',')) break; } eat(']'); return { k: 'list', l: o, rest }; } if (take('{')) { const o: [Ex, Pat | undefined][] = []; let rest = false; while (!is('}')) { if (take('..')) { rest = true; take(','); break; } const k = ex(); o.push([k, take(':') ? pattern() : undefined]); if (!take(',')) break; } eat('}'); return { k: 'dict', l: o, rest }; } return { k: 'val', e: ex() }; };
  function one(): St[] {
    const { line } = x(), w = x().t === 'name' ? x().v : ''; if (x().t === 'line') { i++; return []; } if (x().t === 'in') bad('This line is further in than the one before it'); while (x().t === 'note') { i++; if (take('(')) list(')'); if (x().t === 'line') i++; }
    switch (w) {
      case 'var': i++; return [variable(false, false, [])]; case 'const': i++; return [variable(true, false, [])]; case 'pass': case 'breakpoint': i++; done(); return [{ k: 'pass', line }]; case 'break': i++; done(); return [{ k: 'break', line }]; case 'continue': i++; done(); return [{ k: 'continue', line }];
      case 'return': { i++; const e = x().t === 'line' || is(';') || x().t === 'out' || is(')') || is(',') ? undefined : ex(); done(); return [{ k: 'return', e, line }]; } case 'while': { i++; const c = ex(); return [{ k: 'while', c, b: body(), line }]; }
      case 'if': { const o: { c: Ex; b: St[] }[] = []; let no: St[] | undefined; do { i++; const c = ex(); o.push({ c, b: body() }); } while (word('elif')); if (word('else')) { i++; no = body(); } return [{ k: 'if', l: o, no, line }]; }
      case 'for': { i++; const n = name(), ty = take(':') ? type() : undefined; if (!word('in')) bad(`Here should be “in”, not ${said(x())}`); i++; const of = ex(); return [{ k: 'for', name: n, type: ty, of, b: body(), line }]; }
      case 'match': { i++; const e = ex(), o: { pats: Pat[]; when?: Ex; b: St[] }[] = []; eat(':'); if (x().t === 'line') i++; if (x().t !== 'in') bad('What belongs to this line has to be further in below it'); i++; while (x().t !== 'out' && x().t !== 'end') { const pats = [pattern()]; while (take(',')) pats.push(pattern()); const when = word('when') ? (i++, ex()) : undefined; o.push({ pats, when, b: body() }); } if (x().t === 'out') i++; return [{ k: 'match', e, l: o, line }]; }
      case 'assert': { i++; eat('('); const [e, s] = list(')'); done(); return [{ k: 'assert', e, said: s, line }]; } case 'elif': case 'else': bad(`There is no “if” that this “${w}” belongs to`);
    }
    const a = ex(); if (x().t === 'op' && SETS.has(x().v)) { if (!['id', 'dot', 'at'].includes(a.k)) bad('Nothing can be put in here'); const op = l[i++].v, e = ex(); done(); return [{ k: 'set', to: a, op, e, line }]; } if (l[i - 1].t === 'out' || l[i - 1].t === 'line') return [{ k: 'ex', e: a, line }]; done(); return [{ k: 'ex', e: a, line }];
  }

  /* ---------- the whole ---------- */
  function whole(c: Class, top: boolean): Class {
    let notes: Var['notes'] = []; while (x().t !== 'end' && x().t !== 'out') {
      if (x().t === 'line') { i++; continue; } if (x().t === 'in') bad('This line is further in than the one before it'); if (x().t === 'note') { const n = l[i++].v; notes.push({ name: n, args: take('(') ? list(')') : [] }); if (x().t === 'line' && /^export_(group|category|subgroup)|^(tool|icon|warning_ignore|abstract|static_unload)/.test(n)) { i++; notes = []; } continue; } const t = x(), w = t.t === 'name' ? t.v : ''; let own = false; if (w === 'static') { i++; own = true; }
      switch (own ? x().v : w) {
        case 'extends': i++; c.base = x().t === 'str' ? (i++, undefined) : type(); done(); break; case 'class_name': i++; c.name = name(); if (take(',')) i++; if (word('extends')) { i++; c.base = type(); } done(); break; case 'var': i++; c.vars.push(variable(false, own, notes)); break; case 'const': i++; c.vars.push(variable(true, true, notes)); break;
        case 'func': { i++; const { line } = x(), n = name(), a = args(), ty = take('->') ? type() : undefined; c.fns.push({ name: n, line, args: a, type: ty, b: body(), own }); break; } case 'signal': { i++; const n = name(); c.signals.push({ name: n, args: is('(') ? args().map((q) => q.name) : [] }); done(); break; }
        case 'enum': { const { line } = l[i++], n = x().t === 'name' ? name() : undefined, o: { name: string; e?: Ex }[] = []; eat('{'); while (!is('}')) { const m = name(); o.push({ name: m, e: take('=') ? ex() : undefined }); if (!take(',')) break; } eat('}'); done(); c.enums.push({ name: n, l: o, line }); break; }
        case 'class': { const { line } = l[i++], n = name(); let base: string | undefined; if (word('extends')) { i++; base = type(); } eat(':'); if (x().t === 'line') i++; if (x().t !== 'in') bad('What belongs to this line has to be further in below it'); i++; c.classes.push(whole({ name: n, line, base, vars: [], fns: [], signals: [], enums: [], classes: [] }, false)); if (x().t === 'out') i++; break; } case 'pass': i++; done(); break;
        default: bad(`${said(t)} cannot stand here. Steps go into a function`);
      } notes = [];
    } if (top && x().t === 'out') bad('This line is not as far in as any before it'); return c;
  }
  return whole({ line: 1, vars: [], fns: [], signals: [], enums: [], classes: [] }, true);
}
