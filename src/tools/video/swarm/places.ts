import type { Net, V3 } from '../render/scene';

/** Places spread evenly over the skin of a net, in an order in which any run of them lies far apart. Which triangle and where in it stays the same while the net bends, so a place on a sheet goes along with it.
 *  Eight numbers each: where it is, how large the whole skin is, which way it faces there, and nothing. */
interface Spots { made: number; moved: number; tri: Uint32Array; u: Float32Array; d: Float32Array }
const had = new WeakMap<Uint32Array, Map<number, Spots>>();
const HALF = Math.pow(2, -32), flip = (k: number, bits: number) => { let to = 0; for (let b = 0; b < bits; b++) if (k & (1 << b)) to |= 1 << (bits - 1 - b); return to; };
export const placesOn = (n: Net, bits = 11): Float32Array => {
  const many = 1 << bits, { x, tris: t, face } = n, all = had.get(t) ?? new Map<number, Spots>(); had.set(t, all); let s = all.get(bits); if (s && s.made === n.made && s.moved === n.moved) return s.d;
  if (!s || s.made !== n.made) { const count = t.length / 3, sum = new Float64Array(count); let area = 0; for (let i = 0; i < count; i++) sum[i] = area += size(x, t, i); s = { made: n.made, moved: -1, tri: new Uint32Array(many), u: new Float32Array(many * 2), d: new Float32Array(many * 8) }; for (let k = 0, i = 0; k < many; k++) { const at = ((k + 0.5) / many) * area; while (i < count - 1 && sum[i] < at) i++; const to = flip(k, bits); s.tri[to] = i; s.u[to * 2] = Math.sqrt(((Math.imul(k, 3242174889) >>> 0) * HALF + 0.5) % 1); s.u[to * 2 + 1] = ((Math.imul(k, 2447445414) >>> 0) * HALF + 0.5) % 1; } all.set(bits, s); }
  s.moved = n.moved; const d = s.d; let area = 0; for (let i = 0; i < t.length / 3; i++) area += size(x, t, i);
  for (let k = 0; k < many; k++) { const i = s.tri[k] * 3, a = t[i] * 4, b = t[i + 1] * 4, c = t[i + 2] * 4, r = s.u[k * 2], q = s.u[k * 2 + 1], u = 1 - r, v = r * (1 - q), w = r * q, m: V3 = [0, 0, 0]; for (let e = 0; e < 3; e++) { d[k * 8 + e] = u * x[a + e] + v * x[b + e] + w * x[c + e]; m[e] = u * face[a + e] + v * face[b + e] + w * face[c + e]; } const l = Math.hypot(...m) || 1; d[k * 8 + 3] = area; for (let e = 0; e < 3; e++) d[k * 8 + 4 + e] = m[e] / l; }
  return d;
};
const size = (x: Float32Array, t: Uint32Array, i: number) => { const a = t[i * 3] * 4, b = t[i * 3 + 1] * 4, c = t[i * 3 + 2] * 4, p = x[b] - x[a], q = x[b + 1] - x[a + 1], r = x[b + 2] - x[a + 2], u = x[c] - x[a], v = x[c + 1] - x[a + 1], w = x[c + 2] - x[a + 2]; return Math.hypot(q * w - r * v, r * u - p * w, p * v - q * u) / 2; };
