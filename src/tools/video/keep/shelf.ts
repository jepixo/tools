/** Something that is kept because it took time to make. */
export interface Kept { /** Whose it is: a layer and a node, or a simulation. */ of: string; kind: 'picture' | 'state'; /** Which picture of the film. */ n: number; /** Where in the film, in seconds. */ t: number; bytes: number; /** Milliseconds it would take to make it again. */ cost: number; /** It is let go, together with what it holds. */ drop: () => void }
/** Where a simulation was at one step, so that it can go on from there. */
export interface Moment { bytes: number; load(): void; drop(): void }
const MB = 1e6;
/** Bytes for everything that is kept, by what the browser tells of the device. */
export const roomOf = (memory: number | undefined, phone: boolean) => (memory === undefined ? 192 : memory <= 4 ? 160 : phone ? 320 : 768) * MB;
/** The one budget of all that is kept. What is the least use for the play that is going on goes first. */
export class Shelf {
  private all = new Set<Kept>(); bytes = 0; private now = { t: 0, long: 0, loop: false };
  constructor(public room: number) {}
  /** Where the film is, and whether it starts over at its end. */
  at(t: number, long: number, loop: boolean) { this.now = { t, long, loop }; }
  /** Seconds until it is seen next, if the film goes on. Something behind the playhead has to wait for the next round, or for somebody to jump back. */
  private wait(k: Kept) { const { t, long, loop } = this.now, d = k.t - t; return d >= -1e-3 ? d : loop ? d + long : long * 2 - d; }
  /** The more, the sooner a picture goes. */
  private worth(k: Kept) { return this.wait(k) / Math.max(0.5, k.cost); }
  /** Takes something in. `false` if there is no room for it that is not used better already. */
  add(k: Kept): boolean {
    if (k.bytes > this.room) { k.drop(); return false; } this.all.add(k); this.bytes += k.bytes; while (this.bytes > this.room) { const x = this.least(); if (!x) break; this.let(x); } return this.all.has(k);
  }
  private least(): Kept | undefined {
    let out: Kept | undefined, most = -Infinity, held = 0; const states: Kept[] = []; for (const k of this.all) { if (k.kind === 'state') { states.push(k); held += k.bytes; continue; } const w = this.worth(k); if (w > most) { most = w; out = k; } } if (out && held <= this.room / 2) return out;
    // Only states are left, or they take up more than half. The one goes that stands closest to its neighbours, so that the others stay spread out.
    states.sort((a, b) => (a.of < b.of ? -1 : a.of > b.of ? 1 : a.n - b.n)); let near = Infinity; states.forEach((k, i) => { const a = states[i - 1], b = states[i + 1], gap = (b?.of === k.of ? b.t : k.t + 1e3) - (a?.of === k.of ? a.t : 0); if (gap < near) { near = gap; out = k; } }); return out;
  }
  let(k: Kept) { if (!this.all.delete(k)) return; this.bytes -= k.bytes; k.drop(); }
  /** Lets go of everything that a test finds. */
  clear(test: (k: Kept) => boolean = () => true) { for (const k of [...this.all]) if (test(k)) this.let(k); }
  *of(of: string, kind?: Kept['kind']) { for (const k of this.all) if (k.of === of && (!kind || k.kind === kind)) yield k; }
  /** The graphics card gave up once. From then on it is spared. */
  spare() { this.room /= 2; this.clear((k) => k.kind === 'picture'); }
}
