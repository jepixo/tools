import { PARTS } from './parts';

/** A sound as it is kept: parts and the cables between them. */
export interface Brick { id: string; k: string; p: Record<string, number>; /** What it plays besides its knobs: a table's or a recording's name, a drawn row. */ use?: string; row?: number[]; name?: string; x?: number; y?: number }
/** From an output of one part into another. `to` is an input by its number, or a knob by its name. */
export interface Cable { id: string; a: string; o?: number; b: string; to: number | string; amt: number }
export interface Graph { bricks: Brick[]; cables: Cable[] }
export interface Arp { how: number; rate: number; octaves: number; gate: number; swing: number; steps?: number[] }
export interface Play { poly: number; /** 1 starts every note anew, 2 slides from one into the next. */ mono: 0 | 1 | 2; glide: number; bend: number; tune?: number; chord?: number[]; strum?: number; arp?: Arp | null; /** A key that is struck again cuts its own last note. */ same?: boolean }
export const PLAY: Play = { poly: 16, mono: 0, glide: 0, bend: 2 };
/** One or more graphs, each for a stretch of keys, that share what comes after them. */
export interface Sound { graph: Graph; play: Play; /** For drums: the parts that belong to one key only. Their ids begin with the name of the split. */ splits?: { id: string; lo: number; hi: number; root?: number; choke?: number }[]; fx?: boolean }

/** What the worklet gets: everything by number and in the order it has to run. */
export interface Built { nodes: { k: string; p: number[]; wires: { a: number; o: number; p: number; i: number }[]; data: unknown[] }[]; specs: Record<string, number[]>; amounts: number[]; pre: number[]; post: number[]; parts: { lo: number; hi: number; root?: number; choke?: number; order: number[] }[]; moves: Record<number, boolean>; out: number; ctl: Play; fx?: boolean }
export type Data = (b: Brick) => unknown[];

const spec = (k: string) => PARTS[k].params.flatMap((q) => [q.min, q.max, q.log ? 1 : 0, q.options || (q.digits === 0 && !q.log && !q.unit) ? 1 : 0]);
/** Follows cables backwards, so that everything comes after what it needs. A cable that closes a circle is heard one moment late. */
function sorted(ids: string[], needs: Map<string, string[]>): string[] { const out: string[] = [], state = new Map<string, number>(), all = new Set(ids); const go = (id: string) => { if (state.get(id)) return; state.set(id, 1); for (const n of needs.get(id) ?? []) if (all.has(n)) go(n); state.set(id, 2); out.push(id); }; ids.forEach(go); return out; }

/** Works out what is there for each note, what is there once before all notes, and what comes after them. */
export function build(s: Sound, data: Data = () => []): Built {
  const all = new Map(s.graph.bricks.filter((b) => PARTS[b.k]).map((b) => [b.id, b])), cables = s.graph.cables.filter((c) => all.has(c.a) && all.has(c.b) && (typeof c.to === 'number' ? c.to < PARTS[all.get(c.b)!.k].ins.length : PARTS[all.get(c.b)!.k].params.some((q) => q.id === c.to)));
  const end = [...all.values()].find((b) => b.k === 'out'), needs = new Map<string, string[]>(), gives = new Map<string, string[]>(); for (const c of cables) { needs.set(c.b, [...(needs.get(c.b) ?? []), c.a]); gives.set(c.a, [...(gives.get(c.a) ?? []), c.b]); }
  const used = new Set<string>(), up = (id: string) => { if (used.has(id)) return; used.add(id); (needs.get(id) ?? []).forEach(up); }; if (end) up(end.id);
  const post = new Set<string>(), down = (id: string) => { if (post.has(id) || !used.has(id)) return; post.add(id); (gives.get(id) ?? []).forEach((x) => down(x)); }; if (s.fx) used.forEach((id) => post.add(id)); else for (const id of used) if (PARTS[all.get(id)!.k].once) down(id);
  // A movement that does not know any note can run once for all of them.
  const pre = new Set<string>(); if (!s.fx) { const free = (id: string): boolean => { const b = all.get(id)!; return !post.has(id) && (b.k === 'macro' || (b.k === 'steps' && b.p.way !== 1) || (b.k === 'lfo' && !b.p.mode && !b.p.fade && b.p.shape !== 5 && b.p.shape !== 6)) && !cables.some((c) => c.b === id && !pre.has(c.a)); }; for (let n = -1; n !== pre.size;) { n = pre.size; for (const id of used) if (!pre.has(id) && free(id)) pre.add(id); } }
  // What comes after the notes may only be moved by something that is there once.
  const list = [...used], order = [...sorted(list.filter((i) => pre.has(i)), needs), ...sorted(list.filter((i) => !pre.has(i) && !post.has(i)), needs), ...sorted(list.filter((i) => post.has(i)), needs)], at = new Map(order.map((id, i) => [id, i])), amounts: number[] = [];
  const nodes = order.map((id) => { const b = all.get(id)!, k = PARTS[b.k]; return { k: b.k, p: k.params.map((q) => b.p[q.id] ?? q.def), data: data(b), wires: cables.filter((c) => c.b === id && at.has(c.a)).map((c) => { amounts.push(c.amt); return { a: at.get(c.a)!, o: c.o ?? 0, p: typeof c.to === 'number' ? -1 - c.to : k.params.findIndex((q) => q.id === c.to), i: amounts.length - 1 }; }) }; });
  const voice = order.filter((i) => !pre.has(i) && !post.has(i)), of = (id: string) => at.get(id)!, splits = s.splits?.length ? s.splits : null;
  return { nodes, specs: Object.fromEntries([...new Set(order.map((i) => all.get(i)!.k))].map((k) => [k, spec(k)])), amounts, pre: order.filter((i) => pre.has(i)).map(of), post: order.filter((i) => post.has(i)).map(of), out: end ? of(end.id) : -1, moves: Object.fromEntries(order.flatMap((i) => (PARTS[all.get(i)!.k].move ? [[of(i), true]] : []))), ctl: s.play, fx: s.fx,
    parts: splits ? splits.map(({ id, ...x }) => ({ ...x, order: voice.filter((i) => i.startsWith(`${id}.`)).map(of) })) : voice.length ? [{ lo: 0, hi: 127, order: voice.map(of) }] : [] };
}
/** Whether only knobs and amounts differ, so that a sound that is playing can go on. How it is played is sent on its own. */
export const shapeOf = (b: Built) => JSON.stringify([b.nodes.map((n) => [n.k, n.wires.map((w) => [w.a, w.o, w.p])]), b.pre, b.post, b.parts, b.out, b.fx]);
/** What has to be turned to get from one to the other: threes of part, knob and value. A part of -1 is a cable. */
export function turns(was: Built, now: Built): number[] { const l: number[] = []; now.nodes.forEach((n, i) => { const o = was.nodes[i]; n.p.forEach((v, k) => { if (o.p[k] !== v) l.push(i, k, v); }); }); now.amounts.forEach((v, i) => { if (was.amounts[i] !== v) l.push(-1, i, v); }); return l; }
