import type { ColourNode } from '../nodes';

/** What depends on what in a graph, found from its wires. */
const bare = (x: string) => x.split(':')[0];
const inputs = (n: ColourNode) => [...Object.values(n.ins ?? {}), ...(n.from ?? []), ...(n.mask ? [n.mask] : [])].map(bare);
/** All nodes that work something out from the picture before, so that they have to run through the film. */
export const SIMS = ['firesim', 'watersim', 'clothsim'];
export const isSim = (n: ColourNode) => !!n.op && SIMS.includes(n.op);
/** Whether a film has anything in it that is kept while it plays. */
export const keeps = (p: { clips: { nodes?: ColourNode[] }[]; texts: { nodes?: ColourNode[] }[] }) => [...p.clips, ...p.texts].some((x) => x.nodes?.some((n) => isSim(n) || n.op === 'scene3d'));
/** Everything that reaches a node, itself not counted unless it reaches itself. */
export function above(l: ColourNode[], id: string): Set<string> { const by = new Map(l.map((n) => [n.id, n])), out = new Set<string>(), go = by.has(id) ? inputs(by.get(id)!) : []; while (go.length) { const x = go.pop()!, n = by.get(x); if (!n || out.has(x)) continue; out.add(x); go.push(...inputs(n)); } return out; }
export interface Group { /** Its simulations, in the order of the graph. One, or several that push each other. */ sims: string[]; /** Groups that have to be there first. */ after: string[]; id: string }
/** The simulations of a graph, in an order in which each comes after what it depends on. Those that reach each other in a circle are one group: they run on one clock, and a change on one of them is a change of all. */
export function groupsOf(l: ColourNode[], sim: (n: ColourNode) => boolean = isSim): Group[] {
  const all = l.filter((n) => sim(n) && !n.off).map((n) => n.id), up = new Map(all.map((id) => [id, above(l, id)])), had = new Set<string>(), groups: Group[] = [], of = new Map<string, string>();
  for (const id of all) { if (had.has(id)) continue; const sims = all.filter((x) => x === id || (up.get(id)!.has(x) && up.get(x)!.has(id))); sims.forEach((x) => { had.add(x); of.set(x, sims.join('+')); }); groups.push({ sims, after: [], id: sims.join('+') }); }
  for (const g of groups) g.after = [...new Set(g.sims.flatMap((x) => all.filter((y) => up.get(x)!.has(y)).map((y) => of.get(y)!)))].filter((x) => x !== g.id);
  const out: Group[] = []; let left = groups; while (left.length) { const now = left.filter((g) => g.after.every((x) => out.some((o) => o.id === x))); out.push(...now); left = left.filter((g) => !now.includes(g)); } return out;
}
