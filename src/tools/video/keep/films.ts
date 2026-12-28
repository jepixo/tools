import { Clock } from './clock';
import type { Packer, Pack } from './pictures';
import { Shelf, roomOf, type Kept } from './shelf';

/** The one budget of the studio. */
let shelf_: Shelf | undefined; export const shelf = () => (shelf_ ??= new Shelf(roomOf(typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory, typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)));
/** The finished pictures of one node, as the player showed them. */
export class Film {
  readonly clock = new Clock(); private pics = new Map<number, { word: string; pack: Pack; k: Kept; /** It is known to look as the graph says now. */ sure: boolean }>(); private look = ''; private worn: (n: number) => string = () => ''; /** The graph that was looked at last. */ graph?: unknown;
  constructor(readonly of: string, private packer: Packer, private fps: number) {}
  set(sig: string, made: (n: number) => string) { this.clock.set(sig, made); }
  /** Everything that decides how it looks. When it changes, each picture has to show that it still fits. */
  dress(look: string, word: (n: number) => string) { this.worn = word; if (look === this.look) return; this.look = look; this.pics.forEach((x) => { x.sure = false; }); }
  /** Whether everything up to picture `n` is made as the graph says now. Takes a few milliseconds at most, and says no while it does not know. */
  private holds(n: number) { const h = this.clock.holds(n + 1, 3); if (h.over && h.many <= n) for (const [m, x] of [...this.pics]) if (m >= h.many) shelf().let(x.k); return h.many > n; }
  /** After a change: finds out what still holds, for a few milliseconds. */
  check() { this.holds(this.clock.length - 1); const t = performance.now(); for (const [n, x] of this.pics) { if (x.sure || n >= this.clock.known) continue; x.sure = x.word === this.worn(n); if (!x.sure) { shelf().let(x.k); continue; } if (performance.now() - t > 4) return; } }
  /** Picture `n`, if it is there and looks as `word` says. */
  find(n: number, word: string): Pack | undefined { const x = this.pics.get(n); if (!x || !this.holds(n)) return undefined; x.sure = x.word === word; return x.sure ? x.pack : undefined; }
  /** Keeps what the canvas shows as picture `n`. */
  put(n: number, word: string, w: number, h: number, cost: number): boolean {
    const t = performance.now(); if (this.clock.holds(n).many < Math.min(n, this.clock.length)) return false; for (let m = this.clock.length; m <= n; m++) { if (!this.clock.made(m) || performance.now() - t > 4) if (m < n) return false; } if (this.clock.length <= n || !this.holds(n)) return false;
    const had = this.pics.get(n); if (had) shelf().let(had.k); const pack = this.packer.pack(w, h); if (!pack) return false; const k: Kept = { of: this.of, kind: 'picture', n, t: n / this.fps, bytes: pack.bytes, cost, drop: () => { this.packer.free(pack); if (this.pics.get(n)?.k === k) this.pics.delete(n); } }; this.pics.set(n, { word, pack, k, sure: true }); return shelf().add(k);
  }
  /** Which pictures are there, as pairs of where a row begins and where it ends, in seconds. */
  get rows(): [number, number][] { const l = [...this.pics].filter(([n, x]) => x.sure && n < this.clock.known).map(([n]) => n).sort((a, b) => a - b), out: [number, number][] = []; for (const n of l) { const z = out.at(-1); if (z && Math.abs(z[1] - n / this.fps) < 1e-6) z[1] = (n + 1) / this.fps; else out.push([n / this.fps, (n + 1) / this.fps]); } return out; }
  drop() { for (const x of [...this.pics.values()]) shelf().let(x.k); }
}
