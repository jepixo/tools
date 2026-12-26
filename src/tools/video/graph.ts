import { uid } from '../media/small';
import { newNode, type ColourNode, type Join } from './nodes';

/** The wires between colour nodes. A list without wires is a plain row, each node after the one before it. */
export const IN = 'in', MOST = 128;
/** A list with every wire written out, sorted so that nodes come after what they need. */
export interface Wired extends ColourNode { from: string[] }
export const firm = (l: ColourNode[]): Wired[] => {
  const ids = new Set(l.map((n) => n.id)), ok = (id: string) => id === IN || ids.has(id), out = l.find((n) => n.out && n.kind !== 'masks') ?? l.filter((n) => n.kind !== 'masks').at(-1);
  const all = l.map((n, i): Wired => { let from = n.from ? n.from.filter((id, k, a) => ok(id) && id !== n.id && (n.how === 'channels' || a.indexOf(id) === k)) : n.kind === 'masks' || n.kind === 'source' ? [] : [i ? l[i - 1].id : IN]; if (n.kind === 'source') from = []; if (!n.kind) from = [from[0] ?? IN]; return { ...n, from, mask: n.mask && n.mask !== n.id && ids.has(n.mask) ? n.mask : undefined, out: n === out || undefined }; });
  const by = new Map(all.map((n) => [n.id, n])), done = new Set<string>(), on = new Set<string>(), order: Wired[] = [];
  const visit = (n: Wired) => { if (done.has(n.id)) return; on.add(n.id); const fine = (id: string) => !on.has(id); n.from = n.from.filter((id) => id === IN || fine(id)); if (!n.kind && !n.from.length) n.from = [IN]; if (n.mask && !fine(n.mask)) n.mask = undefined; for (const id of needs(n)) visit(by.get(id)!); on.delete(n.id); done.add(n.id); order.push(n); };
  all.forEach(visit); return order;
};
const needs = (n: ColourNode) => [...(n.from ?? []), ...(n.mask ? [n.mask] : [])].filter((id) => id !== IN);
/** Both graphs of an old layer as one: the colours start with what the compositing made. */
export const chain = (comp: ColourNode[] | undefined, nodes: ColourNode[]): ColourNode[] => {
  if (!comp) return nodes; const a = firm(comp), end = a.find((n) => n.out), cutBy = a.find((n) => n.alpha); if (!end) return nodes; const hold: ColourNode[] = cutBy ? [{ id: '~cut', v: {}, kind: 'merge', how: 'hold', maskOut: cutBy.alphaOut, from: [end.id, cutBy.id] }] : [], last = cutBy ? '~cut' : end.id;
  return [...a.map((n) => ({ ...n, out: undefined, alpha: undefined, alphaOut: undefined })), ...hold, ...firm(nodes).map((n) => ({ ...n, from: n.from.map((x) => (x === IN ? last : x)) }))];
};
export const outOf = (l: ColourNode[]) => firm(l).find((n) => n.out)?.id ?? IN;
/** Only what is needed to get the picture as it leaves a node. */
export const upTo = (l: ColourNode[], id: string, also?: string): Wired[] => { const w = firm(l), keep = new Set<string>(), by = new Map(w.map((n) => [n.id, n])), add = (x: string) => { const n = by.get(x); if (!n || keep.has(x)) return; keep.add(x); needs(n).forEach(add); }; add(id); if (also) add(also); return w.filter((n) => keep.has(n.id)).map((n) => ({ ...n, alpha: also ? n.alpha : undefined, out: n.id === id || undefined })); };
/** The same for the picture that arrives at a node. */
export const before = (l: ColourNode[], id: string): Wired[] => { const n = firm(l).find((x) => x.id === id); return !n || !n.from.length || n.from[0] === IN ? [] : upTo(l, n.from[0]); };
const reaches = (l: Wired[], id: string, goal: string): boolean => id === goal || l.some((n) => n.id === id && needs(n).some((x) => reaches(l, x, goal)));
/** The last picture that all branches of a merge come from. */
export const sourceOf = (l: Wired[], n: Wired): string => { const above = (id: string, set: Set<string>) => { set.add(id); l.find((x) => x.id === id)?.from.forEach((x) => above(x, set)); return set; }; const sets = n.from.map((id) => { const s = above(id, new Set()); s.add(IN); return s; }); return [...l].reverse().find((x) => sets.length && sets.every((s) => s.has(x.id)))?.id ?? IN; };

/** Joins a node's output to another's input. `slot` counts a merge's inputs. Gives nothing back when that would go round in a circle. */
export function connect(l: ColourNode[], a: string, b: string, port: 'from' | 'mask', slot = 0): ColourNode[] | null {
  const w = firm(l); if (b === 'out') return a === IN || w.find((n) => n.id === a)?.kind === 'masks' ? null : w.map((n) => ({ ...n, out: n.id === a || undefined }));
  if (b === 'alpha') return !w.some((n) => n.id === a && n.kind !== 'merge') ? null : w.map((n) => ({ ...n, alpha: n.id === a || undefined, alphaOut: n.id === a ? n.alphaOut : undefined }));
  const to = w.find((n) => n.id === b); if (!to || to.kind === 'source' || a === b || (a !== IN && reaches(w, a, b))) return null; if (port === 'mask') return a === IN ? null : w.map((n) => (n === to ? { ...n, mask: a } : n));
  if (to.kind !== 'masks' && w.find((n) => n.id === a)?.kind === 'masks') return null; if (to.kind === 'masks' && a === IN) return null; if (!to.kind) return w.map((n) => (n === to ? { ...n, from: [a] } : n));
  const from = to.from.slice(); if (to.how !== 'channels' && from.includes(a) && from[slot] !== a && slot < 8) from.splice(from.indexOf(a), 1); if (slot < from.length) from[slot] = a; else if (from.length < (to.how === 'channels' ? 3 : 8)) from.push(a); return firm(w.map((n) => (n === to ? { ...n, from } : n)));
}
export const cut = (l: ColourNode[], b: string, port: 'from' | 'mask', slot = 0): ColourNode[] => firm(l).map((n) => (b === 'alpha' ? { ...n, alpha: undefined, alphaOut: undefined } : n.id !== b ? n : port === 'mask' ? { ...n, mask: undefined } : { ...n, from: n.how === 'channels' ? n.from.map((x, i) => (i === slot ? IN : x)) : n.kind ? n.from.filter((_, i) => i !== slot) : [IN] }));
const swapIn = (l: Wired[], old: string, now: string, but: string[] = []) => l.map((n) => (but.includes(n.id) || n.kind === 'masks' ? n : { ...n, from: n.from.map((x) => (x === old ? now : x)) }));
/** Puts a node behind another one, in all wires that left it. */
export function after(l: ColourNode[], id: string, n: ColourNode): ColourNode[] { let w = firm(l); const at = w.find((x) => x.id === id && x.kind !== 'masks'), a = at ?? w.find((x) => x.out); if (!a) return [n]; w = swapIn(w, a.id, n.id); return firm([...w.map((x) => ({ ...x, out: a.out ? undefined : x.out })), { ...n, from: [a.id], out: a.out }]); }
export function ahead(l: ColourNode[], id: string, n: ColourNode): ColourNode[] { const w = firm(l), a = w.find((x) => x.id === id); return !a || a.kind ? after(l, id, n) : firm([...w.map((x) => (x === a ? { ...x, from: [n.id] } : x)), { ...n, from: a.from, out: undefined }]); }
/** Puts a node beside another one and joins the two again behind them. */
export function beside(l: ColourNode[], id: string, n: ColourNode, how: Join): ColourNode[] {
  const w = firm(l), a = w.find((x) => x.id === id); if (!a || a.kind === 'masks') return after(l, id, n); const node = { ...n, from: [a.from[0] ?? IN], out: undefined }, had = w.find((x) => x.kind === 'merge' && x.how === how && x.from.includes(id) && x.from.length < 8);
  if (had) return firm([...w.map((x) => (x === had ? { ...x, from: x.from.flatMap((y) => (y === id ? [y, n.id] : [y])) } : x)), node]);
  const m: Wired = { ...newNode(), kind: 'merge', how, from: [id, n.id], out: a.out }; return firm([...swapIn(w, id, m.id).map((x) => ({ ...x, out: a.out ? undefined : x.out })), node, m]);
}
/** Takes the picture apart into red, green and blue, a node for each, and puts them together again. */
export function apart(l: ColourNode[], id: string): ColourNode[] {
  const w = firm(l), a = w.find((x) => x.id === id && x.kind !== 'masks') ?? w.find((x) => x.out)!, three = ['Red', 'Green', 'Blue'].map((name, i): Wired => ({ ...newNode(), name, hue: ['#E03131', '#3FC557', '#3FC8FF'][i], from: [a.id] })), m: Wired = { ...newNode(), kind: 'merge', how: 'channels', name: 'Combiner', from: three.map((n) => n.id), out: a.out };
  return firm([...swapIn(w, a.id, m.id).map((x) => ({ ...x, out: a.out ? undefined : x.out })), ...three, m]);
}
/** Puts a node into a wire. */
export function into(l: ColourNode[], a: string, b: string, port: 'from' | 'mask', slot: number, n: ColourNode): ColourNode[] | null {
  if (b === 'out') return after(l, a, n); const w = firm(l); return port === 'mask' ? null : firm([...w.map((x) => (x.id === b ? { ...x, from: x.from.map((y, i) => (i === slot ? n.id : y)) } : x)), { ...n, from: [a], out: undefined }]);
}
/** Takes a node out of its place and puts it into another wire. What was on either side of it is joined. */
export function relay(l: ColourNode[], id: string, a: string, b: string, slot: number): ColourNode[] | null {
  const w = firm(l), n = w.find((x) => x.id === id), to = w.find((x) => x.id === b); if (!n || n.kind || a === id || b === id || (b !== 'out' && (!to || to.kind === 'masks'))) return null; const past = n.from[0];
  const free = w.map((x) => ({ ...x, from: x.kind === 'masks' ? x.from : x.from.map((y) => (y === id ? past : y)), out: b === 'out' ? undefined : x.out && x !== n ? true : (n.out && x.id === past) || undefined }));
  return firm(free.map((x) => (x.id === id ? { ...x, from: [a], out: b === 'out' || undefined } : x.id === b ? { ...x, from: x.from.map((y, i) => (i === slot ? id : y)) } : x)));
}
/** Works on what another node's mask left out. */
export const outside = (l: ColourNode[], id: string, n: ColourNode) => after(l, id, { ...n, mask: id, maskOut: true });
/** Takes a node out and joins what was on either side of it. A merge with one branch left goes too. */
export function remove(l: ColourNode[], id: string): ColourNode[] {
  const w = firm(l), n = w.find((x) => x.id === id); if (!n) return l; const to = n.from[0] ?? IN;
  // A branch with more nodes in it stays joined; one that was only this node goes.
  const ends = (x: Wired) => x.kind === 'merge' && x.how !== 'channels' && x.from.length > 1 && (n.kind === 'source' || x.from.includes(to) || sourceOf(w, x) === to), solo = w.find((x) => x.from.includes(id) && x.from.length === 2 && ends(x));
  const left = w.filter((x) => x !== n).map((x) => ({ ...x, from: ends(x) ? x.from.filter((y) => y !== id) : x.kind === 'masks' ? x.from.filter((y) => y !== id) : x.from.map((y) => (y === id ? to : y)), mask: x.mask === id ? undefined : x.mask, maskOut: x.mask === id ? undefined : x.maskOut, out: x.out || (n.out && x.id === to) || undefined }));
  if (!left.some((x) => x.kind !== 'masks')) return [newNode()]; return solo ? remove(left, solo.id) : firm(left);
}
/** Swaps a node with the one before or after it. */
export function shift(l: ColourNode[], id: string, by: 1 | -1): ColourNode[] | null {
  const w = firm(l), n = w.find((x) => x.id === id), to = by < 0 ? n?.from[0] : w.find((x) => x.from.includes(id) && x.kind !== 'masks')?.id, mate = w.find((x) => x.id === to); if (!n || n.kind || !mate || mate.kind) return null;
  const [a, b] = by < 0 ? [mate, n] : [n, mate]; return firm(w.map((x) => (x === a ? { ...x, from: [b.id], out: b.out, pos: b.pos } : x === b ? { ...x, from: a.from, out: a.out, pos: a.pos } : { ...x, from: x.from.map((y) => (y === b.id ? a.id : y === a.id ? b.id : y)) })));
}
/** The same nodes and wires under new names, so that a saved look can be used twice. */
export const renew = (l: ColourNode[], ids = new Map<string, string>()): ColourNode[] => { for (const n of l) ids.set(n.id, uid()); const of = (id: string) => ids.get(id) ?? id; return firm(l).map((n) => ({ ...n, id: of(n.id), from: n.from.map(of), mask: n.mask && of(n.mask) })); };
/** Puts one node in the place of another, wires and all. */
export const replace = (l: ColourNode[], id: string, n: ColourNode): ColourNode[] => firm(l).map((x) => (x.id === id ? { ...n, from: x.from, mask: x.mask, maskOut: x.maskOut, pos: x.pos, out: x.out, alpha: x.alpha, alphaOut: x.alphaOut } : { ...x, from: x.from.map((y) => (y === id ? n.id : y)), mask: x.mask === id ? n.id : x.mask }));

/** How big each node is drawn. The one without a name is for nodes that were never drawn yet. */
export const SIZE = new Map<string, [number, number]>();
const GAP = 42, big = (id: string): [number, number] => SIZE.get(id) ?? SIZE.get('') ?? [108, 88];
/** Where the nodes are drawn: where they were put, or else in columns by how far along they are. */
export function places(l: Wired[]): Map<string, [number, number]> {
  const col = new Map<string, number>([[IN, -1]]), at = new Map<string, [number, number]>([[IN, [-1, 0]]]); for (const n of l) col.set(n.id, Math.max(-1, ...needs(n).map((id) => col.get(id) ?? -1)) + 1);
  const cols: Wired[][] = []; for (const n of l) (cols[col.get(n.id)!] ??= []).push(n); let left = 0;
  cols.forEach((c, x) => { const want = c.map((n) => { const p = [...n.from, ...(n.mask ? [n.mask] : [])].map((id) => at.get(id)?.[1] ?? 0); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0; }), sorted = c.map((n, i) => ({ n, y: want[i], i })).sort((a, b) => a.y - b.y || a.i - b.i); const mid = want.reduce((a, b) => a + b, 0) / c.length, ys: number[] = []; sorted.forEach((q, i) => ys.push(i ? Math.max(q.y, ys[i - 1] + big(sorted[i - 1].n.id)[1] + 16) : q.y)); const off = mid - ys.reduce((a, b) => a + b, 0) / ys.length; sorted.forEach((q, i) => at.set(q.n.id, [left, ys[i] + off])); left += Math.max(...c.map((n) => big(n.id)[0])) + GAP; });
  const out = new Map<string, [number, number]>(), took: [number, number, number, number][] = []; for (const n of l) if (n.pos) { out.set(n.id, n.pos); took.push([...n.pos, ...big(n.id)]); }
  for (const n of l) if (!n.pos) { const [x, y] = at.get(n.id)!, up = l.filter((q) => q.pos && needs(n).includes(q.id)), [w, h] = big(n.id), p: [number, number] = up.length ? [Math.max(...up.map((q) => q.pos![0] + big(q.id)[0])) + GAP, up.reduce((a, q) => a + q.pos![1], 0) / up.length] : [x, y]; for (let i = 0; i < 40; i++) { const hit = took.find((q) => q[0] < p[0] + w + 8 && p[0] < q[0] + q[2] + 8 && q[1] < p[1] + h + 8 && p[1] < q[1] + q[3] + 8); if (!hit) break; p[1] = hit[1] + hit[3] + 16; } out.set(n.id, p); took.push([...p, w, h]); }
  const xs = [...out.values()].map((p) => p[0]), ends = [...out].map(([id, p]) => p[0] + big(id)[0]), first = l.filter((n) => n.from.includes(IN)).map((n) => out.get(n.id)![1]), end = l.find((n) => n.out); out.set(IN, [Math.min(0, ...xs) - 70, first.length ? first.reduce((a, b) => a + b, 0) / first.length : 0]); out.set('out', [Math.max(0, ...ends) + GAP, end ? out.get(end.id)![1] : 0]); const o = out.get('out')!, low = l.find((n) => n.alpha); out.set('alpha', [o[0], Math.max(o[1] + 40, low ? out.get(low.id)![1] + 24 : 0)]); return out;
}
/** Keeps every node where it is now. */
export const pin = (l: ColourNode[]): Wired[] => { const w = firm(l), at = places(w); return w.map((n) => ({ ...n, pos: at.get(n.id)!.map(Math.round) as [number, number] })); };
/** Once nodes were placed by hand, new ones go beside what they are wired to, and everything behind them moves along. */
export function room(l: ColourNode[]): ColourNode[] {
  if (!l.some((n) => n.pos)) return l; let w = firm(l); const fresh = w.filter((n) => !n.pos).map((n) => n.id);
  for (const id of fresh) { const n = w.find((x) => x.id === id)!, up = w.filter((x) => x.pos && needs(n).includes(x.id)), next = w.filter((x) => x.pos && x.id !== id && reaches(w, x.id, id)); if (up.length && next.length) { const x = Math.max(...up.map((q) => q.pos![0] + big(q.id)[0])) + GAP, push = x + big(id)[0] + GAP - Math.min(...next.map((q) => q.pos![0])); if (push > 0) w = w.map((q) => (next.some((z) => z.id === q.id) ? { ...q, pos: [q.pos![0] + push, q.pos![1]] } : q)); } const at = places(w).get(id)!; w = w.map((q) => (q.id === id ? { ...q, pos: at } : q)); }
  return w;
}
