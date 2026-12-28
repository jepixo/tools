import type { Mesh, Quilt } from './mesh';

export type Net = Pick<Mesh, 'n' | 'count' | 'quads' | 'nb' | 'uv' | 'of' | 'version'> & Partial<Pick<Mesh, 'strands' | 'girths' | 'boards' | 'closed' | 'hems' | 'quilts' | 'folds' | 'meets' | 'ties' | 'thirds' | 'drawn'>>;

/** How a closed skin is made finer (Catmull and Clark 1978). It has no rows and columns that go all the way round, so each point asks the squares around it. */
export function closedOf(quads: ArrayLike<number>, of: ArrayLike<number>, closed: number[], n: number) {
  const faces: number[][] = Array.from({ length: n }, () => []); for (let k = 0; k < quads.length; k += 4) if (closed[of[quads[k]]]) for (let e = 0; e < 4; e++) faces[quads[k + e]].push(k);
  return {
    point: (i: number): [number, number][] | undefined => { const f = faces[i], c = f.length; if (!c) return undefined; /* Where it is tied it stays a point. */ if (closed[of[quads[f[0]]]] === i + 1) return [[i, 1]]; const l = new Map<number, number>([[i, (c - 3) / c]]), put = (j: number, w: number) => l.set(j, (l.get(j) ?? 0) + w); for (const k of f) { for (let e = 0; e < 4; e++) put(quads[k + e], 0.25 / (c * c)); const at = [0, 1, 2, 3].find((e) => quads[k + e] === i)!; for (const o of [1, 3]) { put(i, 0.5 / (c * c)); put(quads[k + ((at + o) & 3)], 0.5 / (c * c)); } } return [...l]; },
    edge: (a: number, b: number): [number, number][] | undefined => { const f = faces[a].filter((k) => [0, 1, 2, 3].some((e) => quads[k + e] === b)); if (!f.length) return undefined; const l = new Map<number, number>([[a, 0.25], [b, 0.25]]); if (f.length < 2) return [[a, 0.5], [b, 0.5]]; for (const k of f) for (let e = 0; e < 4; e++) l.set(quads[k + e], (l.get(quads[k + e]) ?? 0) + 0.0625); return [...l]; },
  };
}

/** The surface of ropes and boards. */
export class Extra {
  n = 0; quads: Int32Array; uv: Float32Array<ArrayBuffer>; parts: ([number, number] | undefined)[] = [];
  private ropes: { l: number[]; thick: number; at: number; rings: number }[] = []; private boards: { a: number[]; thick: number; at: number; lot: number }[] = []; private sides: number; private sub: number; private ref: Float32Array[] = [];
  constructor(m: Net, level: number, pieces: number) {
    this.sides = [5, 8, 12][level] ?? 12; this.sub = [1, 2, 3][level] ?? 3; const { sides: S, sub } = this, quads: number[] = [], uv: number[] = [], strands = m.strands ?? new Int32Array(0), lists: { l: number[]; g: number }[] = []; let own: number[] = [], g = 0; for (const i of strands) { if (i >= 0) { own.push(i); continue; } if (own.length > 1) lists.push({ l: own, g }); own = []; g++; }
    for (let p = 0; p < pieces; p++) {
      const from = quads.length / 4; for (const { l, g: k } of lists) { if (m.of[l[1]] !== p) continue; const thick = m.girths![k], rings = (l.length - 1) * sub + 1, at = this.n, one = m.girths![0], round = Math.PI * one, stretch = one / thick; this.ropes.push({ l, thick, at, rings }); let v = 0, long = 0.1;
        for (let r = 0; r < rings; r++) { const i = Math.floor(r / sub), f = (r % sub) / sub, a = l[i], b = l[Math.min(l.length - 1, i + 1)]; /* Where it is tied to another rope, it goes on as it did before. */ if (m.uv[a * 2] === m.uv[b * 2]) long = Math.abs(m.uv[b * 2 + 1] - m.uv[a * 2 + 1]) * stretch; for (let s = 0; s <= S; s++) uv.push((s / S) * round, v + long * f); if (f + 1 / sub > 0.999) v += long; }
        for (let r = 0; r < rings - 1; r++) for (let s = 0; s < S; s++) { const o = at + r * (S + 1) + s; quads.push(o, o + 1, o + S + 2, o + S + 1); } this.n += rings * (S + 1);
        // Both ends are closed.
        for (const e of [0, 1]) { const o = this.n; uv.push(0, v * e); for (let s = 0; s <= S; s++) uv.push((s / S) * round * 0.5, v * e); for (let s = 0; s < S; s++) quads.push(o, o + 1 + (e ? s : s + 1), o + 1 + (e ? s + 1 : s), o); this.n += S + 2; } }
      const board = m.boards?.[p] ?? 0; if (board) { const q = m.quads, rows = new Map<number, number[]>(); for (let k = 0; k < m.count * 4; k += 4) { if (m.of[q[k]] !== p) continue; const start = q[k], had = [...rows.values()].find((l) => l[l.length - 1] === k - 4 && q[k - 3] === start); if (had) had.push(k); else rows.set(k, [k]); }
        for (const ks of rows.values()) { const low = [q[ks[0]], ...ks.map((k) => q[k + 1])], top = [q[ks[0] + 3], ...ks.map((k) => q[k + 2])], N = low.length, at = this.n, lot = ((low[0] * 7919) % 97) / 97; this.boards.push({ a: [...low, ...top], thick: board, at, lot });
          const wide = m.uv[low[N - 1] * 2] - m.uv[low[0] * 2], deep = Math.abs(m.uv[top[0] * 2 + 1] - m.uv[low[0] * 2 + 1]), skip = lot * 3; const strip = (u0: number, w: number) => { const o = uv.length / 2; for (let i = 0; i < N; i++) for (const e of [0, 1]) uv.push(u0 + e * w, skip + (i / (N - 1)) * wide); return o; };
          for (const [u, w] of [[lot, deep], [lot + 0.4, deep], [lot + 0.8, board], [lot + 0.9, board]]) { const o = strip(u, w); for (let i = 0; i < N - 1; i++) quads.push(o + i * 2, o + i * 2 + 2, o + i * 2 + 3, o + i * 2 + 1); } for (const e of [0, 1]) { const o = uv.length / 2; uv.push(lot, skip, lot + deep, skip, lot + deep, skip + board, lot, skip + board); quads.push(o, o + 3, o + 2, o + 1); void e; } this.n = uv.length / 2; } }
      if (quads.length / 4 > from) this.parts[p] = [from, quads.length / 4]; }
    this.quads = Int32Array.from(quads); this.uv = Float32Array.from(uv);
  }
  /** `y` are the places of the points that move, four numbers each. */
  follow(y: Float32Array, taut: Float32Array, x: Float32Array, face: Float32Array) {
    const { sides: S, sub } = this, put = (i: number, a: number, b: number, c: number, t: number, p: number, q: number, r: number) => { const o = i * 4; x[o] = a; x[o + 1] = b; x[o + 2] = c; x[o + 3] = t; face[o] = p; face[o + 1] = q; face[o + 2] = r; face[o + 3] = 1; };
    for (const { l, thick, at, rings } of this.ropes) {
      const R = thick / 2, N = l.length, P = new Float32Array(rings * 3); for (let r = 0; r < rings; r++) { const i = Math.min(N - 2, Math.floor(r / sub)), f = r / sub - i, a = l[Math.max(0, i - 1)] * 4, b = l[i] * 4, c = l[i + 1] * 4, d = l[Math.min(N - 1, i + 2)] * 4, f2 = f * f, f3 = f2 * f; for (let e = 0; e < 3; e++) P[r * 3 + e] = 0.5 * (2 * y[b + e] + (y[c + e] - y[a + e]) * f + (2 * y[a + e] - 5 * y[b + e] + 4 * y[c + e] - y[d + e]) * f2 + (3 * y[b + e] - y[a + e] - 3 * y[c + e] + y[d + e]) * f3); }
      // A direction across the rope that is carried along it, so that it does not twist.
      let n0 = 0, n1 = 0, n2 = 0; for (let r = 0; r < rings; r++) {
        const a = Math.max(0, r - 1) * 3, b = Math.min(rings - 1, r + 1) * 3; let t0 = P[b] - P[a], t1 = P[b + 1] - P[a + 1], t2 = P[b + 2] - P[a + 2]; const tl = Math.sqrt(t0 * t0 + t1 * t1 + t2 * t2) || 1; t0 /= tl; t1 /= tl; t2 /= tl; if (!r) { if (Math.abs(t1) < 0.75) n1 = 1; else n2 = 1; }
        const d = n0 * t0 + n1 * t1 + n2 * t2; n0 -= t0 * d; n1 -= t1 * d; n2 -= t2 * d; const nl = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1; n0 /= nl; n1 /= nl; n2 /= nl; const b0 = t1 * n2 - t2 * n1, b1 = t2 * n0 - t0 * n2, b2 = t0 * n1 - t1 * n0, i = Math.min(N - 1, Math.round(r / sub)), pull = taut[l[i]], end = r === 0 ? 0 : r === rings - 1 ? 1 : -1;
        for (let s = 0; s <= S; s++) { const w = (s / S) * Math.PI * 2, c = Math.cos(w), e = Math.sin(w), p = n0 * c + b0 * e, q = n1 * c + b1 * e, z = n2 * c + b2 * e; put(at + r * (S + 1) + s, P[r * 3] + p * R, P[r * 3 + 1] + q * R, P[r * 3 + 2] + z * R, pull, p, q, z); if (end >= 0) { const k = end ? 1 : -1, o = at + rings * (S + 1) + end * (S + 2); if (!s) put(o, P[r * 3] + t0 * k * R * 0.3, P[r * 3 + 1] + t1 * k * R * 0.3, P[r * 3 + 2] + t2 * k * R * 0.3, pull, t0 * k, t1 * k, t2 * k); put(o + 1 + s, P[r * 3] + p * R, P[r * 3 + 1] + q * R, P[r * 3 + 2] + z * R, pull, t0 * k, t1 * k, t2 * k); } }
      }
    }
    for (const { a, thick, at, lot } of this.boards) {
      // It lies on what carries it. Each board is a little longer or shorter than the next one, and lies a little askew.
      const N = a.length / 2, A = (r: number, i: number, e: number) => y[a[r * N + i] * 4 + e], h = thick / 2, wear = [lot * 0.05 - 0.01, ((lot * 7.3) % 1) * 0.05 - 0.01], edge = [(lot * 3.1) % 1, (lot * 5.7) % 1].map((q) => q * 0.08 + 0.22);
      const way = [0, 1, 2].map((e) => A(0, N - 1, e) + A(1, N - 1, e) - A(0, 0, e) - A(1, 0, e)), deep = [0, 1, 2].map((e) => A(1, 0, e) + A(1, N - 1, e) - A(0, 0, e) - A(0, N - 1, e)), n = [way[1] * deep[2] - way[2] * deep[1], way[2] * deep[0] - way[0] * deep[2], way[0] * deep[1] - way[1] * deep[0]], one = (v: number[]) => { const q = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return v.map((z) => z / q); }, up = one(n), out = one(deep), side = one(way), P = (r: number, i: number, k: number): number[] => { const f = i === 0 ? -wear[0] - 0.03 : i === N - 1 ? wear[1] + 0.03 : 0; return [0, 1, 2].map((e) => { const p = A(r, i, e), q = A(1 - r, i, e); return p + (p - q) * edge[r] + side[e] * f + up[e] * (k * h + h + 0.012); }); };
      let o = at; const pull = taut[a[0]], strip = (r0: number, k0: number, r1: number, k1: number, f: number[]) => { for (let i = 0; i < N; i++) for (const [r, k] of [[r0, k0], [r1, k1]]) { const p = P(r, i, k); put(o++, p[0], p[1], p[2], pull, f[0], f[1], f[2]); } }, minus = (v: number[]) => v.map((z) => -z);
      strip(0, 1, 1, 1, up); strip(1, -1, 0, -1, minus(up)); strip(0, -1, 0, 1, minus(out)); strip(1, 1, 1, -1, out); for (const e of [0, 1]) { const i = e ? N - 1 : 0, f = e ? side : minus(side); for (const [r, k] of e ? [[0, 1], [1, 1], [1, -1], [0, -1]] : [[1, 1], [0, 1], [0, -1], [1, -1]]) { const p = P(r, i, k); put(o++, p[0], p[1], p[2], pull, f[0], f[1], f[2]); } }
    }
  }
}

const lot = (a: number, b: number) => { const s = Math.imul(a * 374761393 + b * 668265263, 1274126177); return ((s ^ (s >>> 15)) >>> 0) / 4294967296; }, bumps = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v); return (lot(i, j) * (1 - f) + lot(i + 1, j) * f) * (1 - g) + (lot(i, j + 1) * (1 - f) + lot(i + 1, j + 1) * f) * g; };
/** Rows of stitches somebody drew: how far a place is from the closest one, how far from there to the next one or the edge on the other side, how far along it is, and a number that is the same between two rows. */
function between(lines: number[][], u: number, v: number, rim: number): [near: number, far: number, along: number, lot: number] {
  let best = Infinity, along = 0, k = 0, nx = 0, ny = 0; const feet: [number, number, number][] = []; lines.forEach((l, j) => { let sum = 0, d = Infinity, fx = 0, fy = 0, s = 0; for (let i = 2; i < l.length; i += 2) { const dx = l[i] - l[i - 2], dy = l[i + 1] - l[i - 1], m = dx * dx + dy * dy || 1e-12, t = Math.min(1, Math.max(0, ((u - l[i - 2]) * dx + (v - l[i - 1]) * dy) / m)), x = l[i - 2] + dx * t - u, y = l[i - 1] + dy * t - v, e = x * x + y * y, L = Math.sqrt(m); if (e < d) { d = e; fx = x; fy = y; s = sum + L * t; } sum += L; } d = Math.sqrt(d); feet.push([d, fx, fy]); if (d < best) { best = d; along = s; k = j; nx = fx; ny = fy; } });
  // The other side of the room it is in: the closest row that lies the other way.
  let far = Infinity; for (const [d, x, y] of feet) if (d < far && d > 1e-6 && x * nx + y * ny < 0.2 * d * best) far = d; /* Past the last row the room goes on to the edge. */ if (far === Infinity) far = rim >= 0 ? rim : 0.05; return [best, Math.min(0.2, Math.max(0.004, far)), along, k];
}
/** How far a quilted cloth stands out at each of its points. Down fills a tube broadly and unevenly, and sinks a little. The stitches gather the cloth, so from both sides of each line small folds run into the tube, where they join and fade. */
export function puffed(quilts: (Quilt | undefined)[], uv: Float32Array, of: ArrayLike<number>, n: number, rim?: Float32Array, closed?: number[]): Float32Array<ArrayBuffer> {
  const ridge = (x: number, y: number) => 1 - Math.abs(bumps(x, y) * 2 - 1);
  const out = new Float32Array(n); for (let i = 0; i < n; i++) { const q = quilts[of[i]]; if (!q || closed?.[of[i]]) continue; const e = rim ? rim[i] : -1; if (e < 0 && e > -0.9) continue; const [rows, high_, own] = q, mine = own?.find((p) => uv[i * 2] >= p.from && uv[i * 2] < p.to); if (!mine && !rows) continue; const to = mine && between(mine.lines, uv[i * 2], uv[i * 2 + 1], e); if (mine && !high_) { /* Cloth without padding is only drawn in a little where it is stitched. */ out[i] = -0.0011 * Math.exp(-((to![0] / 0.0035) ** 2)); continue; }
    const every = to ? to[0] + to[1] : rows, high = to ? high_ * Math.min(1, every / 0.12) ** 0.6 : high_, u = to ? to[2] : uv[i * 2], v = to ? to[3] + to[0] / every : uv[i * 2 + 1] / every, k = Math.floor(v), f = v - k, side = f < 0.5 ? 0 : 1, near = Math.min(f, 1 - f) * every, x = Math.abs(2 * f ** 1.12 - 1), dome = (1 - x ** 3) ** 0.5, lot = k * 13.7 + side * 5.3;
    /* Broad unevenness goes by the place on the cloth, so that it runs through where two rows are equally far. */ const U = uv[i * 2], V = to ? uv[i * 2 + 1] / 0.12 : v, K = to ? 0 : k, wave = Math.sin(V * 2.3 + U * 6 + K * 1.7), fill = 0.86 + 0.13 * Math.sin(U * 21 + K * 2.4 + wave * 1.4) + 0.1 * Math.sin(U * 43 - V * 3.1 + K * 4.1 + wave * 2), run = 0.03 + 0.055 * bumps(u / 0.045 + lot, 7.5), folds = Math.exp(-near / run) * (1 - (2 * near / every) ** 2) * (ridge(u / 0.032 + lot + near * 3, near / 0.24 + lot) * 0.62 + ridge(u / 0.015 + lot, near / 0.16 + lot + 9) * 0.38 - 0.6), dents = ridge(U / 0.11 + V * 0.5 + 5, V * 1.6 - U / 0.2) ** 3 * 0.0022, soft = Math.min(1, near / 0.006);
    out[i] = (0.003 + Math.max(0, high * dome * fill + folds * soft * 0.0125 - dents * Math.min(1, near / 0.03))) * (e >= 0 ? Math.min(1, e / 0.012) ** 0.5 : 1); } return out;
}
/** How far cloth stands out where wearing it has pressed creases in: narrow ridges with broad hollows between them, no two of them alike. `folds` says for each point where it is across them and how strong they are. */
export function creased(folds: Float32Array, uv: Float32Array, n: number, out: Float32Array<ArrayBuffer> = new Float32Array(n)): Float32Array<ArrayBuffer> {
  const lot = (k: number) => { const s = Math.sin(k * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < n; i++) { const high = folds[i * 2 + 1]; if (!(high > 0)) continue; const at = folds[i * 2] + 0.3 * Math.sin(uv[i * 2] * 31 + uv[i * 2 + 1] * 17) + 0.16 * Math.sin(uv[i * 2] * 83 - uv[i * 2 + 1] * 59), k = Math.round(at), f = at - k; out[i] += high * (0.35 + 0.65 * lot(k)) * (Math.cos(f * Math.PI) ** 2 - 0.35); }
  return out;
}
