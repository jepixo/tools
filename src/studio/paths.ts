import type { MultiPolygon, Polygon } from 'polygon-clipping';
import { canPath, rebox, toPath } from './commands';
import { above } from './ops';
import { body, flatten, lineOf, reach, walkOn } from './line';
import { drawInk } from './strokes';
import { boxOf, find, make, mapNodes, moveBy, outline, pathFrom, rad, reId, rotateBy, scaleIn, scaleSubs, spin, toD, turned, unionBox, type Node, type PathNode, type Pt, type Sub } from './model';
import { curPage, edit, get, patch, selected, set, setNodes } from './store';
import { parseColor } from '../ui/ColorPicker';
import { toast } from '../ui';

type P = [number, number];
let grid = 1000; const clean = (v: number) => Math.round(v * grid) / grid, clipper = async () => (await import('polygon-clipping')).default;

/* ---------- curves out of points ---------- */
/** One cubic after another through points, as few as keep within `tol` (after Schneider). */
function fit(pts: P[], tol: number): Pt[] {
  const out: Pt[] = [{ x: pts[0][0], y: pts[0][1] }], unit = (x: number, y: number): P => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, near = Math.max(1, Math.min(3, Math.floor(pts.length / 6)));
  const go = (a: number, b: number, t1: P, t2: P, deep: number) => {
    const p = pts[a], q = pts[b], far = Math.hypot(q[0] - p[0], q[1] - p[1]); const put = (l1: number, l2: number) => { const e = out[out.length - 1]; e.ox = p[0] + t1[0] * l1; e.oy = p[1] + t1[1] * l1; out.push({ x: q[0], y: q[1], ix: q[0] + t2[0] * l2, iy: q[1] + t2[1] * l2 }); }; if (b - a < 2) { put(far / 3, far / 3); return; }
    const u = [0]; for (let i = a + 1; i <= b; i++) u.push(u[u.length - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = u[u.length - 1] || 1; for (let i = 0; i < u.length; i++) u[i] /= all; let l1 = 0, l2 = 0, worst = 0, at = a + 1;
    for (let turn = 0; turn < 5; turn++) {
      let c00 = 0, c01 = 0, c11 = 0, x0 = 0, x1 = 0; for (let i = 0; i < u.length; i++) { const t = u[i], s = 1 - t, b0 = s * s * s, b1 = 3 * s * s * t, b2 = 3 * s * t * t, b3 = t * t * t, d = pts[a + i], ax = t1[0] * b1, ay = t1[1] * b1, bx = t2[0] * b2, by = t2[1] * b2, rx = d[0] - p[0] * (b0 + b1) - q[0] * (b2 + b3), ry = d[1] - p[1] * (b0 + b1) - q[1] * (b2 + b3); c00 += ax * ax + ay * ay; c01 += ax * bx + ay * by; c11 += bx * bx + by * by; x0 += ax * rx + ay * ry; x1 += bx * rx + by * ry; }
      const det = c00 * c11 - c01 * c01; l1 = det ? (x0 * c11 - x1 * c01) / det : 0; l2 = det ? (c00 * x1 - c01 * x0) / det : 0; if (l1 < far * 0.01 || l2 < far * 0.01 || l1 > all * 2 || l2 > all * 2) l1 = l2 = far / 3; worst = 0; const c1: P = [p[0] + t1[0] * l1, p[1] + t1[1] * l1], c2: P = [q[0] + t2[0] * l2, q[1] + t2[1] * l2];
      for (let i = 1; i < u.length - 1; i++) { const t = u[i], s = 1 - t, d = pts[a + i], ex = s * s * s * p[0] + 3 * s * s * t * c1[0] + 3 * s * t * t * c2[0] + t * t * t * q[0] - d[0], ey = s * s * s * p[1] + 3 * s * s * t * c1[1] + 3 * s * t * t * c2[1] + t * t * t * q[1] - d[1], e = ex * ex + ey * ey; if (e > worst) { worst = e; at = a + i; } const vx = 3 * (s * s * (c1[0] - p[0]) + 2 * s * t * (c2[0] - c1[0]) + t * t * (q[0] - c2[0])), vy = 3 * (s * s * (c1[1] - p[1]) + 2 * s * t * (c2[1] - c1[1]) + t * t * (q[1] - c2[1])), g = vx * vx + vy * vy; if (g) u[i] = Math.min(1, Math.max(0, t - (ex * vx + ey * vy) / g)); }
      if (worst <= tol * tol || worst > tol * tol * 40) break;
    }
    if (worst <= tol * tol || deep > 40) { put(l1, l2); return; } const c = unit(pts[at - 1][0] - pts[at + 1][0], pts[at - 1][1] - pts[at + 1][1]); go(a, at, t1, c, deep + 1); go(at, b, [-c[0], -c[1]], t2, deep + 1);
  };
  const n = pts.length - 1; go(0, n, unit(pts[near][0] - pts[0][0], pts[near][1] - pts[0][1]), unit(pts[n - near][0] - pts[n][0], pts[n - near][1] - pts[n][1]), 0); return out;
}
/** A line through many points as few curves, sharp where it turns sharply. */
export function trace(pts: P[], closed: boolean, tol: number, sharp = 28): Sub {
  const p = pts.filter(([x, y], i) => !i || Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) > tol * 0.02), n = p.length; if (n < 3) return { closed, pts: p.map(([x, y]) => ({ x, y })) };
  const step = (i: number) => Math.hypot(p[(i + 1) % n][0] - p[i % n][0], p[(i + 1) % n][1] - p[i % n][1]), near = tol * 3, turn = (a: P, b: P, c: P) => { const d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  // A corner turns sharply between two long pieces, or sharply when seen from a little way off, where the small wiggles vanish.
  const off = (i: number, way: 1 | -1): P => { let far = 0, j = i; for (let k = 0; k < n; k++) { const q = j + way; if (!closed && (q < 0 || q >= n)) break; const w = (q + n) % n; far += Math.hypot(p[w][0] - p[j][0], p[w][1] - p[j][1]); j = w; if (far >= near) break; } return p[j]; };
  const raw = (i: number) => (step((i + n - 1) % n) > tol * 4 && step(i) > tol * 4 ? turn(p[(i + n - 1) % n], p[i], p[(i + 1) % n]) : 0), wide2 = p.map((q, i) => (!closed && (i === 0 || i === n - 1) ? 0 : turn(off(i, -1), q, off(i, 1)))); let cuts: number[] = [];
  for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) { if (raw(i) > (sharp * Math.PI) / 180) { cuts.push(i); continue; } if (wide2[i] < 0.95) continue; let top = true, far = 0; for (let j = i, k = 0; k < n && far < near; k++) { const q = (j + 1) % n; far += step(j); j = q; if (wide2[j] > wide2[i]) { top = false; break; } } far = 0; for (let j = i, k = 0; top && k < n && far < near; k++) { const q = (j + n - 1) % n; far += step(q); j = q; if (wide2[j] >= wide2[i]) top = false; } if (top) cuts.push(i); }
  if (!closed) cuts = [0, ...cuts, n - 1]; else if (cuts.length < 2) { const a = cuts[0] ?? 0; cuts = [a, (a + Math.floor(n / 2)) % n].sort((x, y) => x - y); }
  const out: Pt[] = [], runs = closed ? cuts.length : cuts.length - 1; for (let r = 0; r < runs; r++) {
    const a = cuts[r], b = closed ? cuts[(r + 1) % cuts.length] : cuts[r + 1], part: P[] = []; for (let i = a; ; i = (i + 1) % n) { part.push(p[i]); if (i === b && part.length > 1) break; } const [ax, ay] = part[0], [bx, by] = part[part.length - 1], L = Math.hypot(bx - ax, by - ay) || 1, flat = part.every(([x, y]) => Math.abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / L <= tol), f: Pt[] = flat ? [{ x: ax, y: ay }, { x: bx, y: by }] : fit(part, tol);
    const last = out[out.length - 1]; if (last) { if (f[0].ox !== undefined) { last.ox = f[0].ox; last.oy = f[0].oy; } out.push(...f.slice(1)); } else out.push(...f);
  }
  if (closed && out.length > 1) { const e = out.pop()!; if (e.ix !== undefined) { out[0].ix = e.ix; out[0].iy = e.iy; } } return { closed, pts: out };
}
const wide = (n: Node) => Math.max(0.05, Math.max(n.w, n.h) / 1500);
const back = (m: MultiPolygon, tol: number): Sub[] => m.flatMap((poly) => poly).filter((r) => { let a = 0; for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(a) > tol * tol * 4; }).map((r) => trace(r.slice(0, -1) as P[], true, tol));
const loop = (p: P[]): Polygon => { const o = p.map(([x, y]) => [clean(x), clean(y)] as P); o.push(o[0]); return [o]; };
/** All in one, in small helpings, which is much faster and safer than one after the other. */
async function join(l: Polygon[]): Promise<MultiPolygon> { const pc = await clipper(); let m: MultiPolygon[] = l.map((p) => [p]); while (m.length > 1) { const o: MultiPolygon[] = []; for (let i = 0; i < m.length; i += 6) o.push(pc.union(m[i], ...m.slice(i + 1, i + 6))); m = o; } return m[0] ?? []; }
async function area(n: Node): Promise<MultiPolygon> { const pc = await clipper(), r = outline(n).map((s) => flatten(s, wide(n))).filter((p) => p.length > 2).map(loop); return !r.length ? [] : pc.xor(r[0], ...r.slice(1)); }
/** The exact way, then a little coarser, and at last by drawing the result large and following its edge. */
async function sure(exact: () => Promise<Sub[]>, draw: () => Sub[]): Promise<Sub[]> { for (const g of [1000, 87]) { grid = g; try { return await exact(); } catch { /* the next way */ } finally { grid = 1000; } } return draw(); }
function drawn(n: Node, pad: number, f: (g: CanvasRenderingContext2D, path: Path2D) => void): Sub[] {
  const W = n.w + pad * 2, H = n.h + pad * 2, k = Math.min(1800 / Math.max(W, H), 40), w = Math.ceil(W * k) + 2, h = Math.ceil(H * k) + 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(k, 0, 0, k, pad * k + 1, pad * k + 1); f(g, new Path2D(toD(outline(n)))); const d = g.getImageData(0, 0, w, h).data;
  return edges((x, y) => d[(y * w + x) * 4 + 3], w, h).filter((l) => l.length > 8).map((l) => trace(l.map(([x, y]): P => [(x - 0.5) / k - pad, (y - 0.5) / k - pad]), true, 0.6 / k, 60));
}
/** The lines where a picture of coverage crosses one half, as closed loops. */
export function edges(at: (x: number, y: number) => number, w: number, h: number, half = 127.5): P[][] {
  const next = new Map<number, number>(), spot = new Map<number, P>(), key = (x: number, y: number, side: 0 | 1) => (y * w + x) * 2 + side; const cut = (x: number, y: number, side: 0 | 1) => { const id = key(x, y, side); if (!spot.has(id)) { const a = at(x, y), b = side ? at(x, y + 1) : at(x + 1, y), t = (half - a) / (b - a); spot.set(id, side ? [x + 0.5, y + 0.5 + t] : [x + 0.5 + t, y + 0.5]); } return id; };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = at(x, y) > half ? 1 : 0, b = at(x + 1, y) > half ? 2 : 0, c = at(x + 1, y + 1) > half ? 4 : 0, d = at(x, y + 1) > half ? 8 : 0, m = a | b | c | d; if (!m || m === 15) continue; const T = () => cut(x, y, 0), R = () => cut(x + 1, y, 1), B = () => cut(x, y + 1, 0), L = () => cut(x, y, 1), go = (p: number, q: number) => next.set(p, q);
    switch (m) { case 1: go(L(), T()); break; case 2: go(T(), R()); break; case 3: go(L(), R()); break; case 4: go(R(), B()); break; case 5: go(L(), T()); go(R(), B()); break; case 6: go(T(), B()); break; case 7: go(L(), B()); break; case 8: go(B(), L()); break; case 9: go(B(), T()); break; case 10: go(T(), R()); go(B(), L()); break; case 11: go(B(), R()); break; case 12: go(R(), L()); break; case 13: go(R(), T()); break; case 14: go(T(), L()); break; } }
  const out: P[][] = []; while (next.size) { const first = next.keys().next().value as number; let i = first; const l: P[] = []; for (;;) { const q = next.get(i); if (q === undefined) break; next.delete(i); l.push(spot.get(i)!); i = q; } if (l.length > 2) out.push(l); } return out;
}
const shapes = () => selected().filter((n) => canPath(n) && !n.locked);
const safely = async (f: () => Promise<void>) => { try { await f(); } catch (e) { console.error(e); toast('This shape is too tangled for that. Simplify it first.', 'bad'); } };
/** Puts a new outline in the place of a shape, even when it is turned. */
const become = (n: Node, subs: Sub[], more: Partial<PathNode> = {}): PathNode => rebox({ ...toPath(n), round: undefined, ...more } as PathNode, subs);

/* ---------- what one can do with a shape ---------- */
/** Makes shapes larger by `d` all round, or smaller. */
export const offset = (d: number, keep = false) => safely(async () => {
  const pc = await clipper(), l = shapes(), made: [Node, PathNode][] = []; if (!l.length || !d) return; for (const n of l) {
    const subs = outline(n), shut = subs.some((s) => s.closed), join1 = n.edge?.join ?? 'miter', cap = n.edge?.cap ?? 'round'; const s = await sure(async () => { const bits = subs.filter((s) => s.closed || !shut).flatMap((s) => { const p = flatten(s, wide(n)); return body(p, p.map(() => Math.abs(d)), s.closed, cap, join1); }).map(loop), band = await join(bits), out = !shut ? band : d > 0 ? pc.union(await area(n), band) : pc.difference(await area(n), band); return back(out, wide(n)); }, () => drawn(n, Math.abs(d) + 4, (g, path) => { g.lineWidth = Math.abs(d) * 2; g.lineJoin = join1; g.lineCap = cap; if (shut) g.fill(path, 'evenodd'); if (d < 0) g.globalCompositeOperation = 'destination-out'; g.stroke(path); }));
    if (!s.length) { toast('Nothing would be left of it.'); continue; } made.push([n, become(n, s, { evenodd: true, ...(!shut && !n.fill && { fill: n.stroke, stroke: null, strokeW: 0 }) })]);
  }
  if (!made.length) return; if (keep) { const add = made.map(([, p]) => ({ ...p, id: reId(p).id })); set({ sel: [made[made.length - 1][0].id] }); add.forEach((a) => above(a)); return; } const to = new Map(made.map(([n, p]) => [n.id, p])); patch([...to.keys()], (n) => to.get(n.id) ?? n);
});
/** The outline becomes a shape of its own, and the filling stays beneath it. */
export const expand = () => safely(async () => {
  const pc = await clipper(), to = new Map<string, Node[]>(); for (const n of shapes()) {
    const l = lineOf(n); if (!l && !(n.ink && n.stroke && n.strokeW)) continue; const s = !l ? drawn(n, reach(n) + 4, (g) => drawInk(g, n, 4)) : await sure(async () => { let bits: Polygon[] = []; if (l.width) for (const s of outline(n)) { const p = flatten(s, wide(n)); if (!l.dash) bits.push(...body(p, p.map(() => l.width! / 2), s.closed, l.cap, l.join).map(loop)); else { const w = lineOf({ ...n, id: n.id, edge: { ...n.edge, wide: [1, 1] } } as Node); bits.push(...(w?.fill ?? []).map((q) => loop(q.pts.map((x) => [x.x, x.y])))); break; } }
    bits.push(...(l.fill ?? []).filter((q) => q.pts.length > 2).map((q) => loop(q.pts.map((x) => [x.x, x.y])))); if (!bits.length) return []; if (bits.length > 4000) throw new Error('many'); let m = await join(bits); if (l.keep) m = l.keep === 'in' ? pc.intersection(m, await area(n)) : pc.difference(m, await area(n)); return back(m, wide(n)); }, () => drawn(n, reach(n) + 4, (g, path) => { if (l.keep) { const c = new Path2D(); if (l.keep === 'out') c.rect(-1e5, -1e5, 2e5, 2e5); c.addPath(path); g.clip(c, 'evenodd'); } if (l.width) { g.lineWidth = l.width; g.lineCap = l.cap; g.lineJoin = l.join; if (l.dash) { g.setLineDash(l.dash); g.lineDashOffset = l.shift; } g.stroke(path); } if (l.fill) g.fill(new Path2D(toD(l.fill))); }));
    if (!s.length) continue; const line = become(n, s, { fill: n.stroke, grad: undefined, stroke: null, strokeW: 0, dash: undefined, edge: undefined, ink: undefined, arrow: undefined, evenodd: true, shadow: undefined }); to.set(n.id, n.fill || n.grad ? [{ ...n, stroke: null, strokeW: 0, edge: undefined, ink: undefined, dash: undefined } as Node, { ...line, id: reId(line).id, name: `${n.name} outline` }] : [line]);
  }
  if (!to.size) { toast('Select a shape that has an outline.'); return; } edit((d) => setNodes(d, get().page, (ns) => { const go = (l: Node[]): Node[] => l.flatMap((n) => to.get(n.id) ?? [n.type === 'group' ? { ...n, kids: go(n.kids) } : n]); return go(ns); }), '', { sel: [...to.values()].map((l) => l[l.length - 1].id) });
});
export const points = (n: Node) => outline(n).reduce((s, q) => s + q.pts.length, 0);
/** Fewer points for the same line, within `k` thousandths of its size. */
export function simplify(k = 3) { let before = 0, after = 0; const to = new Map(shapes().map((n) => { const tol = (Math.max(n.w, n.h) * k) / 1000, s = outline(n).map((q) => trace(flatten(q, tol / 4), q.closed, tol)); before += points(n); after += s.reduce((a, q) => a + q.pts.length, 0); return [n.id, become(n, s)] as const; })); if (!to.size) return; if (after >= before) { toast('It is as simple as it gets at this setting.'); return; } patch([...to.keys()], (n) => to.get(n.id)!); toast(`${before} points became ${after}`, 'ok'); }
const eachPath = (f: (n: PathNode) => Sub[] | null) => patch(shapes().map((n) => n.id), (n) => { const p = toPath(n), s = f(p); return s ? rebox(p, s) : n; });
export const reverse = () => { patch(shapes().map((n) => n.id), (n) => { const p = toPath(n), e = p.edge; return { ...p, subs: p.subs.map(turned), arrow: undefined, edge: { ...e, start: e?.end ?? (p.arrow ? 'arrow' : undefined), end: e?.start ?? 'none', wide: e?.wide && [...e.wide].reverse() } }; }); };
export const isOpen = (n: Node) => outline(n).some((s) => !s.closed);
export const shut = (on: boolean) => eachPath((n) => n.subs.map((s) => ({ ...s, closed: on })));
/** Ties the loose ends of open lines together, nearest first. */
export function tie() {
  const l = shapes().filter(isOpen), ids = new Set(l.map((n) => n.id)); const parts = l.flatMap((n) => { const p = toPath(n), at = (x: number, y: number) => spin(n.x + x, n.y + y, n.x + n.w / 2, n.y + n.h / 2, n.rot); return p.subs.filter((s) => !s.closed && s.pts.length > 1).map((s): Sub => ({ closed: false, pts: s.pts.map((q) => { const [x, y] = at(q.x, q.y), o: Pt = { x, y }; if (q.ix !== undefined) [o.ix, o.iy] = at(q.ix, q.iy!); if (q.ox !== undefined) [o.ox, o.oy] = at(q.ox, q.oy!); return o; }) })); }); if (!parts.length) { toast('Select open lines.'); return; }
  let now = parts.shift()!; while (parts.length) { let best = Infinity, at = 0, way = 0; parts.forEach((s, i) => { const a = now.pts[0], z = now.pts[now.pts.length - 1], b = s.pts[0], y = s.pts[s.pts.length - 1]; [[z, b], [z, y], [a, y], [a, b]].forEach(([p, q], w) => { const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < best) { best = d; at = i; way = w; } }); }); const s = parts.splice(at, 1)[0], glue = (a: Pt[], b: Pt[]): Pt[] => { const e = a[a.length - 1], f = b[0]; return Math.hypot(e.x - f.x, e.y - f.y) < 1 ? [...a.slice(0, -1), { ...e, ox: f.ox, oy: f.oy }, ...b.slice(1)] : [...a, ...b]; }; now = { closed: false, pts: way === 0 ? glue(now.pts, s.pts) : way === 1 ? glue(now.pts, turned(s).pts) : way === 2 ? glue(s.pts, now.pts) : glue(turned(s).pts, now.pts) }; }
  const a = now.pts[0], z = now.pts[now.pts.length - 1]; if (l.length === 1 || Math.hypot(a.x - z.x, a.y - z.y) < 1) { now = { closed: true, pts: Math.hypot(a.x - z.x, a.y - z.y) < 1 && now.pts.length > 2 ? [{ ...a, ix: z.ix, iy: z.iy }, ...now.pts.slice(1, -1)] : now.pts }; } const n = l[l.length - 1], p = pathFrom([now]), out = { ...toPath(n), rot: 0, x: p.x, y: p.y, w: p.w, h: p.h, subs: p.subs } as PathNode; edit((d) => setNodes(d, get().page, (ns) => mapNodes(ns, (q) => (q.id === n.id ? out : ids.has(q.id) ? null : q))), '', { sel: [n.id] });
}
/** Every part of a shape as a layer of its own. */
export function apart() { const n = shapes()[0]; if (!n) return; const p = toPath(n); if (p.subs.length < 2) { toast('It is only one line.'); return; } const out: Node[] = p.subs.map((s, i) => { const q = rebox(p, [s]); return { ...q, id: i ? reId(q).id : n.id, evenodd: undefined }; }); edit((d) => setNodes(d, get().page, (ns) => { const go = (l: Node[]): Node[] => l.flatMap((q) => (q.id === n.id ? out : [q.type === 'group' ? { ...q, kids: go(q.kids) } : q])); return go(ns); }), '', { sel: out.map((q) => q.id) }); }

/* ---------- repeats and steps ---------- */
export interface Repeat { how: 'grid' | 'ring' | 'line'; n: number; m: number; x: number; y: number; turn: number; size: number; fade: number }
export function repeat(o: Repeat) {
  const s = selected(); if (!s.length) return; const b = unionBox(s), out: Node[] = [], cx = b.x + b.w / 2, cy = b.y + b.h / 2, put = (dx: number, dy: number, turn: number, k: number, fade: number) => s.forEach((n) => { let c = reId(n); if (k !== 1) c = scaleIn(c, b, { x: cx - (b.w * k) / 2, y: cy - (b.h * k) / 2, w: b.w * k, h: b.h * k }, k, k); if (turn) c = rotateBy(c, turn, cx, cy); out.push({ ...moveBy(c, dx, dy), opacity: n.opacity * fade } as Node); });
  const total = o.how === 'grid' ? o.n * o.m : o.n; if (total * s.length > 3000) { toast('That would be more than 3000 layers.'); return; }
  if (o.how === 'grid') { for (let r = 0; r < o.m; r++) for (let c = 0; c < o.n; c++) if (r || c) put(c * (b.w + o.x), r * (b.h + o.y), 0, 1, 1); } else if (o.how === 'line') for (let i = 1; i < o.n; i++) { const t = i / Math.max(1, o.n - 1); put(o.x * i, o.y * i, o.turn * i, Math.max(0.01, 1 + (o.size - 1) * t), Math.max(0, 1 - o.fade * t)); }
  else for (let i = 1; i < o.n; i++) { const a = (i / o.n) * 360, r = o.x, k = rad(a - 90); put(Math.cos(k) * r, Math.sin(k) * r + r, o.turn ? a : 0, 1, 1); }
  if (!out.length) return; const last = s[s.length - 1].id, p = curPage(); const g = make.group([...s.map((n) => n), ...out]); g.name = 'Repeat'; const ids = new Set(s.map((n) => n.id)); edit((d) => setNodes(d, p.id, (ns) => { const i = ns.findIndex((n) => n.id === last), rest = ns.filter((n) => !ids.has(n.id)), at = i < 0 ? rest.length : ns.slice(0, i + 1).filter((n) => !ids.has(n.id)).length; return [...(i < 0 ? mapNodes(ns, (n) => (ids.has(n.id) ? null : n)) : rest).slice(0, at), g, ...(i < 0 ? mapNodes(ns, (n) => (ids.has(n.id) ? null : n)) : rest).slice(at)]; }), '', { sel: [g.id] });
}
const mixInk = (a: string | null, b: string | null, t: number): string | null => { if (!a || !b) return t < 0.5 ? a : b; const p = parseColor(a), q = parseColor(b), h = (v: number) => Math.round(v).toString(16).padStart(2, '0'); return `#${h(p.r + (q.r - p.r) * t)}${h(p.g + (q.g - p.g) * t)}${h(p.b + (q.b - p.b) * t)}${p.a < 1 || q.a < 1 ? h((p.a + (q.a - p.a) * t) * 255) : ''}`; };
/** Shapes in between two others: form, place and colour change step by step. */
export function steps(count: number) {
  const s = curPage().nodes.filter((n) => get().sel.includes(n.id) && canPath(n)); if (s.length !== 2) { toast('Select two shapes.'); return; } const N = 180;
  const ring = (n: Node) => { const q = outline(n)[0], w = walkOn(q), at = (i: number): P => { const p = w.at((w.long * i) / (q.closed ? N : N - 1)); return spin(n.x + p.x, n.y + p.y, n.x + n.w / 2, n.y + n.h / 2, n.rot); }; return { pts: Array.from({ length: N }, (_, i) => at(i)), closed: q.closed }; }, A = ring(s[0]), B = ring(s[1]);
  if (A.closed && B.closed) { const mid = (l: P[]): P => [l.reduce((t, p) => t + p[0], 0) / N, l.reduce((t, p) => t + p[1], 0) / N], a = mid(A.pts), b = mid(B.pts); let best = Infinity, shift = 0; for (let k = 0; k < N; k++) { let d = 0; for (let i = 0; i < N; i += 6) { const p = A.pts[i], q = B.pts[(i + k) % N]; d += (p[0] - a[0] - q[0] + b[0]) ** 2 + (p[1] - a[1] - q[1] + b[1]) ** 2; } if (d < best) { best = d; shift = k; } } B.pts = B.pts.map((_, i) => B.pts[(i + shift) % N]); }
  const [a, b] = s, made = Array.from({ length: count }, (_, i) => { const t = (i + 1) / (count + 1), pts = A.pts.map((p, j): P => [p[0] + (B.pts[j][0] - p[0]) * t, p[1] + (B.pts[j][1] - p[1]) * t]), l = (x: number, y: number) => x + (y - x) * t; return pathFrom([trace(pts, A.closed && B.closed, 0.25, 40)], { name: `Step ${i + 1}`, fill: mixInk(a.fill, b.fill, t), stroke: mixInk(a.stroke, b.stroke, t), strokeW: l(a.strokeW, b.strokeW), opacity: l(a.opacity, b.opacity), blend: a.blend, edge: a.edge }); });
  const ids = new Set(s.map((n) => n.id)), g = make.group([a, ...made, b]); g.name = 'Steps'; edit((d) => setNodes(d, get().page, (ns) => { const i = ns.findIndex((n) => n.id === b.id), rest = ns.filter((n) => !ids.has(n.id)), at = ns.slice(0, i + 1).filter((n) => !ids.has(n.id)).length; return [...rest.slice(0, at), g, ...rest.slice(at)]; }), '', { sel: [g.id] });
}

/* ---------- letters on a line ---------- */
/** Lets a text run along a shape. The shape stays as it is. */
export function runAlong() { const s = selected(), t = s.find((n) => n.type === 'text'), p = s.find((n) => canPath(n)); if (t?.type !== 'text' || !p) { toast('Select a text and a shape or line.'); return; } const q = toPath(p); patch([t.id], (n) => ({ ...n, x: q.x, y: q.y, w: q.w, h: q.h, rot: q.rot, along: { subs: outline(q).slice(0, 1), w: q.w, h: q.h } }) as Node); set({ sel: [t.id] }); }
export const letGo = (id: string) => patch([id], (n) => (n.type === 'text' ? { ...n, along: undefined, auto: true, w: 10, h: n.size * n.line } : n));
export const lineUnder = (id: string) => { const n = find(curPage().nodes, id); if (n?.type !== 'text' || !n.along) return; const a = n.along; set({ sel: [id] }); above({ ...make.path({ x: n.x, y: n.y, w: n.w, h: n.h }, scaleSubs(a.subs, n.w / a.w, n.h / a.h), { name: 'Line of the text' }), rot: n.rot }); };
export { boxOf };
