/** Works out how the camera moved from a video alone. Many small spots are followed through all pictures, and then one set of places in space and one path of the camera are looked for that explain all of them at once. */
import { filled, refine, thinned, unzoomed } from './refine';
import { merit, stood, zooms } from './zoom';
import { around, pairs, type Pair as Jump } from './leap';
import { goTo } from './track';

export const WIDE = 512;
export interface Path { /** The first picture it was seen in. */ from: number; /** x and y for each picture after that, as shares of the picture's width, counted from its middle. */ at: number[] }
export type Grey = Float32Array; interface Level { d: Grey; w: number; h: number }
export type M3 = [number, number, number, number, number, number, number, number, number]; export type V3 = [number, number, number];
export interface Shot { r: M3; t: V3; /** How many times as long the lens is as in the first picture. Only in a film with a zoom. */ z?: number }
export interface Point { id: number; p: V3 }
export interface Solved { /** Seconds of the file, one for each picture. */ /** How long one picture of the film lasts, where that is always the same. */ every?: number; times: number[]; shots: Shot[]; points: Point[]; paths: Path[]; /** Distance of the lens in widths of the picture. */ focal: number; /** How much the lens bends straight lines, see `refine`. */ bend?: number; /** Whether the film itself tells how long the lens is. */ told?: boolean; /** Height against width. */ high: number; /** How far off the points are, in pixels of a Full HD picture. */ error: number; /** The camera only turned, so nothing is known about depth. */ turns: boolean }

/* Following spots */
const half = (a: Level): Level => { const w = a.w >> 1, h = a.h >> 1, d = new Float32Array(w * h), at = (x: number, y: number) => a.d[Math.min(a.h - 1, Math.max(0, y)) * a.w + Math.min(a.w - 1, Math.max(0, x))]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) s += at(2 * x + i, 2 * y + j) * (i === -1 || i === 2 ? 1 : 3) * (j === -1 || j === 2 ? 1 : 3); d[y * w + x] = s / 64; } return { d, w, h }; };
export const pyramid = (d: Grey, w: number, h: number): Level[] => { const l = [{ d, w, h }]; while (l.length < 4 && l.at(-1)!.w > 60) l.push(half(l.at(-1)!)); return l; };
const look = ({ d, w }: Level, x: number, y: number) => { const i = x | 0, j = y | 0, a = x - i, b = y - j, o = j * w + i; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + w] * (1 - a) + d[o + w + 1] * a) * b; };
const R = 7, SIDE = 2 * R + 1, N = SIDE * SIDE, T = new Float32Array(N), GX = new Float32Array(N), GY = new Float32Array(N);
/** Moves a spot of picture `a` to where it is in picture `b`, starting from a guess. Gives nothing where it does not settle. With `m` the spot is known to be turned and stretched in `b`. */
function step(a: Level, b: Level, x: number, y: number, gx: number, gy: number, rounds: number, m?: [number, number, number, number]): [number, number, number] | null {
  if (x < R + 1 || y < R + 1 || x > a.w - R - 3 || y > a.h - R - 3) return null; let xx = 0, xy = 0, yy = 0, mean = 0, k = 0;
  if (m) { const D = m[0] * m[3] - m[1] * m[2]; if (!(D > 0.2)) return null; const p = m[3] / D, q = -m[1] / D, r = -m[2] / D, t = m[0] / D, far = R * 1.5 * (Math.max(Math.abs(p) + Math.abs(q), Math.abs(r) + Math.abs(t))) + 2; if (x < far || y < far || x > a.w - far - 2 || y > a.h - far - 2) return null; const see = (i: number, j: number) => look(a, x + p * i + q * j, y + r * i + t * j); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++, k++) { T[k] = see(i, j); mean += T[k]; GX[k] = (see(i + 1, j) - see(i - 1, j)) / 2; GY[k] = (see(i, j + 1) - see(i, j - 1)) / 2; xx += GX[k] ** 2; yy += GY[k] ** 2; xy += GX[k] * GY[k]; } }
  else for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++, k++) { const X = x + i, Y = y + j; T[k] = look(a, X, Y); mean += T[k]; GX[k] = (look(a, X + 1, Y) - look(a, X - 1, Y)) / 2; GY[k] = (look(a, X, Y + 1) - look(a, X, Y - 1)) / 2; xx += GX[k] ** 2; yy += GY[k] ** 2; xy += GX[k] * GY[k]; }
  mean /= N; const det = xx * yy - xy * xy; if (det < 1) return null; let q = 0;
  for (let n = 0; n < rounds; n++) {
    if (gx < R + 1 || gy < R + 1 || gx > b.w - R - 3 || gy > b.h - R - 3) return null; let mean2 = 0, ex = 0, ey = 0; const V = new Float32Array(N); k = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++, k++) { V[k] = look(b, gx + i, gy + j); mean2 += V[k]; } mean2 /= N; q = 0; for (k = 0; k < N; k++) { const e = T[k] - mean - V[k] + mean2; ex += e * GX[k]; ey += e * GY[k]; q += e * e; }
    const dx = (yy * ex - xy * ey) / det, dy = (xx * ey - xy * ex) / det; gx += dx; gy += dy; if (Math.abs(dx) + Math.abs(dy) < 0.01) break;
  }
  let var1 = 0; for (k = 0; k < N; k++) var1 += (T[k] - mean) ** 2; return [gx, gy, 1 - q / Math.max(1, var1)];
}
/** The same over several sizes of the picture, so that fast movement is found too. */
const chase = (a: Level[], b: Level[], x: number, y: number, vx: number, vy: number) => { let gx = x + vx, gy = y + vy, out: [number, number, number] | null = null; for (let l = a.length - 1; l >= 0; l--) { const k = 2 ** l, at = (v: number) => (v + 0.5) / k - 0.5; out = step(a[l], b[l], at(x), at(y), at(gx), at(gy), l ? 8 : 14); if (out) { gx = (out[0] + 0.5) * k - 0.5; gy = (out[1] + 0.5) * k - 0.5; } else if (!l) return null; } return out; };
interface Live { path: Path; x: number; y: number; vx: number; vy: number; /** The picture and the place it is compared with, so that small errors do not add up. */ home: Level; hx: number; hy: number }
/** Follows spots through the pictures it is handed. */
export function spotter(high: number, most = 180, within?: (x: number, y: number) => boolean, /** How much detail a spot needs. */ least = 700) {
  const paths: Path[] = []; let live: Live[] = [], was: Level[] | null = null, k = 0, /** How the spots went last. */ flow: Jump[] = [];
  const share = (x: number, y: number, w: number, h: number) => [(x + 0.5 - w / 2) / w, (y + 0.5 - h / 2) / w];
  const plant = (a: Level) => {
    const cell = Math.sqrt((a.w * a.h) / most), cols = Math.ceil(a.w / cell), rows = Math.ceil(a.h / cell), full = new Uint8Array(cols * rows), best: ({ x: number; y: number; q: number } | undefined)[] = []; for (const l of live) full[Math.min(rows - 1, (l.y / cell) | 0) * cols + Math.min(cols - 1, (l.x / cell) | 0)] = 1;
    for (let y = R + 3; y < a.h - R - 4; y += 2) for (let x = R + 3; x < a.w - R - 4; x += 2) { const c = ((y / cell) | 0) * cols + ((x / cell) | 0); if (full[c] || (within && !within((x + 0.5 - a.w / 2) / a.w, (y + 0.5 - a.h / 2) / a.w))) continue; let xx = 0, yy = 0, xy = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const o = (y + j) * a.w + x + i, dx = a.d[o + 1] - a.d[o - 1], dy = a.d[o + a.w] - a.d[o - a.w]; xx += dx * dx; yy += dy * dy; xy += dx * dy; } const q = (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy); if (q > least && q > (best[c]?.q ?? 0)) best[c] = { x, y, q }; }
    for (const b of best) if (b && !live.some((l) => Math.hypot(l.x - b.x, l.y - b.y) < cell * 0.5)) { const path: Path = { from: k, at: share(b.x, b.y, a.w, a.h) }; paths.push(path); live.push({ path, x: b.x, y: b.y, vx: 0, vy: 0, home: a, hx: b.x, hy: b.y }); }
  };
  return { paths, next(d: Grey, w: number) {
    const now = pyramid(d, w, Math.round(w * high)), a = now[0];
    if (was) { const old = was, before = live, stood = new Map(live.map((l) => [l, [l.x, l.y]])); if (flow.length >= 12) for (const l of live) if (l.path.at.length === 2) { const g = around(flow, l.x, l.y); if (g) { l.vx = g.x - l.x; l.vy = g.y - l.y; } } live = live.filter((l) => {
      const f = chase(old, now, l.x, l.y, l.vx, l.vy) ?? chase(old, now, l.x, l.y, 0, 0); if (!f || f[2] < 0.55) return false; const b = chase(now, old, f[0], f[1], l.x - f[0], l.y - f[1]); if (!b || Math.hypot(b[0] - l.x, b[1] - l.y) > 0.8) return false;
      let [x, y] = f; const fine = step(l.home, a, l.hx, l.hy, x, y, 14); if (fine && fine[2] > 0.72 && Math.hypot(fine[0] - x, fine[1] - y) < 2) { x = fine[0]; y = fine[1]; } if (!fine || fine[2] < 0.82) { l.home = a; l.hx = x; l.hy = y; }
      if (x < R + 2 || y < R + 2 || x > a.w - R - 4 || y > a.h - R - 4) return false; l.vx = x - l.x; l.vy = y - l.y; l.x = x; l.y = y; l.path.at.push(...share(x, y, a.w, a.h)); return true; });
      if (!within) {
        // In a film with few pictures a second, near things jump and grow from one to the next. What was lost is looked for where the ones around it went, turned and stretched like them. Most of them gone at once is a gap in the film, or a whip of the camera: then the whole picture is searched.
        const find = (l2: Jump[]) => { const kept = new Set(live); if (l2.length >= 12) for (const l of before) { if (kept.has(l)) continue; const [x0, y0] = stood.get(l)!, g = around(l2, x0, y0), f = g && step(old[0], a, x0, y0, g.x, g.y, 20, g.m); if (!f || f[2] < 0.7 || Math.hypot(f[0] - g.x, f[1] - g.y) > 5) continue; const [x, y] = f; if (x < R + 2 || y < R + 2 || x > a.w - R - 4 || y > a.h - R - 4) continue; l.vx = x - x0; l.vy = y - y0; l.x = l.hx = x; l.y = l.hy = y; l.home = a; l.path.at.push(...share(x, y, a.w, a.h)); live.push(l); } };
        const went = (): Jump[] => live.map((l) => { const q = stood.get(l)!; return [q[0], q[1], l.x, l.y]; }); if (live.length < before.length) find(went()); if (before.length >= 40 && live.length < before.length * 0.5) { find(pairs(old[0].d, a.d, a.w, a.h)); find(went()); } flow = went();
      } }
    if (!k || (!within && live.length < most * 0.75) || k % 5 === 0) plant(a); was = now; k++; return live.length;
  } };
}

/* Small sums */
export const turned = (r: M3, p: V3): V3 => [r[0] * p[0] + r[1] * p[1] + r[2] * p[2], r[3] * p[0] + r[4] * p[1] + r[5] * p[2], r[6] * p[0] + r[7] * p[1] + r[8] * p[2]];
export const back = (r: M3, p: V3): V3 => [r[0] * p[0] + r[3] * p[1] + r[6] * p[2], r[1] * p[0] + r[4] * p[1] + r[7] * p[2], r[2] * p[0] + r[5] * p[1] + r[8] * p[2]];
export const times = (a: M3, b: M3): M3 => { const o = [] as number[]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return o as M3; };
export const spin = (x: number, y: number, z: number): M3 => { const a = Math.hypot(x, y, z); if (a < 1e-12) return [1, -z, y, z, 1, -x, -y, x, 1]; const c = Math.cos(a), s = Math.sin(a), k = 1 - c; x /= a; y /= a; z /= a; return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k]; };
/** Solves a square set of sums that is the same mirrored at its diagonal. */
export function cholesky(A: Float64Array, b: Float64Array, n: number): boolean {
  // Pictures far apart share no spots, so each row begins with a lot of nothing.
  const from = new Int32Array(n); for (let i = 0; i < n; i++) { let k = 0; while (k < i && !A[i * n + k]) k++; from[i] = k; }
  for (let i = 0; i < n; i++) { const p = i * n; for (let j = from[i]; j < i; j++) { const q = j * n; let s = A[p + j], k = Math.max(from[i], from[j]), z = 0; for (; k < j - 3; k += 4) z += A[p + k] * A[q + k] + A[p + k + 1] * A[q + k + 1] + A[p + k + 2] * A[q + k + 2] + A[p + k + 3] * A[q + k + 3]; for (; k < j; k++) z += A[p + k] * A[q + k]; s -= z; A[p + j] = s / A[q + j]; } let d = A[p + i]; for (let k = from[i]; k < i; k++) d -= A[p + k] ** 2; if (!(d > 1e-18)) return false; A[p + i] = Math.sqrt(d); }
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i * n + k] * b[k]; b[i] = s / A[i * n + i]; } for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[k * n + i] * b[k]; b[i] = s / A[i * n + i]; } return true;
}
interface Obs { c: number; p: number; u: number; v: number }
/** How much a lens that is unlike the usual ones speaks against an answer. Where the pictures tell the lens this counts for nothing; flat walls and sideways slides do not tell it. */
const ODD = 6e-8, odd = (f: number, usual: number) => ODD * Math.log(f / usual) ** 2;
const LIMIT = 0.0016; // beyond this a point counts less: it may sit on something that moves by itself
const REST: Shot = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
export const project = (s: Shot, p: V3, f: number): [number, number, number] => { const q = turned(s.r, p), z = q[2] + s.t[2]; return [(f * (q[0] + s.t[0])) / z, (f * (q[1] + s.t[1])) / z, z]; };
const cost = (cams: Shot[], pts: V3[], obs: Obs[], f: number) => { let s = 0; for (const o of obs) { const [u, v, z] = project(cams[o.c], pts[o.p], f); if (z < 1e-3) { s += 40 * LIMIT * LIMIT; continue; } const e = Math.hypot(u - o.u, v - o.v); s += e < LIMIT ? e * e : 2 * LIMIT * e - LIMIT * LIMIT; } return s; };

/** Moves cameras, points and the lens until they fit what was seen as well as they can. The first camera stays. `turns`: cameras only turn. `alone`: points stay. */
function bundle(cams: Shot[], pts: V3[], obs: Obs[], f: number, { rounds = 15, lens = false, turns = false, alone = false, usual = 0 }): { cams: Shot[]; pts: V3[]; f: number; e: number } {
  const D = turns ? 3 : 6, held = alone ? 0 : 1, n = (cams.length - held) * D + (lens ? 1 : 0), F = n - 1, prior = (x: number) => (usual ? obs.length * odd(x, usual) : 0); let e = cost(cams, pts, obs, f) + prior(f), damp = 1e-3; const by: Obs[][] = pts.map(() => []); for (const o of obs) by[o.p].push(o);
  for (let round = 0; round < rounds && n; round++) {
    const S = new Float64Array(n * n), g = new Float64Array(n), keep: { inv: number[]; b: number[]; w: [number, Float64Array][] }[] = [];
    pts.forEach((p, pi) => {
      const V = [0, 0, 0, 0, 0, 0], b = [0, 0, 0], W = new Map<number, Float64Array>(), wf = new Float64Array(3);
      for (const o of by[pi]) {
        const { r, t } = cams[o.c], q = turned(r, p), X = q[0] + t[0], Y = q[1] + t[1], Z = q[2] + t[2]; if (Z < 1e-3) continue; const u = (f * X) / Z, v = (f * Y) / Z, eu = o.u - u, ev = o.v - v, far = Math.hypot(eu, ev), k = far < LIMIT ? 1 : LIMIT / far, iz = f / Z, a: V3 = [iz, 0, -u / Z], c: V3 = [0, iz, -v / Z];
        const ja = [a[2] * q[1] - a[1] * q[2], a[0] * q[2] - a[2] * q[0], a[1] * q[0] - a[0] * q[1], ...a], jc = [c[2] * q[1] - c[1] * q[2], c[0] * q[2] - c[2] * q[0], c[1] * q[0] - c[0] * q[1], ...c], fa = X / Z, fc = Y / Z, i0 = (o.c - held) * D, mine = i0 >= 0;
        if (mine) for (let i = 0; i < D; i++) { g[i0 + i] += k * (ja[i] * eu + jc[i] * ev); for (let j = 0; j <= i; j++) S[(i0 + i) * n + i0 + j] += k * (ja[i] * ja[j] + jc[i] * jc[j]); if (lens) S[F * n + i0 + i] += k * (fa * ja[i] + fc * jc[i]); } if (lens) { g[F] += k * (fa * eu + fc * ev); S[F * n + F] += k * (fa * fa + fc * fc); }
        if (alone) continue; const pa = back(r, a), pc = back(r, c); for (let i = 0; i < 3; i++) b[i] += k * (pa[i] * eu + pc[i] * ev); V[0] += k * (pa[0] ** 2 + pc[0] ** 2); V[1] += k * (pa[0] * pa[1] + pc[0] * pc[1]); V[2] += k * (pa[0] * pa[2] + pc[0] * pc[2]); V[3] += k * (pa[1] ** 2 + pc[1] ** 2); V[4] += k * (pa[1] * pa[2] + pc[1] * pc[2]); V[5] += k * (pa[2] ** 2 + pc[2] ** 2);
        if (mine) { const w = W.get(i0) ?? new Float64Array(D * 3); for (let i = 0; i < D; i++) for (let j = 0; j < 3; j++) w[i * 3 + j] += k * (ja[i] * pa[j] + jc[i] * pc[j]); W.set(i0, w); } if (lens) for (let j = 0; j < 3; j++) wf[j] += k * (fa * pa[j] + fc * pc[j]);
      }
      if (alone) return; const m = damp * (V[0] + V[3] + V[5]) / 3 + 1e-9, A = V[0] + m, B = V[1], C = V[2], E = V[3] + m, G = V[4], H = V[5] + m, c0 = E * H - G * G, c1 = C * G - B * H, c2 = B * G - C * E, det = A * c0 + B * c1 + C * c2, inv = det ? [c0 / det, c1 / det, c2 / det, (A * H - C * C) / det, (B * C - A * G) / det, (A * E - B * B) / det] : [0, 0, 0, 0, 0, 0], w: [number, Float64Array][] = [...W]; if (lens) w.push([F, wf]); w.sort((x, y) => x[0] - y[0]); keep[pi] = { inv, b, w };
      const mul = (x: number, y: number, z: number) => [inv[0] * x + inv[1] * y + inv[2] * z, inv[1] * x + inv[3] * y + inv[4] * z, inv[2] * x + inv[4] * y + inv[5] * z];
      for (let s = 0; s < w.length; s++) { const [i0, wi] = w[s]; for (let i = 0; i < wi.length / 3; i++) { const y = mul(wi[i * 3], wi[i * 3 + 1], wi[i * 3 + 2]); g[i0 + i] -= y[0] * b[0] + y[1] * b[1] + y[2] * b[2]; const row = (i0 + i) * n; for (let q = 0; q <= s; q++) { const [j0, wj] = w[q]; for (let j = 0; j < wj.length / 3; j++) if (j0 + j <= i0 + i) S[row + j0 + j] -= y[0] * wj[j * 3] + y[1] * wj[j * 3 + 1] + y[2] * wj[j * 3 + 2]; } } }
    });
    if (lens && usual) { g[F] -= (obs.length * ODD * Math.log(f / usual)) / f; S[F * n + F] += (obs.length * ODD) / f ** 2; }
    let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, S[i * n + i]); for (let i = 0; i < n; i++) S[i * n + i] += damp * Math.abs(S[i * n + i]) + 1e-9 * top + 1e-12;
    if (!cholesky(S, g, n)) { damp = Math.min(1e6, damp * 10); continue; }
    const cams2 = cams.map((c, i): Shot => { const o = (i - held) * D; return o < 0 ? c : { r: times(spin(g[o], g[o + 1], g[o + 2]), c.r), t: turns ? c.t : [c.t[0] + g[o + 3], c.t[1] + g[o + 4], c.t[2] + g[o + 5]] }; }), f2 = lens ? Math.min(8, Math.max(0.3, f + g[F])) : f;
    const pts2 = alone ? pts : pts.map((p, i): V3 => { const { inv, b, w } = keep[i], q = [...b]; for (const [o, m] of w) for (let k = 0; k < m.length / 3; k++) for (let j = 0; j < 3; j++) q[j] -= m[k * 3 + j] * g[o + k]; return [p[0] + inv[0] * q[0] + inv[1] * q[1] + inv[2] * q[2], p[1] + inv[1] * q[0] + inv[3] * q[1] + inv[4] * q[2], p[2] + inv[2] * q[0] + inv[4] * q[1] + inv[5] * q[2]]; });
    const e2 = cost(cams2, pts2, obs, f2) + prior(f2); if (e2 < e) { const small = (e - e2) / e < 1e-5; cams = cams2; pts = pts2; f = f2; e = e2; damp = Math.max(1e-8, damp / 5); if (small) break; } else { damp *= 8; if (damp > 1e7) break; }
  }
  return { cams, pts, f, e };
}

/** Where the lines of sight to a spot meet, and how wide the angle between them is. */
function meet(l: { s: Shot; u: number; v: number }[], f: number): { p: V3; wide: number } | null {
  const A = [0, 0, 0, 0, 0, 0], b = [0, 0, 0], ds: V3[] = []; for (const { s, u, v } of l) { const q = Math.hypot(u / f, v / f, 1), d = back(s.r, [u / f / q, v / f / q, 1 / q]), c = back(s.r, [-s.t[0], -s.t[1], -s.t[2]]); ds.push(d); const m = [1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2], 1 - d[1] * d[1], -d[1] * d[2], 1 - d[2] * d[2]]; for (let i = 0; i < 6; i++) A[i] += m[i]; b[0] += m[0] * c[0] + m[1] * c[1] + m[2] * c[2]; b[1] += m[1] * c[0] + m[3] * c[1] + m[4] * c[2]; b[2] += m[2] * c[0] + m[4] * c[1] + m[5] * c[2]; }
  const c0 = A[3] * A[5] - A[4] ** 2, c1 = A[2] * A[4] - A[1] * A[5], c2 = A[1] * A[4] - A[2] * A[3], det = A[0] * c0 + A[1] * c1 + A[2] * c2; if (Math.abs(det) < 1e-12) return null;
  const p: V3 = [(c0 * b[0] + c1 * b[1] + c2 * b[2]) / det, (c1 * b[0] + (A[0] * A[5] - A[2] ** 2) * b[1] + (A[1] * A[2] - A[0] * A[4]) * b[2]) / det, (c2 * b[0] + (A[1] * A[2] - A[0] * A[4]) * b[1] + (A[0] * A[3] - A[1] ** 2) * b[2]) / det]; let wide = 0; for (const d of ds) wide = Math.max(wide, Math.acos(Math.min(1, d[0] * ds[0][0] + d[1] * ds[0][1] + d[2] * ds[0][2]))); return { p, wide };
}
const median = (l: number[]) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0), spaced = (a: number, b: number, n: number) => { const l = new Set<number>(); for (let i = 0; i < n; i++) l.add(Math.round(a + ((b - a) * i) / Math.max(1, n - 1))); return [...l]; };
const LENSES = [0.6, 0.8, 1.05, 1.4, 1.9, 2.8];

export const seen = (p: Path, k: number): [number, number] | null => { const i = (k - p.from) * 2; return i >= 0 && i < p.at.length ? [p.at[i], p.at[i + 1]] : null; };
/** How many pictures the start of an answer is made from: as far as most spots stay in view, or until they moved a good way. */
const reach = (paths: Path[], count: number, keep = 0.4) => { const common = (a: number, b: number) => paths.filter((p) => p.at.length >= 8 && seen(p, a) && seen(p, b)); let end = 0; const many = common(0, 1).length; for (let k = 1; k < count; k++) { const l = common(0, k); if (l.length < 24 || (k > 8 && l.length < many * keep)) break; end = k; if (median(l.map((p) => { const a = seen(p, 0)!, b = seen(p, k)!; return Math.hypot(a[0] - b[0], a[1] - b[1]); })) > 0.26) break; } return end; };

/** Spots that stand still in the picture while the rest streams past them: the bonnet of the car that films, a dashboard, a logo. Things straight ahead or far away stand still as well, but near the place that everything else streams away from. */
export function held(paths: Path[], count: number): Set<number> {
  const l = paths.map((p, id) => { const m = p.at.length >> 1; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < m; i++) { a = Math.min(a, p.at[i * 2]); b = Math.max(b, p.at[i * 2]); c = Math.min(c, p.at[i * 2 + 1]); d = Math.max(d, p.at[i * 2 + 1]); } return { p, id, m, x: p.at[(m >> 1) * 2], y: p.at[(m >> 1) * 2 + 1], span: Math.hypot(b - a, d - c) }; });
  const going = l.filter((q) => q.m >= Math.max(8, count * 0.08) && q.span > 0.04), stays = l.filter((q) => q.m >= Math.max(12, count * 0.12) && q.span < 0.012); if (stays.length < 3 || going.length < stays.length) return new Set();
  let a = 0, b = 0, c = 0, u = 0, v = 0; for (const q of going) { const x = q.p.at[0], y = q.p.at[1], dx = q.p.at[q.m * 2 - 2] - x, dy = q.p.at[q.m * 2 - 1] - y, n = Math.hypot(dx, dy) || 1, i = -dy / n, j = dx / n, k = i * x + j * y; a += i * i; b += i * j; c += j * j; u += i * k; v += j * k; }
  const D = a * c - b * b, one = D > 0.02 * (a + c) ** 2, x0 = (c * u - b * v) / D, y0 = (a * v - b * u) / D, off = (q: { x: number; y: number }) => (one ? Math.hypot(q.x - x0, q.y - y0) : 9), near = median(going.map(off)) * 0.8, sure = stays.filter((q) => off(q) > near); if (sure.length < 3) return new Set();
  return new Set(l.filter((q) => sure.filter((o) => Math.hypot(o.x - q.x, o.y - q.y) < 0.09 && Math.abs(o.y - q.y) < 0.03).length >= 2).map((q) => q.id));
}

interface Look { s: Shot; u: number; v: number }
/** The place in space that fits best to how a spot was seen: near, or so far away that only turning moves it in the picture. `e` is how far off that is, in the middle. */
export function spot(l: Look[], f: number, far: number): { p: V3; e: number } {
  const off = (p: V3) => { let s = 0; for (const o of l) { const [u, v, z] = project(o.s, p, f); if (z < far * 1e-5) return 1; s += (u - o.u) ** 2 + (v - o.v) ** 2; } return Math.sqrt(s / l.length); }, m = meet(l, f), a = m ? off(m.p) : 1, o = l[0], d = back(o.s.r, [(o.u / f) * far, (o.v / f) * far, far]), b = off(d); return a <= b ? { p: m?.p ?? d, e: a } : { p: d, e: b };
}
/** How far away a thing is that does not show the camera moving. A camera that only turns has everything at one distance. */
export const away = (cams: Shot[]) => { const x = Math.max(0, ...cams.map((s) => Math.hypot(...s.t))); return x < 1e-6 ? 1 : x * 300; };
/** Up to so many looks at a spot, spread over the pictures that have a camera. */
export const looks = (p: Path, shots: Shot[], most: number): Look[] => { const last = Math.min(shots.length, p.from + (p.at.length >> 1)) - 1, l: Look[] = []; if (last < p.from) return l; const step = Math.max(1, (last - p.from) / (most - 1)); for (let j = p.from; j <= last + 0.01; j += step) { const k = Math.round(j), q = seen(p, k); if (q && shots[k]) l.push({ s: shots[k], u: q[0], v: q[1] }); } return l; };

/** The start of an answer: where the camera was in some of the pictures, and the spots that agree with it. */
interface Lead { frames: number[]; cams: Shot[]; f: number; pts: Map<number, V3>; /** Spots that do not agree. */ out: number[]; /** How much of the picture agrees. */ share: number }
/** Tells the scene from things that move by themselves. A few spots are taken at random, the camera is worked out from them alone, and it is counted how many of the others agree. The answer that most of the picture agrees with is the scene. */
/** How far a spot may be off: more when it goes a long way, since no lens is as straight as this one. */
export const slackOf = (l: { u: number; v: number }[]) => { let a = 9, b = -9, c = 9, d = -9; for (const { u, v } of l) { a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); } return Math.hypot(b - a, d - c); };
function lead(paths: Path[], end: number, usual: number): Lead | null {
  const N = 8, frames = spaced(0, end, N), l = paths.flatMap((p, id) => { if (p.at.length < 8) return []; const q = frames.flatMap((k, c) => { const x = seen(p, k); return x ? [{ c, u: x[0], v: x[1] }] : []; }); return q.length > N * 0.6 ? [{ id, q }] : []; }); if (frames.length < 5 || l.length < 16) return null;
  const cellOf = (q: { u: number; v: number }) => Math.floor((q.u + 0.5) * 8) * 100 + Math.floor((q.v + 1) * 8), full = new Map<number, number[]>(); l.forEach((x, i) => { const c = cellOf(x.q[x.q.length >> 1]); full.set(c, [...(full.get(c) ?? []), i]); }); if (full.size < 7) return null;
  // A thing with a lot of detail on it has many spots, but hardly counts for more than its place in the picture.
  const weigh = l.map((x) => 1 / Math.sqrt(full.get(cellOf(x.q[x.q.length >> 1]))!.length)), all = weigh.reduce((a, b) => a + b, 0), cells = [...full.values()], NEAR = LIMIT * 0.5, span = l.map((x) => slackOf(x.q)), EDGE = (i: number) => 1.5 * (NEAR + 0.025 * span[i]); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  type Fit = { cams: Shot[]; f: number; pts: V3[]; e: number[]; s: number };
  const fit = (cams: Shot[], f: number): Fit => { const far = away(cams), all1 = l.map(({ q }) => spot(q.map(({ u, v, c }) => ({ s: cams[c], u, v })), f, far)), e = all1.map((x) => x.e); return { cams, f, pts: all1.map((x) => x.p), e, s: e.reduce((s, x, i) => s + weigh[i] * Math.min(1, (x / (NEAR + 0.025 * span[i])) ** 2), 0) / all }; };
  let best: Fit | null = null; const take = (x: Fit) => { if (!best || x.s < best.s) best = x; }, obsOf = (some: number[]) => some.flatMap((i, p) => l[i].q.map((o) => ({ ...o, p })));
  // For every direction the camera may have gone, the lines on which the spots must move are known but for a small turn, and three spots give that turn. So all directions can be tried, and the best few are worked out in full.
  const pairs = l.flatMap(({ q }, i) => (!q[0].c && q[q.length - 1].c === frames.length - 1 ? [{ i, a: q[0], b: q[q.length - 1], w: weigh[i] }] : [])), guesses: { way: V3; w: V3; f: number; s: number }[] = []; if (pairs.length < 12) return null;
  const group = new Map<number, number[]>(); pairs.forEach((p, k) => { const c = cellOf(p.a); group.set(c, [...(group.get(c) ?? []), k]); }); const boxes = [...group.values()], total = pairs.reduce((a, b) => a + b.w, 0); if (boxes.length < 5) return null;
  for (const f of [1, 0.75, 1.35, 1.8].map((x) => usual * x)) {
    const rays = pairs.map(({ a, b }) => [unit([a.u / f, a.v / f, 1]), unit([b.u / f, b.v / f, 1])] as const), slack = NEAR / f;
    const line = (T: V3, k: number): [V3, number] => { const [x, y] = rays[k], c = cross(x, cross(y, T)); return [c, -dot(y, cross(T, x))]; };
    const good = (T: V3, w: V3, loose: number) => { let s = 0; for (let k = 0; k < rays.length; k++) { const [x, y] = rays[k], z = unit([x[0] + w[1] * x[2] - w[2] * x[1], x[1] + w[2] * x[0] - w[0] * x[2], x[2] + w[0] * x[1] - w[1] * x[0]]), m = [y[0] - z[0], y[1] - z[1], y[2] - z[2]] as V3, q = dot(T, z), t: V3 = [T[0] - q * z[0], T[1] - q * z[1], T[2] - q * z[2]], n = Math.hypot(...t) || 1e-9, along_ = dot(m, t) / n, side = Math.sqrt(Math.max(0, dot(m, m) - along_ * along_)); const room = slack + loose * Math.hypot(...m), e = (side / room) ** 2 + (along_ > 0 ? (along_ / room) ** 2 : 0); if (e < 1) s += pairs[k].w * (1 - e); } return s / total; };
    // What is far away only shows the turn, so the turns that many spots agree on come first.
    const turnsBy = (k: number, w: V3) => { const [x, y] = rays[k]; return Math.hypot(y[0] - x[0] - w[1] * x[2] + w[2] * x[1], y[1] - x[1] - w[2] * x[0] + w[0] * x[2], y[2] - x[2] - w[0] * x[1] + w[1] * x[0]); };
    const solve3 = (M: number[], b: V3): V3 | null => { const [A, B, C, D, E, F] = M, c0 = D * F - E * E, c1 = C * E - B * F, c2 = B * E - C * D, d = A * c0 + B * c1 + C * c2; return Math.abs(d) < 1e-15 ? null : [(c0 * b[0] + c1 * b[1] + c2 * b[2]) / d, (c1 * b[0] + (A * F - C * C) * b[1] + (B * C - A * E) * b[2]) / d, (c2 * b[0] + (B * C - A * E) * b[1] + (A * D - B * B) * b[2]) / d]; };
    const turnOf = (ks: number[]): V3 | null => { const M = [0, 0, 0, 0, 0, 0], b: V3 = [0, 0, 0]; for (const k of ks) { const [x, y] = rays[k], c = cross(x, y); M[0] += 1 - x[0] * x[0]; M[1] -= x[0] * x[1]; M[2] -= x[0] * x[2]; M[3] += 1 - x[1] * x[1]; M[4] -= x[1] * x[2]; M[5] += 1 - x[2] * x[2]; for (let i = 0; i < 3; i++) b[i] += c[i]; } return solve3(M, b); };
    const spins: { w: V3; s: number }[] = []; for (let n = 0; n < 400; n++) { const a = boxes[Math.floor(rnd() * boxes.length)], b = boxes[Math.floor(rnd() * boxes.length)]; if (a === b) continue; let w = turnOf([a[Math.floor(rnd() * a.length)], b[Math.floor(rnd() * b.length)]]); if (!w || Math.hypot(...w) > 0.6) continue; for (let r = 0; r < 2; r++) { const on = rays.map((_, k) => k).filter((k) => turnsBy(k, w!) < slack * 3); if (on.length < 4) break; w = turnOf(on) ?? w; } spins.push({ w, s: rays.reduce((s, _, k) => s + pairs[k].w * Math.max(0, 1 - (turnsBy(k, w!) / slack / 3) ** 2), 0) / total }); }
    const some: { w: V3; s: number }[] = []; for (const x of spins.sort((a, b) => b.s - a.s)) if (some.length < 6 && some.every((y) => Math.hypot(...[0, 1, 2].map((i) => x.w[i] - y.w[i])) > slack * 3)) some.push(x);
    const settle = (T: V3, w: V3, loose: number): V3 => { const M = [0, 0, 0, 0, 0, 0], b: V3 = [0, 0, 0]; for (let k = 0; k < rays.length; k++) { const [x, y] = rays[k], z = unit([x[0] + w[1] * x[2] - w[2] * x[1], x[1] + w[2] * x[0] - w[0] * x[2], x[2] + w[0] * x[1] - w[1] * x[0]]), m = [y[0] - z[0], y[1] - z[1], y[2] - z[2]] as V3, n = Math.hypot(...cross(T, z)) || 1e-9, [c, r] = line(T, k), e = (dot(c, w) - r) / n / (slack + loose * Math.hypot(...m)); if (Math.abs(e) > 2) continue; const q = pairs[k].w / (n * n) / (1 + e * e) ** 2; M[0] += q * c[0] * c[0]; M[1] += q * c[0] * c[1]; M[2] += q * c[0] * c[2]; M[3] += q * c[1] * c[1]; M[4] += q * c[1] * c[2]; M[5] += q * c[2] * c[2]; for (let i = 0; i < 3; i++) b[i] += q * c[i] * r; } M[0] += 1e-9; M[3] += 1e-9; M[5] += 1e-9; return solve3(M, b) ?? w; };
    const ball = Array.from({ length: 200 }, (_, i): V3 => { const z = 1 - (2 * i + 1) / 200, a = i * 2.399963, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; });
    for (const { w } of some) { const tops = ball.map((way) => ({ way, w, f, s: good(way, w, 0.12) })).sort((a, b) => b.s - a.s), picked: typeof tops = []; for (const x of tops) if (picked.length < 3 && picked.every((y) => dot(x.way, y.way) < 0.85)) picked.push(x);
      for (let x of picked) { for (const wide of [0.1, 0.06, 0.04]) { x = { ...x, s: good(x.way, x.w, wide * 0.7) }; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 4, q = i < 8 ? wide : wide / 2, u = unit(cross(x.way, Math.abs(x.way[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(x.way, u), way = unit([0, 1, 2].map((k) => x.way[k] + q * (Math.cos(a) * u[k] + Math.sin(a) * v[k])) as V3), w2 = settle(way, x.w, wide * 0.7), y1 = good(way, x.w, wide * 0.7), y2 = good(way, w2, wide * 0.7); if (Math.max(y1, y2) > x.s) x = y2 > y1 ? { way, w: w2, f, s: y2 } : { way, w: x.w, f, s: y1 }; } } guesses.push(x); } }
  }
  const tried: typeof guesses = []; for (const g of guesses.sort((a, b) => b.s - a.s)) if (tried.length < 12 && tried.every((x) => dot(x.way, g.way) < 0.94)) tried.push(g);
  for (const g of tried) {
    const go = back(spin(...g.w), g.way), cams = frames.map((k): Shot => { const q = k / end, r = spin(g.w[0] * q, g.w[1] * q, g.w[2] * q); return { r, t: turned(r, [-go[0] * q, -go[1] * q, -go[2] * q]) }; }); let x = fit(cams, g.f);
    for (let n = 0; n < 3; n++) { const some = l.map((_, i) => i).filter((i) => x.e[i] < EDGE(i) * (n ? 1 : 2.5)); if (some.length < 10) break; const b = bundle(x.cams, some.map((i) => x.pts[i]), obsOf(some), x.f, { rounds: 15 }), y = fit(b.cams, x.f); if (y.s >= x.s && n) break; if (y.s < x.s) x = y; } take(x);
  }
  for (let n = 0; n < 8 && best; n++) { const b: Fit = best, some = l.map((_, i) => i).filter((i) => b.e[i] < EDGE(i)); if (some.length < 10) return null; const x = bundle(b.cams, some.map((i) => b.pts[i]), obsOf(some), b.f, { rounds: 25, lens: true, usual }), y = fit(x.cams, x.f); if (y.s > b.s * 0.999) break; best = y; }
  // A camera that only turns is the simpler story. It is the right one when what it does not explain is in one corner of the picture, and not all over it as it is when the camera moves on.
  let spun: Fit | null = null; const ray = (i: number, cams: Shot[], f: number): V3 => { const q = l[i].q[0]; return back(cams[q.c].r, [q.u / f, q.v / f, 1]); }, still: Shot[] = frames.map(() => REST), TURN = { turns: true, lens: true, usual };
  for (let n = 0; n < 24; n++) { const some: number[] = [], pool = [...cells]; while (some.length < 5 && pool.length) { const c = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; some.push(c[Math.floor(rnd() * c.length)]); } const f = usual * [1, 1.5, 0.75][n % 3], x = bundle(still, some.map((i) => ray(i, still, f)), obsOf(some), f, { ...TURN, rounds: 14 }), y = fit(x.cams, x.f); if (!spun || y.s < spun.s) spun = y; }
  for (let n = 0; n < 5 && spun; n++) { const b: Fit = spun, some = l.map((_, i) => i).filter((i) => b.e[i] < EDGE(i)); if (some.length < 10) break; const x = bundle(b.cams, some.map((i) => ray(i, b.cams, b.f)), obsOf(some), b.f, { ...TURN, rounds: 25 }), y = fit(x.cams, x.f); if (y.s > b.s * 0.999) break; spun = y; }
  if (spun) { const b: Fit = spun, bad = new Set(cells.flatMap((c, i) => (c.filter((k) => b.e[k] >= EDGE(k)).length > c.length * 0.34 ? [i] : []))); if (b.f < usual * 2.4 && bad.size <= cells.length * 0.25 && (!best || b.s < (best as Fit).s + 0.25)) best = b; }
  if (!best) return null; const b: Fit = best, good = l.map((_, i) => i).filter((i) => b.e[i] < EDGE(i)), out = l.filter((_, i) => b.e[i] >= EDGE(i)).map((x) => x.id);
  return { frames, cams: b.cams, f: b.f, pts: new Map(good.map((i) => [l[i].id, b.pts[i]])), out, share: good.reduce((s, i) => s + weigh[i], 0) / all };
}

type Answer = Omit<Solved, 'times' | 'high' | 'paths'>;
/** Works out the camera, and then takes every picture and every spot together once more, so that nothing jumps from one picture to the next. */
async function settled(paths: Path[], count: number, more: (share: number) => boolean | Promise<boolean>, high = 0.5625, /** How long the lens is, in widths of the picture, for who knows it. */ lens = 0, /** The lens to expect where the film does not tell it. */ likely = 0.86 * Math.max(1, high)): Promise<Answer | null> {
  const a = await found(paths, count, (x) => more(x * 0.7), high); if (!a) return null; const stay = held(paths, count), kept = paths.map((p, id) => (stay.has(id) ? NONE : p)), b = await touched(a, kept, lens, (x) => more(0.7 + x * 0.2)); if (!b || lens) return (await more(1)) ? b ?? a : null;
  // Many films hardly tell the lens: with quite another one everything fits as well. Then the one that is to be expected is the better guess.
  const c = await touched({ ...b, error: Math.max(1, b.error) * 2 }, kept, likely, (x) => more(0.9 + x * 0.1)); return (await more(1)) ? (c && c.error < b.error * 1.06 && c.points.length > b.points.length * 0.9 && worst(c, kept) < Math.max(1.5, worst(b, kept) * 1.3) ? { ...c, told: false } : { ...b, told: true }) : null;
}
/** The camera of a film. Was there a zoom? Where the picture grows or shrinks at another pace for a while, the film is worked out once more without that. The better answer of the two counts, and one without a zoom unless the other is clearly better. */
export async function solve(paths: Path[], count: number, more: (share: number) => boolean | Promise<boolean>, high = 0.5625, /** How long the lens is, in widths of the picture, for who knows it. */ lens = 0, /** The lens to expect where the film does not tell it. */ likely = 0.86 * Math.max(1, high)): Promise<Answer | null> {
  const step = Math.ceil(count / MOST); if (step > 1) { const a = await solve(thinned(paths, step), Math.ceil(count / step), more, high, lens, likely); return a && whole(a, paths, step, Math.min(count, a.shots.length * step)); }
  const stay = held(paths, count), kept = paths.map((p, id) => (stay.has(id) ? NONE : p)), l = zooms(kept, count), part = 1 / (l.length + 1), a = await settled(paths, count, (x) => more(x * part), high, lens, likely); if (!a || !l.length) return a; let best = a, most = merit(kept, a) * 1.1;
  for (const [i, z] of l.entries()) { const b = await settled(unzoomed(paths, z), count, (x) => more((i + 1 + x) * part), high, lens, /* The usual lens is the short end of a zoom. */ likely * Math.exp(-Math.min(...z))); if (!b) { if (!(await more((i + 1) * part))) return null; continue; } const c = await touched({ ...b, shots: b.shots.map((x, k) => ({ ...x, z: Math.exp(z[k]) })), error: Math.max(1, b.error) * 2 }, kept, lens); if (!c) continue; const v = merit(kept, c); if (stood(kept, c, best)) return { ...c, told: true }; if (v > most) { const sure = v > most * 1.2; most = v; best = { ...c, told: true }; if (sure) break; } } return best;
}
/** How far off the spots are in the worst picture, in pixels of a picture 1920 wide. */
const worst = (a: Answer, paths: Path[]) => Math.max(...weak({ ...a, times: [], paths, high: 1 }).shots.map((x) => (x.n > 5 ? x.off : 0)));
/** How many pictures are worked out together. A longer film gives every second or third to that, and the others are placed after it. */
const MOST = 300, whole = (a: Answer, paths: Path[], step: number, count: number): Answer => ({ ...a, shots: filled(a.shots, dense({ ...a, times: [], paths: thinned(paths, step), high: 1 }), paths, a.focal, a.bend ?? 0, a.turns, step, count, Math.max(2e-4, (a.error / 1920) * 2.5)) });
const NONE: Path = { from: 0, at: [] }, pause = () => new Promise<void>((r) => setTimeout(r));
/** The last touch alone. Null when it does not get better by it. */
async function touched(a: Answer, paths: Path[], lens: number, more?: (share: number) => boolean | Promise<boolean>): Promise<Answer | null> { const b = await refine(a.shots, paths, a.focal, a.turns, { known: lens, zoom: a.shots.some((x) => x.z), more }); return b && b.points.length >= 12 && b.off * 1920 < a.error * 1.5 + 0.5 ? { shots: b.shots, points: b.points, focal: b.focal, bend: b.bend, error: b.off * 1920, turns: a.turns } : null; }
/** A solved camera once more, after spots were taken away or added by hand, or with a lens that is known. This is quick, since everything is nearly right already. */
export async function again(s: Solved, { gone = new Set<number>(), more = [] as Path[], lens = 0 } = {}, on?: (share: number) => boolean): Promise<Solved | null> { const paths = [...s.paths.map((p, id) => (gone.has(id) ? NONE : p)), ...more], n = s.shots.length, step = Math.ceil(n / MOST), stay = held(paths, n), kept = paths.map((p, id) => (stay.has(id) ? NONE : p)), b = await touched({ ...s, shots: s.shots.filter((_, k) => k % step === 0), error: Math.max(1, s.error) * 2 }, step > 1 ? thinned(kept, step) : kept, lens, on && (async (x) => { await pause(); return on(x); })); return b && { ...s, ...(step > 1 ? whole(b, paths, step, n) : b), paths }; }
/** How far off every spot is, and every picture, in pixels of a picture 1920 wide. */
export function weak(s: Solved): { spots: Map<number, number>; shots: { off: number; n: number }[] } {
  const by = s.shots.map((): number[] => []), spots = new Map<number, number>(); for (const { id, p } of s.points) { const way = s.paths[id], l: number[] = []; if (!way) continue; for (let i = 0; i < way.at.length; i += 2) { const k = way.from + i / 2; if (k >= s.shots.length) break; const [u, v, z] = onPicture(s, s.shots[k], p); if (!(z > 0)) continue; const e = Math.hypot(u - 0.5 - way.at[i], (v - 0.5) * s.high - way.at[i + 1]) * 1920; l.push(e); by[k].push(e); } if (l.length) spots.set(id, median(l)); }
  return { spots, shots: by.map((l) => ({ off: l.length ? median(l) : 99, n: l.length })) };
}
/** A flat ground, and how many metres one step in the scene is, once somebody said so. */
export interface Ground { o: V3; n: V3 }
const thick = new WeakMap<Solved, Point[]>();
/** All places in space that are known. Many more spots were followed than were needed for the camera. With the camera known, where they are is quickly found. */
export function dense(s: Solved): Point[] {
  let l = thick.get(s); if (l) return l; const used = new Set(s.points.map((q) => q.id)), far = away(s.shots), zoom = s.shots.some((x) => x.z), plain = (p: Path): Path => (s.bend || zoom ? { from: p.from, at: p.at.map((_, i) => { const j = i & ~1, [X, Y] = sight(s, p.at[j] + 0.5, p.at[j + 1] / s.high + 0.5, s.shots[p.from + (i >> 1)]); return (i & 1 ? Y : X) * s.focal; }) } : p), more = s.turns ? [] : s.paths.flatMap((p, id) => { if (used.has(id) || p.at.length < 16) return []; const q = looks(plain(p), s.shots, 10); if (q.length < 5) return []; const x = spot(q, s.focal, far); return x.e < 0.0012 + 0.006 * slackOf(q) ? [{ id, p: x.p }] : []; });
  thick.set(s, (l = [...s.points, ...more])); return l;
}
/** Where the camera is at a moment, and which way a spot of the picture lies from there. */
export function rayAt(s: Solved, now: number, at: [number, number]): { eye: V3; way: V3 } { const q = shotAt(s, now); return { eye: back(q.r, [-q.t[0], -q.t[1], -q.t[2]]), way: unit(back(q.r, sight(s, at[0], at[1], q))) }; }
/** The ground around a place in the picture. Many spots lie on it and hardly any under it, it is roughly level in the picture, and a camera that goes somewhere goes along it. */
export function groundOf(s: Solved, now: number, at: [number, number], ids: number[] = []): Ground | null {
  const shot = shotAt(s, now), eyes = s.shots.map((x) => back(x.r, [-x.t[0], -x.t[1], -x.t[2]])), eye = back(shot.r, [-shot.t[0], -shot.t[1], -shot.t[2]]), up = back(shot.r, [0, -1, 0]), ray = unit(back(shot.r, sight(s, at[0], at[1], shot))), go = minus(eyes[eyes.length - 1], eyes[0]), way = Math.hypot(...go);
  // How near the camera comes to a spot says how well its height is known.
  const l = dense(s).map((q) => { const [x, y, z] = onPicture(s, shot, q.p); return { id: q.id, p: q.p, z, d: Math.max(1e-6, Math.min(...eyes.map((e) => Math.hypot(...minus(q.p, e))))), off: z > 0 ? Math.hypot(x - at[0], (y - at[1]) * s.high) : 9 }; }), mine = ids.filter((i) => l.some((x) => x.id === i)).length > 2 ? l.filter((x) => ids.includes(x.id)) : [...l].sort((a, b) => a.off - b.off).slice(0, 36); if (mine.length < 3) return null;
  const off = (g: Ground, x: { p: V3; d: number }) => dot(minus(x.p, g.o), g.n) / (x.d * 0.012), rate = (g: Ground) => {
    const level = dot(g.n, up), along_ = way > 1e-6 ? dot(g.n, go) / way : 0, h = dot(minus(eye, g.o), g.n); if (h <= 0 || dot(ray, g.n) >= -0.004) return 0; let v = 0; for (const x of l) { const e = off(g, x); v += (1 / (1 + e * e) - (e < -5 ? 0.35 : 0)) * (0.25 + Math.exp(-((x.off / 0.25) ** 2))); } return v * (0.15 + Math.exp(-((Math.acos(Math.min(1, Math.abs(level))) / 0.35) ** 2))) * (0.4 + Math.exp(-((along_ / 0.08) ** 2))); };
  let best: Ground | null = null, most = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, take = (g: Ground) => { const v = rate(g); if (v > most) { most = v; best = g; } }, facing = (n: V3): V3 => (dot(n, up) < 0 ? [-n[0], -n[1], -n[2]] : n);
  for (let k = 0; k < 1500; k++) { const [a, b, c] = [0, 0, 0].map(() => mine[Math.floor(rnd() * mine.length)].p), n = cross(minus(b, a), minus(c, a)); if (Math.hypot(...n) < 1e-12) continue; take({ o: a, n: facing(unit(n)) }); // Three spots close to each other lean any way. So two are tried with the way the camera goes as well.
    if (way > 1e-6) { const m = cross(minus(b, a), go); if (Math.hypot(...m) > 1e-12) take({ o: a, n: facing(unit(m)) }); } }
  for (let round = 0; round < 10 && best; round++) {
    const g: Ground = best, use = l.flatMap((x) => { const e = off(g, x); return Math.abs(e) < 4 ? [{ p: x.p, w: 1 / (x.d * x.d) / (1 + e * e) ** 2 }] : []; }); if (use.length < 4) break; const M = [0, 0, 0, 0, 0, 0], c: V3 = [0, 0, 0]; let w = 0; for (const x of use) { w += x.w; for (let i = 0; i < 3; i++) c[i] += x.w * x.p[i]; } for (let i = 0; i < 3; i++) c[i] /= w;
    for (const x of use) { const [a, b, d] = minus(x.p, c); M[0] += x.w * a * a; M[1] += x.w * a * b; M[2] += x.w * a * d; M[3] += x.w * b * b; M[4] += x.w * b * d; M[5] += x.w * d * d; } const all = M[0] + M[3] + M[5]; let m = g.n; for (let i = 0; i < 400; i++) m = unit([all * m[0] - (M[0] * m[0] + M[1] * m[1] + M[2] * m[2]), all * m[1] - (M[1] * m[0] + M[3] * m[1] + M[4] * m[2]), all * m[2] - (M[2] * m[0] + M[4] * m[1] + M[5] * m[2])]); const was = most; take({ o: c, n: facing(m) }); if (most <= was) break;
  } return best;
}

async function found(paths: Path[], count: number, more: (share: number) => boolean | Promise<boolean>, high = 0.5625): Promise<Answer | null> {
  let off = false; const on = async (x: number) => !(off ||= !(await more(x)));
  const usual = 0.82 * Math.max(1, high), stay = held(paths, count), rest = paths.map((p, id) => (stay.has(id) ? { from: 0, at: [] } : p));
  // Starts of different length: a long one tells more about what is far away, a short one still has the spots that are near and soon gone.
  const [long, mid, brief] = [0.4, 0.6, 0.75].map((keep) => reach(rest, count, keep)), starts = [...new Set([mid, brief, ...[12, 20].filter((x) => x < long * 0.7), long])].filter((x) => x > 3);
  // How much of all that was seen an answer explains. What it does not explain moves by itself, or the answer is wrong.
  const parts = new Map<number, Path[]>(); for (const p of rest) { const m = p.at.length >> 1; if (m < 8) continue; const x = p.at[(m >> 1) * 2], y = p.at[(m >> 1) * 2 + 1], c = Math.floor((x + 0.5) * 8) * 100 + Math.floor((y + 1) * 10); parts.set(c, [...(parts.get(c) ?? []), p]); }
  const tells = (a: Answer) => { const far = away(a.shots); let sum = 0, all = 0; for (const l of parts.values()) { const w = Math.sqrt(l.length); all += w; sum += (w / l.length) * l.reduce((s, p) => { const x = looks(p, a.shots, 9); return x.length > 3 ? s + Math.max(0, 1 - (spot(x, a.focal, far).e / (LIMIT + 0.01 * slackOf(x))) ** 2) : s; }, 0); } return sum / Math.max(1e-9, all) - 0.05 * Math.abs(Math.log(a.focal / usual)); };
  const ends: { a: Answer; q: number }[] = []; for (const [i, end] of starts.entries()) {
    const l = lead(rest, end, usual); if (!l || l.share < 0.3) continue; if (l.share > 0.96) return worked(rest, count, on, high); const gone = new Set(l.out), a = await worked(rest.map((p, id) => (gone.has(id) ? { from: 0, at: [] } : p)), count, (x) => on((i + x) / starts.length), high, l); if (off) return null; if (a) ends.push({ a, q: tells(a) });
    if (ends.some((x) => x.q > 0.42)) break;
  }
  if (!ends.length || ends.every((x) => x.q < 0.05)) { const a = await worked(rest, count, on, high); if (a) ends.push({ a, q: tells(a) }); }
  return ends.sort((x, y) => y.q - x.q)[0]?.a ?? null;
}

async function worked(paths: Path[], count: number, on: (share: number) => boolean | Promise<boolean>, high: number, begun?: Lead): Promise<Answer | null> {
  const usual = 0.82 * Math.max(1, high), long = paths.map((p, id) => ({ p, id })).filter(({ p }) => p.at.length >= 8);
  const gather = (frames: number[], ids: number[]): Obs[] => ids.flatMap((id, p) => frames.flatMap((k, c) => { const q = seen(paths[id], k); return q ? [{ c, p, u: q[0], v: q[1] }] : []; })), common = (a: number, b: number) => long.filter(({ p }) => seen(p, a) && seen(p, b)), off = (cams: Shot[], pts: V3[], obs: Obs[], f: number) => median(obs.map((o) => { const [u, v, z] = project(cams[o.c], pts[o.p], f); return z < 1e-3 ? 1 : Math.hypot(u - o.u, v - o.v); }));
  const end = begun?.frames.at(-1) ?? reach(paths, count); if (end < 2) return null;
  // The start: a handful of pictures, tried with several lenses. Everything begins at the same distance.
  const first = begun?.frames ?? spaced(0, end, 8), ids = begun ? [...begun.pts.keys()] : common(0, end).map((x) => x.id), obs = gather(first, ids), flat = (f: number): V3[] => ids.map((id) => { const [u, v] = seen(paths[id], 0)!; return [u / f, v / f, 1]; });
  const tries: { cams: Shot[]; pts: V3[]; f: number; e: number }[] = []; let round = 0;
  if (begun) tries.push(bundle(begun.cams, ids.map((id) => begun.pts.get(id)!), obs, begun.f, { rounds: 30, lens: true, usual }));
  else for (const f of LENSES.map((x) => x * Math.max(1, high))) {
    const a = bundle(first.map(() => REST), flat(f), obs, f, { rounds: 30 }), mid = median(a.pts.map((p) => p[2])); // the same picture can also come from a scene turned inside out, so that is tried as well
    const c = bundle(a.cams.map((s) => ({ r: [s.r[0], s.r[3], s.r[6], s.r[1], s.r[4], s.r[7], s.r[2], s.r[5], s.r[8]], t: [-s.t[0], -s.t[1], s.t[2]] })), a.pts.map((p): V3 => { const z = Math.max(0.1, 2 * mid - p[2]); return [(p[0] / p[2]) * z, (p[1] / p[2]) * z, z]; }), obs, f, { rounds: 30 }); const leans = ([[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]] as const).map(([i, j]) => bundle(first.map(() => REST), flat(f).map((p): V3 => { const z = 1 / Math.max(0.3, 1 - i * p[0] * f - j * p[1] * f); return [p[0] * z, p[1] * z, z]; }), obs, f, { rounds: 14 })); // and a wall seen at an angle fits two ways, so it starts leaning too
    const best = [a, c, ...leans].filter((x) => x.pts.filter((p) => p[2] > 0).length > x.pts.length * 0.8).sort((x, y) => x.e - y.e)[0] ?? a;
    tries.push(bundle(best.cams, best.pts, obs, f, { rounds: 30, lens: true, usual })); if (!(await on((++round / LENSES.length) * 0.25))) return null;
  }
  // The other idea: the camera stands still and only turns.
  const spun = begun ? bundle(begun.cams.map((s) => ({ r: s.r, t: [0, 0, 0] })), tries[0].pts.map((p) => { const d = Math.hypot(...p); return [p[0] / d, p[1] / d, p[2] / d]; }), obs, begun.f, { rounds: 25, turns: true, lens: true, usual }) : LENSES.map((x) => x * Math.max(1, high)).map((f) => bundle(first.map(() => REST), flat(f), obs, f, { rounds: 25, turns: true, lens: true, usual })).sort((a, b) => a.e - b.e)[0], best = Math.min(...tries.map((x) => x.e)), only = off(spun.cams, spun.pts, obs, spun.f), full = median(tries.filter((x) => x.e === best).map((x) => off(x.cams, x.pts, obs, x.f))), turns = spun.f < usual * 2.4 && (only < 0.00045 || only < full * 1.35); // a very long lens that turns looks the same as sliding along a wall, and the wall is far more likely
  const starts = turns ? [spun] : tries.sort((a, b) => a.e - b.e).filter((x, i, l) => !l.slice(0, i).some((y) => Math.abs(Math.log(x.f / y.f)) < 0.12)).filter((x, i, l) => i < 3 || l.every((y) => Math.abs(Math.log(x.f / usual)) <= Math.abs(Math.log(y.f / usual)))), ends: { shots: Shot[]; pts: Map<number, V3>; f: number; e: number; off: number }[] = [];
  for (const [n, s0] of starts.entries()) {
    const shots: Shot[] = []; first.forEach((k, i) => { shots[k] = s0.cams[i]; }); const pts = new Map(ids.map((id, i) => [id, s0.pts[i]])); let f = s0.f, reached = end; const scale = 1 / Math.max(1e-6, median(s0.pts.map((p) => p[2])));
    if (!turns) { pts.forEach((p, id) => pts.set(id, [p[0] * scale, p[1] * scale, p[2] * scale])); first.forEach((k) => { const t = shots[k].t; shots[k] = { r: shots[k].r, t: [t[0] * scale, t[1] * scale, t[2] * scale] }; }); }
    const place = (k: number, guess: Shot, rounds = 12) => { const l = [...pts].flatMap(([id, p]) => { const q = seen(paths[id], k); return q ? [{ p, u: q[0], v: q[1] }] : []; }); if (l.length < 6) return null; return bundle([guess], l.map((x) => x.p), l.map((x, p) => ({ c: 0, p, u: x.u, v: x.v })), f, { rounds, turns, alone: true }).cams[0]; };
    const grow = (k: number) => { for (const { p, id } of long) { if (pts.has(id) || !seen(p, k)) continue; const l: { s: Shot; u: number; v: number }[] = []; for (let j = p.from; j <= k; j += Math.max(1, Math.floor((k - p.from) / 6))) { const q = seen(p, j); if (q && shots[j]) l.push({ s: shots[j], u: q[0], v: q[1] }); } if (l.length < 3) continue; if (turns) { const { s, u, v } = l[0]; pts.set(id, back(s.r, [u / f, v / f, 1])); continue; } const m = meet(l, f); if (!m || m.wide < 0.025) continue; if (l.every((x) => { const [u, v, z] = project(x.s, m.p, f); return z > 0.02 && Math.hypot(u - x.u, v - x.v) < 0.004; })) pts.set(id, m.p); } };
    const settle = (upTo: number, most: number, rounds: number) => { const frames = spaced(0, upTo, most).filter((k) => shots[k]), id2 = [...pts.keys()].filter((id) => frames.filter((k) => seen(paths[id], k)).length >= 2), o = gather(frames, id2), b = bundle(frames.map((k) => shots[k]), id2.map((id) => pts.get(id)!), o, f, { rounds, lens: true, turns, usual }); f = b.f; frames.forEach((k, i) => { shots[k] = b.cams[i]; }); const sum = new Map<number, number[]>(); o.forEach((x) => { const [u, v, z] = project(b.cams[x.c], b.pts[x.p], f), l = sum.get(x.p) ?? []; l.push(z < 1e-3 ? 1 : Math.hypot(u - x.u, v - x.v)); sum.set(x.p, l); }); const all = median([...sum.values()].flat()); id2.forEach((id, i) => { if (median(sum.get(i) ?? [0]) > Math.max(0.0012, all * 5)) pts.delete(id); else pts.set(id, b.pts[i]); }); return b; };
    // With things about that move by themselves, everything is judged anew against the whole way of the camera, not only what was there at the start.
    const judge = () => { const mine = shots.slice(0, reached + 1), far = away(mine); for (const { p, id } of long) { const l = looks(p, mine, 12), x = l.length > 3 ? spot(l, f, far) : null; if (x && x.e < LIMIT + 0.01 * slackOf(l)) pts.set(id, x.p); else pts.delete(id); } };
    // A second look at the whole take: a wall seen from all around fits two ways, and only all of it together with a usual lens shows the likelier one.
    const again = (upTo: number) => {
      const frames = spaced(0, upTo, 14).filter((k) => shots[k]), id2 = [...pts].filter(([id, p]) => project(shots[0], p, f)[2] > 0 && frames.filter((k) => seen(paths[id], k)).length > 2).map(([id]) => id); if (id2.length < 12) return; const o = gather(frames, id2), now = bundle(frames.map((k) => shots[k]), id2.map((id) => pts.get(id)!), o, f, { rounds: 25, lens: true, usual }); let won = now;
      for (const [i, j] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const wall = id2.map((id): V3 => { const [u, v] = project(shots[0], pts.get(id)!, f), z = 1 / Math.max(0.3, 1 - i * u - j * v); return [(u / usual) * z, (v / usual) * z, z]; }); let last = REST; const cams = frames.map((_, c) => { const l = o.filter((x) => x.c === c); return (last = c && l.length > 5 ? bundle([last], l.map((x) => wall[x.p]), l.map((x, p) => ({ c: 0, p, u: x.u, v: x.v })), usual, { rounds: 12, alone: true }).cams[0] : last); }), a = bundle(cams, wall, o, usual, { rounds: 25 }), b = bundle(a.cams, a.pts, o, usual, { rounds: 25, lens: true, usual }); if (b.e < won.e) won = b; }
      if (won === now) return; f = won.f; frames.forEach((k, i) => { shots[k] = won.cams[i]; }); pts.clear(); id2.forEach((id, i) => pts.set(id, won.pts[i])); for (let k = 1; k <= upTo; k++) if (!frames.includes(k)) shots[k] = place(k, shots[k - 1], 15) ?? shots[k - 1]; grow(upTo);
    };
    for (let k = 1; k <= end; k++) shots[k] ??= place(k, shots[k - 1]) ?? shots[k - 1]; grow(end); settle(end, 16, 15);
    for (let k = end + 1; k < count; k++) { const a = shots[k - 1], s = place(k, a); if (!s) break; shots[k] = s; reached = k; if (k % 4 === 0) grow(k); if ((k - end) % 12 === 0) { settle(k, 24, 6); if (!(await on(0.25 + ((n + k / count) / starts.length) * 0.65))) return null; } }
    grow(reached); settle(reached, 36, 12); if (!turns && Math.abs(Math.log(f / usual)) > 0.15) again(reached);
    for (let k = 0; k <= reached; k++) shots[k] = place(k, shots[k], 6) ?? shots[k]; if (begun) for (let n = 0; n < 3; n++) { judge(); if (pts.size < 12) break; settle(reached, 36, 15); for (let k = 1; k <= reached; k++) shots[k] = place(k, shots[k], 6) ?? shots[k]; } settle(reached, 44, 40); for (let k = 1; k <= reached; k++) shots[k] = place(k, shots[k], 8) ?? shots[k];
    const errs: number[] = []; let miss = 0, all = 0; for (let k = 0; k <= reached; k += 2) for (const { p: way, id } of long) { const q = seen(way, k); if (!q) continue; all++; const p = pts.get(id); if (!p) { miss += LIMIT * LIMIT; continue; } const [u, v] = project(shots[k], p, f), e = Math.hypot(u - q[0], v - q[1]); errs.push(e); miss += Math.min(e, LIMIT) ** 2; } ends.push({ shots: shots.slice(0, reached + 1), pts, f, e: (miss / Math.max(1, all) + odd(f, usual)) / ((reached + 1) / count) ** 2, off: median(errs) }); if (!(await on(0.25 + ((n + 1) / starts.length) * 0.65))) return null;
  }
  const b = ends.sort((x, y) => x.e - y.e)[0]; if (!b || b.pts.size < 8) return null; return { shots: b.shots, points: [...b.pts].map(([id, p]) => ({ id, p })), focal: b.f, error: b.off * 1920, turns };
}

/** How long each picture of a film lasts, from the first few of them. */
export async function rhythm(url: string, from: number, to: number): Promise<number> {
  const n = Math.floor(Math.min(0.32, to - from) * 100); if (n < 4) return 1 / 25; const list = Array.from({ length: n }, (_, i) => from + i / 100), begins: number[] = [], turns: number[] = []; let last: Grey | undefined;
  await walk(url, list, 48, (d, _h, share, at) => { const t = list[Math.round(share * n) - 1]; if (Math.abs(at - t) > 1e-6 && !begins.some((x) => Math.abs(x - at) < 0.003)) begins.push(at); if (last && d.some((x, i) => x !== last![i])) turns.push(t); last = d; return true; });
  // The browser says when a picture begins. Where it does not, the moments at which the picture changes tell.
  begins.sort((a, b) => a - b); const said = begins.length > 2 ? beat(begins) ?? median(begins.slice(1).map((x, i) => x - begins[i])) : 0, d = said || (turns.length > 2 ? (turns[turns.length - 1] - turns[0]) / (turns.length - 1) : 1 / 25); return Math.max(1 / 60, RATES.map((f) => 1 / f).find((x) => Math.abs(x / d - 1) < 0.03) ?? d);
}
/** Goes through a part of a video, picture by picture. */
export async function walk(url: string, times: number[], w: number, on: (d: Grey, high: number, share: number, /** When this picture begins. */ at: number) => boolean | Promise<boolean>) {
  const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = url;
  const wait = (name: string) => new Promise<void>((ok, no) => { const stop = setTimeout(() => no(new Error('The video did not answer')), 8000); el.addEventListener(name, () => { clearTimeout(stop); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(stop); no(new Error('The video could not be read')); }, { once: true }); });
  try { await wait('loadeddata'); const high = el.videoHeight / el.videoWidth, h = Math.round(w * high), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; let last = -9; for (const [i, t] of times.entries()) { const at = await goTo(el, t, wait); if (Math.abs(at - last) < 1e-3) continue; last = at; g.drawImage(el, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let k = 0; k < o.length; k++) o[k] = 0.3 * d[k * 4] + 0.59 * d[k * 4 + 1] + 0.11 * d[k * 4 + 2]; if (!(await on(o, high, (i + 1) / times.length, at))) return false; } return true; } finally { el.removeAttribute('src'); el.load(); }
}
/** A part of the picture: x, y, width and height, as shares of it. */
export type Area = [number, number, number, number];
/** The paths without what happened in some parts of the picture. A path that goes through one comes out as two. */
export const cleared = (paths: Path[], out: Area[], high: number): Path[] => (!out.length ? paths : paths.flatMap((p) => { const l: Path[] = []; let cur: Path | null = null; for (let i = 0; i < p.at.length; i += 2) { const x = p.at[i] + 0.5, y = p.at[i + 1] / high + 0.5; if (out.some((a) => x >= a[0] && x <= a[0] + a[2] && y >= a[1] && y <= a[1] + a[3])) { cur = null; continue; } if (!cur) l.push((cur = { from: p.from + i / 2, at: [] })); cur.at.push(p.at[i], p.at[i + 1]); } return l; }));
/** What was seen in a film: the spots and where they went. Following them takes longest, so it is kept for the next time. */
export interface Watched { paths: Path[]; times: number[]; every?: number; high: number }
export async function watch(url: string, from: number, to: number, on: (share: number) => boolean): Promise<Watched | null> {
  // Every picture of the film is looked at. Only beyond a thousand every second is, and the ones between lie on the way.
  const d = await rhythm(url, from, to), all = Math.floor((to - from) / d + 1e-3) + 1, step = Math.max(1, Math.ceil(all / 1000)), n = Math.max(6, Math.ceil(all / step)), list = all < 6 ? Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1)) : Array.from({ length: n }, (_, i) => Math.min(to, from + i * step * d + (i ? d * 0.25 : 0))); let spots: ReturnType<typeof spotter> | undefined, high = 1; const seen: number[] = [];
  if (!(await walk(url, list, WIDE, (d, h, share, at) => { seen.push(at); spots ??= spotter((high = Math.round(WIDE * h) / WIDE), 360); spots.next(d, WIDE); return on(share); }))) return null; return { paths: spots!.paths, times: seen, every: beat([...seen, seen[0] + d]) ?? beat(seen), high };
}
export async function camera({ paths: all, times, every, high }: Watched, on: (share: number) => boolean, out: Area[] = [], lens = 0): Promise<Solved | null> {
  const paths = cleared(all, out, high), s = await solve(paths, times.length, async (q) => { await pause(); return on(q); }, high, lens); return s && { ...s, times: times.slice(0, s.shots.length), every, high, paths };
}
/** Follows one spot that somebody pointed at, forward and back from there, as far as it can be seen. */
export async function tail(url: string, s: Solved, now: number, at: [number, number], on: (share: number) => boolean): Promise<Path | null> {
  const k0 = Math.max(0, s.times.filter((t) => t <= now + 1e-3).length - 1), x = at[0] - 0.5, y = (at[1] - 0.5) * s.high, end = s.times.length - 1; let path: Path | null = null;
  for (const to of [end, 0]) {
    const l = to ? s.times.slice(k0) : s.times.slice(0, k0 + 1).reverse(); if (l.length < 2) continue; const spots = spotter(s.high, 60000, (u, v) => Math.hypot(u - x, v - y) < 0.012, 60); let mine: Path | undefined, n = 0;
    if (!(await walk(url, l.map((t, i) => t + (s.every ?? 0) * (i ? 0.25 : 0.2)), WIDE, (d) => { spots.next(d, WIDE); mine ??= [...spots.paths].sort((a, b) => Math.hypot(a.at[0] - x, a.at[1] - y) - Math.hypot(b.at[0] - x, b.at[1] - y))[0]; n++; return on(((to ? 0 : end - k0) + n) / (end + 1)) && !!mine && mine.at.length >= n * 2; })) && !on(0.99)) return null; if (!mine) continue; const m = mine.at.length >> 1;
    if (to) path = { from: k0, at: [...mine.at] }; else { const back: number[] = []; for (let i = m - 1; i > 0; i--) back.push(mine.at[i * 2], mine.at[i * 2 + 1]); const dx = path ? path.at[0] - mine.at[0] : 0, dy = path ? path.at[1] - mine.at[1] : 0; path = Math.hypot(dx, dy) < 1e-6 && path ? { from: k0 - m + 1, at: [...back, ...path.at] } : path && path.at.length > mine.at.length ? path : { from: k0 - m + 1, at: [...back, mine.at[0], mine.at[1]] }; }
  } return path && path.at.length >= 16 ? path : null;
}

/** The length of one picture, when all the moments fit one of the usual rates. */
const RATES = [12, 15, 24000 / 1001, 24, 25, 30000 / 1001, 30, 48, 50, 60000 / 1001, 60];
export const beat = (l: number[]) => RATES.map((f) => 1 / f).find((d) => l.every((t) => { const k = (t - l[0]) / d; return Math.abs(k - Math.round(k)) * d < 0.0015; }));
/** The camera at any moment between two pictures. A film shows each picture until the next one comes, so it counts from when the one on screen began. */
export function shotAt(s: Solved, now: number): Shot { const l = s.times, t = s.every ? l[0] + Math.floor((now - l[0]) / s.every + 0.05) * s.every : now; if (t <= l[0]) return s.shots[0]; const i = l.findIndex((x) => x > t); if (i < 0) return s.shots.at(-1)!; const k = (t - l[i - 1]) / (l[i] - l[i - 1]), a = s.shots[i - 1], b = s.shots[i], d = times(b.r, [a.r[0], a.r[3], a.r[6], a.r[1], a.r[4], a.r[7], a.r[2], a.r[5], a.r[8]]), r = times(spin(((d[7] - d[5]) / 2) * k, ((d[2] - d[6]) / 2) * k, ((d[3] - d[1]) / 2) * k), a.r); return { r, t: [0, 1, 2].map((j) => a.t[j] + (b.t[j] - a.t[j]) * k) as V3, ...((a.z || b.z) && { z: (a.z ?? 1) + ((b.z ?? 1) - (a.z ?? 1)) * k }) }; }
/** How long the lens is in a picture, in widths of the picture. */
export const lensAt = (s: Solved, shot: Shot) => s.focal * (shot.z ?? 1);
/** From space to shares of the picture, 0 to 1, and how far away it is. */
export const onPicture = (s: Solved, shot: Shot, p: V3): V3 => { const [x, y, z] = project(shot, p, 1), m = lensAt(s, shot) * (1 + (s.bend ?? 0) * Math.min(2, x * x + y * y)); return [x * m + 0.5, (y * m) / s.high + 0.5, z]; };
/** The way from the camera through a place in the picture. */
const sight = (s: Solved, u: number, v: number, shot?: Shot): V3 => { const f = shot ? lensAt(s, shot) : s.focal, X = (u - 0.5) / f, Y = ((v - 0.5) * s.high) / f; let x = X, y = Y; if (s.bend) for (let i = 0; i < 12; i++) { const m = 1 + s.bend * (x * x + y * y); x = X / m; y = Y / m; } return [x, y, 1]; };

export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, along = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
export type Stand = 'on' | 'up' | 'face';
/** The four corners of a sheet in space: lying on the surface around a place in the picture, standing on it, or facing the camera. `size` is its width as a share of the picture. */
export function sheet(s: Solved, t: number, at: [number, number], ids: number[], how: Stand, size: number, turn: number, wide: number, /** Lies or stands on this instead of on what is near the place. */ floor?: Ground): V3[] | null {
  const shot = shotAt(s, t), eye = back(shot.r, [-shot.t[0], -shot.t[1], -shot.t[2]]), ray = unit(back(shot.r, sight(s, at[0], at[1], shot))), ahead = back(shot.r, [0, 0, 1]), right = back(shot.r, [1, 0, 0]), up = back(shot.r, [0, -1, 0]);
  const near = s.points.map((q) => { const [x, y, z] = onPicture(s, shot, q.p); return { ...q, z, d: Math.hypot(x - at[0], (y - at[1]) * s.high) }; }).filter((q) => q.z > 0), mine = ids.length > 2 ? near.filter((q) => ids.includes(q.id)) : near.sort((a, b) => a.d - b.d).slice(0, 14); if (mine.length < 3 && !(floor && how !== 'face')) return null; const z = median(mine.map((q) => q.z));
  let n: V3 = [-ahead[0], -ahead[1], -ahead[2]], o = along(eye, ray, z / dot(ray, ahead));
  if (floor && how !== 'face') { const q = dot(ray, floor.n), d = dot(minus(floor.o, eye), floor.n) / q; if (Math.abs(q) < 0.004 || d <= 0) return null; n = q > 0 ? [-floor.n[0], -floor.n[1], -floor.n[2]] : floor.n; o = along(eye, ray, d); }
  else if (!s.turns && how !== 'face') { let best = -1; for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) for (let k = j + 1; k < mine.length; k++) { const a = mine[i].p, c = cross(minus(mine[j].p, a), minus(mine[k].p, a)); if (Math.hypot(...c) < z * z * 1e-4) continue; const m = unit(c), v = mine.reduce((q, x) => { const e = Math.abs(dot(minus(x.p, a), m)) / (z * 0.02); return q + 1 / (1 + e * e); }, 0); if (v > best) { best = v; n = m; o = a; } }
    if (best > 0) { const fit = mine.filter((x) => Math.abs(dot(minus(x.p, o), n)) < z * 0.03).map((x) => x.p); if (fit.length > 3) { const c = fit.reduce((a, p) => along(a, p, 1 / fit.length), [0, 0, 0] as V3); let m = n; for (let r = 0; r < 40; r++) { const g = fit.reduce((a, p) => { const d = minus(p, c); return along(a, d, dot(d, m)); }, [0, 0, 0] as V3); m = unit(along(m, g, -0.5 / (fit.length * z * z * 0.2))); } if (dot(m, n) > 0.9) { n = m; o = c; } } } if (dot(n, ray) > 0) n = [-n[0], -n[1], -n[2]]; const q = dot(ray, n); /* A road is seen at a very low angle. */ if (Math.abs(q) < 0.008) return null; o = along(eye, ray, dot(minus(o, eye), n) / q); if (dot(minus(o, eye), ahead) <= 0) return null; }
  const far = dot(minus(o, eye), ahead), W = (size * far) / lensAt(s, shot), H = W * wide; let x: V3, y: V3; if (how === 'up') { x = unit(minus(right, along([0, 0, 0], n, dot(right, n)))); y = n; o = along(o, y, H / 2); } else { const flat = Math.abs(dot(up, n)) > 0.8 ? ahead : up; y = unit(minus(flat, along([0, 0, 0], n, dot(flat, n)))); x = cross(y, n); if (dot(x, right) < 0) x = [-x[0], -x[1], -x[2]]; }
  const c = Math.cos((turn * Math.PI) / 180), q = Math.sin((turn * Math.PI) / 180); return ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([i, j]) => { const a = (i * W) / 2, b = (j * H) / 2; return along(along(o, x, a * c + b * q), y, b * c - a * q); });
}

/* Flat things that move by themselves, and holding a picture still */
type Pair = [number, number, number, number];
/** The change of view that takes four or more places to where they are now. */
export function warpOf(l: Pair[], weigh?: number[]): number[] | null { const n = 8, A = new Float64Array(64), b = new Float64Array(8); for (const [j0, [x, y, u, v]] of l.entries()) for (const [row, q] of [[[x, y, 1, 0, 0, 0, -u * x, -u * y], u], [[0, 0, 0, x, y, 1, -v * x, -v * y], v]] as [number[], number][]) for (let i = 0; i < n; i++) { const w = weigh?.[j0] ?? 1; b[i] += w * row[i] * q; for (let j = 0; j < n; j++) A[i * n + j] += w * row[i] * row[j]; } for (let i = 0; i < n; i++) A[i * n + i] += 1e-10; return cholesky(A, b, n) ? [...b, 1] : null; }
export const warped = (m: number[], x: number, y: number): [number, number] => { const w = m[6] * x + m[7] * y + 1; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
/** The movement most pairs agree with. `stiff`: only moving, turning and growing. */
export function agreed(l: Pair[], stiff: boolean): number[] | null {
  const fit = (q: Pair[]): number[] | null => { if (!stiff) return warpOf(q); let ax = 0, ay = 0, bx = 0, by = 0; for (const p of q) { ax += p[0]; ay += p[1]; bx += p[2]; by += p[3]; } const n = q.length; ax /= n; ay /= n; bx /= n; by /= n; let d = 0, c = 0, s = 0; for (const p of q) { const x = p[0] - ax, y = p[1] - ay, X = p[2] - bx, Y = p[3] - by; d += x * x + y * y; c += x * X + y * Y; s += x * Y - y * X; } if (d < 1e-9) return null; c /= d; s /= d; return [c, -s, bx - c * ax + s * ay, s, c, by - s * ax - c * ay, 0, 0, 1]; }, need = stiff ? 2 : 4; if (l.length < need) return null; const off = (m: number[], p: Pair) => { const [x, y] = warped(m, p[0], p[1]); return Math.hypot(x - p[2], y - p[3]); }; let best: Pair[] = [], seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 160; k++) { const q = Array.from({ length: need }, () => l[Math.floor(rnd() * l.length)]); if (new Set(q).size < need) continue; const m = fit(q); if (!m) continue; const inn = l.filter((p) => off(m, p) < 0.003); if (inn.length > best.length) best = inn; } if (best.length < need) return null; let m = fit(best); for (let k = 0; k < 2 && m; k++) { const inn = l.filter((p) => off(m!, p) < 0.0025); if (inn.length < need) break; m = fit(inn); } return m;
}
/** How a flat thing with these corners has moved. A few spots in its middle say little about how it leans, so it only leans when they show that much better than moving, turning and growing does. Between the two it goes smoothly from one to the other. */
export function moved(l: Pair[], corners: [number, number][]): number[] | null {
  const plain = agreed(l, true), free = l.length >= 8 ? agreed(l, false) : null; if (!plain || !free) return plain ?? free; const off = (m: number[], p: Pair) => { const [x, y] = warped(m, p[0], p[1]); return Math.hypot(x - p[2], y - p[3]); }, miss = (m: number[]) => l.reduce((a, p) => a + Math.min(off(m, p), 0.006) ** 2, 0) / l.length + 2e-7, gain = miss(free) / miss(plain), use = l.filter((p) => Math.min(off(free, p), off(plain, p)) < 0.003); if (use.length < 4) return plain;
  const w = 0.5 * use.length * Math.min(1, gain * 1.2) ** 3; return warpOf([...use, ...corners.map(([x, y]): Pair => [x, y, ...warped(plain, x, y)])], [...use.map(() => 1), ...corners.map(() => w)]);
}
/** A solved camera that was written down and read again. The ways of its spots over the picture are gone, so it can be used but not worked on. */
export const solvedLike = (s: Omit<Solved, 'paths'>): Solved => ({ ...s, paths: [] });
