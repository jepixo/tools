import { rebox, toPath } from '../commands';
import { find as findNode, mapNodes, uid, type Doc, type Node, type Page, type PathNode, type Seam, type Sub } from '../model';
import { after, edgeAt, ends, inNode, longOf, nearest, parted, roomIn, steps, straightened, type XY } from '../points';
import { asOne, edit, get, setPage } from '../store';
import { linesOf, sewnOn, shares, side, together, whole, wholePage, type Way } from './pieces';
import { along, run, spotOn } from '../points';
import { across, twinOf } from '../twins';

/* What the sewing tools do to a pattern. */

/** Gives a layer names at some of its points, as a path if it was another shape. */
const calls = (n: Node, sub: number, at: number[], as: Map<string, string>): Node => { const q = toPath(n), subs = q.subs.map((s, i) => (i !== sub ? s : { ...s, pts: s.pts.map((p, j) => { if (!at.includes(j)) return p; const id = p.id ?? uid('p'); as.set(`${n.id}/${sub}/${j}`, id); return p.id ? p : { ...p, id }; }) })); return { ...q, subs }; };
/** Sews one edge to another. Both pieces are seen from outside, so the two edges run against each other. What was sewn there before is undone. */
export function sew(page: string, a: Way, b: Way) {
  const back = together(a, b) === undefined ? side(a) === side(b) : !together(a, b), id = uid('s');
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

/** Lays an edge on the fold: only half of the piece is drawn, and the cloth goes on behind that edge in the mirror. A fold is straight, and nothing is sewn to it. */
export function layFold(page: string, n: PathNode, sub: number, from: number, to: number) {
  const s = linesOf(n)[sub], line = along(s, from, to), way: Way = { n, sub, from, to, back: false, line, long: longOf(line) };
  edit((d) => setPage(d, page, (p) => { const as = new Map<string, string>(), gone = new Set(sewnOn(p).filter((q) => shares(q.a, way) || shares(q.b, way)).map((q) => q.seam.id)); return { ...p, nodes: mapNodes(p.nodes, (x) => { if (x.id !== n.id) return x; const q = calls(x, sub, [from, to], as) as PathNode, name = (k: number) => as.get(`${n.id}/${sub}/${k}`)!, fold: [string, string] = [name(from), name(to)]; return { ...rebox(q, q.subs.map((l, i) => (i === sub ? straightened(l, from, to) : l))), cloth: { ...q.cloth, fold } }; }), ...(p.seams && { seams: p.seams.filter((q) => !gone.has(q.id)) }) }; }));
}
/** Opens a piece at its fold: both halves are there to be drawn on, and sewn as they were. */
export function openFold(page: string, id: string) {
  edit((d) => setPage(d, page, (p) => { const all = wholePage(p).seams ?? [], had = new Set((p.seams ?? []).map((q) => q.id)), its = (q: Seam) => q.a.n === id || q.b.n === id, more = all.filter((q) => !had.has(q.id) && its(q)).map((q) => ({ ...q, id: uid('s') })); return { ...p, nodes: mapNodes(p.nodes, (n) => (n.id === id ? whole(n) : n)), ...((p.seams || more.length) && { seams: [...(p.seams ?? []).map((q) => (its(q) ? all.find((x) => x.id === q.id) ?? q : q)), ...more] }) }; }));
}
/** How much of a longer edge belongs to a shorter one: half, a third and so on where that nearly fits, and otherwise as much as the shorter one is long. */
export const shareOf = (short: number, long: number) => { const n = Math.round(long / short); return n > 1 && Math.abs(long / short - n) < 0.3 ? 1 / n : Math.min(1, short / long); };
/** Sews an edge to only a part of a longer one, from the end that is closer to `by`. The rest stays free for the next edge, as with the two sides of an armhole and one sleeve. */
export function sewPart(page: string, a: Way, b: Way, by: XY) {
  return asOne(() => {
    const s = linesOf(b.n)[b.sub], all = b.long, share = shareOf(a.long, all), first = Math.hypot(b.line[0][0] - by[0], b.line[0][1] - by[1]) <= Math.hypot(b.line[b.line.length - 1][0] - by[0], b.line[b.line.length - 1][1] - by[1]), fore = first !== b.back, at = fore ? share : 1 - share;
    // A point that is there already is taken when it is close, like the one at the top of a sleeve.
    const inner = run(s, b.from, b.to).slice(1, -1).map((i) => ({ i, off: Math.abs(longOf(along(s, b.from, i)) / all - at) })).sort((x, y) => x.off - y.off)[0]; let from = b.from, to = b.to, cut: number;
    if (inner && inner.off < 0.02) cut = inner.i; else { const spot = spotOn(s, b.from, b.to, at), r = parted(s, spot.i, spot.t); cut = r.at; if (r.sub.pts.length > s.pts.length) { if (from > spot.i) from++; if (to > spot.i) to++; } edit((d) => setPage(d, page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (n) => { if (n.id !== b.n.id) return n; const q = toPath(n), l = q.subs[b.sub], m = parted(l, spot.i, spot.t); return rebox(q, q.subs.map((x, i) => (i === b.sub ? m.sub : x))); }) }))); }
    const now = get().doc.pages.find((p) => p.id === page)!, n = findNode(now.nodes, b.n.id)!, [f, t] = fore ? [from, cut] : [cut, to], line = along(linesOf(n)[b.sub], f, t); return sew(page, a.n.id === n.id ? { ...a, n } : a, { n, sub: b.sub, from: f, to: t, back: false, line, long: longOf(line) });
  });
}
/** Puts a band into an edge that pulls it together to a share of its length, changes that share, or takes the band out with 1. A piece that mirrors this one gets the same. */
export function layElastic(page: string, n: PathNode, sub: number, from: number, to: number, share: number) {
  edit((d) => setPage(d, page, (p) => {
    const as = new Map<string, string>(), t = twinOf(p.nodes, n), set_ = (x: PathNode, a: string, b: string): PathNode => { const l = (x.cloth?.elastic ?? []).filter((e) => e.from !== a || e.to !== b); if (share < 0.995) l.push({ from: a, to: b, share }); return { ...x, cloth: { ...x.cloth, elastic: l.length ? l : undefined } }; };
    let nodes = mapNodes(p.nodes, (x) => (x.id === n.id ? calls(x, sub, [from, to], as) : x)); const [a, b] = [from, to].map((k) => as.get(`${n.id}/${sub}/${k}`)!); nodes = mapNodes(nodes, (x) => (x.type !== 'path' ? x : x.id === n.id ? set_(x, a, b) : x.id === t?.id ? set_(x, across(a), across(b)) : x)); return { ...p, nodes };
  }), 'elastic');
}
