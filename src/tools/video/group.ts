import { uid } from '../media/small';
import { named, newNode, nodeDial, type ColourNode, type Pt } from './nodes';
import type { Port } from './graph';
import { bare, outletOf, portOf } from './shade';
import { inputsOf, type SockKind } from './shaders';

/** Groups. A graph stays one plain list: a group is one more node in it, and every node inside says in `within` which group it is in. Wires go straight from node to node, across the edge of a group too, so nothing that works on a graph has to know about groups. Before a picture is made, `settled` works out the dials on the outside and takes the group nodes out. */
export interface Knob { /** One of `KNOBS`. */ id: string; to: Reach[] }
/** What a dial on the outside does to one setting inside. `at` says for some positions of the dial by how much the setting is multiplied, or with `plus` what is added to it. Where the dial rests that has to be 1, or 0: then what was set inside stays as it is, and the dial works on top of it. */
export interface Reach { node: string; dial: string; at: Pt[]; plus?: boolean }
/** What stands on the outside of a group. Wires that cross its edge are there by themselves. */
export interface Face { knobs?: Knob[]; /** Settings of nodes inside, as `n:node:dial`. */ rows?: string[]; /** Inputs of nodes inside, as `node|port|slot`, with or without a wire. */ ins?: string[]; /** Outputs of nodes inside, as `node` or `node:output`. */ outs?: string[]; /** A list of ready-made looks for a node inside. */ pick?: { list: string; node: string; /** What that node was set to at first, to go back to. */ own?: Record<string, number> } }

export const isGroup = (n?: ColourNode) => n?.kind === 'group';
/** The groups that something is in, from the inside out. */
export const above = (l: ColourNode[], id: string): string[] => { const by = new Map(l.map((n) => [n.id, n])), out: string[] = []; for (let g = by.get(id)?.within; g && by.has(g) && !out.includes(g); g = by.get(g)!.within) out.push(g); return out; };
/** Everything in a group, also what is in groups inside it. */
export const inner = (l: ColourNode[], group: string): ColourNode[] => l.filter((n) => above(l, n.id).includes(group));
/** The node that stands for another one while a group is open, or while none is: itself, or the closed group it is in. Nothing when it is outside. */
export const standIn = (l: ColourNode[], id: string, open = ''): string | undefined => { const way = above(l, id); if (!open) return way.at(-1) ?? id; const i = way.indexOf(open); return i < 0 ? undefined : i ? way[i - 1] : id; };

/** The one way to write an output: without its name when it is the node's first. */
export const plainRef = (l: ColourNode[], a: string) => { const n = l.find((x) => x.id === bare(a)), p = portOf(a); return n?.kind === 'shade' && p && p !== outletOf(n)?.id ? `${n.id}:${p}` : bare(a); };
/** The socket of a node, as one word. */
export const portName = (node: string, port: Port, slot = 0) => `${node}|${port}|${slot}`;
export interface Door { /** The node inside. */ node: string; port: Port; slot: number; /** The output that comes in here or goes out here, as a wire says it. */ a?: string; out: boolean }
/** The sockets of a group: wires that cross its edge, and those that were put on the outside. */
export const doors = (l: ColourNode[], group: string): { ins: Door[]; outs: Door[] } => {
  const g = l.find((n) => n.id === group), mine = new Set(inner(l, group).map((n) => n.id)), ins: Door[] = [], outs: Door[] = [], had = new Set<string>(), leaves = (a0: string, port: Port = 'from') => { const a = plainRef(l, a0); if (!had.has(a)) { had.add(a); outs.push({ node: bare(a), port, slot: 0, a, out: true }); } };
  for (const k of g?.face?.outs ?? []) if (mine.has(bare(k))) leaves(k);
  for (const n of l) { const ends: [string, Port, number][] = [...(n.from ?? []).map((a, i): [string, Port, number] => [a, 'from', i]), ...(n.mask ? [[n.mask, 'mask', 0] as [string, Port, number]] : []), ...Object.entries(n.ins ?? {}).map(([k, a]): [string, Port, number] => [a, `ins:${k}`, 0])]; for (const [a, port, slot] of ends) { const from = mine.has(bare(a)); if (mine.has(n.id) && !from) ins.push({ node: n.id, port, slot, a, out: false }); if (!mine.has(n.id) && from) leaves(a, port === 'mask' || n.kind === 'masks' ? 'mask' : 'from'); } if (mine.has(n.id) && n.out) leaves(n.port ? `${n.id}:${n.port}` : n.id); if (mine.has(n.id) && n.alpha) leaves(n.cutPort ? `${n.id}:${n.cutPort}` : n.id, 'mask'); }
  for (const k of g?.face?.ins ?? []) { const [node, port, slot] = k.split('|'); if (mine.has(node) && !ins.some((d) => portName(d.node, d.port, d.slot) === k)) ins.push({ node, port: port as Port, slot: +slot, out: false }); }
  return { ins, outs };
};
/** What goes through a socket of a group, and what it is called. */
export const doorSays = (l: ColourNode[], d: Door, called: (n: ColourNode) => string): { t: SockKind; name: string; mask?: boolean } => { const n = l.find((x) => x.id === d.node)!, s = n.kind === 'shade' ? (d.out ? outletOf(n, portOf(d.a!)) : inputsOf(n).find((i) => `ins:${i.id}` === d.port)) : undefined; if (d.port === 'mask' || n.kind === 'masks') return { t: 'p', name: 'Mask', mask: true }; return s ? { t: s.t, name: s.name === 'Picture' || (d.out && s.name === called(n)) ? 'Picture' : s.name } : { t: 'p', name: 'Picture' }; };
/** The node that a group hands on: what comes behind a group comes behind this one. */
export const tailOf = (l: ColourNode[], id: string): string => { const n = l.find((x) => x.id === id), a = isGroup(n) && doors(l, id).outs[0]?.a; return a ? bare(a) : id; };

/** How much a dial does at a position, along straight lines between the places that are given. */
const along = (at: Pt[], x: number) => { if (x <= at[0][0]) return at[0][1]; for (let i = 1; i < at.length; i++) if (x <= at[i][0]) { const [a, b] = [at[i - 1], at[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return at.at(-1)![1]; };
const reach = (g: ColourNode) => (g.face?.knobs ?? []).flatMap((k) => { const d = nodeDial(named(g.id, k.id)), x = g.v[k.id] ?? d.reset; return x === d.reset ? [] : k.to.map((r) => ({ ...r, by: along(r.at, x) })); });
/** The list as it is worked with: what the dials of groups do is done, and the groups are gone. */
export const settled = (l: ColourNode[]): ColourNode[] => {
  if (!l.some(isGroup)) return l; const off = new Set(l.filter((n) => isGroup(n) && n.off).map((n) => n.id)), by = new Map(l.map((n) => [n.id, n])), deep = l.filter(isGroup).sort((a, b) => above(l, a.id).length - above(l, b.id).length);
  for (const g of deep) for (const r of reach(by.get(g.id)!)) { const n = by.get(r.node); if (!n) continue; const d = nodeDial(named(n.id, r.dial)), v = n.v[r.dial] ?? d.reset, x = r.plus ? v + r.by : v * r.by; by.set(n.id, { ...n, v: { ...n.v, [r.dial]: Math.min(d.max, Math.max(d.min, d.names || d.step === 1 ? Math.round(x) : x)) } }); }
  return l.filter((n) => !isGroup(n)).map((n) => { const m = by.get(n.id)!, hid = off.size && above(l, n.id).some((g) => off.has(g)); if (!m.within && !hid) return m; const { within: _, ...rest } = m; void _; return hid ? { ...rest, off: true } : rest; });
};
/** What to write into a setting inside, so that it comes out as a value once the dials of its groups did their part. */
export const undone = (l: ColourNode[], node: string, dial: string, value: number): number => { for (const id of above(l, node)) for (const r of reach(l.find((n) => n.id === id)!)) if (r.node === node && r.dial === dial) value = r.plus ? value - r.by : r.by ? value / r.by : value; return value; };

/** Whether these nodes can go into a group together: they have to be in the same place. */
export const groupable = (l: ColourNode[], ids: string[]) => ids.length > 0 && new Set(l.filter((n) => ids.includes(n.id)).map((n) => n.within ?? '')).size === 1;
export const bundled = (l: ColourNode[], ids: string[], more: Partial<ColourNode> = {}): { list: ColourNode[]; id: string } | null => {
  if (!groupable(l, ids)) return null; const set = new Set(ids), mine = l.filter((n) => set.has(n.id)), at = mine.flatMap((n) => (n.pos ? [n.pos] : [])), taken = new Set(l.filter(isGroup).map((n) => n.name)); let i = 1; while (taken.has(i > 1 ? `Group ${i}` : 'Group')) i++;
  const g: ColourNode = { ...newNode(), kind: 'group', name: i > 1 ? `Group ${i}` : 'Group', from: [], within: mine[0].within, v: {}, ...(at.length ? { pos: [Math.min(...at.map((p) => p[0])), Math.min(...at.map((p) => p[1]))] } : {}), ...more }; const list = [...l.map((n) => (set.has(n.id) ? { ...n, within: g.id } : n)), g], { ins, outs } = doors(list, g.id), face: Face = { ins: ins.map((d) => portName(d.node, d.port, d.slot)), outs: outs.map((d) => d.a!), ...more.face }; return { list: list.map((n) => (n === g ? { ...n, face } : n)), id: g.id };
};
/** Takes a group apart. What its dials did is written into the settings inside, so the picture stays the same. */
export const unbundled = (l: ColourNode[], group: string): ColourNode[] => { const g = l.find((n) => n.id === group); if (!isGroup(g)) return l; const all = reach(g!); return l.filter((n) => n.id !== group).map((n) => { const v = { ...n.v }; for (const r of all) if (r.node === n.id) { const d = nodeDial(named(n.id, r.dial)), x = v[r.dial] ?? d.reset; v[r.dial] = Math.min(d.max, Math.max(d.min, r.plus ? x + r.by : x * r.by)); } return n.within === group ? { ...n, v, within: g!.within } : n; }); };
/** The outside of a group whose nodes got other names. */
export const facing = (f: Face | undefined, of: (id: string) => string): Face | undefined => f && { knobs: f.knobs?.map((k) => ({ ...k, to: k.to.map((r) => ({ ...r, node: of(r.node) })) })), rows: f.rows?.map((k) => { const [, n, ...d] = k.split(':'); return `n:${of(n)}:${d.join(':')}`; }), ins: f.ins?.map((k) => { const [n, ...i] = k.split('|'); return [of(n), ...i].join('|'); }), outs: f.outs?.map((k) => (portOf(k) ? `${of(bare(k))}:${portOf(k)}` : of(bare(k)))), pick: f.pick && { ...f.pick, node: of(f.pick.node) } };
/** A group once more, with everything in it. What came from outside still comes from there. */
export const again = (l: ColourNode[], group: string): { list: ColourNode[]; id: string; ids: Map<string, string> } => {
  const mine = [...l.filter((n) => n.id === group), ...inner(l, group)], ids = new Map(mine.map((n) => [n.id, uid()])), of = (id: string) => { const p = portOf(id), x = ids.get(bare(id)); return x ? (p ? `${x}:${p}` : x) : id; };
  return { list: mine.map((n) => ({ ...n, id: of(n.id), within: n.id === group ? n.within : n.within && of(n.within), from: n.from?.map(of), mask: n.mask && of(n.mask), ins: n.ins && Object.fromEntries(Object.entries(n.ins).map(([k, x]) => [k, of(x)])), out: undefined, alpha: undefined, face: facing(n.face, of) })), id: ids.get(group)!, ids };
};
/** Puts something of a node inside on the outside of its group, or takes it off again. */
export const shown = (l: ColourNode[], group: string, what: 'rows' | 'ins' | 'outs', id: string): ColourNode[] => l.map((n) => { if (n.id !== group) return n; const now = n.face?.[what] ?? []; return { ...n, face: { ...n.face, [what]: now.includes(id) ? now.filter((x) => x !== id) : [...now, id] } }; });
/** The node of each group that was worked on last. Only how it is looked at, so it is not saved. */
export const worked = new Map<string, string>();
/** Where to look when a group is opened: at the node that was worked on last, or the one that makes its picture. */
export const heart = (l: ColourNode[], id: string): string | undefined => { const m = inner(l, id), last = worked.get(id); return (m.find((n) => n.id === last) ?? m.find((n) => n.seen && n.within === id) ?? m.find((n) => n.id === bare(doors(l, id).outs[0]?.a ?? '')))?.id; };
