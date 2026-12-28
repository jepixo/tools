import type { Mesh } from './mesh';
import { core } from './solver';

/** The net that is drawn. It has four times as many squares as the one that moves for each `level`, and lies on it as a smooth surface (a cubic B-spline, as in Catmull and Clark 1978), so that light runs over it without corners. */
export class Fine {
  /** Points, and squares with their four corners. The first points are those of the net that moves. */ n = 0; quads = new Int32Array(0); /** Squares of the coarse net, for shadows. */ coarse = new Int32Array(0); /** Metres along and across the sheet. */ uv = new Float32Array(0);
  /** First and last square of each sheet. */ parts: [number, number][] = []; /** The same for the coarse net. */ rough: [number, number][] = []; /** Places, with how taut it is, and which way each point faces, with how far it is from an edge. Four numbers a point. */ x = new Float32Array(0); face = new Float32Array(0);
  private version = -1; private steps: { n: number; start: number; from: number; share: number; out: number }[] = []; private kernel?: { finer: (...n: number[]) => void; facing: (...n: number[]) => void; mem: WebAssembly.Memory }; private into!: Float32Array; private q = 0; private last = 0; private faces = 0; private count = 0;
  constructor(readonly level: number, /** Only the points of the net that moves, but each where the smooth surface runs. For a film that plays: a fourth of the squares, and nothing shifts when it stops. */ private few = false) {}
  /** Works out how the finer nets are made. Only when squares have changed. */
  private build(m: Pick<Mesh, 'n' | 'count' | 'quads' | 'nb' | 'uv' | 'of'>, pieces: number) {
    let n = m.n, quads = m.quads.slice(0, m.count * 4), nb = m.nb.slice(0, n * 4), uv = m.uv.slice(0, n * 2), of = m.of.slice(0, n) as Uint8Array; const all: { n: number; start: Int32Array; from: Int32Array; share: Float32Array }[] = []; this.coarse = quads;
    for (let l = 0; l < this.level; l++) {
      const many = quads.length / 4, most = n + many * 5, start = new Int32Array(most + 1), from = new Int32Array(n * 9 + many * 28), share = new Float32Array(from.length), uv2 = new Float32Array(most * 2), of2 = new Uint8Array(most); let c = 0, k = 0; uv2.set(uv.subarray(0, n * 2)); of2.set(of.subarray(0, n));
      // Where an edge turns inwards, three squares meet. Such a point stays too, or the edge would come off the piece that it is sewn to.
      const corner = new Uint8Array(n); for (let i = 0; i < quads.length; i++) corner[quads[i]]++;
      // Along a line of points: three make the place of an old point smooth, two make a new one between them. The ends of a line stay where they are. The core adds up what comes more than once.
      const along = (i: number, a: number, w: number) => { const p = nb[i * 4 + a], q = nb[i * 4 + a + 1]; if (p < 0 || q < 0 || corner[i] === 3) { from[k] = i; share[k++] = w; return; } from[k] = p; share[k++] = w * 0.125; from[k] = i; share[k++] = w * 0.75; from[k] = q; share[k++] = w * 0.125; };
      for (let i = 0; i < n; i++) { const p = nb[i * 4], q = nb[i * 4 + 1]; if (p < 0 || q < 0 || corner[i] === 3) along(i, 2, 1); else { along(p, 2, 0.125); along(i, 2, 0.75); along(q, 2, 0.125); } start[++c] = k; }
      // A line to the right and one up from each point, and a second one where a tear ends.
      const far = new Int32Array(n * 4).fill(-1), here = new Int32Array(n * 4), mid = (a: number, b: number, up: number) => { let o = a * 4 + up; if (far[o] >= 0 && far[o] !== b) o++; if (far[o] === b) return here[o]; far[o] = b; along(a, up ? 0 : 2, 0.5); along(b, up ? 0 : 2, 0.5); uv2[c * 2] = (uv[a * 2] + uv[b * 2]) / 2; uv2[c * 2 + 1] = (uv[a * 2 + 1] + uv[b * 2 + 1]) / 2; of2[c] = of[a]; here[o] = c; start[++c] = k; return c - 1; }, q2 = new Int32Array(many * 16);
      for (let i = 0, z = 0; i < quads.length; i += 4) {
        const a = quads[i], b = quads[i + 1], d = quads[i + 2], e = quads[i + 3], s = mid(a, b, 0), r = mid(b, d, 2), t = mid(e, d, 0), w = mid(a, e, 2), o = c; from[k] = a; from[k + 1] = b; from[k + 2] = d; from[k + 3] = e; share.fill(0.25, k, k + 4); k += 4; uv2[o * 2] = (uv[a * 2] + uv[d * 2]) / 2; uv2[o * 2 + 1] = (uv[a * 2 + 1] + uv[d * 2 + 1]) / 2; of2[o] = of[a]; start[++c] = k;
        q2[z++] = a; q2[z++] = s; q2[z++] = o; q2[z++] = w; q2[z++] = s; q2[z++] = b; q2[z++] = r; q2[z++] = o; q2[z++] = o; q2[z++] = r; q2[z++] = d; q2[z++] = t; q2[z++] = w; q2[z++] = o; q2[z++] = t; q2[z++] = e;
      }
      const nb2 = new Int32Array(c * 4).fill(-1); for (let i = 0; i < q2.length; i += 4) { const a = q2[i], b = q2[i + 1], d = q2[i + 2], e = q2[i + 3]; nb2[a * 4 + 1] = b; nb2[b * 4] = a; nb2[e * 4 + 1] = d; nb2[d * 4] = e; nb2[a * 4 + 3] = e; nb2[e * 4 + 2] = a; nb2[b * 4 + 3] = d; nb2[d * 4 + 2] = b; }
      all.push({ n: c, start: start.subarray(0, c + 1), from: from.subarray(0, k), share: share.subarray(0, k) }); n = c; quads = q2; nb = nb2; uv = uv2; of = of2;
    }
    if (this.few && all.length) { all.length = 1; all[0] = { ...all[0], n: m.n, start: all[0].start.subarray(0, m.n + 1) }; n = m.n; quads = this.coarse; uv = m.uv.slice(0, n * 2); of = m.of.slice(0, n) as Uint8Array; }
    this.n = n; this.quads = quads; this.uv = uv.subarray(0, n * 2); this.count = quads.length / 4; const parts = (q: ArrayLike<number>, o: ArrayLike<number>) => { const l: [number, number][] = Array.from({ length: pieces }, () => [0, 0]); for (let i = 0, p = -1; i < q.length / 4; i++) { const w = o[q[i * 4]]; if (w !== p) { l[w][0] = i; p = w; } l[w][1] = i + 1; } return l; }; this.parts = parts(quads, of); this.rough = parts(this.coarse, m.of);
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
