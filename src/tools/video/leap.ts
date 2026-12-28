import type { Grey } from './camera';

/* Finding the same places again in a picture that looks quite different: after a gap in the film, a whip of the camera, or something that passed right in front. Spots are normally followed step by step, which needs them to be near where they were. Here corners get a short description of what is around them, and descriptions are compared. */

interface Plane { d: Grey; w: number; h: number; /** How much smaller it is than the picture. */ k: number }
interface Mark { x: number; y: number; v: Float32Array }
export type Pair = [number, number, number, number];

const at = (p: Plane, x: number, y: number) => { const i = Math.min(p.w - 2, Math.max(0, x | 0)), j = Math.min(p.h - 2, Math.max(0, y | 0)), a = Math.min(1, Math.max(0, x - i)), b = Math.min(1, Math.max(0, y - j)), o = j * p.w + i; return (p.d[o] * (1 - a) + p.d[o + 1] * a) * (1 - b) + (p.d[o + p.w] * (1 - a) + p.d[o + p.w + 1] * a) * b; };
const soft = (d: Grey, w: number, h: number): Grey => { const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w; t[i + x] = (d[i + Math.max(0, x - 1)] + 2 * d[i + x] + d[i + Math.min(w - 1, x + 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + x] = (t[Math.max(0, y - 1) * w + x] + 2 * t[y * w + x] + t[Math.min(h - 1, y + 1) * w + x]) / 4; return o; };
/** The picture at sizes that shrink by a third each, so that a place is found again when it is nearer or further off. */
const sizes = (d: Grey, w: number, h: number): Plane[] => { const l: Plane[] = [{ d: soft(d, w, h), w, h, k: 1 }]; while (l.length < 6 && Math.min(l.at(-1)!.w, l.at(-1)!.h) > 90) { const p = l.at(-1)!, q = 1.4, W = Math.round(p.w / q), H = Math.round(p.h / q), s = soft(p.d, p.w, p.h), o = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o[y * W + x] = at({ ...p, d: s }, (x + 0.5) * q - 0.5, (y + 0.5) * q - 0.5); l.push({ d: o, w: W, h: H, k: p.k * q }); } return l; };
/** Corners, the best one of every small square, each with which way it gets brighter in the sixteen squares around it. */
function marks(p: Plane, most: number): Mark[] {
  const { d, w, h } = p, gx = new Float32Array(w * h), gy = new Float32Array(w * h), E = 11; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; gx[o] = d[o + 1] - d[o - 1]; gy[o] = d[o + w] - d[o - w]; }
  const xx = soft(soft(gx.map((v) => v * v), w, h), w, h), yy = soft(soft(gy.map((v) => v * v), w, h), w, h), xy = soft(soft(gx.map((v, i) => v * gy[i]), w, h), w, h), q = new Float32Array(w * h); for (let i = 0; i < q.length; i++) q[i] = (xx[i] + yy[i]) / 2 - Math.sqrt(((xx[i] - yy[i]) / 2) ** 2 + xy[i] ** 2);
  const found: { x: number; y: number; q: number }[] = []; for (let y = E; y < h - E; y++) for (let x = E; x < w - E; x++) { const o = y * w + x, v = q[o]; if (v > 1.5 && v >= q[o - 1] && v > q[o + 1] && v >= q[o - w] && v > q[o + w] && v >= q[o - w - 1] && v > q[o + w + 1] && v >= q[o - w + 1] && v > q[o + w - 1]) found.push({ x, y, q: v }); }
  const cell = Math.sqrt((w * h) / most) * 2, in_ = new Map<number, number>(), out: Mark[] = [];
  for (const { x, y } of found.sort((a, b) => b.q - a.q)) {
    const c = ((y / cell) | 0) * 1000 + ((x / cell) | 0), n = in_.get(c) ?? 0; if (n >= 4) continue; in_.set(c, n + 1); const v = new Float32Array(128);
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const o = (y + j) * w + x + i, m = Math.hypot(gx[o], gy[o]); if (!m) continue; const f = Math.exp(-(i * i + j * j) / 98) * m, a = ((Math.atan2(gy[o], gx[o]) / Math.PI) * 4 + 8) % 8, u = (i + 9.5) / 4.75 - 0.5, t = (j + 9.5) / 4.75 - 0.5; for (let J = Math.floor(t); J <= Math.floor(t) + 1; J++) for (let I = Math.floor(u); I <= Math.floor(u) + 1; I++) { if (I < 0 || J < 0 || I > 3 || J > 3) continue; const s = f * (1 - Math.abs(u - I)) * (1 - Math.abs(t - J)), b = (J * 4 + I) * 8, a0 = Math.floor(a); v[b + (a0 % 8)] += s * (1 - a + a0); v[b + ((a0 + 1) % 8)] += s * (a - a0); } }
    for (let r = 0; r < 2; r++) { let s = 0; for (const e of v) s += e * e; s = Math.sqrt(s) || 1; for (let i = 0; i < 128; i++) v[i] = Math.min(r ? 9 : 0.2, v[i] / s); } out.push({ x: (x + 0.5) * p.k - 0.5, y: (y + 0.5) * p.k - 0.5, v });
  }
  return out;
}
/** Places that are the same in both pictures. A pair only counts when the pairs around it moved in much the same way. */
export function pairs(a: Grey, b: Grey, w: number, h: number): Pair[] {
  const all = (d: Grey) => sizes(d, w, h).flatMap((p) => marks(p, 900 / Math.max(1, p.k))), A = all(a), B = all(b), one = new Int32Array(A.length).fill(-1), two = new Int32Array(B.length).fill(-1), s1 = new Float32Array(A.length).fill(-1), n1 = new Float32Array(A.length).fill(-1), t1 = new Float32Array(B.length).fill(-1);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) { const p = A[i].v, q = B[j].v; let s = 0; for (let k = 0; k < 128; k += 4) s += p[k] * q[k] + p[k + 1] * q[k + 1] + p[k + 2] * q[k + 2] + p[k + 3] * q[k + 3]; if (s > s1[i]) { if (one[i] < 0 || Math.hypot(B[one[i]].x - B[j].x, B[one[i]].y - B[j].y) > 6) n1[i] = s1[i]; s1[i] = s; one[i] = j; } else if (s > n1[i] && Math.hypot(B[one[i]].x - B[j].x, B[one[i]].y - B[j].y) > 6) n1[i] = s; if (s > t1[j]) { t1[j] = s; two[j] = i; } }
  const l: Pair[] = []; for (let i = 0; i < A.length; i++) { const j = one[i]; if (j < 0 || s1[i] < 0.75 || 1 - s1[i] > 0.72 * (1 - n1[i])) continue; const back = two[j]; if (back !== i && Math.hypot(A[back].x - A[i].x, A[back].y - A[i].y) > 4) continue; l.push([A[i].x, A[i].y, B[j].x, B[j].y]); }
  return l.filter((p) => { const near = l.filter((q) => q !== p).map((q) => ({ q, d: Math.hypot(q[0] - p[0], q[1] - p[1]) })).sort((x, y) => x.d - y.d).slice(0, 10); return near.filter(({ q, d }) => Math.hypot(q[2] - q[0] - p[2] + p[0], q[3] - q[1] - p[3] + p[1]) < 5 + 0.35 * d).length >= 4; });
}
/** How the surroundings of a place moved from one picture to the other: where it went, and how it was turned and stretched. */
export function around(l: Pair[], x: number, y: number): { x: number; y: number; m: [number, number, number, number] } | null {
  let near = l.map((q) => ({ q, d: Math.hypot(q[0] - x, q[1] - y) })).sort((a, b) => a.d - b.d).slice(0, 9); if (near.length < 5) return null; const wide = near.at(-1)!.d + 8; let out: { x: number; y: number; m: [number, number, number, number] } | null = null;
  for (let r = 0; r < 3; r++) {
    let W = 0, a = 0, b = 0, c = 0, d = 0; const k = near.map(({ d }) => 1 / (1 + (d / (wide * 0.4)) ** 2)); near.forEach(({ q }, i) => { W += k[i]; a += k[i] * q[0]; b += k[i] * q[1]; c += k[i] * q[2]; d += k[i] * q[3]; }); a /= W; b /= W; c /= W; d /= W;
    // Few places close together say little about turning and stretching, so what they do not say stays as it is.
    let xx = 60, xy = 0, yy = 60, ux = 0, uy = 0, vx = 0, vy = 0; near.forEach(({ q }, i) => { const X = q[0] - a, Y = q[1] - b, U = q[2] - c - X, V = q[3] - d - Y; xx += k[i] * X * X; xy += k[i] * X * Y; yy += k[i] * Y * Y; ux += k[i] * X * U; uy += k[i] * Y * U; vx += k[i] * X * V; vy += k[i] * Y * V; }); const D = xx * yy - xy * xy, m: [number, number, number, number] = [1 + (yy * ux - xy * uy) / D, (xx * uy - xy * ux) / D, (yy * vx - xy * vy) / D, 1 + (xx * vy - xy * vx) / D], go = (X: number, Y: number) => [c + m[0] * (X - a) + m[1] * (Y - b), d + m[2] * (X - a) + m[3] * (Y - b)]; const [X, Y] = go(x, y); out = { x: X, y: Y, m };
    const off = near.map(({ q }) => { const [u, v] = go(q[0], q[1]); return Math.hypot(u - q[2], v - q[3]); }), mid = [...off].sort((p, q) => p - q)[off.length >> 1], keep = near.filter((_, i) => off[i] < Math.max(1.5, 2.5 * mid)); if (keep.length === near.length) break; if (keep.length < 4) return null; near = keep;
  }
  return out;
}
