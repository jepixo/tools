import { canPath, rebox, toPath } from '../commands';
import { mapNodes, uid, walk, type Doc, type Edge, type Node, type Page, type PathNode, type Seam, type Sub } from '../model';
import { after, along, edgeAt, ends, inNode, longOf, nearest, onPage, parted, roomIn, steps, type XY } from '../points';
import { edit, get, setPage } from '../store';

/* A sewing pattern on a canvas: its pieces are paths with a closed outline, and its seams hold on to points by their names. */

/** An edge as it lies on the page, in the order it is sewn. */
export interface Way { n: Node; sub: number; from: number; to: number; back: boolean; line: XY[]; long: number }
export interface Sewn { seam: Seam; a: Way; b: Way }

const laid = new WeakMap<Node, Sub[]>();
const linesOf = (n: Node): Sub[] => { let l = laid.get(n); if (!l) laid.set(n, (l = onPage(n))); return l; };
const flat = new WeakMap<Node[], Map<string, Node>>();
const byId = (p: Page) => { let m = flat.get(p.nodes); if (!m) { m = new Map(); const all = m; walk(p.nodes, (n) => { if (n.type !== 'group') all.set(n.id, n); }); flat.set(p.nodes, m); } return m; };
/** What on a page is a piece of cloth: whatever has a closed outline. */
export const piecesOf = (p: Page): Node[] => [...byId(p).values()].filter((n) => !n.hidden && canPath(n) && linesOf(n).some((s) => s.closed && s.pts.length > 1));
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
const side = (w: Way) => { const l = linesOf(w.n), rooms = l.map((s) => (s.closed ? roomIn(s) : 0)), most = rooms.reduce((a, r, i) => (Math.abs(r) > Math.abs(rooms[a]) ? i : a), 0); return Math.sign(rooms[w.sub]) * (w.sub === most ? 1 : -1); };

/** Gives a layer names at some of its points, as a path if it was another shape. */
const calls = (n: Node, sub: number, at: number[], as: Map<string, string>): Node => { const q = toPath(n), subs = q.subs.map((s, i) => (i !== sub ? s : { ...s, pts: s.pts.map((p, j) => { if (!at.includes(j)) return p; const id = p.id ?? uid('p'); as.set(`${n.id}/${sub}/${j}`, id); return p.id ? p : { ...p, id }; }) })); return { ...q, subs }; };
/** Sews one edge to another. Both pieces are seen from outside, so the two edges run against each other. What was sewn there before is undone. */
export function sew(page: string, a: Way, b: Way) {
  const back = side(a) === side(b), id = uid('s');
  edit((d) => setPage(d, page, (p) => {
    const as = new Map<string, string>(), nodes = mapNodes(p.nodes, (n) => { let q = n; for (const w of [a, b]) if (w.n.id === n.id) q = calls(q, w.sub, [w.from, w.to], as); return q; }), name = (w: Way, k: number) => as.get(`${w.n.id}/${w.sub}/${k}`)!;
    const gone = new Set(sewnOn(p).filter((q) => [a, b].some((w) => shares(q.a, w) || shares(q.b, w))).map((q) => q.seam.id));
    return { ...p, nodes, seams: [...(p.seams ?? []).filter((q) => !gone.has(q.id)), { id, a: { n: a.n.id, from: name(a, a.from), to: name(a, a.to) }, b: back ? { n: b.n.id, from: name(b, b.to), to: name(b, b.from), back: true } : { n: b.n.id, from: name(b, b.from), to: name(b, b.to) } }] };
  })); return id;
}
const change = (page: string, f: (l: Seam[]) => Seam[]) => edit((d) => setPage(d, page, (p) => { const l = f(p.seams ?? []); return { ...p, seams: l.length ? l : undefined }; }));
export const unsew = (page: string, ids: string[]) => change(page, (l) => l.filter((q) => !ids.includes(q.id)));
/** Lets the second edge begin at its other end. */
export const flipSeam = (page: string, id: string) => change(page, (l) => l.map((q) => (q.id === id ? { ...q, b: { n: q.b.n, from: q.b.to, to: q.b.from, ...(q.b.back ? {} : { back: true }) } } : q)));

/** The place so far along a line from another one, forwards or backwards, or where the edge ends before that. */
function walked(s: Sub, i: number, t: number, way: number, dir: 1 | -1, stop: (i: number) => boolean): { i: number; t: number; left: number } {
  const n = s.pts.length; let left = way; for (let g = 0; g <= n; g++) { const all = steps(s, i, 48).concat([[after(s, i).x, after(s, i).y]]), long = longOf(all), here = longOf(all.slice(0, Math.round(t * (all.length - 1)) + 1)), at = all.length === 2 ? long * t : here, to = at + left * dir; if (to >= 0 && to <= long) { if (all.length === 2) return { i, t: to / long, left: 0 }; let sum = 0; for (let k = 1; k < all.length; k++) { const d = Math.hypot(all[k][0] - all[k - 1][0], all[k][1] - all[k - 1][1]); if (sum + d >= to) return { i, t: (k - 1 + (to - sum) / (d || 1)) / (all.length - 1), left: 0 }; sum += d; } return { i, t: 1, left: 0 }; }
    left -= dir > 0 ? long - at : at; if (dir > 0) { const j = (i + 1) % n; if (stop(j)) return { i, t: 1, left }; i = j; t = 0; } else { if (stop(i)) return { i, t: 0, left }; i = (i - 1 + n) % n; t = 1; } } return { i, t, left };
}
/** Puts a dart into a piece: from an edge towards its tip, or pointed at both ends where it begins inside. `wide` is how much cloth it takes away. */
export function dart(page: string, n: Node, from: XY, tip: XY, wide: number, onEdge: boolean) {
  const q = toPath(n), a = inNode(n, ...from), b = inNode(n, ...tip), l = q.subs; let subs: Sub[], sub: number, legs: [number, number, number, number]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  if (onEdge) {
    let best = { sub: -1, i: 0, t: 0, far: Infinity }; l.forEach((s, k) => { const r = s.closed ? nearest(s, ...a) : undefined; if (r && r.far < best.far) best = { sub: k, i: r.i, t: r.t, far: r.far }; }); if (best.sub < 0) return; sub = best.sub; const s = l[sub], stop = (i: number) => !!s.pts[i].id || ends(s, i), go = (w: number, dir: 1 | -1) => walked(s, best.i, best.t, w, dir, stop);
    // Half as far to each side, walked along the line, but never over a corner or the end of a seam: then the other side takes the rest, and the tip takes the place of what lies between.
    const low0 = go(wide / 2, -1), high = go(wide / 2 + low0.left, 1), low = high.left && !low0.left ? go(wide / 2 + high.left, -1) : low0, one = parted(s, low.i, low.t), more = one.sub !== s, hi = !more ? high : high.i === low.i && high.t > low.t ? { i: one.at, t: (high.t - low.t) / (1 - low.t) } : { i: high.i > low.i ? high.i + 1 : high.i, t: high.t }, two = parted(one.sub, hi.i, hi.t), N = two.sub.pts.length, A = two.sub !== one.sub && hi.i < one.at ? one.at + 1 : one.at, B = two.at; if (A === B) return;
    const pt = (k: number) => two.sub.pts[k], first = pt(A), last = pt(B), out: Sub['pts'] = [{ x: first.x, y: first.y, ...(first.ix !== undefined && { ix: first.ix, iy: first.iy }), id: first.id ?? uid('p') }, { x: b[0], y: b[1], id: uid('p') }, { x: last.x, y: last.y, ...(last.ox !== undefined && { ox: last.ox, oy: last.oy }), id: last.id ?? uid('p') }]; for (let k = (B + 1) % N; k !== A; k = (k + 1) % N) out.push(pt(k)); subs = l.map((q, k) => (k === sub ? { ...q, pts: out } : q)); legs = [0, 1, 2, 1];
  } else {
    const nx = (-(b[1] - a[1]) / L) * (wide / 2), ny = ((b[0] - a[0]) / L) * (wide / 2), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, outer = l.reduce((m, s) => (Math.abs(roomIn(s)) > Math.abs(m) ? roomIn(s) : m), 0), pts = [{ x: a[0], y: a[1], id: uid('p') }, { x: mx + nx, y: my + ny }, { x: b[0], y: b[1], id: uid('p') }, { x: mx - nx, y: my - ny }], one: Sub = { closed: true, pts };
    const s = Math.sign(roomIn(one)) === Math.sign(outer) ? { closed: true, pts: [pts[0], pts[3], pts[2], pts[1]] } : one; subs = [...l, s]; sub = l.length; legs = [0, 2, 0, 2];
  }
  const p = subs[sub].pts, node = n.id, seam: Seam = { id: uid('s'), a: { n: node, from: p[legs[0]].id!, to: p[legs[1]].id! }, b: { n: node, from: p[legs[2]].id!, to: p[legs[3]].id!, back: true } };
  edit((d: Doc) => setPage(d, page, (g) => ({ ...g, nodes: mapNodes(g.nodes, (x) => (x.id === node ? rebox(q as PathNode, subs) : x)), seams: [...(g.seams ?? []), seam] }))); return seam.id;
}
export const patternNow = (s = get()) => { const p = s.doc.pages.find((q) => q.id === s.page); return p && s.doc.boards?.find((b) => b.id === p.board)?.kind === 'pattern' ? p : undefined; };
