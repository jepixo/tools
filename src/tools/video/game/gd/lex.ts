/** GDScript, the language of Godot, cut into words. Written anew from the grammar in Godot's documentation and its tokenizer (modules/gdscript, MIT, see physics/SOURCES.md). */
export interface Tok { t: 'num' | 'str' | 'name' | 'op' | 'line' | 'in' | 'out' | 'node' | 'note' | 'end'; v: string; /** A number without a point, or what kind of string it is. */ k?: 'int' | 'float' | 'name' | 'path'; line: number; col: number }
export class Bad extends Error { constructor(readonly said: string, readonly line: number, readonly col = 0) { super(said); } }
const OPS = ['**=', '<<=', '>>=', '...', '->', ':=', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>', '..', '+', '-', '*', '/', '%', '=', '<', '>', '!', '&', '|', '^', '~', '(', ')', '[', ']', '{', '}', ',', ':', ';', '.', '$', '?'];
const ESC: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\', '"': '"', "'": "'" };

export function lex(src: string): Tok[] {
  const s = src.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, ''), out: Tok[] = [], deep: number[] = [0], open: string[] = []; let i = 0, line = 1, start = 0, fresh = true; /** Blocks inside brackets, as a function written in a call has. */ const held: { deep: number; at: number }[] = [];
  const bad = (m: string): never => { throw new Bad(m, line, i - start + 1); }, put = (t: Tok['t'], v: string, k?: Tok['k']) => out.push({ t, v, k, line, col: i - start + 1 });
  const inside = () => open.length > (held.at(-1)?.at ?? 0);
  const string = (raw: boolean): string => {
    const q = s[i], three = s.startsWith(q.repeat(3), i), end = three ? q.repeat(3) : q; let v = ''; i += end.length;
    for (;;) { if (i >= s.length) bad('This text has no end'); if (s.startsWith(end, i)) { i += end.length; return v; } const c = s[i]; if (c === '\n') { if (!three) bad('This text has no end'); line++; v += c; i++; start = i; continue; }
      if (c !== '\\') { v += c; i++; continue; } if (raw) { v += c + (s[i + 1] ?? ''); i += 2; continue; } const e = s[i + 1]; if (e === '\n') { line++; i += 2; start = i; continue; } if (e === 'u' || e === 'U') { const n = e === 'u' ? 4 : 6, h = s.slice(i + 2, i + 2 + n); if (!/^[0-9a-f]+$/i.test(h) || h.length < n) bad('This sign is not written right'); v += String.fromCodePoint(Math.min(0x10ffff, parseInt(h, 16))); i += 2 + n; continue; } if (!(e in ESC)) bad(`\\${e} means nothing in a text`); v += ESC[e]; i += 2; }
  };
  while (i < s.length) {
    if (fresh) {
      let w = 0, j = i; for (; s[j] === ' ' || s[j] === '\t'; j++) w = s[j] === '\t' ? w + 4 - (w % 4) : w + 1; if (s[j] === '\n' || s[j] === '#' || j >= s.length) { while (j < s.length && s[j] !== '\n') j++; i = j + 1; line++; start = i; continue; } i = j; fresh = false;
      if (!inside()) { const top = deep.at(-1)!; if (w > top) { deep.push(w); put('in', ''); } else while (w < deep.at(-1)!) { deep.pop(); put('out', ''); if (held.length && deep.length <= held.at(-1)!.deep) held.pop(); if (inside()) break; if (w > deep.at(-1)!) bad('This line is not as far in as any before it'); } }
    }
    const c = s[i]; if (c === ' ' || c === '\t') { i++; continue; } if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue; } if (c === '\\' && s[i + 1] === '\n') { i += 2; line++; start = i; continue; }
    if (c === '\n') { if (!inside()) { if (out.length && !['line', 'in', 'out'].includes(out.at(-1)!.t)) put('line', ''); const l = out.length, was = out[l - 2]; void was; fresh = true; } else if (open.length && out.at(-1)?.v === ':' && out.at(-1)!.t === 'op' && open.at(-1) !== '{' && lambda(out)) { /* A function with a body of its own, written inside brackets. */ held.push({ deep: deep.length, at: open.length }); put('line', ''); fresh = true; } i++; line++; start = i; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] ?? ''))) { const m = /^(0x[0-9a-f_]+|0b[01_]+|(?:[0-9][0-9_]*)?(?:\.(?!\.)[0-9_]*)?(?:e[+-]?[0-9]+)?)/i.exec(s.slice(i, i + 80))![0], v = m.replace(/_/g, ''); put('num', String(Number(v)), /^0[xb]/i.test(v) || !/[.e]/i.test(v) ? 'int' : 'float'); i += m.length; if (/[a-z_]/i.test(s[i] ?? '')) bad('This number goes on as a word'); continue; }
    if (c === '"' || c === "'") { const at = i; const v = string(false); void at; put('str', v); continue; } if (c === 'r' && (s[i + 1] === '"' || s[i + 1] === "'")) { i++; put('str', string(true)); continue; } if ((c === '&' || c === '^') && (s[i + 1] === '"' || s[i + 1] === "'") && !value(out)) { i++; const v = string(false); put('str', v, c === '&' ? 'name' : 'path'); continue; }
    if (c === '$' || (c === '%' && !value(out) && /[\p{L}_"']/u.test(s[i + 1] ?? ''))) { const one = c === '%' ? '%' : ''; i++; let v = ''; if (s[i] === '"' || s[i] === "'") v = string(false); else { const m = /^%?[\p{L}\p{N}_.]*(?:\/%?[\p{L}\p{N}_.]+)*/u.exec(s.slice(i, i + 400))![0], own = m.replace(/^((?:\.\.|[\p{L}\p{N}_%]+)(?:\/(?:\.\.|[\p{L}\p{N}_%]+))*).*$/u, '$1'); v = own; i += own.length; } if (!v) bad('Which one? A name comes after this sign'); put('node', one + v); continue; }
    if (c === '@') { const m = /^@[a-z_]+/i.exec(s.slice(i, i + 60)); if (!m) bad('A name comes after @'); put('note', m![0].slice(1)); i += m![0].length; continue; }
    const m = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(s.slice(i, i + 200)); if (m) { put('name', m[0]); i += m[0].length; continue; }
    const o = OPS.find((x) => s.startsWith(x, i)); if (!o) bad(`${c} means nothing here`); if ('([{'.includes(o!)) open.push(o!); else if (')]}'.includes(o!)) { /* A body inside brackets may end with them. */ while (held.length && open.length === held.at(-1)!.at) { const h = held.pop()!; put('line', ''); while (deep.length > h.deep) { deep.pop(); put('out', ''); } } if (!open.length || '([{'.indexOf(open.pop()!) !== ')]}'.indexOf(o!)) bad(`Nothing was opened for this ${o}`); }
    if (o === ',' && held.length && open.length === held.at(-1)!.at) { const h = held.pop()!; put('line', ''); while (deep.length > h.deep) { deep.pop(); put('out', ''); } }
    put('op', o!); i += o!.length;
  }
  if (open.length) bad(`${open.at(-1)} is never closed`); if (out.length && out.at(-1)!.t !== 'line') put('line', ''); while (deep.length > 1) { deep.pop(); put('out', ''); } put('end', ''); return out;
}
/** Whether what came last is a value, so that a sign after it is worked out with it. */
const NOT = new Set(['if', 'elif', 'else', 'while', 'for', 'in', 'and', 'or', 'not', 'return', 'match', 'when', 'is', 'as', 'await', 'print']);
const value = (l: Tok[]) => { const x = l.at(-1); return !!x && (x.t === 'num' || x.t === 'str' || x.t === 'node' || (x.t === 'name' && !NOT.has(x.v)) || (x.t === 'op' && ')]}'.includes(x.v))); };
/** Whether the colon that was just read begins the body of a function. */
const lambda = (l: Tok[]) => { let i = l.length - 2, n = 0; if (l[i]?.t === 'name' && l[i - 1]?.v === '->') i -= 2; if (l[i]?.v !== ')') return l[i]?.v !== undefined && false; for (; i >= 0; i--) { if (l[i].v === ')' && l[i].t === 'op') n++; else if (l[i].v === '(' && l[i].t === 'op' && !--n) break; } const a = l[i - 1], b = l[i - 2]; return a?.v === 'func' || b?.v === 'func'; };
