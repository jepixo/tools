/*
 * JSON as it was typed. JSON.parse turns a number into a double, which changes the last digits of a long one, and drops the first of two
 * names that are the same. Here every value keeps its own text.
 */
export type Json = { k: 'v'; raw: string } | { k: 'a'; items: Json[] } | { k: 'o'; entries: [name: string, value: Json][] };
export type Wrong = 'end' | 'comma' | 'trailing' | 'quote' | 'colon' | 'extra' | 'string' | 'number' | 'deep' | 'odd';
export class JsonError extends Error {
  constructor(readonly why: Wrong, readonly at: number, readonly line: number, readonly column: number, readonly found: string, /** The line it stands on, cut to a width that fits. */ readonly shown: string, /** How far into `shown` the place is. */ readonly caret: number) { super(why); }
}

const SPACE = /[ \t\r\n]*/y, STRING = /"[^"\\\x00-\x1f]*(?:\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4})[^"\\\x00-\x1f]*)*"/y, NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.+-])/y, WORD = /(?:true|false|null)(?!\w)/y;
const DEEP = 2000;

export function readJson(source: string): Json {
  const s = source.replace(/^\ufeff/, ' '); let i = 0;
  const fail = (why: Wrong, at = i): never => {
    const from = s.lastIndexOf('\n', at - 1) + 1, to = s.indexOf('\n', at), row = s.slice(from, to < 0 ? s.length : to), column = at - from, cut = Math.max(0, column - 24);
    throw new JsonError(why, at, s.slice(0, at).split('\n').length, column + 1, s.slice(at, at + 1), row.slice(cut, cut + 48).replace(/\t/g, ' '), column - cut);
  };
  const skip = () => { SPACE.lastIndex = i; SPACE.test(s); i = SPACE.lastIndex; };
  const take = (re: RegExp) => { re.lastIndex = i; const m = re.exec(s); if (m) i = re.lastIndex; return m?.[0]; };
  const text = () => take(STRING) ?? fail(s[i] === '"' ? 'string' : 'quote');
  const value = (depth: number): Json => {
    if (depth > DEEP) return fail('deep');
    skip(); const c = s[i];
    if (c === undefined) return fail('end');
    if (c === '"') return { k: 'v', raw: text() };
    if (c === '[' || c === '{') {
      const list = c === '[', shut = list ? ']' : '}', items: Json[] = [], entries: [string, Json][] = []; i++; skip();
      if (s[i] === shut) i++;
      else for (;;) {
        if (list) items.push(value(depth + 1));
        else { skip(); if (i >= s.length) return fail('end'); const name = text(); skip(); if (s[i] !== ':') return fail(i >= s.length ? 'end' : 'colon'); i++; entries.push([name, value(depth + 1)]); }
        skip();
        if (s[i] === shut) { i++; break; }
        if (s[i] !== ',') return fail(i >= s.length ? 'end' : 'comma');
        const comma = i++; skip(); if (s[i] === shut) return fail('trailing', comma);
      }
      return list ? { k: 'a', items } : { k: 'o', entries };
    }
    const raw = take(WORD) ?? take(NUMBER); if (raw !== undefined) return { k: 'v', raw };
    return fail(c === "'" || c === '“' || c === '”' ? 'quote' : /[\d.+-]/.test(c) ? 'number' : c === ',' ? 'trailing' : 'odd');
  };
  const top = value(0); skip(); if (i < s.length) fail('extra'); return top;
}

const plain = (raw: string) => JSON.parse(raw) as string;
/** Written out again with `gap` for each step in, or on one line without it. */
export function writeJson(top: Json, gap = '', sorted = false): string {
  const out: string[] = [], line = (n: number) => (gap ? `\n${gap.repeat(n)}` : ''), colon = gap ? ': ' : ':';
  const put = (j: Json, n: number) => {
    if (j.k === 'v') return void out.push(j.raw);
    const [a, z] = j.k === 'a' ? '[]' : '{}', kids = j.k === 'a' ? j.items : sorted ? [...j.entries].sort(([x], [y]) => { const p = plain(x), q = plain(y); return p < q ? -1 : p > q ? 1 : 0; }) : j.entries;
    out.push(a);
    kids.forEach((kid, at) => { out.push(at ? ',' : '', line(n + 1)); if (j.k === 'a') put(kid as Json, n + 1); else { const [name, v] = kid as [string, Json]; out.push(name, colon); put(v, n + 1); } });
    out.push(kids.length ? line(n) : '', z);
  };
  put(top, 0); return out.join('');
}

/** Names that stand more than once in the same object. Most programs keep only the last of them. */
export function doubles(top: Json): string[] {
  const found = new Set<string>(), all = [top];
  while (all.length) { const j = all.pop()!; if (j.k === 'a') for (const x of j.items) all.push(x); if (j.k === 'o') { const had = new Set<string>(); for (const [raw, v] of j.entries) { const name = plain(raw); if (had.has(name)) found.add(name); had.add(name); all.push(v); } } }
  return [...found];
}
/** What a table cell shows for a value: text without its quotes, a number exactly as typed, and anything with parts as JSON. */
export const cellOf = (j: Json | undefined): string => (!j ? '' : j.k !== 'v' ? writeJson(j) : j.raw === 'null' ? '' : j.raw[0] === '"' ? plain(j.raw) : j.raw);
export const nameOf = plain;
