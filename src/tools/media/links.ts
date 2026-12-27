import type { Fns } from './keys';

/** How a formula finds anything else in the file. Every studio describes what it holds as a book of things with properties; both formula languages read from there. */
export type V = string | number | boolean | V[];
export interface Prop { /** As the thing knows it. */ id: string; name: string; unit?: string; /** Can be driven by a formula, not only read. */ dial?: boolean }
export interface Thing {
  id: string; name: string; kind: string; /** The page, track or part of the file it is in. */ where?: { id: string; name: string };
  props: () => Prop[]; /** What it holds at the moment of the book, in the units that are shown. Nothing if there is no such property. */ read: (id: string) => V | undefined; /** The property its name alone stands for. */ main?: string; /** What its dials do by themselves. */ fns?: () => Fns | undefined; /** What it has only while pages are shown. */ also?: () => Prop[];
}
export interface Sheet { cells: { t: string }[][]; where?: string; /** A spreadsheet, which reckons as Excel does. */ endless?: boolean }
export interface Book { /** The project it was made from, and the studio that made it. */ of: object; by: 'doc' | 'video' | 'audio'; /** Seconds into the file. */ time: number; fields: { name: string; type: string; value: string }[]; sheet: (name: string, here?: string) => Sheet | undefined; things: () => Thing[]; /** What is only known while pages are shown, by its name alone. Pickers do not list it. */ also?: (name: string) => Thing | undefined; /** Which page of how many this is. */ leaf?: (id?: string) => { no: number; of: number }; /** The same file at another moment. */ at: (t: number) => Book }
/** What stops a formula. The message is shown in place of the result. */
export class FormulaError extends Error {}

let now: { book: Book; here?: string } | null = null, home: () => Book | undefined = () => undefined, deep = 0;
/** The studio that is open says what is in its file. */
export const setHome = (f: () => Book | undefined) => { const was = home; home = f; return () => { if (home === f) home = was; }; };
export const book = () => now?.book ?? home();
let stood: string | undefined;
/** The page that is being written to a file, for whatever is not told its page. */
export const standOn = (id?: string) => { stood = id; };
export const here = () => now?.here ?? stood;
/** The file around a design that is drawn inside another studio. What the design itself does not have is looked for there. */
export const outer = (): Book | undefined => { const h = home(); return h && now && h.by !== now.book.by ? h : undefined; };
/** Works something out with references read from this book. */
export function within<R>(b: Book | undefined, f: () => R, at?: string): R { if (!b) return f(); const was = now; now = { book: b, here: at }; try { return f(); } finally { now = was; } }
/** The same on a certain page, whose layers are found first. */
export function onPage<R>(id: string | undefined, f: () => R): R { const b = book(); return b ? within(b, f, id) : f(); }
/** Inside a reference an error goes on to whoever asked. */
export const nested = () => deep > 0;

const busy = new Map<Book, Set<string>>(), done = new WeakMap<Book, Map<string, { v: V | undefined } | { e: unknown }>>();
/** Works out one value of a book once, and stops when it leads back to itself. */
export function once(b: Book, key: string, f: () => V | undefined): V | undefined {
  let m = done.get(b); if (!m) done.set(b, (m = new Map())); const had = m.get(key); if (had) { if ('e' in had) throw had.e; return had.v; }
  let on = busy.get(b); if (!on) busy.set(b, (on = new Set())); if (on.has(key)) throw new FormulaError('#LOOP'); on.add(key); deep++;
  try { const v = f(); m.set(key, { v }); return v; } catch (e) { if (e instanceof FormulaError && e.message !== '#LOOP') m.set(key, { e }); throw e; } finally { deep--; on.delete(key); if (!on.size) busy.delete(b); }
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const ALSO: Record<string, string> = { width: 'w', height: 'h', left: 'x', top: 'y', rotation: 'rot', rotate: 'rot', angle: 'rot', color: 'fill', colour: 'fill', red: 'fill.r', green: 'fill.g', blue: 'fill.b', fontsize: 'size', volume: 'gain', start: 'from' };
const index = new WeakMap<Book, Map<string, Thing[]>>();
const byName = (b: Book, name: string) => { let m = index.get(b); if (!m) { index.set(b, (m = new Map())); for (const t of b.things()) { const k = t.name.toLowerCase(), l = m.get(k); if (l) l.push(t); else m.set(k, [t]); } } return m.get(name.toLowerCase()); };
/** Finds a thing by name: on the asker's own page first. `Title~2` is the second of that name. */
export function thing(b: Book, name: string, on = here()): Thing | undefined {
  const l = byName(b, name); if (l) return l.find((t) => t.where && t.where.id === on) ?? l[0]; const m = /^(.+)~(\d+)$/.exec(name); return m ? byName(b, m[1])?.[+m[2] - 1] : undefined;
}
const idOf = (t: Thing, name: string): string | undefined => { const l = t.also ? [...t.props(), ...t.also()] : t.props(); if (l.some((p) => p.id === name)) return name; const k = plain(name), hit = l.find((p) => plain(p.name) === k || plain(p.id) === k); if (hit) return hit.id; const a = Object.hasOwn(ALSO, k) ? ALSO[k] : undefined; return a && l.some((p) => p.id === a) ? a : undefined; };
/** Follows a path such as Title, Title.x, Title.fill.r or 'Slide 2'.Title.x. */
export function refer(path: string[], b = book()): V {
  const said = path.join('.'); if (!b) throw new FormulaError('#NAME');
  let t = thing(b, path[0]), rest = path.slice(1);
  // Names may hold dots themselves, and a page may be named before what is on it.
  for (let i = path.length; !t && i > 1; i--) { t = thing(b, path.slice(0, i).join('.')); rest = path.slice(i); }
  if (path.length > 1 && (!t || (rest.length && idOf(t, rest.join('.')) === undefined))) { const w = b.things().find((x) => x.where?.name.toLowerCase() === path[0].toLowerCase())?.where, q = w && b.things().find((x) => x.where?.id === w.id && x.name.toLowerCase() === path[1].toLowerCase()); if (q) { t = q; rest = path.slice(2); } }
  if (!t && b.also) { t = b.also(path[0]); rest = path.slice(1); }
  const far = t ? undefined : outer(); if (far && far !== b) return within(far, () => refer(path, far));
  if (!t) throw new FormulaError(path.length > 1 || /\s/.test(said) ? `#REF` : '#NAME');
  const id = rest.length ? idOf(t, rest.join('.')) : t.main; if (id === undefined) throw new FormulaError('#REF'); const v = within(b, () => read(b, t, id), t.where?.id); if (v === undefined) throw new FormulaError('#REF'); return v;
}
export const read = (b: Book, t: Thing, id: string) => once(b, `${t.id}\n${id}`, () => t.read(id));
/** What a field holds, which may be a formula too. */
let work: (text: string) => V = (t) => t;
export const setWork = (f: typeof work) => { work = f; };
export function fieldOf(l: Book['fields'], name: string): V {
  const f = l.find((x) => x.name === name) ?? book()?.fields.find((x) => x.name === name) ?? outer()?.fields.find((x) => x.name === name); if (!f) throw new FormulaError('#FIELD'); if (f.type === 'bool' && !f.value.startsWith('=')) return f.value === 'yes'; if (!f.value.startsWith('=') || f.value.length < 2) return f.value;
  const b = book(); return b ? once(b, `@${name}`, () => work(f.value)) ?? '' : work(f.value);
}
/** Written as a formula has to say it. */
const word = (s: string) => (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(s) && !/^(?:[a-z]{1,3}\d+|value|time|true|false|pi|e|math|var|let|const)$/i.test(s) ? s : `'${s.replace(/'/g, "''")}'`);
export function pathTo(b: Book, t: Thing, prop?: string, on = here()): string {
  const l = byName(b, t.name) ?? [t], same = l.filter((x) => x.where?.id === t.where?.id); let s = word(t.name);
  if (l.length > 1 && !(t.where?.id === on && same.length === 1)) s = same.length === 1 && t.where && b.things().filter((x) => x.name.toLowerCase() === t.where!.name.toLowerCase()).length === 0 ? `${word(t.where.name)}.${s}` : l.indexOf(t) ? word(`${t.name}~${l.indexOf(t) + 1}`) : s;
  const p = prop ?? t.main; return p && !(p === t.main && !s.includes("'")) ? `${s}.${p.split('.').map(word).join('.')}` : s;
}
/** A table by name, in here or in the file around it. */
export const sheetOf = (name: string): Sheet | undefined => book()?.sheet(name, here()) ?? outer()?.sheet(name);
/** Every path a formula follows, with where it stands in the text. */
export const PATH = /"(?:[^"\\\n]|\\.|"")*"|(?:'(?:[^'\n]|'')+'|[\p{L}_][\p{L}\p{N}_]*)(?:\s*\.\s*(?:'(?:[^'\n]|'')+'|[\p{L}_][\p{L}\p{N}_]*))*(?:!(?=\$?[A-Za-z]))?/gu;
/** The formula after something in the file got another name. */
export function renamed(text: string, was: string, name: string): string {
  const from = was.toLowerCase(); if (!text.toLowerCase().includes(from.replace(/'/g, "''"))) return text;
  return text.replace(PATH, (all, at: number) => { if (all[0] === '"' || text[at - 1] === '@') return all; const m = /^(?:'((?:[^']|'')+)'|([\p{L}_][\p{L}\p{N}_]*))/u.exec(all)!, had = m[1]?.replace(/''/g, "'") ?? m[2], rest = all.slice(m[0].length); if (had.toLowerCase() !== from || (!rest && /^\s*\(/.test(text.slice(at + all.length)))) return all; const w = word(name); if (!rest && m[1] !== undefined && text.startsWith('=')) return all; return w + rest; });
}
