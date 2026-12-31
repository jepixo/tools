/** Reading Blood: from text to a tree. This is our own small Blood for the studios, made after the look of the language. It has functions, structs, enums, lists, `match`, sliders with `param`, and ownership with `mut` and `move`. Errors say the line and what to write in its place. */
export class Wrong extends Error { constructor(message: string, readonly line: number, readonly col = 1, readonly hint = '') { super(message); } }
export interface Tok { k: 'name' | 'int' | 'float' | 'str' | 'op' | 'end'; s: string; line: number; col: number; /** It stands first on its line. */ nl: boolean; /** What follows a number straight away, such as `u64`. */ of?: string; parts?: (string | Ex)[] }
export interface At { line: number; col: number }
export type Ty = At & ({ k: 'named'; name: string } | { k: 'list'; of: Ty } | { k: 'opt'; of: Ty });
export type Way = 'read' | 'mut' | 'move';
export interface Arg { name?: string; way: Way; e: Ex }
export type Pat = At & ({ k: 'any' } | { k: 'bind'; name: string } | { k: 'lit'; e: Ex } | { k: 'range'; from: Ex; to: Ex; whole: boolean } | { k: 'arm'; of?: string; name: string; in: string[] });
export interface Arm { pats: Pat[]; when?: Ex; e: Ex }
export type Ex = At & (
  | { k: 'int'; v: number; big: bigint; of?: string } | { k: 'float'; v: number; of?: string } | { k: 'bool'; v: boolean } | { k: 'str'; parts: (string | Ex)[] }
  | { k: 'name'; name: string } | { k: 'dot'; e: Ex; name: string } | { k: 'arm'; name: string } | { k: 'at'; e: Ex; i: Ex }
  | { k: 'call'; f: Ex; args: Arg[] } | { k: 'make'; name: string; fields: [string, Ex, At][] } | { k: 'list'; l: Ex[] } | { k: 'fill'; e: Ex; n: Ex }
  | { k: 'un'; op: string; e: Ex } | { k: 'bin'; op: string; a: Ex; b: Ex } | { k: 'move'; e: Ex }
  | { k: 'block'; l: St[] } | { k: 'if'; c: Ex; let?: string; a: Ex; b?: Ex } | { k: 'match'; e: Ex; arms: Arm[] }
  | { k: 'return'; e?: Ex } | { k: 'break' } | { k: 'next' });
export type St = At & (
  | { k: 'let'; name: string; mut: boolean; t?: Ty; e: Ex } | { k: 'set'; op: string; to: Ex; e: Ex } | { k: 'ex'; e: Ex; /** Closed with a semicolon, so its value is not the value of the block. */ shut: boolean }
  | { k: 'for'; names: string[]; from: Ex; to?: Ex; whole: boolean; body: Ex } | { k: 'while'; c?: Ex; body: Ex });
export interface FnDef extends At { name: string; args: { name: string; way: Way; t: Ty }[]; ret?: Ty; body: Ex; /** One of ours, which is only looked at if something needs it. */ ours?: boolean }
export interface ParamDef extends At { name: string; t: Ty; def: Ex; min?: Ex; max?: Ex; about: string }
export interface File { fns: FnDef[]; structs: (At & { name: string; fields: [string, Ty][] })[]; enums: (At & { name: string; arms: { name: string; of: Ty[] }[] })[]; params: ParamDef[]; consts: (At & { name: string; e: Ex; t?: Ty })[] }

const OPS = ['..=', '<<=', '>>=', '->', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '..', '+=', '-=', '*=', '/=', '%=', '<<', '>>', '**', '+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '^', '~', '?', ':', ',', ';', '.', '(', ')', '[', ']', '{', '}', '@'];
const KEYS = new Set(['fn', 'let', 'mut', 'move', 'struct', 'enum', 'param', 'const', 'if', 'else', 'match', 'for', 'in', 'while', 'loop', 'break', 'continue', 'return', 'true', 'false', 'test']);
/** Notes of the lines, which belong to a `param` below them. */
export const lex = (src: string, line = 1, col0 = 1): { toks: Tok[]; notes: Map<number, string> } => {
  const toks: Tok[] = [], notes = new Map<number, string>(); let i = 0, start = 1 - col0, nl = true; const bad = (m: string, hint = ''): never => { throw new Wrong(m, line, i - start + 1, hint); };
  while (i < src.length) {
    const c = src[i]; if (c === '\n') { i++; line++; start = i; nl = true; continue; } if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { let j = src.indexOf('\n', i); if (j < 0) j = src.length; notes.set(line, src.slice(i + 2, j).replace(/^\/?\s*/, '').trim()); i = j; continue; }
    if (c === '/' && src[i + 1] === '*') { let j = src.indexOf('*/', i + 2); if (j < 0) bad('This note is never closed.', 'Write */ where it ends.'); j += 2; for (; i < j; i++) if (src[i] === '\n') { line++; start = i + 1; nl = true; } continue; }
    const t: Tok = { k: 'op', s: c, line, col: i - start + 1, nl }; nl = false; const rest = src.slice(i, i + 400);
    let m: RegExpExecArray | null;
    if ((m = /^(0x[\da-fA-F_]+|0b[01_]+|\d[\d_]*)(\.\d[\d_]*)?([eE][+-]?\d+)?([a-z]\w*)?/.exec(rest))) { const dec = !m[1].startsWith('0x') && !m[1].startsWith('0b'); t.k = m[2] || m[3] || /^f/.test(m[4] ?? '') ? 'float' : 'int'; t.s = (m[1] + (dec ? (m[2] ?? '') + (m[3] ?? '') : '')).replace(/_/g, ''); if (m[4]) { if (!/^(f32|f64|[iu](32|64)|u8)$/.test(m[4])) bad(`${m[4]} is not a kind of number.`, 'Write i32, u32, i64, u64, u8, f32 or f64 after it, or nothing.'); t.of = m[4]; } i += m[0].length; }
    else if ((m = /^[A-Za-z_]\w*/.exec(rest))) { t.k = 'name'; t.s = m[0]; i += m[0].length; }
    else if (c === '"') {
      t.k = 'str'; t.parts = []; let s = ''; i++; for (;;) { const d = src[i]; if (d === undefined || d === '\n') bad('This text is never closed.', 'Write " where it ends.'); if (d === '"') { i++; break; }
        if (d === '\\') { const e = src[i + 1]; s += { n: '\n', t: '\t', '"': '"', '\\': '\\', $: '$', '0': '\0' }[e] ?? bad(`\\${e} means nothing in a text.`); i += 2; continue; }
        if (d === '$' && src[i + 1] === '{') { let j = i + 2, deep = 1; for (; deep; j++) { if (src[j] === undefined || src[j] === '\n') bad('This ${ is never closed.', 'Write } after it.'); if (src[j] === '{') deep++; if (src[j] === '}') deep--; } const inner = new Parser(lex(src.slice(i + 2, j - 1), line, i + 2 - start + 1)); if (s) t.parts.push(s); s = ''; t.parts.push(inner.alone()); i = j; continue; }
        s += d; i++; }
      if (s || !t.parts.length) t.parts.push(s);
    } else { const op = OPS.find((o) => rest.startsWith(o)); if (!op) bad(`${c} means nothing here.`); t.s = op!; i += op!.length; }
    toks.push(t);
  }
  toks.push({ k: 'end', s: 'the end', line, col: i - start + 1, nl: true }); return { toks, notes };
};
const POWER: Record<string, number> = { '??': 1, '||': 2, '&&': 3, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '|': 5, '^': 6, '&': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10, '**': 12 };
/** These can stand first on a line and still belong to the line above. */
const LATE = new Set(['??', '||', '&&']);
export class Parser {
  private i = 0; private deep = 0; private bare = false; private toks: Tok[]; private notes: Map<number, string>;
  constructor(l: { toks: Tok[]; notes: Map<number, string> }) { this.toks = l.toks; this.notes = l.notes; }
  private get t() { return this.toks[this.i]; }
  private at(t = this.t): At { return { line: t.line, col: t.col }; }
  private bad(m: string, hint = '', t = this.t): never { throw new Wrong(m, t.line, t.col, hint); }
  private is(s: string, t = this.t) { return (t.k === 'op' || t.k === 'name') && t.s === s; }
  private got(s: string) { if (!this.is(s)) return false; this.i++; return true; }
  private need(s: string, why = '') { if (!this.got(s)) this.bad(`${s} is missing here, before ${this.t.k === 'str' ? 'the text' : this.t.s}.`, why); }
  private name(what: string) { const t = this.t; if (t.k !== 'name') this.bad(`${what} needs a name, and this is ${t.s}.`); if (KEYS.has(t.s)) this.bad(`${t.s} is a word of the language and cannot be a name.`); this.i++; return t.s; }
  /** One expression and nothing after it. */
  alone(): Ex { const e = this.ex(); if (this.t.k !== 'end') this.bad(`${this.t.s} does not belong here.`); return e; }
  file(): File {
    const f: File = { fns: [], structs: [], enums: [], params: [], consts: [] };
    while (this.t.k !== 'end') { const t = this.t, p = this.at(); if (this.got(';')) continue;
      if (this.got('fn')) f.fns.push(this.fn(p));
      else if (this.got('struct')) { const name = this.name('A struct'), fields: [string, Ty][] = []; this.need('{'); while (!this.got('}')) { const n = this.name('A field'); this.need(':', `Write the kind of ${n} after it, such as ${n}: f64.`); fields.push([n, this.ty()]); if (!this.got(',') && !this.is('}') && !this.t.nl) this.bad('A comma is missing between the fields.'); } f.structs.push({ ...p, name, fields }); }
      else if (this.got('enum')) { const name = this.name('An enum'), arms: { name: string; of: Ty[] }[] = []; this.need('{'); while (!this.got('}')) { const n = this.name('A case'), of: Ty[] = []; if (this.got('(')) while (!this.got(')')) { of.push(this.ty()); if (!this.got(',') && !this.is(')')) this.bad('A comma is missing here.'); } arms.push({ name: n, of }); if (!this.got(',') && !this.is('}') && !this.t.nl) this.bad('A comma is missing between the cases.'); } f.enums.push({ ...p, name, arms }); }
      else if (this.got('param')) { const name = this.name('A slider'); this.need(':', `Write the kind of ${name}, such as param ${name}: f64 = 1.0 in 0..10.`); const ty = this.ty(); this.need('=', 'A slider needs the value that it begins with.'); const def = this.ex(); let min: Ex | undefined, max: Ex | undefined; if (this.got('in')) { min = this.bin(9); this.need('..'); max = this.bin(9); } f.params.push({ ...p, name, t: ty, def, min, max, about: this.notes.get(p.line) ?? this.notes.get(p.line - 1) ?? '' }); }
      else if (this.got('const')) { const name = this.name('A const'), ty = this.got(':') ? this.ty() : undefined; this.need('='); f.consts.push({ ...p, name, t: ty, e: this.ex() }); }
      else this.bad(`${t.k === 'str' ? 'A text' : t.s} cannot stand outside a function.`, 'What should happen goes into fn main() { }. Outside it there are only fn, struct, enum, param and const.');
    } return f;
  }
  private fn(p: At): FnDef { const name = this.name('A function'), args: FnDef['args'] = []; this.need('('); while (!this.got(')')) { const way: Way = this.got('mut') ? 'mut' : this.got('move') ? 'move' : 'read', n = this.name('What a function takes'); this.need(':', `Write the kind of ${n} after it, such as ${n}: f64.`); args.push({ name: n, way, t: this.ty() }); if (!this.got(',') && !this.is(')')) this.bad('A comma is missing here.'); } const ret = this.got('->') ? this.ty() : undefined; return { ...p, name, args, ret, body: this.block() }; }
  ty(): Ty { const p = this.at(); let t: Ty; if (this.got('[')) { t = { ...p, k: 'list', of: this.ty() }; this.need(']'); } else t = { ...p, k: 'named', name: this.name('A kind') }; while (this.got('?')) t = { ...p, k: 'opt', of: t }; return t; }
  block(): Ex { const p = this.at(), l: St[] = [], { deep, bare } = this; this.need('{'); this.deep = 0; this.bare = false; while (!this.got('}')) { if (this.t.k === 'end') this.bad('A } is missing at the end.', `The { in line ${p.line} is never closed.`); if (this.got(';')) continue; l.push(this.st()); if (this.is(';')) { const s = l.at(-1)!; if (s.k === 'ex') s.shut = true; } else if (!this.is('}') && !this.t.nl && !this.is('}', this.toks[this.i - 1])) this.bad(`${this.t.k === 'str' ? 'The text' : this.t.s} does not belong here.`, 'Begin a new line, or write ; between the two.'); } this.deep = deep; this.bare = bare; return { ...p, k: 'block', l }; }
  /** What stands before a { of its own, where a name with { after it is not a struct. */
  private head(): Ex { const { bare, deep } = this; this.bare = true; this.deep = 0; const e = this.ex(); this.bare = bare; this.deep = deep; return e; }
  private st(): St {
    const p = this.at();
    if (this.got('let')) { const mut = this.got('mut'), name = this.name('let'), t = this.got(':') ? this.ty() : undefined; this.need('=', 'Everything begins with a value.'); return { ...p, k: 'let', name, mut, t, e: this.ex() }; }
    if (this.got('for')) { const names = [this.name('for')]; if (this.got(',')) names.push(this.name('for')); this.need('in'); const from = this.head(); let to: Ex | undefined, whole = false; if (this.got('..=')) { whole = true; to = this.head(); } else if (this.got('..')) to = this.head(); return { ...p, k: 'for', names, from, to, whole, body: this.block() }; }
    if (this.got('while')) { const c = this.head(); return { ...p, k: 'while', c, body: this.block() }; }
    if (this.got('loop')) return { ...p, k: 'while', body: this.block() };
    if (this.is('if') || this.is('match') || this.is('{')) return { ...p, k: 'ex', e: this.first(), shut: false };
    const e = this.ex(); for (const op of ['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=']) if (this.is(op) && !this.t.nl) { this.i++; return { ...p, k: 'set', op: op.slice(0, -1), to: e, e: this.ex() }; }
    return { ...p, k: 'ex', e, shut: false };
  }
  ex(): Ex { return this.bin(1); }
  private bin(low: number): Ex { let a = this.un(); for (;;) { const t = this.t, w = t.k === 'op' ? POWER[t.s] : undefined; if (!w || w < low || (t.nl && !this.deep && !LATE.has(t.s))) return a; this.i++; const b = t.s === '**' ? this.bin(w) : this.bin(w + 1); a = { ...this.at(t), k: 'bin', op: t.s, a, b }; } }
  private un(): Ex { const p = this.at(); for (const op of ['-', '!', '~']) if (this.got(op)) return { ...p, k: 'un', op, e: this.bin(11) }; if (this.got('move')) return { ...p, k: 'move', e: this.un() }; return this.post(this.first()); }
  private args(): Arg[] { const l: Arg[] = []; this.deep++; const bare = this.bare; this.bare = false; while (!this.got(')')) { const way: Way = this.got('mut') ? 'mut' : 'read', n = this.toks[this.i + 1]; let name: string | undefined; if (this.t.k === 'name' && n.k === 'op' && n.s === ':') { name = this.t.s; this.i += 2; } const e = this.ex(); l.push({ name, way: e.k === 'move' ? 'move' : way, e: e.k === 'move' ? e.e : e }); if (!this.got(',') && !this.is(')')) this.bad(`A comma or ) is missing before ${this.t.s}.`); } this.deep--; this.bare = bare; return l; }
  private post(e: Ex): Ex { for (;;) { const t = this.t, near = !t.nl || this.deep > 0; if (this.is('.') && t.k === 'op') { this.i++; const n = this.t; if (n.k !== 'name') this.bad('A name belongs after the point.'); this.i++; e = { ...this.at(n), k: 'dot', e, name: n.s }; } else if (near && this.got('(')) e = { ...this.at(t), k: 'call', f: e, args: this.args() }; else if (near && this.got('[')) { this.deep++; const i = this.ex(); this.deep--; this.need(']'); e = { ...this.at(t), k: 'at', e, i }; } else return e; } }
  private first(): Ex {
    const t = this.t, p = this.at(); this.i++;
    if (t.k === 'int') return t.of?.[0] === 'f' ? { ...p, k: 'float', v: Number(t.s), of: t.of } : { ...p, k: 'int', v: Number(t.s), big: BigInt(t.s), of: t.of }; if (t.k === 'float') return { ...p, k: 'float', v: Number(t.s), of: t.of }; if (t.k === 'str') return { ...p, k: 'str', parts: t.parts! };
    if (t.k === 'op') {
      if (t.s === '(') { this.deep++; const bare = this.bare; this.bare = false; const e = this.ex(); this.deep--; this.bare = bare; this.need(')'); return e; }
      if (t.s === '[') { this.deep++; const bare = this.bare; this.bare = false; const l: Ex[] = []; let n: Ex | undefined; while (!this.is(']')) { l.push(this.ex()); if (l.length === 1 && this.got(';')) { n = this.ex(); break; } if (!this.got(',') && !this.is(']')) this.bad(`A comma or ] is missing before ${this.t.s}.`); } this.deep--; this.bare = bare; this.need(']'); return n ? { ...p, k: 'fill', e: l[0], n } : { ...p, k: 'list', l }; }
      if (t.s === '{') { this.i--; return this.block(); }
      if (t.s === '.' && this.t.k === 'name') { this.i++; return { ...p, k: 'arm', name: this.toks[this.i - 1].s }; }
      this.i--; this.bad(`${t.s} cannot stand here.`);
    }
    if (t.k === 'end') { this.i--; this.bad('Something is missing at the end.'); }
    switch (t.s) {
      case 'true': case 'false': return { ...p, k: 'bool', v: t.s === 'true' };
      case 'if': { let name: string | undefined; if (this.got('let')) { name = this.name('if let'); this.need('='); } const c = this.head(), a = this.block(); let b: Ex | undefined; if (this.got('else')) b = this.is('if') ? this.first() : this.block(); return { ...p, k: 'if', c, let: name, a, b }; }
      case 'match': { const e = this.head(), arms: Arm[] = []; this.need('{'); const { deep, bare } = this; this.deep = 0; this.bare = false; while (!this.got('}')) { const pats = [this.pat()]; while (this.got('|')) pats.push(this.pat()); const when = this.got('if') ? this.ex() : undefined; this.need('=>', 'Write => and what should happen then.'); const r: Ex = this.armBody(); arms.push({ pats, when, e: r }); if (!this.got(',') && !this.is('}') && !this.t.nl) this.bad('A comma is missing between the cases.'); } this.deep = deep; this.bare = bare; return { ...p, k: 'match', e, arms }; }
      case 'return': return { ...p, k: 'return', e: this.t.nl || this.is('}') || this.is(';') || this.is(',') ? undefined : this.ex() };
      case 'break': return { ...p, k: 'break' }; case 'continue': return { ...p, k: 'next' };
    }
    if (KEYS.has(t.s)) { this.i--; this.bad(`${t.s} cannot stand here.`); }
    if (!this.bare && this.is('{') && /^[A-Z]|^vec[234]$/.test(t.s) && !this.t.nl) { this.i++; const fields: [string, Ex, At][] = []; while (!this.got('}')) { const q = this.at(), n = this.name('A field'); fields.push([n, this.got(':') ? this.ex() : { ...q, k: 'name', name: n }, q]); if (!this.got(',') && !this.is('}') && !this.t.nl) this.bad('A comma is missing between the fields.'); } return { ...p, k: 'make', name: t.s, fields }; }
    return { ...p, k: 'name', name: t.s };
  }
  /** What a case does can also be a change, as in `.Up => x += 1`. */
  private armBody(): Ex { const p = this.at(), s = this.st(); return s.k === 'ex' ? s.e : { ...p, k: 'block', l: [s] }; }
  private pat(): Pat {
    const p = this.at(), t = this.t; if (this.got('_')) return { ...p, k: 'any' }; const inside = () => { const l: string[] = []; if (this.got('(')) while (!this.got(')')) { l.push(this.got('_') ? '_' : this.name('A case')); if (!this.got(',') && !this.is(')')) this.bad('A comma is missing here.'); } return l; };
    if (this.got('.')) { const name = this.name('A case'); return { ...p, k: 'arm', name, in: inside() }; }
    if (t.k === 'name' && t.s !== 'true' && t.s !== 'false') { const n = this.name('A case'); if (this.got('.')) { const name = this.name('A case'); return { ...p, k: 'arm', of: n, name, in: inside() }; } if (n === 'none' || (n === 'some' && this.is('('))) return { ...p, k: 'arm', name: n, in: inside() }; return { ...p, k: 'bind', name: n }; }
    const from = this.bin(9); if (this.is('..') || this.is('..=')) { const whole = this.t.s === '..='; this.i++; return { ...p, k: 'range', from, to: this.bin(9), whole }; } return { ...p, k: 'lit', e: from };
  }
}
export const parse = (src: string): File => new Parser(lex(src)).file();
