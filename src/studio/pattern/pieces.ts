import { mapNodes, pathFrom, walk, type Edge, type Node, type Page, type PathNode, type Pt, type Seam, type Sub } from '../model';
import { across, crossCloth, twinOf } from '../twins';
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
export const loose = (p: Page): Seam[] => { const l = new Set(sewnOn(wholePage(p)).map((q) => q.seam.id)); return (p.seams ?? []).filter((q) => !l.has(q.id)); };

/** The edge under a pointer, and how far away it is. */
export function edgeNear(p: Page, x: number, y: number, reach: number): Way | undefined {
  let best: { n: Node; sub: number; i: number; far: number } | undefined; for (const n of piecesOf(p)) linesOf(n).forEach((s, sub) => { if (!s.closed) return; const q = nearest(s, x, y); if (q && q.far < (best?.far ?? reach)) best = { n, sub, i: q.i, far: q.far }; });
  if (!best) return undefined; const [a, b] = edgeAt(linesOf(best.n)[best.sub], best.i, tied(p)); return wayOf(best.n, best.sub, a, b, false);
}
const holds = new WeakMap<Seam[], Set<string>>();
/** Whether a seam begins or ends at a point. An edge goes no further than that, also where the line is smooth. */
const tied = (p: Page) => { const l = p.seams; if (!l?.length) return undefined; let had = holds.get(l); if (!had) holds.set(l, (had = new Set(l.flatMap((s) => [s.a, s.b].flatMap((e) => [e.from, e.to]))))); const all = had; return (q: Pt) => !!q.id && all.has(q.id); };
/** Every edge of a pattern that nothing is sewn to. */
export function freeEdges(p: Page): Way[] {
  const out: Way[] = [], stop = tied(p), sewn = sewnOn(p); for (const n of piecesOf(p)) { const fold = foldOn(n); linesOf(n).forEach((s, sub) => { if (!s.closed) return; const seen = new Set<number>(); for (let i = 0; i < s.pts.length; i++) { const [a, b] = edgeAt(s, i, stop); if (seen.has(a)) continue; seen.add(a); if (fold && fold.sub === sub && fold.from === a && fold.to === b) continue; const w = wayOf(n, sub, a, b, false); if (!sewn.some((q) => shares(q.a, w) || shares(q.b, w))) out.push(w); } }); } return out;
}
const stretches = (w: Way) => { const n = linesOf(w.n)[w.sub].pts.length, l = new Set<number>(), [a, b] = w.back ? [w.to, w.from] : [w.from, w.to]; let i = a; do { l.add(i); i = (i + 1) % n; } while (i !== b); return l; };
/** Whether two edges have a part in common. */
export const shares = (a: Way, b: Way) => { if (a.n.id !== b.n.id || a.sub !== b.sub) return false; const l = stretches(a); return [...stretches(b)].some((i) => l.has(i)); };
export const seamAt = (p: Page, w: Way) => sewnOn(p).find((q) => shares(q.a, w) || shares(q.b, w));
/** On which side of the line the cloth lies: 1 or -1. A hole has it on the outside. */
export const side = (w: Way) => { const l = linesOf(w.n), rooms = l.map((s) => (s.closed ? roomIn(s) : 0)), most = rooms.reduce((a, r, i) => (Math.abs(r) > Math.abs(rooms[a]) ? i : a), 0); return Math.sign(rooms[w.sub]) * (w.sub === most ? 1 : -1); };


/* ---- The other half ---- */
const other = (id: string, fold?: [string, string]) => (fold?.includes(id) ? id : across(id));
/** The line a piece is folded along, on the page, and in which of its lines that is. */
export function foldOn(n: Node): { sub: number; from: number; to: number; line: [XY, XY]; names: [string, string] } | undefined {
  const names = n.type === 'path' ? n.cloth?.fold : undefined; if (!names) return undefined; const l = linesOf(n), sub = l.findIndex((s) => s.closed && s.pts.some((q) => q.id === names[0]) && s.pts.some((q) => q.id === names[1])); if (sub < 0) return undefined; const p = l[sub].pts, from = p.findIndex((q) => q.id === names[0]), to = p.findIndex((q) => q.id === names[1]); return Math.hypot(p[from].x - p[to].x, p[from].y - p[to].y) < 1e-6 ? undefined : { sub, from, to, line: [[p[from].x, p[from].y], [p[to].x, p[to].y]], names };
}
/** What is said of the half that is drawn, said of both. */
const openCloth = (c: NonNullable<PathNode['cloth']>, fold: [string, string], joined: Map<string, string>): PathNode['cloth'] => {
  const { fold: _, ...rest } = c, m = crossCloth(rest, (id) => other(id, fold)); return { ...rest, ...(rest.elastic && { elastic: [...rest.elastic, ...m.elastic!.map((e) => ({ ...e, from: e.to, to: e.from }))] }), ...(rest.lines && { lines: rest.lines.flatMap((e, i) => { const a = joined.get(e.from), b = joined.get(e.to); return a || b ? [{ ...e, from: a ?? e.from, to: b ?? e.to }] : [e, m.lines![i]]; }) }), ...(rest.open && { open: [...rest.open, ...m.open!.map(([a, b]): [string, string] => [b, a])] }) };
};
const opened = new WeakMap<Node, PathNode>();
/** A piece as it is when it is opened at its fold. Every other piece is what it was. */
export function whole(n: Node): Node {
  const f = foldOn(n); if (!f || n.type !== 'path') return n; const had = opened.get(n); if (had) return had; const [[ax, ay], [bx, by]] = f.line, L = Math.hypot(bx - ax, by - ay), [ux, uy] = [(bx - ax) / L, (by - ay) / L];
  const at = (x: number, y: number): XY => { const k = (x - ax) * ux + (y - ay) * uy; return [2 * (ax + ux * k) - x, 2 * (ay + uy * k) - y]; };
  // Seen in the mirror a line runs the other way round. It is walked from its other end, so that the cloth lies on the same side of it.
  const seen = (p: Pt): Pt => { const [x, y] = at(p.x, p.y), q: Pt = { x, y, ...(p.id && { id: other(p.id, f.names) }) }; if (p.ox !== undefined) [q.ix, q.iy] = at(p.ox, p.oy!); if (p.ix !== undefined) [q.ox, q.oy] = at(p.ix, p.iy!); return q; };
  const clean = (p: Pt) => { const q = { ...p }; if (q.ix === undefined) { delete q.ix; delete q.iy; } if (q.ox === undefined) { delete q.ox; delete q.oy; } return q; }, near = (p: Pt) => { const [x, y] = at(p.x, p.y); return Math.hypot(x - p.x, y - p.y) < 8; }, joined = new Map<string, string>();
  const subs = linesOf(n).flatMap((s, i): Sub[] => { if (i !== f.sub) { const back = [...s.pts].reverse().map(seen); if (s.closed) return [s, { ...s, pts: back }]; /* A line that reaches the fold goes on behind it. */ const first = s.pts[0], last = s.pts[s.pts.length - 1]; if (near(first) === near(last)) return [s, { ...s, pts: back }]; const over = (p: Pt): Pt => { const m = seen(p); return clean({ ...p, ...(p.ix === undefined ? { ix: m.ix, iy: m.iy } : { ox: m.ox, oy: m.oy }) }); }, l = near(last) ? [...s.pts.slice(0, -1), over(last), ...back.slice(1)] : [...back.slice(0, -1), over(first), ...s.pts.slice(1)], end = near(last) ? last : first, free = near(last) ? first : last; if (end.id && free.id) joined.set(end.id, across(free.id)); return [{ closed: false, pts: l }]; } const N = s.pts.length, half: Pt[] = []; for (let k = f.to; ; k = (k + 1) % N) { half.push(s.pts[k]); if (k === f.from) break; } const first = half[0], last = half[half.length - 1], a = seen(first), z = seen(last), mid = half.slice(1, -1);
    return [{ closed: true, pts: [{ ...first, ix: a.ix, iy: a.iy }, ...mid, { ...last, ox: z.ox, oy: z.oy }, ...[...mid].reverse().map(seen)].map(clean) }]; });
  const made: PathNode = { ...n, ...pathFrom(subs), id: n.id, name: n.name, rot: 0, cloth: n.cloth && openCloth(n.cloth, f.names, joined) }; opened.set(n, made); return made;
}
const folded = new WeakMap<Page, Page>();
/** A pattern with all its halves opened. A seam that has a counterpart in the mirror is there twice: on the folded pieces, and on those that mirror each other. */
export function wholePage(p: Page): Page {
  const had = folded.get(p); if (had) return had; const all = byId(p), both = [...all.values()].some((n) => n.type === 'path' && (n.twin || n.cloth?.fold)); let out = p;
  if (both) {
    const mirrored = (e: Edge): Edge | undefined => { const n = all.get(e.n); if (!n) return undefined; const f = foldOn(n); if (f) return { n: e.n, from: other(e.from, f.names), to: other(e.to, f.names), ...(!e.back && { back: true }) }; const t = twinOf(p.nodes, n); return t && { ...e, n: t.id, from: across(e.from), to: across(e.to) }; };
    const key = (e: Edge) => `${e.n}/${[e.from, e.to].sort().join('/')}`, name = (s: Seam) => [key(s.a), key(s.b)].sort().join('+'), had2 = new Set((p.seams ?? []).map(name)), seams: Seam[] = []; for (const s of p.seams ?? []) { const a = mirrored(s.a), b = mirrored(s.b), w = a && b && [find(p, s.a), find(p, s.b)], over = w?.[0] && w[1] && twisted(w[0], w[1]); /* Drawn on the same half of both, one of the two edges is meant on the other half. */ seams.push(over ? { ...s, b: b! } : s); const t = a && b && { id: `${s.id}~`, a, b: over ? s.b : b }; if (t && !had2.has(name(t))) { had2.add(name(t)); seams.push(t); } }
    out = { ...p, nodes: mapNodes(p.nodes, whole), seams };
  }
  folded.set(p, out); return out;
}
/** Whether two edges would be sewn with one of the pieces inside out. */
export const twisted = (a: Way, b: Way) => side(a) * (a.back ? -1 : 1) === side(b) * (b.back ? -1 : 1);
/** Whether the first point of one edge belongs to the first of the other, where one of the pieces is folded: what is high goes to what is high, and what is near the middle to what is near the middle. */
export function together(a: Way, b: Way): boolean | undefined {
  if (!foldOn(a.n) && !foldOn(b.n)) return undefined; const way = (w: Way): XY => { const f = foldOn(w.n), l = f?.line, x = l ? 0 : w.n.x + w.n.w / 2, out = ([px, py]: XY) => (l ? Math.abs((px - l[0][0]) * (l[1][1] - l[0][1]) - (py - l[0][1]) * (l[1][0] - l[0][0])) / Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) : Math.abs(px - x)), s = w.line[0], e = w.line[w.line.length - 1]; return [out(e) - out(s), e[1] - s[1]]; };
  const [u, v] = way(a), [s, t] = way(b), k = u * s + v * t; return Math.abs(k) < 1e-6 ? undefined : k > 0;
}
/** The edges of a piece that a band pulls together. */
export function elasticOn(n: Node): { sub: number; from: number; to: number; share: number; line: XY[] }[] {
  const all = n.type === 'path' ? n.cloth?.elastic : undefined; return all ? all.flatMap((e) => { const l = linesOf(n), sub = l.findIndex((s) => s.closed && s.pts.some((q) => q.id === e.from) && s.pts.some((q) => q.id === e.to)); if (sub < 0) return []; const at = (id: string) => l[sub].pts.findIndex((q) => q.id === id), from = at(e.from), to = at(e.to); return from === to ? [] : [{ sub, from, to, share: e.share, line: along(l[sub], from, to) }]; }) : [];
}
/** The lines that are drawn on a piece, besides its outline and its holes, and what is done along each. */
export function marksOn(n: Node): { sub: number; pts: Pt[]; line: XY[]; as?: 'fold' | 'stitch' }[] {
  return linesOf(n).flatMap((s, sub) => { if (s.closed || s.pts.length < 2) return []; const ends = [s.pts[0].id, s.pts[s.pts.length - 1].id], as = n.type === 'path' ? n.cloth?.lines?.find((e) => ends.includes(e.from) && ends.includes(e.to))?.as : undefined; return [{ sub, pts: s.pts, line: along(s, 0, s.pts.length - 1), as }]; });
}
/** The piece that another one lies on and is sewn onto. */
export const underOf = (p: Page, n: Node): Node | undefined => { const id = n.type === 'path' ? n.cloth?.on : undefined, b = id && id !== n.id ? byId(p).get(id) : undefined; return b && shut(b) ? b : undefined; };
/** Which edges of it stay open, by the places of their ends. */
export const openOn = (n: Node): { sub: number; from: number; to: number; line: XY[] }[] => (n.type === 'path' ? n.cloth?.open ?? [] : []).flatMap(([a, b]) => { const l = linesOf(n), sub = l.findIndex((s) => s.closed && s.pts.some((q) => q.id === a) && s.pts.some((q) => q.id === b)); if (sub < 0) return []; const from = l[sub].pts.findIndex((q) => q.id === a), to = l[sub].pts.findIndex((q) => q.id === b); return from === to ? [] : [{ sub, from, to, line: along(l[sub], from, to) }]; });
