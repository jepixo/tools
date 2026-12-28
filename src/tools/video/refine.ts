import { away, back, cholesky, looks, project, seen, slackOf, spin, spot, times, turned, type M3, type Path, type Shot, type V3 } from './camera';

/* The last touch on a solved camera: every picture of the film and every spot at once. Until here pictures were placed one after the other, and a small mistake in one of them makes things in the scene jump. */

const mid = (l: number[]) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0), eyeOf = (s: Shot): V3 => back(s.r, [-s.t[0], -s.t[1], -s.t[2]]), flip = (r: M3): M3 => [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]];
/** The turn that takes one camera to another, as an axis with its length. */
const between = (a: M3, b: M3): V3 => { const d = times(b, flip(a)), c = Math.min(1, Math.max(-1, (d[0] + d[4] + d[8] - 1) / 2)), w = Math.acos(c), k = w < 1e-5 ? 0.5 : w / (2 * Math.sin(w)); return [(d[7] - d[5]) * k, (d[2] - d[6]) * k, (d[3] - d[1]) * k]; };
/** Where a piece of the film is missing: one step that is far longer than those on both sides of it. A picture that merely sits wrong has a long step before it and one after it. */
const holes = (eyes: V3[]): boolean[] => { const s = eyes.slice(1).map((e, i) => Math.hypot(e[0] - eyes[i][0], e[1] - eyes[i][1], e[2] - eyes[i][2])); return s.map((v, i) => { const by = [i - 3, i - 2, i - 1, i + 1, i + 2, i + 3].filter((j) => j >= 0 && j < s.length).map((j) => s[j]); return by.length > 2 && v > 2.5 * Math.max(...by) + 1e-9; }); };
/** Pictures that stand out from the ones before and after them go between those. */
function jolts(shots: Shot[]): Shot[] {
  const eyes = shots.map(eyeOf), out = [...shots], far = shots.map((_, k) => (k && k < shots.length - 1 ? Math.hypot(...[0, 1, 2].map((i) => eyes[k][i] - (eyes[k - 1][i] + eyes[k + 1][i]) / 2)) : 0)), usual = mid(far.slice(1, -1)), gone = holes(eyes);
  for (let k = 1; k < shots.length - 1; k++) if (!gone[k - 1] && !gone[k] && far[k] > 8 * usual + 1e-9 && far[k] >= far[k - 1] && far[k] >= far[k + 1]) { const w = between(out[k - 1].r, out[k + 1].r), r = times(spin(w[0] / 2, w[1] / 2, w[2] / 2), out[k - 1].r), c = [0, 1, 2].map((i) => (eyes[k - 1][i] + eyes[k + 1][i]) / 2) as V3; out[k] = { r, t: turned(r, [-c[0], -c[1], -c[2]]) }; }
  return out;
}
export interface Fine { shots: Shot[]; points: { id: number; p: V3 }[]; focal: number; /** How much the lens bends straight lines: a spot at `r` lens lengths from the middle is seen at `r(1 + bend r²)`. */ bend: number; /** How far off the spots are in the middle, as a share of the width. */ off: number; }
/** The paths as they would be without a zoom. */
export const unzoomed = (paths: Path[], zoom: number[]): Path[] => paths.map((p) => ({ from: p.from, at: p.at.map((x, i) => x * Math.exp(-(zoom[p.from + (i >> 1)] ?? zoom.at(-1) ?? 0))) }));

/** `calm` says how far the camera may leave an even way, against what is usual in this film. Real bumps stay: they show in all the spots, and turning is left alone. */
export async function refine(from: Shot[], paths: Path[], f0: number, turns: boolean, { rounds = 24, calm = 1, lens = true, most = 420, /** The length of the lens is known, so only how much it bends is looked for. */ known = 0, /** The lens may be another length in every picture. */ zoom = false, /** Lets the page draw between the rounds, and says how far it is. False stops it. */ more = undefined as ((share: number) => boolean | Promise<boolean>) | undefined } = {}): Promise<Fine | null> {
  const given = paths; let zs = from.map((x) => (zoom ? Math.log(x.z ?? 1) : 0)); if (zoom) paths = unzoomed(given, zs); let shots = turns ? [...from] : jolts(from), f = f0, bend = 0, off = 0; const n = shots.length, far = away(shots), tight = known ? 1e-3 : 6e-8, aim = known || f0; if (n < 3) return null;
  // Spots that agree with the camera, the ones that are seen longest first, spread over the picture.
  const straight = (at: number[]) => at.map((_, i) => { const j = i & ~1, X = at[j] / f, Y = at[j + 1] / f; let x = X, y = Y; for (let q = 0; q < 8; q++) { const m = 1 + bend * (x * x + y * y); x = X / m; y = Y / m; } return (i & 1 ? y : x) * f; });
  const fits = () => paths.flatMap((p, id) => { if (p.at.length < 12 || p.from >= n) return []; const l = looks(p, shots, 14); if (l.length < 4) return []; if (bend) { const u = straight(l.flatMap((o) => [o.u, o.v])); l.forEach((o, i) => { o.u = u[i * 2]; o.v = u[i * 2 + 1]; }); } const x = spot(l, f, far); return x.e < 0.0016 + 0.01 * slackOf(l) ? [{ id, p: x.p, m: Math.min(n - p.from, p.at.length >> 1), box: Math.floor((p.at[0] + 0.5) * 10) * 100 + Math.floor((p.at[1] + 1) * 12) }] : []; });
  const chosen = () => { const l = fits(); if (l.length <= most) return l; const boxes = new Map<number, typeof l>(); for (const x of l.sort((a, b) => b.m - a.m)) boxes.set(x.box, [...(boxes.get(x.box) ?? []), x]); const pick: typeof l = []; for (let i = 0; pick.length < most; i++) for (const b of boxes.values()) if (b[i] && pick.length < most) pick.push(b[i]); return pick; };
  const watched = () => l.map(({ id, m }) => { const p = given[id], step = Math.max(1, Math.floor(m / 70)), o: { c: number; u: number; v: number }[] = []; for (let i = 0; i < m; i += step) o.push({ c: p.from + i, u: p.at[i * 2], v: p.at[i * 2 + 1] }); return o; });
  let l = chosen(); if (l.length < 12) return null;
  let pts = l.map((x) => x.p); const Q = turns ? 3 : 6, D = Q + (zoom ? 1 : 0), G = lens ? 2 : 0, N = (n - 1) * D + G, at = (k: number) => (k - 1) * D;
  let obs = watched();
  const see = (s: Shot, p: V3, f_: number, b: number): V3 => { const [x, y, z] = project(s, p, 1), g = f_ * (1 + b * (x * x + y * y)); return [x * g, y * g, z]; };
  const misses = (S: Shot[], P: V3[], f_: number, b: number, q = zs) => obs.flatMap((o, i) => o.map((x) => { const [u, v, z] = see(S[x.c], P[i], zoom ? f_ * Math.exp(q[x.c]) : f_, b); return z > 1e-4 ? Math.hypot(u - x.u, v - x.v) : 1; }));
  let near = Math.max(1.5e-4, 2.5 * mid(misses(shots, pts, f, bend))), pull = 0, gone: boolean[] = []; const bumps = (S: Shot[]) => { const e = S.map(eyeOf); return e.slice(1, -1).map((c, i): V3 => (gone[i] || gone[i + 1] ? [0, 0, 0] : ([0, 1, 2].map((j) => e[i][j] - 2 * c[j] + e[i + 2][j]) as V3))); };
  const weigh = () => { if (turns || !calm) return; gone = holes(shots.map(eyeOf)); const b = bumps(shots).map((x) => Math.hypot(...x)), usual = Math.max(mid(b), 1e-9); pull = (calm * near / 2.5 / usual) ** 2 * 3; };
  // Spots count less the further off they are, and a bump in the way counts less the bigger it is, so that a real one is not ironed out.
  const even = 100 * (near / 1e-3) ** 2, cost = (S: Shot[], P: V3[], f_: number, b: number, q = zs) => { let s = 0; if (zoom) for (let k = 1; k < n - 1; k++) s += even * (q[k - 1] - 2 * q[k] + q[k + 1]) ** 2; for (const e of misses(S, P, f_, b, q)) s += near * near * Math.log(1 + (e / near) ** 2); if (pull) for (const x of bumps(S)) s += pull * (x[0] ** 2 + x[1] ** 2 + x[2] ** 2); return s + (lens ? obs.length * 1e-8 * (b / 0.1) ** 2 + obs.length * tight * Math.log(f_ / aim) ** 2 : 0); };
  for (const pass of [0, 1, 2]) {
    // The camera is better known after each pass, and spots that did not fit before may fit now.
    if (pass) { if (zoom) paths = unzoomed(given, zs); const now = chosen(); if (now.length > l.length * 0.9) { const had = new Map(l.map((x, i) => [x.id, pts[i]])); l = now; pts = l.map((x) => had.get(x.id) ?? x.p); obs = watched(); } } weigh(); let e = cost(shots, pts, f, bend), damp = 1e-4;
    for (let round = 0; round < rounds / 3; round++) {
      if (more && !(await more((pass + (round * 3) / rounds) / 3))) return null;
      const S = new Float64Array(N * N), g = new Float64Array(N), keep: { inv: number[]; b: number[]; w: [number, Float64Array][] }[] = [];
      obs.forEach((list, pi) => {
        const V = [0, 0, 0, 0, 0, 0], b = [0, 0, 0], W: [number, Float64Array][] = [], wf = new Float64Array(6);
        for (const o of list) {
          const { r, t } = shots[o.c], q = turned(r, pts[pi]), X = q[0] + t[0], Y = q[1] + t[1], Z = q[2] + t[2]; if (Z < 1e-4) continue; const x = X / Z, y = Y / Z, rr = x * x + y * y, m = 1 + bend * rr, zz = zoom ? Math.exp(zs[o.c]) : 1, L = f * zz, eu = o.u - L * x * m, ev = o.v - L * y * m, k = 1 / (1 + (eu * eu + ev * ev) / (near * near)), xx = L * (m + 2 * bend * x * x), xy = 2 * L * bend * x * y, yy = L * (m + 2 * bend * y * y), a: V3 = [xx / Z, xy / Z, -(x * xx + y * xy) / Z], c: V3 = [xy / Z, yy / Z, -(x * xy + y * yy) / Z];
          const ja = [a[2] * q[1] - a[1] * q[2], a[0] * q[2] - a[2] * q[0], a[1] * q[0] - a[0] * q[1], ...(turns ? [] : a), ...(zoom ? [L * x * m] : [])], jc = [c[2] * q[1] - c[1] * q[2], c[0] * q[2] - c[2] * q[0], c[1] * q[0] - c[0] * q[1], ...(turns ? [] : c), ...(zoom ? [L * y * m] : [])], ga = [x * m * zz, L * x * rr], gc = [y * m * zz, L * y * rr], i0 = at(o.c), mine = o.c > 0, F = N - G;
          if (mine) for (let i = 0; i < D; i++) { g[i0 + i] += k * (ja[i] * eu + jc[i] * ev); for (let j = 0; j <= i; j++) S[(i0 + i) * N + i0 + j] += k * (ja[i] * ja[j] + jc[i] * jc[j]); for (let j = 0; j < G; j++) S[(F + j) * N + i0 + i] += k * (ga[j] * ja[i] + gc[j] * jc[i]); }
          for (let j = 0; j < G; j++) { g[F + j] += k * (ga[j] * eu + gc[j] * ev); for (let i = 0; i <= j; i++) S[(F + j) * N + F + i] += k * (ga[j] * ga[i] + gc[j] * gc[i]); }
          const pa = back(r, a), pc = back(r, c); for (let i = 0; i < 3; i++) b[i] += k * (pa[i] * eu + pc[i] * ev); V[0] += k * (pa[0] ** 2 + pc[0] ** 2); V[1] += k * (pa[0] * pa[1] + pc[0] * pc[1]); V[2] += k * (pa[0] * pa[2] + pc[0] * pc[2]); V[3] += k * (pa[1] ** 2 + pc[1] ** 2); V[4] += k * (pa[1] * pa[2] + pc[1] * pc[2]); V[5] += k * (pa[2] ** 2 + pc[2] ** 2);
          if (mine) { const w = new Float64Array(D * 3); for (let i = 0; i < D; i++) for (let j = 0; j < 3; j++) w[i * 3 + j] = k * (ja[i] * pa[j] + jc[i] * pc[j]); W.push([i0, w]); } for (let i = 0; i < G; i++) for (let j = 0; j < 3; j++) wf[i * 3 + j] += k * (ga[i] * pa[j] + gc[i] * pc[j]);
        }
        const m = damp * (V[0] + V[3] + V[5]) / 3 + 1e-9, A = V[0] + m, B = V[1], C = V[2], E = V[3] + m, H = V[4], I = V[5] + m, c0 = E * I - H * H, c1 = C * H - B * I, c2 = B * H - C * E, det = A * c0 + B * c1 + C * c2, inv = det ? [c0 / det, c1 / det, c2 / det, (A * I - C * C) / det, (B * C - A * H) / det, (A * E - B * B) / det] : [0, 0, 0, 0, 0, 0]; if (G) W.push([N - G, wf.slice(0, G * 3)]); keep[pi] = { inv, b, w: W };
        const Y3 = W.map(([, w]) => { const y = new Float64Array(w.length); for (let i = 0; i < w.length; i += 3) { y[i] = inv[0] * w[i] + inv[1] * w[i + 1] + inv[2] * w[i + 2]; y[i + 1] = inv[1] * w[i] + inv[3] * w[i + 1] + inv[4] * w[i + 2]; y[i + 2] = inv[2] * w[i] + inv[4] * w[i + 1] + inv[5] * w[i + 2]; } return y; });
        for (let s = 0; s < W.length; s++) { const [i0] = W[s], y = Y3[s], a = y.length / 3; for (let i = 0; i < a; i++) { const y0 = y[i * 3], y1 = y[i * 3 + 1], y2 = y[i * 3 + 2], row = (i0 + i) * N; g[i0 + i] -= y0 * b[0] + y1 * b[1] + y2 * b[2]; for (let q = 0; q <= s; q++) { const j0 = W[q][0], w = W[q][1], c = q === s ? i + 1 : w.length / 3; for (let j = 0; j < c; j++) S[row + j0 + j] -= y0 * w[j * 3] + y1 * w[j * 3 + 1] + y2 * w[j * 3 + 2]; } } }
      });
      if (pull) bumps(shots).forEach((x, i) => { if (gone[i] || gone[i + 1]) return; // an even way: where the camera is, against the middle of before and after
        const js = [0, 1, 2].map((q) => { const s = shots[i + q], c = q === 1 ? -2 : 1, t = s.t, R = flip(s.r), X: M3 = [0, -t[2], t[1], t[2], 0, -t[0], -t[1], t[0], 0], RX = times(R, X); return { k: i + q, j: [0, 1, 2].map((r) => [-c * RX[r * 3], -c * RX[r * 3 + 1], -c * RX[r * 3 + 2], -c * R[r * 3], -c * R[r * 3 + 1], -c * R[r * 3 + 2]]) }; }).filter((q) => q.k > 0);
        for (let r = 0; r < 3; r++) for (const a of js) for (let p = 0; p < 6; p++) { const u = a.j[r][p]; g[at(a.k) + p] -= pull * u * x[r]; for (const b of js) if (b.k <= a.k) for (let q = 0; q < (b.k === a.k ? p + 1 : 6); q++) S[(at(a.k) + p) * N + at(b.k) + q] += pull * u * b.j[r][q]; }
      });
      if (zoom) for (let k = 1; k < n - 1; k++) { const x = zs[k - 1] - 2 * zs[k] + zs[k + 1], js = [[k - 1, 1], [k, -2], [k + 1, 1]].filter(([c]) => c > 0); for (const [a, u] of js) { g[at(a) + Q] -= even * u * x; for (const [b, v] of js) if (b <= a) S[(at(a) + Q) * N + at(b) + Q] += even * u * v; } }
      if (lens) { const F = N - 2, a = (obs.length * tight) / f ** 2, b = (obs.length * 1e-8) / 0.01; g[F] -= a * f * Math.log(f / aim); S[F * N + F] += a; g[F + 1] -= b * bend; S[(F + 1) * N + F + 1] += b; }
      let top = 0; for (let i = 0; i < N; i++) top = Math.max(top, S[i * N + i]); for (let i = 0; i < N; i++) S[i * N + i] += damp * Math.abs(S[i * N + i]) + 1e-11 * top + 1e-14; if (!cholesky(S, g, N)) { damp = damp * 10; continue; }
      const next = shots.map((c, k): Shot => { const o = at(k); return k ? { r: times(spin(g[o], g[o + 1], g[o + 2]), c.r), t: turns ? c.t : [c.t[0] + g[o + 3], c.t[1] + g[o + 4], c.t[2] + g[o + 5]] } : c; }), z2 = zoom ? zs.map((z, k) => (k ? Math.min(3, Math.max(-3, z + g[at(k) + Q])) : 0)) : zs, f2 = lens ? Math.min(8, Math.max(0.3, f + g[N - 2])) : f, b2 = lens ? Math.min(0.5, Math.max(-0.5, bend + g[N - 1])) : bend;
      const moved = pts.map((p, i): V3 => { const { inv, b, w } = keep[i], q = [...b]; for (const [o, m] of w) for (let k = 0; k < m.length / 3; k++) for (let j = 0; j < 3; j++) q[j] -= m[k * 3 + j] * g[o + k]; return [p[0] + inv[0] * q[0] + inv[1] * q[1] + inv[2] * q[2], p[1] + inv[1] * q[0] + inv[3] * q[1] + inv[4] * q[2], p[2] + inv[2] * q[0] + inv[4] * q[1] + inv[5] * q[2]]; });
      const e2 = cost(next, moved, f2, b2, z2); if (e2 < e) { const small = (e - e2) / e < 1e-5; shots = next; pts = moved; zs = z2; f = f2; bend = b2; e = e2; damp = Math.max(1e-9, damp / 6); if (small) break; } else { damp *= 10; if (damp > 1e6) break; }
    }
    off = mid(misses(shots, pts, f, bend)); near = Math.max(1.2e-4, 2.5 * off); if (pass === 1 && !turns) shots = jolts(shots);
  }
  // A spot that is far off most of the time sits on something else.
  const good = obs.map((o, i) => mid(o.map((x) => { const [u, v, z] = see(shots[x.c], pts[i], zoom ? f * Math.exp(zs[x.c]) : f, bend); return z > 1e-4 ? Math.hypot(u - x.u, v - x.v) : 1; })) < Math.max(0.0008, 4 * off)); return { shots: zoom ? shots.map((x, k) => ({ ...x, z: Math.exp(zs[k]) })) : shots, points: l.flatMap((x, i) => (good[i] ? [{ id: x.id, p: pts[i] }] : [])), focal: f, bend, off };
}

/* Long films. The camera is worked out from every second or third picture, and the ones between are then placed one by one against the spots, whose places are known by now. */
/** The paths as they are when only every `step`th picture is looked at. */
export const thinned = (paths: Path[], step: number): Path[] => paths.map((p) => { const from = Math.ceil(p.from / step), at: number[] = []; for (let k = from * step - p.from; k * 2 < p.at.length; k += step) at.push(p.at[k * 2], p.at[k * 2 + 1]); return { from, at }; });
/** Finds where the camera stood for all `count` pictures, when `few` holds every `step`th. Bumps between two of those are found, since each picture is held to what is seen in it. */
export function filled(few: Shot[], points: { id: number; p: V3 }[], paths: Path[], f: number, bend: number, turns: boolean, step: number, count: number, near: number): Shot[] {
  const long = few.some((x) => x.z) ? Array.from({ length: count }, (_, k) => { const i = Math.min(Math.floor(k / step), few.length - 1), a = Math.log(few[i].z ?? 1), b = Math.log((few[i + 1] ?? few[i]).z ?? 1); return a + ((b - a) * (k % step)) / step; }) : undefined; if (long) paths = unzoomed(paths, long);
  const seenAt: { u: number; v: number; p: V3 }[][] = Array.from({ length: count }, () => []); for (const { id, p } of points) { const w = paths[id]; if (w) for (let i = 0; i * 2 < w.at.length && w.from + i < count; i++) seenAt[w.from + i].push({ u: w.at[i * 2], v: w.at[i * 2 + 1], p }); }
  const found = Array.from({ length: count }, (_, k): Shot => {
    const i = Math.floor(k / step), a = few[Math.min(i, few.length - 1)], b = few[i + 1], share = (k % step) / step; if (!share && few[i]) return few[i]; let s = a;
    if (b) { const w = between(a.r, b.r), r = times(spin(w[0] * share, w[1] * share, w[2] * share), a.r), p = eyeOf(a), q = eyeOf(b), c = [0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * share) as V3; s = { r, t: turned(r, [-c[0], -c[1], -c[2]]) }; }
    const D = turns ? 3 : 6, l = seenAt[k]; if (l.length < 10) return s; const first = s;
    for (let round = 0; round < 8; round++) {
      const S = new Float64Array(D * D), g = new Float64Array(D);
      for (const o of l) { const q = turned(s.r, o.p), Z = q[2] + s.t[2]; if (Z < 1e-4) continue; const x = (q[0] + s.t[0]) / Z, y = (q[1] + s.t[1]) / Z, m = 1 + bend * (x * x + y * y), eu = o.u - f * x * m, ev = o.v - f * y * m, h = 1 / (1 + (eu * eu + ev * ev) / (near * near)), xx = f * (m + 2 * bend * x * x), xy = 2 * f * bend * x * y, yy = f * (m + 2 * bend * y * y), row = (A: V3) => [A[2] * q[1] - A[1] * q[2], A[0] * q[2] - A[2] * q[0], A[1] * q[0] - A[0] * q[1], ...A], ja = row([xx / Z, xy / Z, -(x * xx + y * xy) / Z]), jc = row([xy / Z, yy / Z, -(x * xy + y * yy) / Z]); for (let c = 0; c < D; c++) { g[c] += h * (ja[c] * eu + jc[c] * ev); for (let e = 0; e <= c; e++) S[c * D + e] += h * (ja[c] * ja[e] + jc[c] * jc[e]); } }
      for (let c = 0; c < D; c++) S[c * D + c] *= 1 + 1e-6; if (!cholesky(S, g, D)) return first; const big = Math.hypot(g[0], g[1], g[2]); s = { r: times(spin(g[0], g[1], g[2]), s.r), t: turns ? s.t : [s.t[0] + g[3], s.t[1] + g[4], s.t[2] + g[5]] }; if (big < 1e-8) break;
    }
    const w = between(first.r, s.r); return Math.hypot(...w) < 0.2 && s.t.every(Number.isFinite) ? s : first;
  });
  return long ? found.map((x, k) => ({ ...x, z: Math.exp(long[k]) })) : found;
}
