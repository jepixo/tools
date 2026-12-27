import type { Mesh } from './mesh';
import { core } from './solver';

/** The net that is drawn. It has four times as many squares as the one that moves for each `level`, and lies on it as a smooth surface (a cubic B-spline, as in Catmull and Clark 1978), so that light runs over it without corners. */
export class Fine {
  /** Points, and squares with their four corners. The first points are those of the net that moves. */ n = 0; quads = new Int32Array(0); /** Squares of the coarse net, for shadows. */ coarse = new Int32Array(0); /** Metres along and across the sheet. */ uv = new Float32Array(0);
  /** First and last square of each sheet. */ parts: [number, number][] = []; /** Places, with how taut it is, and which way each point faces, with how far it is from an edge. Four numbers a point. */ x = new Float32Array(0); face = new Float32Array(0);
  private version = -1; private steps: { n: number; start: number; from: number; share: number; out: number }[] = []; private kernel?: { finer: (...n: number[]) => void; facing: (...n: number[]) => void; mem: WebAssembly.Memory }; private into!: Float32Array; private q = 0; private last = 0; private faces = 0; private count = 0;
  constructor(readonly level: number) {}
  /** Works out how the finer nets are made. Only when squares have changed. */
  private build(m: Pick<Mesh, 'n' | 'count' | 'quads' | 'nb' | 'uv' | 'of'>, pieces: number) {
    let n = m.n, quads = Array.from(m.quads.subarray(0, m.count * 4)), nb = Array.from(m.nb.subarray(0, n * 4)), uv = Array.from(m.uv.subarray(0, n * 2)), of = Array.from(m.of.subarray(0, n)); const all: { n: number; start: Int32Array; from: Int32Array; share: Float32Array }[] = []; this.coarse = Int32Array.from(quads); const { min } = Math;
    for (let l = 0; l < this.level; l++) {
      const start = [0], from: number[] = [], share: number[] = [], put = (list: [number, number][]) => { for (const [i, w] of list) { from.push(i); share.push(w); } start.push(from.length); };
      // Along a line of points: three make the place of an old point smooth, two make a new one between them. The ends of a line stay where they are.
      const along = (i: number, a: number, b: number): [number, number][] => (nb[i * 4 + a] < 0 || nb[i * 4 + b] < 0 ? [[i, 1]] : [[nb[i * 4 + a], 0.125], [i, 0.75], [nb[i * 4 + b], 0.125]]), mix = (l0: [number, number][], fn: (i: number) => [number, number][]) => { const o = new Map<number, number>(); for (const [i, w] of l0) for (const [j, v] of fn(i)) o.set(j, (o.get(j) ?? 0) + w * v); return [...o]; };
      const across = (i: number) => along(i, 2, 3), side = (i: number) => along(i, 0, 1), edge = new Map<number, number>(), uv2 = uv.slice(), of2 = of.slice(); let c = n; for (let i = 0; i < n; i++) put(mix(side(i), across));
      const mid = (a: number, b: number, flat: boolean) => { const k = min(a, b) * n + (a + b - min(a, b)), had = edge.get(k); if (had !== undefined) return had; put(mix([[a, 0.5], [b, 0.5]], flat ? across : side)); uv2.push((uv[a * 2] + uv[b * 2]) / 2, (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2); of2.push(of[a]); edge.set(k, c); return c++; }, q2: number[] = [];
      for (let k = 0; k < quads.length; k += 4) { const [a, b, d, e] = [quads[k], quads[k + 1], quads[k + 2], quads[k + 3]], s = mid(a, b, true), r = mid(b, d, false), t = mid(e, d, true), w = mid(a, e, false), o = c++; put([[a, 0.25], [b, 0.25], [d, 0.25], [e, 0.25]]); uv2.push((uv[a * 2] + uv[d * 2]) / 2, (uv[a * 2 + 1] + uv[d * 2 + 1]) / 2); of2.push(of[a]); q2.push(a, s, o, w, s, b, r, o, o, r, d, t, w, o, t, e); }
      const nb2 = new Array<number>(c * 4).fill(-1); for (let k = 0; k < q2.length; k += 4) { const [a, b, d, e] = [q2[k], q2[k + 1], q2[k + 2], q2[k + 3]]; nb2[a * 4 + 1] = b; nb2[b * 4] = a; nb2[e * 4 + 1] = d; nb2[d * 4] = e; nb2[a * 4 + 3] = e; nb2[e * 4 + 2] = a; nb2[b * 4 + 3] = d; nb2[d * 4 + 2] = b; }
      all.push({ n: c, start: Int32Array.from(start), from: Int32Array.from(from), share: Float32Array.from(share) }); n = c; quads = q2; nb = nb2; uv = uv2; of = of2;
    }
    this.n = n; this.quads = Int32Array.from(quads); this.uv = Float32Array.from(uv); this.count = quads.length / 4; this.parts = Array.from({ length: pieces }, () => [0, 0]); for (let k = 0, p = -1; k < this.count; k++) { const w = of[quads[k * 4]]; if (w !== p) { this.parts[w][0] = k; p = w; } this.parts[w][1] = k + 1; }
    let top = 65536; const room = (bytes: number) => { const at = top; top = Math.ceil((top + bytes) / 16) * 16; return at; }, first = room(m.n * 16), plan = all.map((s) => ({ s, start: room(s.start.byteLength), from: room(s.from.byteLength), share: room(s.share.byteLength), out: room(s.n * 16) })); this.q = room(this.quads.byteLength); this.faces = room(n * 16);
    const pages = Math.ceil(top / 65536); if (!this.kernel || this.kernel.mem.buffer.byteLength < pages * 65536) { const mem = new WebAssembly.Memory({ initial: pages + 4 }), e = new WebAssembly.Instance(core(), { env: { memory: mem } }).exports as unknown as { finer: (...n: number[]) => void; facing: (...n: number[]) => void }; this.kernel = { ...e, finer: e.finer, facing: e.facing, mem }; } const b = this.kernel.mem.buffer;
    for (const p of plan) { new Int32Array(b, p.start).set(p.s.start); new Int32Array(b, p.from).set(p.s.from); new Float32Array(b, p.share).set(p.s.share); } new Int32Array(b, this.q).set(this.quads); this.into = new Float32Array(b, first, m.n * 4); this.steps = plan.map((p) => ({ n: p.s.n, start: p.start, from: p.from, share: p.share, out: p.out })); this.last = plan.length ? plan[plan.length - 1].out : first; this.x = new Float32Array(b, this.last, n * 4); this.face = new Float32Array(b, this.faces, n * 4);
  }
  /** Follows the net that moves. `sewn` are points that a seam holds together. */
  follow(m: Pick<Mesh, 'n' | 'count' | 'quads' | 'nb' | 'uv' | 'of' | 'version'>, x: Float32Array, taut: Float32Array, pieces: number, sewn: [number, number][] = []): boolean {
    const anew = this.version !== m.version; if (anew) { this.build(m, pieces); this.version = m.version; } const { into, kernel } = this; into.set(x.subarray(0, m.n * 4)); for (let i = 0; i < m.n; i++) into[i * 4 + 3] = taut[i]; for (const [a, b] of sewn) for (let k = 0; k < 3; k++) into[a * 4 + k] = into[b * 4 + k] = (into[a * 4 + k] + into[b * 4 + k]) / 2;
    let from = into.byteOffset; for (const s of this.steps) { kernel!.finer(from, s.out, s.start, s.from, s.share, s.n); from = s.out; } kernel!.facing(from, this.faces, this.q, this.count, this.n); return anew;
  }
}
