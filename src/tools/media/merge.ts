/* What changed between two states of a project, and how to make the same change to another state of it.
   A project is plain data. Things in a list are known by their `id`, so two people can change the same list and both changes stay. */

/** One change. The path goes through keys, and through ids where there is a list. */
export interface Op { p: string[]; v?: unknown; /** It goes. */ del?: 1; /** Something new in a list, behind this one (null is in front). */ after?: string | null; /** The order of a list. */ order?: string[]; /** Joins what is there by now instead of replacing it. */ soft?: 1; /** Only when nothing is left in it. */ bare?: 1 }
type Bag = Record<string, unknown>; type Item = Bag & { id: string };

const isBag = (x: unknown): x is Bag => { if (!x || typeof x !== 'object') return false; const p = Object.getPrototypeOf(x); return p === Object.prototype || p === null; };
const isList = (x: unknown): x is ArrayBufferView & ArrayLike<number> => ArrayBuffer.isView(x) && !(x instanceof DataView);
/** A list in which everything has a name of its own. */
export const named = (x: unknown): x is Item[] => { if (!Array.isArray(x)) return false; const had = new Set<string>(); for (const i of x) { if (!isBag(i) || typeof i.id !== 'string' || had.has(i.id)) return false; had.add(i.id); } return true; };
/** Holds only things that hold something themselves, such as the keyframes of every slider. */
const isMap = (x: unknown): x is Bag => isBag(x) && !('id' in x) && Object.values(x).every((v) => !!v && typeof v === 'object');

export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isList(a)) { if (!isList(b) || a.constructor !== b.constructor || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false; return true; }
  if (!isBag(a) || !isBag(b)) return false; for (const k in a) if (!same(a[k], b[k])) return false; for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false; return true;
}

/** What has to be done to `a` to get `b`. */
export function diff(a: unknown, b: unknown, p: string[] = [], out: Op[] = []): Op[] {
  if (Object.is(a, b)) return out;
  if (named(a) && named(b)) {
    const was = new Map(a.map((x) => [x.id, x])), is = new Set(b.map((x) => x.id)), ids = a.filter((x) => is.has(x.id)).map((x) => x.id);
    for (const x of a) if (!is.has(x.id)) out.push({ p: [...p, x.id], del: 1 });
    b.forEach((x, i) => { const old = was.get(x.id); if (old) { diff(old, x, [...p, x.id], out); return; } const after = i ? b[i - 1].id : null; out.push({ p: [...p, x.id], v: x, after }); ids.splice(after === null ? 0 : ids.indexOf(after) + 1, 0, x.id); });
    if (b.some((x, i) => x.id !== ids[i])) out.push({ p, order: b.map((x) => x.id) }); return out;
  }
  if (isBag(a) && isBag(b)) {
    for (const k of Object.keys(a)) if (a[k] !== undefined && b[k] === undefined) { if (named(a[k]) && (a[k] as Item[]).length) { diff(a[k], [], [...p, k], out); out.push({ p: [...p, k], del: 1, bare: 1 }); } else out.push({ p: [...p, k], del: 1 }); }
    for (const k of Object.keys(b)) if (b[k] !== undefined) { if (a[k] === undefined) out.push({ p: [...p, k], v: b[k], ...((named(b[k]) || isMap(b[k])) && { soft: 1 as const }) }); else diff(a[k], b[k], [...p, k], out); } return out;
  }
  if (!same(a, b)) out.push({ p, v: b }); return out;
}

/** Two things that came into being at the same time under the same name. The later one wins where both say something. */
function joined(a: unknown, b: unknown): unknown {
  if (named(a) && named(b)) { const l = [...a]; for (const x of b) { const i = l.findIndex((y) => y.id === x.id); if (i < 0) l.push(x); else l[i] = x; } return l; }
  if (isMap(a) && isMap(b)) { const o: Bag = { ...a }; for (const k in b) o[k] = o[k] === undefined ? b[k] : joined(o[k], b[k]); return o; } return b;
}
function one(x: unknown, op: Op, i: number): unknown {
  const last = i === op.p.length;
  if (last) {
    if (op.order) { if (!named(x)) return x; const at = new Map(op.order.map((id, n) => [id, n])), known = x.filter((y) => at.has(y.id)).sort((a, b) => at.get(a.id)! - at.get(b.id)!); let n = 0; const l = x.map((y) => (at.has(y.id) ? known[n++] : y)); return l.every((y, k) => y === x[k]) ? x : l; }
    if (op.del) return undefined; return op.soft && x !== undefined ? joined(x, op.v) : op.v;
  }
  const k = op.p[i], end = i === op.p.length - 1;
  if (Array.isArray(x)) {
    const at = x.findIndex((y) => isBag(y) && y.id === k);
    if (at < 0) { if (!end || op.after === undefined) return x; const to = op.after === null ? 0 : x.findIndex((y) => isBag(y) && y.id === op.after) + 1 || x.length; return [...x.slice(0, to), op.v, ...x.slice(to)]; }
    if (end && op.del) return x.filter((_, n) => n !== at); const made = one(x[at], op, i + 1); if (made === x[at] || made === undefined) return x; const l = [...x]; l[at] = made; return l;
  }
  // What it belonged to is gone by now, or became something else.
  if (!isBag(x)) return x; if (!end && x[k] === undefined) return x;
  if (end && op.del) { if (!(k in x) || (op.bare && Array.isArray(x[k]) && (x[k] as unknown[]).length)) return x; const { [k]: _, ...rest } = x; return rest; }
  const made = one(x[k], op, i + 1); return Object.is(made, x[k]) ? x : { ...x, [k]: made };
}
/** Makes changes to a state. Whatever they do not touch stays the very same object. */
export const apply = <T,>(x: T, ops: Op[]): T => ops.reduce<unknown>((s, op) => one(s, op, 0), x) as T;
/** The changes below a path, as seen from there. */
export const under = (ops: Op[], ...p: string[]): Op[] => ops.flatMap((o) => (o.p.length >= p.length && p.every((k, i) => o.p[i] === k) ? [{ ...o, p: o.p.slice(p.length) }] : []));
