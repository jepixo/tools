import { walk, type Edge, type Node, type Page, type Seam, type Sub } from '../model';
import { along, edgeAt, longOf, nearest, onPage, roomIn, type XY } from '../points';

/* A sewing pattern on a canvas: its pieces are paths with a closed outline, and its seams hold on to points by their names. */

/** An edge as it lies on the page, in the order it is sewn. */
export interface Way { n: Node; sub: number; from: number; to: number; back: boolean; line: XY[]; long: number }
export interface Sewn { seam: Seam; a: Way; b: Way }

const laid = new WeakMap<Node, Sub[]>();
export const linesOf = (n: Node): Sub[] => { let l = laid.get(n); if (!l) laid.set(n, (l = onPage(n))); return l; };
const flat = new WeakMap<Node[], Map<string, Node>>();
const byId = (p: Page) => { let m = flat.get(p.nodes); if (!m) { m = new Map(); const all = m; walk(p.nodes, (n) => { if (n.type !== 'group') all.set(n.id, n); }); flat.set(p.nodes, m); } return m; };
const shut = (n: Node) => ['rect', 'ellipse', 'polygon', 'star', 'path'].includes(n.type);
/** What on a page is a piece of cloth: whatever has a closed outline. */
export const piecesOf = (p: Page): Node[] => [...byId(p).values()].filter((n) => !n.hidden && shut(n) && linesOf(n).some((s) => s.closed && s.pts.length > 1));
const wayOf = (n: Node, sub: number, from: number, to: number, back: boolean): Way => { const line = along(linesOf(n)[sub], from, to, back); return { n, sub, from, to, back, line, long: longOf(line) }; };
/** Finds an edge by the names of its points. Nothing, if one of them is gone. */
export function find(p: Page, e: Edge): Way | undefined { const n = byId(p).get(e.n); if (!n || n.type !== 'path') return undefined; const l = linesOf(n), sub = l.findIndex((s) => s.pts.some((q) => q.id === e.from) && s.pts.some((q) => q.id === e.to)); return sub < 0 || !l[sub].closed ? undefined : wayOf(n, sub, l[sub].pts.findIndex((q) => q.id === e.from), l[sub].pts.findIndex((q) => q.id === e.to), !!e.back); }
const known = new WeakMap<Page, Sewn[]>();
/** The seams of a page that have both their edges. */
export function sewnOn(p: Page): Sewn[] { let l = known.get(p); if (!l) known.set(p, (l = (p.seams ?? []).flatMap((seam) => { const a = find(p, seam.a), b = find(p, seam.b); return a && b ? [{ seam, a, b }] : []; }))); return l; }
/** Seams that hold on to a point or a piece that was deleted. */
export const loose = (p: Page): Seam[] => { const l = new Set(sewnOn(p).map((q) => q.seam)); return (p.seams ?? []).filter((q) => !l.has(q)); };

/** The edge under a pointer, and how far away it is. */
export function edgeNear(p: Page, x: number, y: number, reach: number): Way | undefined {
  let best: { n: Node; sub: number; i: number; far: number } | undefined; for (const n of piecesOf(p)) linesOf(n).forEach((s, sub) => { if (!s.closed) return; const q = nearest(s, x, y); if (q && q.far < (best?.far ?? reach)) best = { n, sub, i: q.i, far: q.far }; });
  if (!best) return undefined; const [a, b] = edgeAt(linesOf(best.n)[best.sub], best.i); return wayOf(best.n, best.sub, a, b, false);
}
const stretches = (w: Way) => { const n = linesOf(w.n)[w.sub].pts.length, l = new Set<number>(), [a, b] = w.back ? [w.to, w.from] : [w.from, w.to]; let i = a; do { l.add(i); i = (i + 1) % n; } while (i !== b); return l; };
/** Whether two edges have a part in common. */
export const shares = (a: Way, b: Way) => { if (a.n.id !== b.n.id || a.sub !== b.sub) return false; const l = stretches(a); return [...stretches(b)].some((i) => l.has(i)); };
export const seamAt = (p: Page, w: Way) => sewnOn(p).find((q) => shares(q.a, w) || shares(q.b, w));
/** On which side of the line the cloth lies: 1 or -1. A hole has it on the outside. */
export const side = (w: Way) => { const l = linesOf(w.n), rooms = l.map((s) => (s.closed ? roomIn(s) : 0)), most = rooms.reduce((a, r, i) => (Math.abs(r) > Math.abs(rooms[a]) ? i : a), 0); return Math.sign(rooms[w.sub]) * (w.sub === most ? 1 : -1); };

