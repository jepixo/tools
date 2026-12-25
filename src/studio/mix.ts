import { brushed } from './line';
import { boxOf, unionBox, type Blend, type Fade, type Node, type Rect } from './model';

/** Ways of blending the browser does not know. They are worked out pixel by pixel. */
const OWN = new Set<Blend>(['dissolve', 'linear-burn', 'linear-dodge', 'vivid-light', 'linear-light', 'pin-light', 'hard-mix', 'subtract', 'divide', 'darker-color', 'lighter-color']);
export const plainFade = (f?: Fade) => !f || (f.own[0] <= 0 && f.own[1] >= 1 && f.under[0] <= 0 && f.under[1] >= 1);
/** Whether a layer has to see the pixels beneath it to be drawn. */
export const odd = (n: Pick<Node, 'blend' | 'fade'>) => OWN.has(n.blend) || !plainFade(n.fade);
const one: Partial<Record<Blend, (s: number, d: number) => number>> = {
  'linear-burn': (s, d) => s + d - 1, 'linear-dodge': (s, d) => s + d, subtract: (s, d) => d - s, divide: (s, d) => (s <= 0 ? (d > 0 ? 1 : 0) : d / s), 'linear-light': (s, d) => d + 2 * s - 1,
  'vivid-light': (s, d) => (s <= 0.5 ? (s <= 0 ? (d >= 1 ? 1 : 0) : 1 - (1 - d) / (2 * s)) : s >= 1 ? (d <= 0 ? 0 : 1) : d / (2 * (1 - s))), 'pin-light': (s, d) => (s < 0.5 ? Math.min(d, 2 * s) : Math.max(d, 2 * s - 1)), 'hard-mix': (s, d) => (s + d >= 1 ? 1 : 0),
};
/** A steady random number for a pixel. */
const grit = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ramp = (lo: number, hi: number, soft: number) => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255, a = lo <= 0 ? 1 : soft > 0 ? (v - lo) / soft + 0.5 : v >= lo ? 1 : 0, b = hi >= 1 ? 1 : soft > 0 ? (hi - v) / soft + 0.5 : v <= hi ? 1 : 0; t[i] = Math.max(0, Math.min(1, a, b)); } return t; };
const tone = (d: Uint8ClampedArray, i: number, of: Fade['of']) => (of === 'red' ? d[i] : of === 'green' ? d[i + 1] : of === 'blue' ? d[i + 2] : (d[i] * 77 + d[i + 1] * 151 + d[i + 2] * 28) >> 8);
/** How far a layer reaches beyond its box. */
export const reach = (n: Node) => (n.ink ? brushed.reach?.(n) ?? 0 : n.strokeW * 5) + 2 + (n.shadow ? n.shadow.blur * 2 + Math.max(Math.abs(n.shadow.x), Math.abs(n.shadow.y)) : 0) + (n.styles?.glow?.size ?? 0) * 2.5 + (n.styles?.outline?.size ?? 0) + (n.type === 'image' ? 2 : 0.2 * Math.max(n.w, n.h));
/** The pixels a layer can touch. */
export function touches(c: CanvasRenderingContext2D, n: Node): Rect | null {
  const W = c.canvas.width, H = c.canvas.height, b = n.type === 'group' ? unionBox(n.kids) : boxOf(n), m = c.getTransform(); let r = n.type === 'group' ? Math.max(0, ...n.kids.map(reach)) + reach({ ...n, w: 0, h: 0 }) : reach(n); if (n.type === 'group') r += 0.05 * Math.max(b.w, b.h);
  const p = [[b.x - r, b.y - r], [b.x + b.w + r, b.y - r], [b.x - r, b.y + b.h + r], [b.x + b.w + r, b.y + b.h + r]].map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]), x = Math.max(0, Math.floor(Math.min(...p.map((q) => q[0])))), y = Math.max(0, Math.floor(Math.min(...p.map((q) => q[1])))), x2 = Math.min(W, Math.ceil(Math.max(...p.map((q) => q[0])))), y2 = Math.min(H, Math.ceil(Math.max(...p.map((q) => q[1]))));
  return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null;
}
/** Lays a drawn layer, on a canvas of the same size, onto what is there. */
export function mix(c: CanvasRenderingContext2D, o: CanvasRenderingContext2D, n: Node, r: Rect | null) {
  if (!r) return; const S = o.getImageData(r.x, r.y, r.w, r.h), D = c.getImageData(r.x, r.y, r.w, r.h), s = S.data, d = D.data, N = d.length, f = plainFade(n.fade) ? undefined : n.fade, A = f && ramp(f.own[0], f.own[1], f.soft), B = f && ramp(f.under[0], f.under[1], f.soft);
  if (f) for (let i = 0; i < N; i += 4) if (s[i + 3]) s[i + 3] = s[i + 3] * A![tone(s, i, f.of)] * (d[i + 3] ? B![tone(d, i, f.of)] : 1);
  if (!OWN.has(n.blend)) { o.putImageData(S, r.x, r.y); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'transparent'; c.globalAlpha = n.opacity; c.globalCompositeOperation = n.blend === 'normal' ? 'source-over' : (n.blend as GlobalCompositeOperation); c.drawImage(o.canvas, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h); c.restore(); return; }
  const way = one[n.blend], whole = n.blend === 'darker-color' ? -1 : n.blend === 'lighter-color' ? 1 : 0, a = n.opacity;
  if (n.blend === 'dissolve') { for (let i = 0, k = 0; i < N; i += 4, k++) if ((s[i + 3] / 255) * a > grit(r.x + (k % r.w), r.y + Math.floor(k / r.w))) { d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = 255; } }
  else for (let i = 0; i < N; i += 4) {
    const as = (s[i + 3] / 255) * a; if (as <= 0) continue; const ab = d[i + 3] / 255, out = as + ab * (1 - as), up = whole && (tone(s, i, 'light') - tone(d, i, 'light')) * whole > 0;
    for (let k = i; k < i + 3; k++) { const x = s[k] / 255, y = d[k] / 255, v = way ? way(x, y) : up ? x : y, b = v < 0 ? 0 : v > 1 ? 1 : v; d[k] = ((as * ((1 - ab) * x + ab * b) + (1 - as) * ab * y) / out) * 255; } d[i + 3] = out * 255;
  }
  c.putImageData(D, r.x, r.y);
}
