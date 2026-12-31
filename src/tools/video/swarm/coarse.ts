import type { Net } from '../render/scene';

/** A net with fewer points: all that lie in the same cube of a grid become one. For things that are there by the hundred, and for the rays that look for them. */
const had = new WeakMap<Uint32Array, Map<number, Net>>(); let count = 1;
export const coarse = (n: Net, cubes: number): Net => {
  const all = had.get(n.tris) ?? new Map<number, Net>(); had.set(n.tris, all); const old = all.get(cubes); if (old) return old; const { x, face, tris } = n, many = x.length / 4, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < many; i++) for (let e = 0; e < 3; e++) { lo[e] = Math.min(lo[e], x[i * 4 + e]); hi[e] = Math.max(hi[e], x[i * 4 + e]); }
  const wide = Math.max(...hi.map((q, e) => q - lo[e]), 1e-9), of = new Uint32Array(many), cells = new Map<number, number>(), sum: number[] = []; for (let i = 0; i < many; i++) { let k = 0; for (let e = 0; e < 3; e++) k = k * 1024 + Math.min(cubes - 1, Math.floor(((x[i * 4 + e] - lo[e]) / wide) * cubes + 1e-4)); /* Both sides of an edge keep a way of their own to face. */ const a = [face[i * 4], face[i * 4 + 1], face[i * 4 + 2]], b = a.map(Math.abs), side = b[0] > 0.96 ? 1 : b[1] > 0.96 ? 2 : b[2] > 0.96 ? 3 : 0; k = k * 8 + (side ? side * 2 + (a[side - 1] > 0 ? 1 : 0) : 0); let c = cells.get(k); if (c === undefined) { cells.set(k, (c = cells.size)); sum.push(0, 0, 0, 0, 0, 0, 0); } of[i] = c; const o = c * 7; for (let e = 0; e < 3; e++) { sum[o + e] += x[i * 4 + e]; sum[o + 3 + e] += face[i * 4 + e]; } sum[o + 6]++; }
  const t: number[] = [], seen = new Set<string>(); for (let i = 0; i < tris.length; i += 3) { const [a, b, c] = [of[tris[i]], of[tris[i + 1]], of[tris[i + 2]]]; if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((p, q) => p - q).join(); if (seen.has(k)) continue; seen.add(k); t.push(a, b, c); }
  const m = cells.size, X = new Float32Array(m * 4).fill(1), F = new Float32Array(m * 4); for (let i = 0; i < m; i++) { const o = i * 7, l = Math.hypot(sum[o + 3], sum[o + 4], sum[o + 5]) || 1; for (let e = 0; e < 3; e++) { X[i * 4 + e] = sum[o + e] / sum[o + 6]; F[i * 4 + e] = sum[o + 3 + e] / l; } }
  const made: Net = { x: X, face: F, tris: Uint32Array.from(t), made: ++count, moved: 0 }; all.set(cubes, made); return made;
};
/** The finest of these with no more than so many points. */
export const within = (n: Net, points: number): Net => { if (n.x.length / 4 <= points) return n; for (const c of [24, 16, 12, 9, 7, 5, 4, 3]) { const k = coarse(n, c); if (k.x.length / 4 <= points) return k; } return coarse(n, 2); };
