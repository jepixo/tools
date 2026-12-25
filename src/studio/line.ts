import { bez, outline, type Head, type Node, type Pt, type Sub } from './model';

type P = [number, number];
/** A curve as short straight pieces, finer where it bends more. */
export function flatten(s: Sub, tol = 0.15): P[] {
  const o: P[] = [], m = s.closed ? s.pts.length : s.pts.length - 1; if (!s.pts.length) return o; o.push([s.pts[0].x, s.pts[0].y]);
  for (let i = 0; i < m; i++) {
    const p = s.pts[i], q = s.pts[(i + 1) % s.pts.length]; let k = 1;
    if (p.ox !== undefined || q.ix !== undefined) { const ax = p.ox ?? p.x, ay = p.oy ?? p.y, bx = q.ix ?? q.x, by = q.iy ?? q.y; k = Math.min(80, Math.max(2, Math.ceil(Math.sqrt((Math.max(Math.hypot(p.x - 2 * ax + bx, p.y - 2 * ay + by), Math.hypot(ax - 2 * bx + q.x, ay - 2 * by + q.y)) * 0.75) / tol)))); }
    for (let j = 1; j <= k; j++) o.push(j === k ? [q.x, q.y] : bez(p, q, j / k));
  }
  const c = o.filter(([x, y], i) => !i || Math.hypot(x - o[i - 1][0], y - o[i - 1][1]) > 1e-4); if (s.closed && c.length > 1 && Math.hypot(c[0][0] - c[c.length - 1][0], c[0][1] - c[c.length - 1][1]) < 1e-4) c.pop(); return c;
}
const ring = (pts: P[]): P[] => { let a = 0; pts.forEach(([x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; a += x * v - u * y; }); return a < 0 ? pts.reverse() : pts; };
const round = (x: number, y: number, r: number, from = 0, sweep = Math.PI * 2, n = Math.max(3, Math.ceil(Math.abs(sweep) * Math.sqrt(Math.max(1, r)) * 1.3))): P[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos(from + (sweep * i) / n) * r, y + Math.sin(from + (sweep * i) / n) * r]);
/** The body of a line as simple shapes that all turn the same way, so that together they fill without holes. `half` is half the width at each point. */
export function body(pts: P[], half: number[], closed: boolean, cap: CanvasLineCap, join: CanvasLineJoin): P[][] {
  const out: P[][] = [], n = pts.length; if (n === 1) { if (cap === 'round') out.push(round(pts[0][0], pts[0][1], half[0])); return out; } if (n < 2) return out;
  const segs = closed ? n : n - 1, at = (i: number) => pts[(i + n) % n], dir = (i: number) => { const a = at(i), b = at(i + 1); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  for (let i = 0; i < segs; i++) {
    const a = at(i), b = at(i + 1), h = half[i % n], k = half[(i + 1) % n], t = dir(i), nx = -Math.sin(t), ny = Math.cos(t); out.push(ring([[a[0] + nx * h, a[1] + ny * h], [b[0] + nx * k, b[1] + ny * k], [b[0] - nx * k, b[1] - ny * k], [a[0] - nx * h, a[1] - ny * h]]));
    if (i === segs - 1 && !closed) break; let d = dir((i + 1) % n) - t; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) < 1e-3 || k < 1e-3) continue; const s = d > 0 ? -1 : 1, from = t + (s * Math.PI) / 2, p0: P = [b[0] + Math.cos(from) * k, b[1] + Math.sin(from) * k], p1: P = [b[0] + Math.cos(from + d) * k, b[1] + Math.sin(from + d) * k];
    if (join === 'round' || Math.abs(d) < 0.2) out.push(ring([[b[0], b[1]], ...round(b[0], b[1], k, from, d)])); else if (join === 'miter' && 1 / Math.cos(d / 2) < 10) { const m = k / Math.cos(d / 2); out.push(ring([[b[0], b[1]], p0, [b[0] + Math.cos(from + d / 2) * m, b[1] + Math.sin(from + d / 2) * m], p1])); } else out.push(ring([[b[0], b[1]], p0, p1]));
  }
  if (!closed && cap !== 'butt') for (const [p, h, t] of [[pts[0], half[0], dir(0) + Math.PI], [pts[n - 1], half[n - 1], dir(n - 2)]] as [P, number, number][]) { if (h < 0.01) continue; if (cap === 'round') out.push(ring(round(p[0], p[1], h, t - Math.PI / 2, Math.PI))); else { const nx = -Math.sin(t) * h, ny = Math.cos(t) * h, x = Math.cos(t) * h, y = Math.sin(t) * h; out.push(ring([[p[0] + nx, p[1] + ny], [p[0] + nx + x, p[1] + ny + y], [p[0] - nx + x, p[1] - ny + y], [p[0] - nx, p[1] - ny]])); } }
  return out;
}
const gaps = (pts: P[]) => { const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return l; };
/** The width at `t` of the way along, from evenly spread amounts. */
export const wideAt = (w: number[], t: number) => { const x = Math.min(1, Math.max(0, t)) * (w.length - 1), i = Math.min(w.length - 2, Math.floor(x)), f = x - i, a = w[Math.max(0, i - 1)], b = w[i], c = w[i + 1], d = w[Math.min(w.length - 1, i + 2)]; return Math.max(0, w.length < 8 ? b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))) : b + (c - b) * f); };
/** Adds points so that no piece is longer than `step`, which a line of changing width needs. */
function dense(pts: P[], step: number): P[] { const o: P[] = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i - 1], [u, v] = pts[i], k = Math.ceil(Math.hypot(u - x, v - y) / step); for (let j = 1; j <= k; j++) o.push([x + ((u - x) * j) / k, y + ((v - y) * j) / k]); } return o; }
/** Cuts a line into its dashes. */
function dashes(pts: P[], dash: number[], shift: number): { pts: P[]; from: number }[] {
  const l = gaps(pts), end = l[l.length - 1], d = dash.length % 2 ? [...dash, ...dash] : dash, sum = d.reduce((a, b) => a + b, 0); if (!(sum > 0.05) || end / sum > 3000) return [{ pts, from: 0 }];
  const point = (s: number): P => { let i = l.findIndex((q) => q >= s); if (i < 1) i = i < 0 ? l.length - 1 : 1; const f = (s - l[i - 1]) / (l[i] - l[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const out: { pts: P[]; from: number }[] = []; let s = -(((shift % sum) + sum) % sum), i = 0; while (s < end) { const e = s + d[i % d.length]; if (i % 2 === 0 && e >= 0) { const a = Math.max(0, s), b = Math.min(end, e); out.push({ from: a, pts: [point(a), ...pts.filter((_, j) => l[j] > a && l[j] < b), point(b)] }); } s = e; i++; } return out;
}
export const HEADS: [Head, string][] = [['none', 'Nothing'], ['arrow', 'Arrow'], ['sharp', 'Sharp arrow'], ['open', 'Open arrow'], ['dot', 'Dot'], ['ring', 'Ring'], ['square', 'Square'], ['diamond', 'Diamond'], ['bar', 'Bar']];
const C = Math.cos(0.5), S = Math.sin(0.5);
function head(kind: Head, x: number, y: number, a: number, sw: number, size: number): P[][] {
  const L = (6 + sw * 3.2) * size, at = (u: number, v: number): P => [x + (Math.cos(a) * u - Math.sin(a) * v) * L, y + (Math.sin(a) * u + Math.cos(a) * v) * L], one = (...p: P[]) => [ring(p.map(([u, v]) => at(u, v)))];
  switch (kind) {
    case 'arrow': return one([0.35, 0], [-C, S], [-C, -S]); case 'sharp': return one([0.45, 0], [-1, 0.42], [-0.6, 0], [-1, -0.42]); case 'dot': return [ring(round(x, y, L * 0.4))];
    case 'square': return one([-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]); case 'diamond': return one([0.5, 0], [0, 0.5], [-0.5, 0], [0, -0.5]); case 'bar': { const h = sw / 2 / L; return one([-h, -0.5], [h, -0.5], [h, 0.5], [-h, 0.5]); }
    case 'open': return body([at(-0.75, 0.55), at(0.05, 0), at(-0.75, -0.55)], [sw / 2, sw / 2, sw / 2], false, 'round', 'round'); case 'ring': { const p = round(x, y, L * 0.4).slice(0, -1); return body(p, p.map(() => sw / 2), true, 'butt', 'round'); } default: return [];
  }
}
/** What has to be drawn for the outline of a shape. */
export interface Drawn { /** A plain stroke. */ width?: number; cap: CanvasLineCap; join: CanvasLineJoin; dash?: number[]; shift: number; /** Shapes to fill in the colour of the outline. */ fill?: Sub[]; /** The part of the outline that may show. */ keep?: 'in' | 'out' }
const kept = new WeakMap<Node, Drawn | null>();
/** Tells how far a line painted by a brush reaches. Whoever paints them fills this in. */
export const brushed: { reach?: (n: Node) => number } = {};
export function lineOf(n: Node): Drawn | null {
  if (!n.stroke || !n.strokeW || n.ink) return null; const had = kept.get(n); if (had !== undefined) return had; const l = n.edge ?? {}, isPath = n.type === 'path', subs = outline(n), shut = subs.length > 0 && subs.every((s) => s.closed);
  const keep = shut && (l.side === 'in' || l.side === 'out') ? l.side : undefined, w = n.strokeW * (keep ? 2 : 1), cap = l.cap ?? (isPath ? 'round' : 'butt'), join = l.join ?? (isPath ? 'round' : 'miter'), dash = n.dash?.length ? n.dash : undefined, out: Drawn = { cap, join, shift: l.shift ?? 0, dash, keep }, fill: P[][] = [];
  if (!l.wide || l.wide.length < 2) out.width = w; else for (const s of subs) {
    let pts = flatten(s); if (pts.length < 2) continue; if (s.closed) pts.push(pts[0]); const all = gaps(pts).pop() || 1; pts = dense(pts, Math.max(1, all / 120));
    for (const d of dash ? dashes(pts, dash, out.shift) : [{ pts, from: 0 }]) { const q = gaps(d.pts), ring2 = s.closed && !dash, p = ring2 ? d.pts.slice(0, -1) : d.pts; fill.push(...body(p, p.map((_, i) => (w / 2) * wideAt(l.wide!, (d.from + q[i]) / all)), ring2, cap, join)); }
  }
  const a = l.start, b = l.end ?? (isPath && n.arrow ? 'arrow' : undefined), first = subs.find((s) => !s.closed && s.pts.length > 1), last = subs.filter((s) => !s.closed && s.pts.length > 1).pop();
  if (a && a !== 'none' && first) { const [p, q] = first.pts, x = p.ox ?? q.ix ?? q.x, y = p.oy ?? q.iy ?? q.y; fill.push(...head(a, p.x, p.y, Math.atan2(p.y - y, p.x - x), n.strokeW, l.size ?? 1)); }
  if (b && b !== 'none' && last) { const p = last.pts[last.pts.length - 1], q = last.pts[last.pts.length - 2], x = p.ix ?? q.ox ?? q.x, y = p.iy ?? q.oy ?? q.y; fill.push(...head(b, p.x, p.y, Math.atan2(p.y - y, p.x - x), n.strokeW, l.size ?? 1)); }
  if (fill.length) out.fill = fill.map((r) => ({ closed: true, pts: r.map(([x, y]): Pt => ({ x, y })) })); kept.set(n, out); return out;
}
/** How far the drawing of a layer may reach past its box. */
export function reach(n: Node): number {
  let r = n.type === 'text' && n.along ? n.size * 1.5 : 0; if (!n.stroke || !n.strokeW) return r; if (n.ink) return Math.max(r, brushed.reach?.(n) ?? n.strokeW); const l = n.edge, w = n.strokeW * Math.max(1, ...(l?.wide ?? [])); r = Math.max(r, w * (l?.side === 'out' ? 1 : 0.5) * ((l?.join ?? (n.type === 'path' ? 'round' : 'miter')) === 'miter' && ['star', 'polygon', 'path'].includes(n.type) ? 4 : 1.5));
  return n.type === 'path' && (n.arrow || l?.start || l?.end) ? Math.max(r, (6 + n.strokeW * 3.2) * (l?.size ?? 1) * 1.15) : r;
}
/** Rounds the corners of an outline. Curves are left as they are. */
export function soften(subs: Sub[], r: number): Sub[] {
  if (!(r > 0)) return subs;
  return subs.map((s) => { const n = s.pts.length; return { ...s, pts: s.pts.flatMap((p, i): Pt[] => {
    const a = s.closed ? s.pts[(i + n - 1) % n] : s.pts[i - 1], b = s.closed ? s.pts[(i + 1) % n] : s.pts[i + 1]; if (!a || !b || p.ix !== undefined || p.ox !== undefined || a.ox !== undefined || b.ix !== undefined) return [p];
    const ux = a.x - p.x, uy = a.y - p.y, vx = b.x - p.x, vy = b.y - p.y, u = Math.hypot(ux, uy), v = Math.hypot(vx, vy); if (u < 1e-3 || v < 1e-3) return [p]; const ang = Math.acos(Math.min(1, Math.max(-1, (ux * vx + uy * vy) / (u * v)))); if (ang > Math.PI - 0.02 || ang < 0.02) return [p];
    const want = r / Math.tan(ang / 2), t = Math.min(want, u / 2, v / 2), rr = t * Math.tan(ang / 2), h = Math.min(t, (4 / 3) * Math.tan((Math.PI - ang) / 4) * rr), k = t - h; const q0 = { x: p.x + (ux / u) * t, y: p.y + (uy / u) * t }, q1 = { x: p.x + (vx / v) * t, y: p.y + (vy / v) * t };
    return [{ ...q0, ox: p.x + (ux / u) * k, oy: p.y + (uy / u) * k }, { ...q1, ix: p.x + (vx / v) * k, iy: p.y + (vy / v) * k }];
  }) }; });
}
/** Places along a line, evenly by length: the point and which way it runs. */
export function walkOn(s: Sub): { long: number; at: (d: number) => { x: number; y: number; a: number } } {
  const pts = flatten(s, 0.05); if (s.closed && pts.length) pts.push(pts[0]); const l = gaps(pts), long = l[l.length - 1] ?? 0;
  return { long, at: (d) => { let i = l.findIndex((q) => q >= d); if (i < 1) i = i < 0 ? l.length - 1 : 1; const [x, y] = pts[i - 1] ?? [0, 0], [u, v] = pts[i] ?? [x, y], f = (d - l[i - 1]) / (l[i] - l[i - 1] || 1); return { x: x + (u - x) * f, y: y + (v - y) * f, a: Math.atan2(v - y, u - x) }; } };
}
