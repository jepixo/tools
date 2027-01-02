import { uid } from '../media/small';
import { newNode, type ColourNode, type Join } from './nodes';
import { bare, givesPicture, outletOf, portOf, through, entry, suits, wireOf, stem } from './shade';
import { inputsOf } from './shaders';
import { doors, facing, inner, isGroup, standIn } from './group';

/** The wires between colour nodes. A list without wires is a plain row, each node after the one before it. */
export const IN = 'in', MOST = 128;
/** How many nodes count towards that. Things in space do not: each is drawn once, however many there are. */
export const crowd = (l: ColourNode[]) => l.reduce((n, x) => n + (x.kind === 'shade' && /3d$|^geo|^firelamp$/.test(x.op ?? '') ? 0 : 1), 0);
/** A list with every wire written out, sorted so that nodes come after what they need. */
export interface Wired extends ColourNode { from: string[] }
/** Where a wire ends: the picture, the mask, or one of the inputs of a shader node. */
export type Port = 'from' | 'mask' | `ins:${string}`;
/** Finds the node of a wire. Steps that shader nodes were put together into are called like the wire itself. */
const find = <T,>(by: Map<string, T>, ref: string) => by.get(ref) ?? by.get(bare(ref));
export const firm = (l: ColourNode[]): Wired[] => {
  const ids = new Set(l.map((n) => n.id)), has = (id: string) => ids.has(id) || ids.has(bare(id)), ok = (id: string) => id === IN || has(id), out = l.find((n) => n.out && n.kind !== 'masks') ?? l.filter((n) => n.kind !== 'masks' && !isGroup(n) && (n.kind !== 'shade' || n.group)).at(-1) ?? l.filter((n) => n.kind === 'shade').at(-1);
  const all = l.map((n, i): Wired => { let from = n.from ? n.from.filter((id, k, a) => ok(id) && bare(id) !== n.id && (n.how === 'channels' || a.indexOf(id) === k)) : n.kind === 'masks' || n.kind === 'source' || n.kind === 'shade' || isGroup(n) ? [] : [i ? l[i - 1].id : IN]; if (n.kind === 'source' || isGroup(n) || (n.kind === 'shade' && !n.group)) from = []; if (!n.kind) from = [from[0] ?? IN]; return { ...n, ...(n.within && !ids.has(n.within) ? { within: undefined } : {}), from, mask: n.mask && bare(n.mask) !== n.id && has(n.mask) ? n.mask : undefined, ins: n.ins && Object.fromEntries(Object.entries(n.ins).filter(([, x]) => ok(x) && bare(x) !== n.id)), out: n === out || undefined }; });
  const by = new Map(all.map((n) => [n.id, n])), done = new Set<string>(), on = new Set<string>(), order: Wired[] = [];
  const visit = (n: Wired) => { if (done.has(n.id)) return; on.add(n.id); const fine = (id: string) => !on.has(id) && !on.has(bare(id)); n.from = n.from.filter((id) => id === IN || fine(id)); if (n.ins) for (const [k, x] of Object.entries(n.ins)) if (!fine(x)) delete n.ins[k]; if (!n.kind && !n.from.length) n.from = [IN]; if (n.mask && !fine(n.mask)) n.mask = undefined; for (const id of raw(n)) { const m = find(by, id); if (m) visit(m); } on.delete(n.id); done.add(n.id); order.push(n); };
  all.forEach(visit); return order;
};
const raw = (n: ColourNode) => [...(n.from ?? []), ...(n.mask ? [n.mask] : []), ...Object.values(n.ins ?? {})].filter((id) => id !== IN);
const needs = (n: ColourNode) => raw(n).map(bare);
/** Both graphs of an old layer as one: the colours start with what the compositing made. */
export const chain = (comp: ColourNode[] | undefined, nodes: ColourNode[]): ColourNode[] => {
  if (!comp) return nodes; const a = firm(comp), end = a.find((n) => n.out), cutBy = a.find((n) => n.alpha); if (!end) return nodes; const hold: ColourNode[] = cutBy ? [{ id: '~cut', v: {}, kind: 'merge', how: 'hold', maskOut: cutBy.alphaOut, from: [ref(end), ref(cutBy, true)] }] : [], last = cutBy ? '~cut' : ref(end);
  return [...a.map((n) => ({ ...n, out: undefined, alpha: undefined, alphaOut: undefined })), ...hold, ...firm(nodes).map((n) => ({ ...n, from: n.from.map((x) => (x === IN ? last : x)), ...(n.kind === 'shade' ? { ins: { ...n.ins, '~': last } } : {}) }))];
};
/** The wire that leaves a node for the finished picture, or for what cuts it. */
export const ref = (n: ColourNode, cut = false) => { const p = cut ? n.cutPort : n.port; return n.kind === 'shade' && p && p !== outletOf(n)?.id ? `${n.id}:${p}` : n.id; };
export const outOf = (l: ColourNode[]) => firm(l).find((n) => n.out)?.id ?? IN;
/** Only what is needed to get the picture as it leaves a node. */
export const upTo = (l: ColourNode[], id: string, also?: string): Wired[] => { const w = firm(l), keep = new Set<string>(), by = new Map(w.map((n) => [n.id, n])), add = (x: string) => { const n = find(by, x); if (!n || keep.has(n.id)) return; keep.add(n.id); raw(n).forEach(add); }, last = by.has(id) ? id : bare(id); add(id); if (also) add(also); return w.filter((n) => keep.has(n.id)).map((n) => ({ ...n, alpha: also ? n.alpha : undefined, out: n.id === last || undefined, port: n.id === last ? portOf(id) || (n.out ? n.port : undefined) : undefined })); };
/** The same for the picture that arrives at a node. */
export const before = (l: ColourNode[], id: string): Wired[] => { const n = firm(l).find((x) => x.id === id); const a = n?.kind === 'shade' ? through(n) : n?.from[0]; return !a || a === IN ? [] : upTo(l, a); };
const reaches = (l: Wired[], id: string, goal: string): boolean => id === goal || bare(id) === goal || l.some((n) => n.id === bare(id) && needs(n).some((x) => reaches(l, x, goal)));
/** The last picture that all branches of a merge come from. */
export const sourceOf = (l: Wired[], n: Wired): string => { const above = (id: string, set: Set<string>) => { if (set.has(id)) return set; const m = l.find((x) => x.id === id) ?? l.find((x) => x.id === bare(id)); set.add(m?.id ?? id); if (m) [...m.from, ...Object.values(m.ins ?? {})].forEach((x) => above(x, set)); return set; }; const sets = n.from.map((id) => { const s = above(id, new Set()); s.add(IN); return s; }); return [...l].reverse().find((x) => sets.length && sets.every((s) => s.has(x.id)))?.id ?? IN; };

/** Joins a node's output to another's input. `slot` counts a merge's inputs. Gives nothing back when that would go round in a circle. */
export function connect(l: ColourNode[], a: string, b: string, port: Port, slot = 0): ColourNode[] | null {
  const w = firm(l), from0 = w.find((n) => n.id === bare(a)), pic = from0?.kind !== 'shade' || givesPicture(from0, portOf(a)); if (b === 'out') return a === IN || !pic || from0?.kind === 'masks' ? null : w.map((n) => ({ ...n, out: n === from0 || undefined, port: n === from0 ? portOf(a) || undefined : undefined }));
  if (b === 'alpha') return !from0 || from0.kind === 'merge' || !pic ? null : w.map((n) => ({ ...n, alpha: n === from0 || undefined, alphaOut: n === from0 ? n.alphaOut : undefined, cutPort: n === from0 ? portOf(a) || undefined : undefined }));
  const to = w.find((n) => n.id === b); if (!to || to.kind === 'source' || isGroup(to) || isGroup(from0) || bare(a) === b || (a !== IN && reaches(w, a, b))) return null;
  if (to.kind === 'shade') { const id = port.startsWith('ins:') ? port.slice(4) : entry(to, from0, portOf(a)), i = inputsOf(to).find((x) => x.id === id); return !i || !suits(from0, portOf(a), i.t) ? null : firm(w.map((n) => (n === to ? { ...n, ins: { ...Object.fromEntries(inputsOf(n).flatMap((x) => { const was = wireOf(n, x.id); return was ? [[x.id, was]] : []; })), [i.id]: a } } : n))); }
  if (!pic) return null; if (port === 'mask') return a === IN ? null : w.map((n) => (n === to ? { ...n, mask: a } : n));
  if (to.kind !== 'masks' && from0?.kind === 'masks') return null; if (to.kind === 'masks' && a === IN) return null; if (!to.kind) return w.map((n) => (n === to ? { ...n, from: [a] } : n));
  const from = to.from.slice(); if (to.how !== 'channels' && from.includes(a) && from[slot] !== a && slot < 8) from.splice(from.indexOf(a), 1); if (slot < from.length) from[slot] = a; else if (from.length < (to.how === 'channels' ? 3 : 8)) from.push(a); return firm(w.map((n) => (n === to ? { ...n, from } : n)));
}
export const cut = (l: ColourNode[], b: string, port: Port, slot = 0): ColourNode[] => firm(l).map((n) => (b === 'alpha' ? { ...n, alpha: undefined, alphaOut: undefined, cutPort: undefined } : n.id !== b ? n : port.startsWith('ins:') ? { ...n, ins: Object.fromEntries(Object.entries(n.ins ?? {}).filter(([k]) => k !== port.slice(4) && (n.ins![port.slice(4)] || stem(k) !== stem(port.slice(4))))) } : port === 'mask' ? { ...n, mask: undefined } : { ...n, from: n.how === 'channels' ? n.from.map((x, i) => (i === slot ? IN : x)) : n.kind ? n.from.filter((_, i) => i !== slot) : [IN] }));
const swapIn = (l: Wired[], old: string, now: string, but: string[] = []) => l.map((n) => (but.includes(n.id) || n.kind === 'masks' ? n : { ...n, from: n.from.map((x) => (x === old ? now : x)), ins: n.ins && swapped(n.ins, (x) => (x === old ? now : x)) }));
const swapped = (ins: Record<string, string>, by: (x: string) => string | undefined) => Object.fromEntries(Object.entries(ins).flatMap(([k, x]) => { const y = by(x); return y ? [[k, y]] : []; }));
/** Wires a picture into a new node, whichever kind it is. */
const fed = (n: ColourNode, a: string, m?: ColourNode): ColourNode => { if (n.kind !== 'shade') return { ...n, from: [a] }; const id = entry(n, m, portOf(a)); return { ...n, from: [], ins: { ...n.ins, ...(id ? { [id]: a } : {}) } }; };
/** Puts a node behind another one, in all wires that left it. */
export function after(l: ColourNode[], id: string, n: ColourNode): ColourNode[] { let w = firm(l); const at = w.find((x) => x.id === id && x.kind !== 'masks'), a = at ?? w.find((x) => x.out); if (!a) return [n]; const was = a.out ? ref(a) : a.id; if (a.kind === 'shade' && !givesPicture(a, portOf(was))) return firm([...w, n]); w = swapIn(w, was, n.id); return firm([...w.map((x) => ({ ...x, out: a.out ? undefined : x.out, port: a.out ? undefined : x.port })), { ...fed(n, was, a), out: a.out }]); }
export function ahead(l: ColourNode[], id: string, n: ColourNode): ColourNode[] { const w = firm(l), a = w.find((x) => x.id === id); return !a || a.kind ? after(l, id, n) : firm([...w.map((x) => (x === a ? { ...x, from: [n.id] } : x)), { ...fed(n, a.from[0], w.find((x) => x.id === bare(a.from[0]))), out: undefined }]); }
/** Puts a node beside another one and joins the two again behind them. */
export function beside(l: ColourNode[], id: string, n: ColourNode, how: Join): ColourNode[] {
  const w = firm(l), a = w.find((x) => x.id === id); if (!a || a.kind === 'masks') return after(l, id, n); const node = { ...fed(n, a.from[0] ?? IN), out: undefined }, had = w.find((x) => x.kind === 'merge' && x.how === how && x.from.includes(id) && x.from.length < 8);
  if (had) return firm([...w.map((x) => (x === had ? { ...x, from: x.from.flatMap((y) => (y === id ? [y, n.id] : [y])) } : x)), node]);
  const m: Wired = { ...newNode(), kind: 'merge', how, from: [id, n.id], out: a.out }; return firm([...swapIn(w, id, m.id).map((x) => ({ ...x, out: a.out ? undefined : x.out })), node, m]);
}
/** Takes the picture apart into red, green and blue, a node for each, and puts them together again. */
export function apart(l: ColourNode[], id: string): ColourNode[] {
  const w = firm(l), a = w.find((x) => x.id === id && x.kind !== 'masks') ?? w.find((x) => x.out)!, three = ['Red', 'Green', 'Blue'].map((name, i): Wired => ({ ...newNode(), name, hue: ['#E03131', '#3FC557', '#3FC8FF'][i], from: [a.id] })), m: Wired = { ...newNode(), kind: 'merge', how: 'channels', name: 'Combiner', from: three.map((n) => n.id), out: a.out };
  return firm([...swapIn(w, a.id, m.id).map((x) => ({ ...x, out: a.out ? undefined : x.out })), ...three, m]);
}
/** Puts a copied group behind a node: its first picture comes from there, and what came from there comes from the group now. */
export function behind(l: ColourNode[], group: string, id: string): ColourNode[] {
  const w = firm(l), d = doors(w, group), i = d.ins.find((x) => x.port === 'from'), o = d.outs[0]?.a, a = id === IN ? undefined : w.find((x) => x.id === id), was = a ? (a.out ? ref(a) : a.id) : IN; if (!i || !o || (a && !givesPicture(a, portOf(was)) && a.kind === 'shade')) return w; const mine = new Set(inner(w, group).map((n) => n.id));
  return firm([...swapIn(w, was, o, [...mine]).map((x) => (x.id === i.node ? { ...x, from: x.from.length ? x.from.map((y, k) => (k === i.slot ? was : y)) : [was] } : mine.has(x.id) || !a?.out ? x : { ...x, out: undefined, port: undefined })).map((x) => (a?.out && x.id === bare(o) ? { ...x, out: true } : x))]);
}
/** Puts a node into a wire. */
export function into(l: ColourNode[], a: string, b: string, port: Port, slot: number, n: ColourNode): ColourNode[] | null {
  if (b === 'out') return after(l, bare(a), n); const w = firm(l), up = w.find((x) => x.id === bare(a)); if (port.startsWith('ins:')) { const free = firm([...w, { ...fed(n, a, up), out: undefined }]); return connect(free, n.id, b, port); } return port === 'mask' ? null : firm([...w.map((x) => (x.id === b ? { ...x, from: x.from.map((y, i) => (i === slot ? n.id : y)) } : x)), { ...fed(n, a, up), out: undefined }]);
}
/** Takes a node out of its place and puts it into another wire. What was on either side of it is joined. */
export function relay(l: ColourNode[], id: string, a: string, b: string, slot: number): ColourNode[] | null {
  const w = firm(l), n = w.find((x) => x.id === id), to = w.find((x) => x.id === b); if (!n || n.kind || a === id || b === id || (b !== 'out' && (!to || to.kind === 'masks' || to.kind === 'shade'))) return null; const past = n.from[0];
  const free = w.map((x) => ({ ...x, from: x.kind === 'masks' ? x.from : x.from.map((y) => (y === id ? past : y)), ins: x.ins && swapped(x.ins, (y) => (y === id ? past : y)), out: b === 'out' ? undefined : x.out && x !== n ? true : (n.out && x.id === past) || undefined }));
  return firm(free.map((x) => (x.id === id ? { ...x, from: [a], out: b === 'out' || undefined } : x.id === b ? { ...x, from: x.from.map((y, i) => (i === slot ? id : y)) } : x)));
}
/** Works on what another node's mask left out. */
export const outside = (l: ColourNode[], id: string, n: ColourNode) => after(l, id, { ...n, mask: id, maskOut: true });
/** Takes a node out and joins what was on either side of it. A merge with one branch left goes too. */
export function remove(l: ColourNode[], id: string): ColourNode[] {
  const w = firm(l), n = w.find((x) => x.id === id); if (!n) return l; if (isGroup(n)) { const rest = [...inner(w, id)].reverse().reduce((a, x) => remove(a, x.id), w as ColourNode[]).filter((x) => x.id !== id); return rest.length ? firm(rest) : [newNode()]; } const pass = n.kind === 'shade' ? through(n) : n.from[0], to = pass ?? IN, gone = (y: string) => bare(y) === id;
  // A branch with more nodes in it stays joined; one that was only this node goes.
  const ends = (x: Wired) => x.kind === 'merge' && x.how !== 'channels' && x.from.length > 1 && (n.kind === 'source' || x.from.includes(to) || sourceOf(w, x) === to), solo = w.find((x) => x.from.some(gone) && x.from.length === 2 && ends(x));
  const left = w.filter((x) => x !== n).map((x) => ({ ...x, from: ends(x) || x.kind === 'masks' ? x.from.filter((y) => !gone(y)) : x.from.map((y) => (gone(y) ? to : y)), ins: x.ins && swapped(x.ins, (y) => (!gone(y) ? y : n.kind === 'shade' ? through(n, portOf(y)) : pass)), mask: x.mask && gone(x.mask) ? undefined : x.mask, maskOut: x.mask && gone(x.mask) ? undefined : x.maskOut, out: x.out || (n.out && x.id === bare(to)) || undefined, port: x.out ? x.port : n.out && x.id === bare(to) ? portOf(to) || undefined : undefined }));
  if (!left.some((x) => x.kind !== 'masks' && (x.kind !== 'shade' || x.out))) return left.some((x) => x.kind === 'shade') ? firm([...left, { ...newNode(), from: [IN], out: true }]) : [newNode()]; return solo ? remove(left, solo.id) : firm(left);
}
/** Swaps a node with the one before or after it. */
export function shift(l: ColourNode[], id: string, by: 1 | -1): ColourNode[] | null {
  const w = firm(l), n = w.find((x) => x.id === id), to = by < 0 ? n?.from[0] : w.find((x) => x.from.includes(id) && x.kind !== 'masks')?.id, mate = w.find((x) => x.id === to); if (!n || n.kind || !mate || mate.kind) return null;
  const [a, b] = by < 0 ? [mate, n] : [n, mate]; return firm(w.map((x) => (x === a ? { ...x, from: [b.id], out: b.out, pos: b.pos } : x === b ? { ...x, from: a.from, out: a.out, pos: a.pos } : { ...x, from: x.from.map((y) => (y === b.id ? a.id : y === a.id ? b.id : y)) })));
}
/** The same nodes and wires under new names, so that a saved look can be used twice. */
export const renew = (l: ColourNode[], ids = new Map<string, string>()): ColourNode[] => { for (const n of l) ids.set(n.id, uid()); const of = (id: string) => { const p = portOf(id), x = ids.get(bare(id)) ?? bare(id); return p ? `${x}:${p}` : x; }; return firm(l).map((n) => ({ ...n, id: of(n.id), from: n.from.map(of), mask: n.mask && of(n.mask), ins: n.ins && swapped(n.ins, of), ...(n.within ? { within: of(n.within) } : {}), ...(n.face ? { face: facing(n.face, of) } : {}) })); };
/** Puts one node in the place of another, wires and all. */
export const replace = (l: ColourNode[], id: string, n: ColourNode): ColourNode[] => firm(l).map((x) => (x.id === id ? { ...(n.kind === 'shade' ? { ...n, from: [], ins: x.kind === 'shade' ? { ...x.ins, ...n.ins } : fed(n, x.from[0] ?? IN).ins } : { ...n, from: x.from.length ? x.from : [(x.kind === 'shade' && through(x)) || IN] }), mask: x.mask, maskOut: x.maskOut, pos: x.pos, out: x.out, alpha: x.alpha, alphaOut: x.alphaOut } : { ...x, from: x.from.map((y) => (bare(y) === id ? n.id : y)), ins: x.ins && swapped(x.ins, (y) => (bare(y) !== id ? y : n.kind === 'shade' && portOf(y) ? `${n.id}:${portOf(y)}` : n.id)), mask: x.mask && bare(x.mask) === id ? n.id : x.mask }));

/** How big each node is drawn. The one without a name is for nodes that were never drawn yet. */
export const SIZE = new Map<string, [number, number]>();
const GAP = 42, big = (id: string): [number, number] => SIZE.get(id) ?? SIZE.get('') ?? [108, 88];
/** What is seen while a group is open, or while none is: each closed group is one node, which has the wires of all that is in it. */
export const facade = (l: Wired[], open = ''): Wired[] => {
  const to = (a: string) => (bare(a) === IN ? (open ? undefined : IN) : standIn(l, bare(a), open)), ends = (n: Wired) => [...n.from, ...(n.mask ? [n.mask] : []), ...Object.values(n.ins ?? {})], see = l.filter((n) => (n.within ?? '') === open);
  const flat = see.map((n): Wired => { const own = isGroup(n) ? inner(l, n.id) as Wired[] : [n], from = [...new Set(own.flatMap(ends).flatMap((a) => { const x = to(a); return x && x !== n.id ? [x] : []; }))]; return { ...n, kind: n.kind === 'group' ? 'merge' : n.kind, within: undefined, from: isGroup(n) ? from : n.from.flatMap((a) => to(a) ?? []), mask: n.mask && to(n.mask), ins: n.ins && swapped(n.ins, to), out: own.some((x) => x.out) || undefined, alpha: own.some((x) => x.alpha) || undefined }; });
  const done: Wired[] = [], on = new Set<string>(), visit = (n: Wired) => { if (done.includes(n) || on.has(n.id)) return; on.add(n.id); for (const a of ends(n)) { const m = flat.find((x) => x.id === bare(a)); if (m) visit(m); } done.push(n); }; flat.forEach(visit); return done;
};
/** The places while a group is open. */
export const placesIn = (l: Wired[], open: string) => places(facade(l, open));
/** Where the nodes are drawn: where they were put, or else in columns by how far along they are. */
export function places(l: Wired[]): Map<string, [number, number]> {
  if (l.some(isGroup)) { const out = placesIn(l, ''); for (const g of l) if (isGroup(g)) placesIn(l, g.id).forEach((p, id) => { if (!out.has(id)) out.set(id, p); }); return out; }
  const col = new Map<string, number>([[IN, -1]]), at = new Map<string, [number, number]>([[IN, [-1, 0]]]); for (const n of l) col.set(n.id, Math.max(-1, ...needs(n).map((id) => col.get(id) ?? -1)) + 1);
  const cols: Wired[][] = []; for (const n of l) (cols[col.get(n.id)!] ??= []).push(n); let left = 0;
  cols.forEach((c, x) => { const want = c.map((n) => { const p = [...n.from.map(bare), ...(n.mask ? [bare(n.mask)] : []), ...Object.values(n.ins ?? {}).map(bare)].map((id) => at.get(id)?.[1] ?? 0); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0; }), sorted = c.map((n, i) => ({ n, y: want[i], i })).sort((a, b) => a.y - b.y || a.i - b.i); const mid = want.reduce((a, b) => a + b, 0) / c.length, ys: number[] = []; sorted.forEach((q, i) => ys.push(i ? Math.max(q.y, ys[i - 1] + big(sorted[i - 1].n.id)[1] + 16) : q.y)); const off = mid - ys.reduce((a, b) => a + b, 0) / ys.length; sorted.forEach((q, i) => at.set(q.n.id, [left, ys[i] + off])); left += Math.max(...c.map((n) => big(n.id)[0])) + GAP; });
  const out = new Map<string, [number, number]>(), took: [number, number, number, number][] = []; for (const n of l) if (n.pos) { out.set(n.id, n.pos); took.push([...n.pos, ...big(n.id)]); }
  for (const n of l) if (!n.pos) { const [x, y] = at.get(n.id)!, up = l.filter((q) => q.pos && needs(n).includes(q.id)), [w, h] = big(n.id), p: [number, number] = up.length ? [Math.max(...up.map((q) => q.pos![0] + big(q.id)[0])) + GAP, up.reduce((a, q) => a + q.pos![1], 0) / up.length] : [x, y]; for (let i = 0; i < 40; i++) { const hit = took.find((q) => q[0] < p[0] + w + 8 && p[0] < q[0] + q[2] + 8 && q[1] < p[1] + h + 8 && p[1] < q[1] + q[3] + 8); if (!hit) break; p[1] = hit[1] + hit[3] + 16; } out.set(n.id, p); took.push([...p, w, h]); }
  const xs = [...out.values()].map((p) => p[0]), ends = [...out].map(([id, p]) => p[0] + big(id)[0]), first = l.filter((n) => n.from.includes(IN) || Object.values(n.ins ?? {}).includes(IN)).map((n) => out.get(n.id)![1]), end = l.find((n) => n.out); out.set(IN, [Math.min(0, ...xs) - 70, first.length ? first.reduce((a, b) => a + b, 0) / first.length : 0]); out.set('out', [Math.max(0, ...ends) + GAP, end ? out.get(end.id)![1] : 0]); const o = out.get('out')!, low = l.find((n) => n.alpha); out.set('alpha', [o[0], Math.max(o[1] + 40, low ? out.get(low.id)![1] + 24 : 0)]); return out;
}
/** Keeps every node where it is now. */
export const pin = (l: ColourNode[]): Wired[] => { const w = firm(l), at = places(w); return w.map((n) => ({ ...n, pos: at.get(n.id)!.map(Math.round) as [number, number] })); };
/** Once nodes were placed by hand, new ones go beside what they are wired to, and everything behind them moves along. */
export function room(l: ColourNode[]): ColourNode[] {
  if (!l.some((n) => n.pos)) return l; let w = firm(l); if (w.some(isGroup)) { const at = new Map(['', ...w.filter(isGroup).map((n) => n.id)].flatMap((g) => room(facade(w, g)).map((n) => [n.id, n.pos] as const))); return w.map((n) => ({ ...n, pos: at.get(n.id) })); } const fresh = w.filter((n) => !n.pos).map((n) => n.id);
  for (const id of fresh) { const n = w.find((x) => x.id === id)!, up = w.filter((x) => x.pos && needs(n).includes(x.id)), next = w.filter((x) => x.pos && x.id !== id && reaches(w, x.id, id)); if (up.length && next.length) { const x = Math.max(...up.map((q) => q.pos![0] + big(q.id)[0])) + GAP, push = x + big(id)[0] + GAP - Math.min(...next.map((q) => q.pos![0])); if (push > 0) w = w.map((q) => (next.some((z) => z.id === q.id) ? { ...q, pos: [q.pos![0] + push, q.pos![1]] } : q)); } const at = places(w).get(id)!; w = w.map((q) => (q.id === id ? { ...q, pos: at } : q)); }
  return w;
}
