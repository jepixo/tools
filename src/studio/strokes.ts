import { newCanvas } from './assets';
import { Painter, type Target, type XY } from './brush';
import { brushed } from './line';
import { make, pathFrom, smooth, type Ink, type Node, type PathNode, type Rect } from './model';
import { linesOf, reachOf, stirs } from './steps';
import type { Brush } from './store';
import { moment } from './time';

/** How far a brush paints past the line it follows, in units of the page. */
export const spill = (n: Node): number => { const b = n.ink?.brush; if (!b) return 0; return n.strokeW * (0.75 * (1 + (b.tilt ?? 0) * 2.5 * (n.ink!.tilt ?? 0)) * Math.max(1, ...(n.edge?.wide ?? [])) + (b.scatter ?? 0) + (b.rise ?? 0) + (b.orbit ?? 0) + (b.halo ?? 0) * 2.3 + (b.edge ? 0.4 : 0) + (b.web ? 0.3 : 0)) + 2; };

/* ---------- painted once, then kept ---------- */
interface Kept { c: HTMLCanvasElement | null; box: Rect }
const names = new WeakMap<object, number>(); let count = 0;
const nameOf = (o?: object | null) => { if (!o) return 0; let k = names.get(o); if (!k) names.set(o, (k = ++count)); return k; };
const store = new Map<string, Kept>(); let used = 0; const ROOM = 100e6, BIG = 9e6;
const extra = (n: Node) => { const x = n as unknown as Record<string, number | undefined>; return n.type === 'path' ? '' : [x.radius, x.sides, x.inner].join(); };
/** The painted line of a layer, in a box of its own around the layer's corner. */
export function painted(n: Node, scale: number, t = stirs(n) ? moment.live : 0): Kept | null {
  const k = n.ink; if (!k || !n.stroke || !(n.strokeW > 0)) return null; const z = 2 ** Math.ceil(Math.log2(Math.min(8, Math.max(1, scale))) - 0.01);
  const key = [n.type, n.type === 'path' ? nameOf(n.subs) : 0, n.w, n.h, (n as PathNode).round ?? 0, extra(n), nameOf(k.brush), nameOf(k.steps), k.from ?? 0, k.to ?? 1, k.seed, k.color2, k.lean, k.tilt, n.stroke, n.strokeW, nameOf(n.edge?.wide), nameOf(n.dash), n.edge?.shift, z, t].join('|');
  const had = store.get(key); if (had) { store.delete(key); store.set(key, had); return had; }
  const out = paint(n, z, t); store.set(key, out); used += out.c ? out.c.width * out.c.height : 0;
  for (const [q, o] of store) { if (used < ROOM && store.size < 4000) break; if (o === out) break; store.delete(q); if (o.c) { used -= o.c.width * o.c.height; o.c.width = 0; } } return out;
}
function paint(n: Node, z: number, t: number): Kept {
  const k = n.ink!, l = linesOf(n, t), all = (k.to ?? 1) < 1 || (k.from ?? 0) > 0 ? linesOf(n, t, true) : l, m = spill(n); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, long = 0, big = 1;
  for (const x of all) for (const p of x.p) { if (p.x < x0) x0 = p.x; if (p.y < y0) y0 = p.y; if (p.x > x1) x1 = p.x; if (p.y > y1) y1 = p.y; if (p.pressure > big) big = p.pressure; } if (!l.length || x1 < x0) return { c: null, box: { x: 0, y: 0, w: 1, h: 1 } };
  const pad = m * big, box = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 }; z = Math.min(z, 6000 / box.w, 6000 / box.h, Math.sqrt(BIG / (box.w * box.h))); const c = newCanvas(Math.max(1, Math.ceil(box.w * z)), Math.max(1, Math.ceil(box.h * z)));
  for (const x of l) long += reachOf(x.p).pop() ?? 0; const b = k.brush, wide = n.edge?.wide || l.some((x) => x.p.some((p) => p.pressure !== 1)), brush: Brush = { ...b, size: n.strokeW, smooth: 0, wet: 0, lock: false, mode: 'normal', ...(b.pressure === false && wide ? { pressure: true, least: 0 } : {}) };
  /* So many marks that nobody could tell them apart would only cost time. */
  const marks = (long / Math.max(0.6 / z, n.strokeW * (b.space ?? 0.1))) * Math.max(1, b.count ?? 1) * Math.max(1, b.strands ?? 1); if (marks > 90000) brush.space = Math.max(b.space ?? 0.1, 0.02) * (marks / 90000);
  const at: Target = { node: make.image(box, '') as Node, canvas: c, mask: false }, p = new Painter(at, 'brush', { x: 0, y: 0 }, '', { brush, color: n.stroke!, color2: k.color2, seed: k.seed }); return { c: p.lines(l.map((x) => x.p.map((q): XY => ({ ...q, lean: k.lean, tilt: k.tilt })))), box };
}
/** Draws the brushed line of a layer whose corner is the origin. */
export function drawInk(c: CanvasRenderingContext2D, n: Node, scale: number) { const p = painted(n, scale); if (p?.c?.width) { c.imageSmoothingQuality = 'high'; c.drawImage(p.c, p.box.x, p.box.y, p.box.w, p.box.h); } }
/** How far the drawing of a brushed layer reaches past its box, steps and all. */
export function inkReach(n: Node): number {
  if (!n.ink?.steps?.some((s) => !s.off)) return spill(n); const key = nameOf(n.ink.steps) + '|' + (n.type === 'path' ? nameOf(n.subs) : `${n.type}${n.w}|${n.h}${extra(n)}`) + '|' + n.strokeW + '|' + nameOf(n.edge?.wide), had = far.get(key); if (had !== undefined) return had;
  let r = 0, big = 1; const times = stirs(n) ? [0, 0.37, 1.1, 2.3] : [0]; for (const t of times) for (const l of linesOf(n, t, true)) for (const p of l.p) { r = Math.max(r, -p.x, -p.y, p.x - n.w, p.y - n.h); big = Math.max(big, p.pressure); } r = r * (times.length > 1 ? 1.25 : 1) + spill(n) * big; if (far.size > 3000) far.clear(); far.set(key, r); return r;
}
const far = new Map<string, number>();
brushed.reach = inkReach;

/* ---------- a stroke of the brush becomes a line ---------- */
/** Which brushes a line can carry: those that only add paint. */
export const canLive = (b: Brush) => !b.as && !b.lock && !b.wet && b.mode !== 'behind';
/** What of a brush belongs to the line, without what belongs to the hand. */
export const inkOf = (b: Brush, color2?: string): Ink => { const { smooth: _s, air: _a, neat: _n, tolerance: _t, every: _e, wet: _w, ...brush } = b; return { brush: { ...brush, tolerance: 0, mode: undefined }, color2: b.second || b.colors ? color2 : undefined, seed: 1 + Math.floor(Math.random() * 1e6) }; };
/** A path that carries the brush, from the way the hand took. */
export function strokeFrom(way: XY[], b: Brush, color: string, color2: string, z = 1): PathNode {
  const p = way.filter((q, i) => !i || Math.hypot(q.x - way[i - 1].x, q.y - way[i - 1].y) > 1e-3), l = reachOf(p), end = l[l.length - 1], ink = inkOf(b, color2); let press = p.map((q) => q.pressure);
  if (b.speed) { const least = b.pressure === false ? 1 : (b.least ?? 0.2); let slow = 0; press = p.map((q, i) => { if (i) slow = slow * 0.8 + ((l[i] - l[i - 1]) / (b.size / 2)) * 0.2; const s = b.speed!; return (least + (1 - least) * q.pressure) * Math.min(1.6, Math.max(0.15, s > 0 ? 1 - s * Math.min(1, slow * 1.6) : 1 + s * (1 - Math.min(1, slow * 1.6)))); }); ink.brush = { ...ink.brush, speed: 0, pressure: true, least: 0 }; }
  let wide: number[] | undefined; if (b.pressure !== false || b.speed || b.penFlow || b.penScatter) { const n = Math.min(64, Math.max(2, Math.ceil(end / Math.max(2, b.size * 0.6)) + 1)); let i = 1; wide = Array.from({ length: n }, (_, k) => { const d = (end * k) / (n - 1); while (i < p.length - 1 && l[i] < d) i++; const v = p.length < 2 ? press[0] : press[i - 1] + (press[i] - press[i - 1]) * Math.min(1, Math.max(0, (d - l[i - 1]) / (l[i] - l[i - 1] || 1))); return +v.toFixed(3); }); if (wide.every((v) => Math.abs(v - 1) < 0.004)) wide = undefined; }
  const lean = p.filter((q) => q.lean !== undefined); if (lean.length) ink.lean = +Math.atan2(lean.reduce((s, q) => s + Math.sin(q.lean!), 0), lean.reduce((s, q) => s + Math.cos(q.lean!), 0)).toFixed(3); const tilt = p.reduce((s, q) => s + (q.tilt ?? 0), 0) / p.length; if (tilt > 0.01) ink.tilt = +tilt.toFixed(3);
  return pathFrom([smooth(p.map((q): [number, number] => [q.x, q.y]), Math.min(0.8, 0.12 + 0.35 / z, 0.1 + b.size * 0.05))], { name: b.name ? `${b.name} stroke` : 'Stroke', fill: null, stroke: color, strokeW: b.size, blend: (b.mode && b.mode !== 'normal' ? (b.mode === 'lighter' ? 'normal' : b.mode) : 'normal') as Node['blend'], ink, ...(wide && { edge: { wide } }) });
}
