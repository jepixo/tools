import type { Laid } from './ropes';
import type { V3 } from './things';

/** Clothes that are cut to the measure of the person in `person.ts` and begin where they are worn: trousers, and a jacket. Each is made of panels like real ones. Panels are sewn wherever their edges lie on each other. */
type Way = (t: number) => number;
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, mixed = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** A line through some points, as a smooth way from one to the next. */
const through = (l: [number, number][]): Way => (x) => { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const t = (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]), a = l[Math.max(0, i - 2)], b = l[i - 1], c = l[i], d = l[Math.min(l.length - 1, i + 1)], w = c[0] - b[0], m0 = (w * (c[1] - a[1])) / (c[0] - a[0]), m1 = (w * (d[1] - b[1])) / (d[0] - b[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1; } return l[l.length - 1][1]; };
const rad = Math.PI / 180, far = (a: V3, b: V3) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

/** Panels, and what is sewn. */
class Pattern {
  x: number[] = []; uv: number[] = []; at: number[] = []; quads: number[] = []; private cols = 0; private side = 0; grids: { o: number; nx: number; ny: number }[] = [];
  /** A panel of `nx` by `ny` squares. `f` says where a point is, `high` how far up its rows are on the cloth. `out` is a place inside, so that its front looks away from there. */
  panel(nx: number, ny: number, f: (i: number, j: number) => V3, high: (j: number) => number, out: (i: number, j: number) => V3) {
    const p = (i: number, j: number) => f(i, j), a = p(nx >> 1, ny >> 1), b = p((nx >> 1) + 1, ny >> 1), c = p(nx >> 1, (ny >> 1) + 1), q = out(nx >> 1, ny >> 1), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], turned = n[0] * (a[0] - q[0]) + n[1] * (a[1] - q[1]) + n[2] * (a[2] - q[2]) < 0, o = this.x.length / 3; let most = 0;
    for (let j = 0; j <= ny; j++) { const row = Array.from({ length: nx + 1 }, (_, i) => p(turned ? nx - i : i, j)), s = [0]; for (let i = 1; i <= nx; i++) s.push(s[i - 1] + far(row[i], row[i - 1])); const mid = s[nx] / 2; most = Math.max(most, mid); row.forEach((v, i) => { this.x.push(...v); this.uv.push(this.side + s[i] - mid, high(j)); this.at.push(this.cols + i, j); }); }
    for (let k = o * 2; k < this.uv.length; k += 2) this.uv[k] += most; this.side += most * 2 + 0.1;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = o + j * (nx + 1) + i; this.quads.push(k, k + 1, k + nx + 2, k + nx + 1); } this.cols += nx + 2; this.grids.push({ o, nx, ny }); return { turned, id: (i: number, j: number) => o + j * (nx + 1) + (turned ? nx - i : i) };
  }
  done(gap: number, ends: [number[], number[]]): Laid {
    const rim: number[] = []; for (const { o, nx, ny } of this.grids) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (a: number) => this.uv[(o + j * (nx + 1) + a) * 2], v = (b: number) => this.uv[(o + b * (nx + 1) + i) * 2 + 1]; rim.push(Math.min(u(i) - u(0), u(nx) - u(i), Math.abs(v(j) - v(0)), Math.abs(v(ny) - v(j)))); }
    const had = new Map<string, number>(), all = new Map<string, number[]>(), sewn: [number, number][] = []; for (let i = 0; i < this.x.length / 3; i++) { const key = [0, 1, 2].map((k) => Math.round(this.x[i * 3 + k] * 1e4)).join(), a = had.get(key); if (a !== undefined) sewn.push([a, i]); had.set(key, i); all.set(key, [...(all.get(key) ?? []), i]); }
    return { x: this.x, uv: this.uv, at: this.at, quads: this.quads, strands: [], girths: [], ends, gap, shaped: true, sewn, rim, corners: [...all.values()].filter((l) => l.length > 2).flat() };
  }
}

/** The legs from the ankle up: the inside, the outside, the back and the front of the right one. */
const LEG = { in: through([[0.08, 0.115], [0.14, 0.116], [0.26, 0.096], [0.38, 0.079], [0.5, 0.057], [0.62, 0.035], [0.74, 0.012], [0.8, 0]]), out: through([[0.08, 0.172], [0.14, 0.171], [0.26, 0.183], [0.38, 0.193], [0.5, 0.182], [0.62, 0.177], [0.74, 0.189], [0.8, 0.19]]), back: through([[0.08, -0.039], [0.14, -0.036], [0.26, -0.054], [0.38, -0.063], [0.5, -0.037], [0.62, -0.033], [0.74, -0.042], [0.8, -0.073]]), front: through([[0.08, 0.04], [0.14, 0.032], [0.26, 0.041], [0.38, 0.054], [0.5, 0.093], [0.62, 0.119], [0.74, 0.132], [0.8, 0.132]]) };
/** From the hips up to the chest: half as wide as it is, the back and the front. */
const TRUNK = { wide: through([[0.78, 0.19], [0.86, 0.19], [0.92, 0.185], [0.98, 0.162], [1.04, 0.147], [1.1, 0.15], [1.16, 0.158], [1.22, 0.165], [1.28, 0.17]]), back: through([[0.78, -0.07], [0.86, -0.093], [0.92, -0.092], [0.98, -0.078], [1.04, -0.046], [1.1, -0.03], [1.16, -0.033], [1.22, -0.048], [1.28, -0.064]]), front: through([[0.78, 0.132], [0.86, 0.128], [0.92, 0.131], [0.98, 0.139], [1.04, 0.143], [1.1, 0.146], [1.16, 0.151], [1.22, 0.153], [1.28, 0.152]]) };
/** A point of an oval that is a little square, as bodies are. 0 looks to the front, 90 to the right. */
const oval = (deg: number, x: number, wide: number, back: number, front: number, y: number, square = 0.86): V3 => { const s = Math.sin(deg * rad), c = Math.cos(deg * rad), p = (v: number) => Math.sign(v) * Math.abs(v) ** square, mid = (back + front) / 2; return [x + wide * p(s), y, mid + ((front - back) / 2) * p(c)]; };

/** Trousers. `loose` 1 is a straight leg, `long` 1 reaches the ankles, `cuff` gathers the legs below. */
export function trousers(loose: number, long: number, cuff: number, detail: number): Laid {
  const w = new Pattern(), WAIST = 1.0, FORK = 0.772, hem = FORK - (FORK - 0.085) * Math.min(1.05, Math.max(0.12, long)), gap = (WAIST - hem) / Math.max(16, detail), low = Math.max(4, Math.round((FORK - hem) / gap)), up = Math.max(5, Math.round(0.25 / gap)), A = Math.max(6, Math.round((0.3 + 0.05 * loose) / gap)), end: number[] = [], top: number[] = [];
  const room = (y: number) => (0.008 + 0.022 * loose * ease((0.95 - y) / 0.5)) * (1 - cuff * 0.85 * ease((hem + 0.14 - y) / 0.12)), leg = (deg: number, y: number): V3 => { const r = room(y), a = LEG.in(y) - r * (y > 0.6 ? 0.25 : 1), b = LEG.out(y) + r; return oval(deg, (a + b) / 2, (b - a) / 2, LEG.back(y) - r * 1.1, LEG.front(y) + r * 0.9, y); };
  const slim = (y: number) => 0.004 + 0.006 * ease((1 - y) / 0.08), hip = (deg: number, y: number): V3 => oval(deg, 0, TRUNK.wide(y) + slim(y), TRUNK.back(y) - slim(y) * 1.4, TRUNK.front(y) + slim(y), y);
  for (const s of [1, -1]) for (const behind of [false, true]) {
    // Columns go from the inside of the leg, and above it from the middle of the body, to the seam on the outside.
    const p = w.panel(A, low + up, (i, j) => {
      const t = i / A; let q: V3; if (j < low) { const y = mix(hem, FORK, j / low); q = leg(behind ? 270 - 180 * t : -90 + 180 * t, y); if (!i) q[0] = Math.max(0.004 * (1 - j / low), q[0]); /* Towards the fork the inside goes over into the middle. */ const k = ease((j / low - 0.7) / 0.3); q[0] = mix(q[0], Math.max(0, q[0] - 0.012), k); q[1] += k * 0.028 * Math.sin((t * Math.PI) / 2); }
      else { const h = (j - low) / up, y = mix(FORK + 0.028, WAIST, h), a = leg(behind ? 270 - 180 * t : -90 + 180 * t, FORK), b = hip(behind ? 180 - 90 * t : 90 * t, y), k = ease(h / 0.62); a[0] = Math.max(0, a[0] - 0.012); a[1] = y; q = mixed(a, b, k); const mid = mix(FORK, WAIST, h ** 1.1); q[1] = mix(mid, y, Math.sin((t * Math.PI) / 2)); if (!i) q[0] = 0; }
      if (j === low && !i) q = [0, FORK, 0.012]; return [q[0] * s, q[1], q[2]];
    }, (j) => (j < low ? ((FORK - hem) * j) / low : FORK - hem + ((WAIST - FORK) * (j - low)) / up), (_, j) => (j < low ? [0.1 * s, 0.4, 0.02] : [0, 0.9, 0.02]));
    for (let i = 0; i <= A; i++) { end.push(p.id(i, 0)); top.push(p.id(i, low + up)); }
  }
  return w.done(gap, [end, top]);
}

/** A jacket with long sleeves and a collar that stands. `zip` is how far it is closed, `cuff` gathers it at its hem and its sleeves. The person holds the arms out while it is put on. */
export function jacket(loose: number, long: number, zip: number, cuff: number, detail: number): Laid {
  const w = new Pattern(), PIT = 1.262, hem = PIT - 0.44 * Math.min(1.9, Math.max(0.35, long)), gap = 0.72 / Math.max(16, detail), r = 0.012 + 0.024 * loose, low = Math.max(4, Math.round((PIT - hem) / gap)), up = Math.max(6, Math.round(0.24 / gap)), shoulder = Math.max(4, Math.round(0.11 / gap)), neckF = Math.max(4, Math.round(0.13 / gap)), neckB = Math.max(3, Math.round(0.085 / gap)), end: number[] = [], top: number[] = [];
  const pinch = (y: number) => 1 - cuff * 0.06 * ease((hem + 0.07 - y) / 0.06), ring = (deg: number, y: number): V3 => { const k = pinch(y); return oval(deg, 0, (Math.max(TRUNK.wide(y), 0.168) + r * 1.1) * k, (Math.min(TRUNK.back(y), -0.055) - r) * k, (Math.max(TRUNK.front(y), 0.14) + r) * k, y); };
  const lift = 0.01 + r * 0.35, tip: V3 = [0.196 + r * 0.4, 1.432 + lift, 0.012], side: V3 = [0.082, 1.462 + lift, 0.008], nape: V3 = [0, 1.452 + lift, -0.062], throat: V3 = [0, 1.392 + lift, 0.108 + r * 0.4], pit = ring(90, PIT);
  // The edge that the sleeve is sewn to, from the armpit up to the shoulder.
  const hole = (q: number, behind: boolean): V3 => { const p = mixed(pit, tip, q), b = Math.sin(q * Math.PI); return [p[0] - 0.02 * b, p[1], p[2] + b * (behind ? -0.062 - r * 0.5 : 0.056 + r * 0.5)]; };
  const brow = (k: number, behind: boolean): V3 => { const n = behind ? neckB : neckF; if (k <= shoulder) { const p = mixed(tip, side, k / shoulder); return p; } const a = (((k - shoulder) / n) * Math.PI) / 2, to = behind ? nape : throat; return [side[0] * Math.cos(a) ** 0.9, mix(side[1], to[1], behind ? Math.sin(a) ** 1.5 : 1 - Math.cos(a) ** 1.25), mix(side[2], to[2], Math.sin(a))]; };
  const closed = low + up - Math.round((1 - clamp(zip)) * (low + up)), height = (j: number) => (j < low ? ((PIT - hem) * j) / low : PIT - hem + (0.2 * (j - low)) / up);
  // k counts from the armhole to the middle.
  const place = (k: number, j: number, behind: boolean): V3 => {
    const n = shoulder + (behind ? neckB : neckF), t = 1 - k / n, deg = behind ? 180 - 90 * t : 90 * t; if (j <= low) return ring(deg, mix(hem, PIT, j / low)); const q = (j - low) / up, a = ring(deg, PIT), b = brow(k, behind), z = q ** (behind ? 1.7 : 2.1), p: V3 = [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], z)], e = ((): V3 => { const c = ring(90, PIT), d = brow(0, behind); return [mix(c[0], d[0], q), mix(c[1], d[1], q), mix(c[2], d[2], z)]; })(), h = hole(q, behind), s = t ** 3; return [p[0] + (h[0] - e[0]) * s, p[1] + (h[1] - e[1]) * s, p[2] + (h[2] - e[2]) * s];
  }, inside = (_: number, j: number): V3 => [0, j < low ? 1.0 : 1.3, 0.03];
  const nf = shoulder + neckF, nb = shoulder + neckB, open = (j: number) => (j <= closed ? 0 : 0.006 + 0.05 * ease((j - closed) / (low + up) / 0.5));
  for (const s of [1, -1]) { const p = w.panel(nf, low + up, (i, j) => { const q = place(i, j, false), o = open(j) * ease((i - shoulder) / neckF); return [(q[0] + o) * s, q[1], q[2]]; }, height, inside); for (let i = 0; i <= nf; i++) end.push(p.id(i, 0)); }
  { const p = w.panel(nb * 2, low + up, (i, j) => { const q = place(i <= nb ? i : nb * 2 - i, j, true); return i <= nb ? q : [-q[0], q[1], q[2]]; }, height, inside); for (let i = 0; i <= nb * 2; i++) end.push(p.id(i, 0)); }
  // The collar stands on the edge around the neck.
  { const n = neckF * 2 + neckB * 2, tall = Math.max(3, Math.round(0.062 / gap)), base = (i: number): V3 => { const half = neckF + neckB, m = i <= half ? i : n - i, q = m <= neckF ? brow(shoulder + neckF - m, false) : brow(shoulder + m - neckF, true), o = open(low + up) * ease(m <= neckF ? (neckF - m) / neckF : 0), x = q[0] + o; return [i <= half ? x : -x, q[1], q[2]]; }; const p = w.panel(n, tall, (i, j) => { const b = base(i), h = j / tall; return [b[0] * (1 - 0.1 * h), b[1] + 0.062 * h, b[2] - 0.006 * h + (b[2] > 0.02 ? 0.006 * h : 0)]; }, (j) => height(low + up) + (0.062 * j) / tall, (_, j) => [0, 1.44 + j * gap, 0.02]); for (let i = 0; i <= n; i++) top.push(p.id(i, 0)); }
  // Sleeves: a tube from the armhole along the arm, sewn below it.
  const from: V3 = [0.2, 1.374, 0.016], to: V3 = [0.6, 1.226, 0.043], l = far(from, to), way = [0, 1, 2].map((k) => (to[k] - from[k]) / l), rows = Math.max(8, Math.round((l + 0.02) / gap)), fat = through([[0, 0.058], [0.12, 0.052], [0.24, 0.046], [0.32, 0.041], [0.43, 0.036]]);
  for (const s of [1, -1]) {
    w.panel(up * 2, rows, (i, j) => {
      const behind = i > up, q = (behind ? up * 2 - i : i) / up, a = hole(q, behind), h = j / rows, y = h * l, c: V3 = [from[0] + way[0] * y, from[1] + way[1] * y, from[2] + way[2] * y], deg = -90 + (i / (up * 2)) * 360, k = (fat(y) + r * 0.85 + 0.006) * (1 - cuff * 0.3 * ease((h - 0.86) / 0.1)), u = Math.sin(deg * rad) * k, z = Math.cos(deg * rad) * k, b: V3 = [c[0] - way[1] * u, c[1] + way[0] * u, c[2] + z], p = j ? mixed(a, b, ease(h / 0.34)) : a; if (j) p[0] = mix(a[0] + way[0] * y, b[0], ease(h / 0.34)); return [p[0] * s, p[1], p[2]];
    }, (j) => -((j / rows) * l) - 0.03, (_, j) => [(from[0] + (way[0] * l * j) / rows) * s, from[1] + (way[1] * l * j) / rows, 0.02]);
  }
  return w.done(gap, [end, top]);
}
