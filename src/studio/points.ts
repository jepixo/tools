import { bez, outline, spin, type Node, type Pt, type Sub } from './model';

/* Lines as they are walked: where they turn, how long they are, and what lies closest. For every path in every studio. */
export type XY = [number, number];
const far = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Whether the line from one point to the next is bent. */
export const bent = (p: Pt, q: Pt) => p.ox !== undefined || q.ix !== undefined;
/** How many stretches a line has from point to point. */
export const spans = (s: Sub) => (s.closed ? s.pts.length : s.pts.length - 1);
export const after = (s: Sub, i: number) => s.pts[(i + 1) % s.pts.length];
/** The places along one stretch, its first point included and its last one left out. */
export const steps = (s: Sub, i: number, n = 24): XY[] => { const p = s.pts[i], q = after(s, i); return bent(p, q) ? Array.from({ length: n }, (_, k) => bez(p, q, k / n)) : [[p.x, p.y]]; };
export const longOf = (l: XY[]) => l.reduce((t, p, i) => (i ? t + far(p, l[i - 1]) : 0), 0);
/** The point of a line that is closest to a place: in which stretch, how far along it from 0 to 1, and how far away. */
export function nearest(s: Sub, x: number, y: number): { i: number; t: number; far: number; x: number; y: number } | undefined {
  let best: { i: number; t: number; far: number; x: number; y: number } | undefined; const look = (i: number, t: number) => { const [u, v] = bez(s.pts[i], after(s, i), t), d = Math.hypot(u - x, v - y); if (!best || d < best.far) best = { i, t, far: d, x: u, y: v }; };
  for (let i = 0; i < spans(s); i++) { const p = s.pts[i], q = after(s, i); if (!bent(p, q)) { const dx = q.x - p.x, dy = q.y - p.y, t = Math.min(1, Math.max(0, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(p.x + dx * t - x, p.y + dy * t - y); if (!best || d < best.far) best = { i, t, far: d, x: p.x + dx * t, y: p.y + dy * t }; } else for (let k = 0; k <= 16; k++) look(i, k / 16); }
  if (best && bent(s.pts[best.i], after(s, best.i))) for (let step = 1 / 32; step > 1e-4; step /= 2) { const { i, t } = best; look(i, Math.max(0, t - step)); look(i, Math.min(1, t + step)); } return best;
}
/** The same line with one more point, `t` of the way along a stretch. A point that is there already is used again. */
export function parted(s: Sub, i: number, t: number): { sub: Sub; at: number } {
  if (t < 1e-3) return { sub: s, at: i }; const j = (i + 1) % s.pts.length; if (t > 1 - 1e-3) return { sub: s, at: j }; const p = s.pts[i], q = s.pts[j], pts = [...s.pts], mix = (a: number, b: number) => a + (b - a) * t;
  if (!bent(p, q)) { pts.splice(i + 1, 0, { x: mix(p.x, q.x), y: mix(p.y, q.y) }); return { sub: { ...s, pts }, at: i + 1 }; }
  const a: XY = [p.ox ?? p.x, p.oy ?? p.y], b: XY = [q.ix ?? q.x, q.iy ?? q.y], between = (u: XY, v: XY): XY => [mix(u[0], v[0]), mix(u[1], v[1])], a1 = between([p.x, p.y], a), m = between(a, b), b1 = between(b, [q.x, q.y]), a2 = between(a1, m), b2 = between(m, b1), [x, y] = between(a2, b2);
  pts[i] = { ...p, ox: a1[0], oy: a1[1] }; pts[j] = { ...q, ix: b1[0], iy: b1[1] }; pts.splice(i + 1, 0, { x, y, ix: a2[0], iy: a2[1], ox: b2[0], oy: b2[1] }); return { sub: { ...s, pts }, at: i + 1 };
}
/** Whether an edge ends at a point: it is a corner, or it was set on a straight line on purpose. In a smooth curve the edge goes on. */
export function ends(s: Sub, i: number): boolean {
  if (!s.closed && (!i || i === s.pts.length - 1)) return true; const p = s.pts[i]; if (p.ix === undefined && p.ox === undefined) return true; const b = s.pts[(i - 1 + s.pts.length) % s.pts.length], a = after(s, i), way = (u: XY, v: XY) => Math.atan2(v[1] - u[1], v[0] - u[0]);
  const out = p.ox !== undefined ? way([p.x, p.y], [p.ox, p.oy!]) : way([p.x, p.y], [a.ix ?? a.x, a.iy ?? a.y]), into = p.ix !== undefined ? way([p.ix, p.iy!], [p.x, p.y]) : way([b.ox ?? b.x, b.oy ?? b.y], [p.x, p.y]), turn = Math.abs(Math.atan2(Math.sin(out - into), Math.cos(out - into))); return turn > 0.35;
}
/** The edge that a stretch belongs to, from corner to corner. A round line without corners has two halves. */
export function edgeAt(s: Sub, i: number): [number, number] {
  const n = s.pts.length, stop = Array.from({ length: n }, (_, k) => ends(s, k)); if (s.closed && stop.filter(Boolean).length < 2) { const k = Math.max(0, stop.indexOf(true)); stop[k] = true; stop[(k + (n >> 1)) % n] = true; }
  let a = i, b = (i + 1) % n; for (let k = 0; k < n && !stop[a]; k++) a = (a - 1 + n) % n; for (let k = 0; k < n && !stop[b]; k++) b = (b + 1) % n; return [a, b];
}
/** The places along a line from one of its points to another, walked the way it was drawn, or `back` against it. */
export function along(s: Sub, from: number, to: number, back = false): XY[] {
  const [a, b] = back ? [to, from] : [from, to], n = s.pts.length, l: XY[] = []; let i = a; do { l.push(...steps(s, i)); i = (i + 1) % n; } while (i !== b && l.length < 1e5); l.push([s.pts[b].x, s.pts[b].y]); return back ? l.reverse() : l;
}
/** How large the room inside a line is. Below zero it was drawn the other way round. */
export const roomIn = (s: Sub) => { const l = s.pts.flatMap((_, i) => (i < spans(s) ? steps(s, i, 12) : [])); let a = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; a += (p[0] * q[1] - q[0] * p[1]) / 2; }); return a; };
/** The lines of a layer where they lie on the page, turned as it is. */
export function onPage(n: Node): Sub[] {
  const at = (x: number, y: number) => spin(n.x + x, n.y + y, n.x + n.w / 2, n.y + n.h / 2, n.rot); return outline(n).map((s) => ({ ...s, pts: s.pts.map((p) => { const [x, y] = at(p.x, p.y), q: Pt = { ...p, x, y }; if (p.ix !== undefined) [q.ix, q.iy] = at(p.ix, p.iy!); if (p.ox !== undefined) [q.ox, q.oy] = at(p.ox, p.oy!); return q; }) }));
}
/** A place on the page as the layer counts it. */
export const inNode = (n: Node, x: number, y: number): XY => { const [a, b] = spin(x, y, n.x + n.w / 2, n.y + n.h / 2, -n.rot); return [a - n.x, b - n.y]; };
