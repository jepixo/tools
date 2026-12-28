import type { V3 } from './things';

/** A person made of one mesh that bones move. Cloth lies on the mesh itself.
 *  The mesh, where its joints are and how much each point follows which bone come from MakeHuman (makehumancommunity/makehuman), which gives them away under CC0 1.0. It is a mean of its shapes and looks like nobody.
 *  Metres, it stands on 0 and looks along z. */
const BONES = ['hips', 'back', 'chest', 'neck', 'head', 'collar', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot'] as const;
export type Bone = (typeof BONES)[number];
/** Places of the joints: the middle ones, then the left side. The right side mirrors it. */
const AT: V3[] = [[0, 0.8373, -0.0625], [0, 0.9065, -0.0241], [0, 1.0517, 0.0097], [0, 1.347, -0.0013], [0, 1.4545, 0.041], [0.0236, 1.2774, 0.0209], [0.1551, 1.2614, 0.0208], [0.313, 1.0901, 0.0246], [0.4233, 0.9682, 0.1611], [0.0919, 0.8248, 0.0166], [0.1326, 0.4627, 0.0479], [0.1594, 0.0666, 0.027]];
const MIDDLE = 5, SIDE = 7, PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10], SCALE = 1.07;
const rad = Math.PI / 180, ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
type M3 = number[];
const times = (a: M3, b: M3): M3 => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c])), on = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
const about = (axis: 0 | 1 | 2, deg: number): M3 => { const c = Math.cos(deg * rad), s = Math.sin(deg * rad); return axis === 0 ? [1, 0, 0, 0, c, -s, 0, s, c] : axis === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; }, turned = (x: number, y: number, z: number) => times(about(1, y), times(about(0, x), about(2, z)));
/** The shortest way to turn one direction into another. */
const align = (a: V3, b: V3): M3 => { const la = Math.hypot(...a), lb = Math.hypot(...b), [x, y, z] = a.map((q) => q / la), [u, v, w] = b.map((q) => q / lb), c = x * u + y * v + z * w, k = 1 / Math.max(1e-3, 1 + c), p = y * w - z * v, q = z * u - x * w, r = x * v - y * u; return [c + p * p * k, p * q * k - r, p * r * k + q, p * q * k + r, c + q * q * k, q * r * k - p, p * r * k - q, q * r * k + p, c + r * r * k]; };
/** Down along an arm or a leg that is turned forwards by some degrees and outwards by some more. */
const down = (fore: number, out: number): V3 => [Math.sin(out * rad), -Math.cos(fore * rad) * Math.cos(out * rad), Math.sin(fore * rad) * Math.cos(out * rad)];

export interface Body { /** Points. */ n: number; rest: Float32Array; quads: Uint16Array; bone: Uint8Array; share: Uint8Array; /** Those that cloth can lie on. Hands, toes and face are too fine for it. */ firm: Uint32Array; /** 1 for the points of an arm from below the shoulder on. */ arms: Uint8Array }
let kept: Promise<Body> | undefined, here: Body | undefined, lost = 0;
export const readBody = (b: ArrayBuffer): Body => {
  const d = new DataView(b), n = d.getUint32(0, true), m = d.getUint32(4, true), at = Array.from({ length: 6 }, (_, i) => d.getFloat32(8 + i * 4, true)), p = new Uint16Array(b, 32, n * 3), rest = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) rest[i] = (at[i % 3] + (p[i] / 65535) * (at[3 + (i % 3)] - at[i % 3])) * SCALE;
  let o = 32 + n * 6; const quads = new Uint16Array(b.slice(o, o + m * 8)); o += m * 8; const bone = new Uint8Array(b, o, n * 3), share = new Uint8Array(b, o + n * 3, n * 3), firm: number[] = []; for (let i = 0; i < n; i++) { const k = bone[i * 3], part = k < MIDDLE ? k : MIDDLE + ((k - MIDDLE) % SIDE); if (BONES[part] !== 'hand' && !(BONES[part] === 'foot' && rest[i * 3 + 2] > 0.15) && !(BONES[part] === 'head' && rest[i * 3 + 2] > 0.06 * SCALE)) firm.push(i); }
  return { n, rest, quads, bone, share, firm: Uint32Array.from(firm), arms: Uint8Array.from({ length: n }, (_, i) => { const k = bone[i * 3]; return k >= MIDDLE && ['arm', 'fore', 'hand'].includes(BONES[MIDDLE + ((k - MIDDLE) % SIDE)]) && Math.abs(rest[i * 3]) > 0.235 ? 1 : 0; }) };
};
/** Fetches the mesh the first time somebody needs it. */
export const body = (): Promise<Body> => (kept ??= fetch(new URL('./person.bin', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((b) => (here = readBody(b))).catch((e) => { kept = undefined; lost = Date.now(); throw e; }));
/** Whether it could not be fetched a moment ago. After ten seconds it is tried again. */
export const missing = () => lost > Date.now() - 1e4;

/** The mesh, once it is there. */
export const ready = () => here;

/** What each bone does at a moment: how it is turned in the room, and where its joint is. */
export interface Pose { turn: M3[]; at: V3[]; from: V3[]; speed: number }
export interface Moves { /** 0 stands, 1 walks, 2 strides. */ pace: number; /** Seconds until it lowers its arms, so that it can be dressed first. 0 has them down from the start. */ dressed: number; /** Turns around on the spot, in degrees a second. */ spin?: number; /** How far a thick jacket holds the arms out, in degrees. */ apart?: number }
export function pose(t: number, { pace, dressed, spin = 0, apart = 0 }: Moves): Pose {
  const all: V3[] = [...AT, ...AT.slice(MIDDLE).map(([x, y, z]): V3 => [-x, y, z])].map(([x, y, z]): V3 => [x * SCALE, y * SCALE, z * SCALE]), up = (i: number) => (i >= MIDDLE + SIDE ? (PARENT[i - SIDE] >= MIDDLE ? PARENT[i - SIDE] + SIDE : PARENT[i - SIDE]) : PARENT[i]);
  const start = dressed > 0 ? dressed + 0.6 : 0, go = ease((t - start) / 1.4) * Math.min(1, Math.max(0, pace) * 4), arms = dressed > 0 ? 1 - ease((t - dressed) / 1.1) : 0, ph = Math.max(0, t - start) * (3.1 + 2.3 * pace), sw = Math.sin(ph), breath = Math.sin(t * 1.7) * 0.6, turn: M3[] = [], big = 0.7 + 0.3 * pace;
  const whole = about(1, spin * Math.max(0, t - start)), put = (i: number, m: M3) => { turn[i] = times(whole, m); };
  put(0, turned(2 * go, -7 * sw * go * big, 3.2 * Math.cos(ph) * go)); put(1, turned(2 * go, -2 * sw * go, 0.8 * Math.cos(ph) * go)); put(2, turned(2.5 * go - breath * 0.5, 6 * sw * go * big, -1.8 * Math.cos(ph) * go)); put(3, turned(1 * go, 3 * sw * go, -0.6 * Math.cos(ph) * go)); put(4, turned(-1 * go, 0.8 * sw * go, 0));
  const low: number[] = []; for (const s of [1, -1]) {
    const o = s > 0 ? MIDDLE : MIDDLE + SIDE, limb = (k: number, to: V3, extra?: M3) => { const a = all[o + k], b = all[o + k + 1], m = align([b[0] - a[0], b[1] - a[1], b[2] - a[2]], to); put(o + k, extra ? times(extra, m) : m); };
    const chest = turned(2.5 * go, 6 * sw * go * big, -1.8 * Math.cos(ph) * go), swing = (-24 * sw * s * big * (1 - apart / 60) - 3) * go, out = (9 + 66 * arms + apart * (1 - arms)) * s; put(o, times(chest, about(2, 11 * arms * s))); limb(1, on(chest, down(swing, out))); limb(2, on(chest, down(swing + (18 + 16 * Math.max(0, -sw * s)) * go + 9, out * 0.85 - 5 * s * (1 - arms)))); turn[o + 3] = turn[o + 2];
    const p = ph + (s > 0 ? 0 : Math.PI), fore = (3 + 24 * Math.sin(p)) * go * big, knee = 3 + (4 + 56 * Math.max(0, Math.cos(p + 0.35)) ** 1.5) * go * big; limb(4, down(fore + 1, 3.5 * s)); limb(5, down(fore - knee, 2 * s)); put(o + 6, turned(-((fore - knee) * 0.5 + 14 * Math.sin(p) * go * big), 0, 0));
    // How far below the hips this foot is.
    const hipAt = on(times(turn[0], [1, 0, 0, 0, 1, 0, 0, 0, 1]), [all[o + 4][0] - all[0][0], all[o + 4][1] - all[0][1], all[o + 4][2] - all[0][2]]), a = on(turn[o + 4], [all[o + 5][0] - all[o + 4][0], all[o + 5][1] - all[o + 4][1], all[o + 5][2] - all[o + 4][2]]), b = on(turn[o + 5], [all[o + 6][0] - all[o + 5][0], all[o + 6][1] - all[o + 5][1], all[o + 6][2] - all[o + 5][2]]), sole = Math.min(...[[0, -0.071, -0.05], [0.01 * s, -0.071, 0.15]].map((q) => on(turn[o + 6], q as V3)[1])); low.push(hipAt[1] + a[1] + b[1] + sole);
  }
  const at: V3[] = [[-0.014 * Math.cos(ph) * go, -Math.min(...low), all[0][2]]]; for (let i = 1; i < all.length; i++) { const p = up(i), d = on(turn[p], [all[i][0] - all[p][0], all[i][1] - all[p][1], all[i][2] - all[p][2]]); at[i] = [at[p][0] + d[0], at[p][1] + d[1], at[p][2] + d[2]]; }
  return { turn, at, from: all, speed: go * (0.5 + 0.85 * pace) };
}
/** Moves the points with their bones, and works out which way each of them faces. */
export function skin(b: Body, p: Pose, x: Float32Array, n: Float32Array) {
  const many = p.turn.length, M = new Float32Array(many * 12); for (let i = 0; i < many; i++) { const r = p.turn[i], f = p.from[i], a = p.at[i], d = on(r, f); M.set([r[0], r[1], r[2], a[0] - d[0], r[3], r[4], r[5], a[1] - d[1], r[6], r[7], r[8], a[2] - d[2]], i * 12); }
  const { rest, bone, share, quads: q } = b; for (let i = 0, k = 0; i < b.n; i++, k += 3) { const a = rest[k], c = rest[k + 1], d = rest[k + 2]; let u = 0, v = 0, w = 0; for (let e = 0; e < 3; e++) { const s = share[k + e] / 255; if (!s) continue; const o = bone[k + e] * 12; u += s * (M[o] * a + M[o + 1] * c + M[o + 2] * d + M[o + 3]); v += s * (M[o + 4] * a + M[o + 5] * c + M[o + 6] * d + M[o + 7]); w += s * (M[o + 8] * a + M[o + 9] * c + M[o + 10] * d + M[o + 11]); } x[k] = u; x[k + 1] = v; x[k + 2] = w; }
  n.fill(0); for (let k = 0; k < q.length; k += 4) { const i = q[k] * 3, j = q[k + 1] * 3, l = q[k + 2] * 3, m = q[k + 3] * 3, e0 = x[l] - x[i], e1 = x[l + 1] - x[i + 1], e2 = x[l + 2] - x[i + 2], f0 = x[m] - x[j], f1 = x[m + 1] - x[j + 1], f2 = x[m + 2] - x[j + 2], a = e1 * f2 - e2 * f1, c = e2 * f0 - e0 * f2, d = e0 * f1 - e1 * f0; for (const o of [i, j, l, m]) { n[o] += a; n[o + 1] += c; n[o + 2] += d; } }
  for (let k = 0; k < b.n * 3; k += 3) { const l = 1 / (Math.sqrt(n[k] * n[k] + n[k + 1] * n[k + 1] + n[k + 2] * n[k + 2]) + 1e-20); n[k] *= l; n[k + 1] *= l; n[k + 2] *= l; }
}
