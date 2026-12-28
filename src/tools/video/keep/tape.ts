import { Clock } from './clock';
import type { Kept, Shelf } from './shelf';

/** A simulation, or a group of them that push each other and are one for this. */
export interface Engine<S, R = never> {
  reset(): void; /** Makes picture `n`, with all steps that belong to it. */ step(n: number): void;
  /** Everything that the next step depends on, exactly. */ save?(): { state: S; bytes: number }; load?(s: S): void; /** Lets go of what a state holds. */ free?(s: S): void;
  /** What others need of a picture, if it is small enough to keep all of it. */ result?(): { result: R; bytes: number };
}
/** Takes a simulation to any picture of a film with as few steps as it can, and only over what still holds. */
export class Tape<S, R = never> {
  readonly clock = new Clock(); /** Pictures that the engine is past. */ at = 0; private rough_ = true; private states = new Map<number, { s: S; k: Kept }>(); private results = new Map<number, { r: R; k: Kept }>(); /** Pictures made since the start of the session, for tests and for the player. */ made = 0;
  /** `every` is how many pictures lie between two states, `long` how long one is. */
  constructor(readonly of: string, readonly engine: Engine<S, R>, private shelf: Shelf, private every = 30, private long = 1 / 30) {}
  /** How the graph is now: `sig` changes with it, `made` says what a picture depends on. */
  set(sig: string, made: (n: number) => string) { this.clock.set(sig, made); }
  /** Steps were left out, or taken in another way than an export would. What the engine has is not kept, and it does not go on from it. */
  rough() { this.rough_ = true; }
  get true_() { return !this.rough_; }
  /** What was made after a change is of no use any more. */
  private tidy(many: number) { for (const l of [this.states, this.results]) for (const [n, x] of [...l]) if (n > many) this.shelf.let(x.k); }
  /** Up to where everything holds, looked up to picture `n`. */
  private good(n: number) { const h = this.clock.holds(n); if (h.over && h.many < n) this.tidy(h.many); return h.many; }
  private keep<X>(l: Map<number, X & { k: Kept }>, n: number, x: X, kind: Kept['kind'], bytes: number, cost: number, gone: () => void) { const k: Kept = { of: this.of, kind, n, t: n * this.long, bytes, cost, drop: () => { l.delete(n); gone(); } }; l.set(n, { ...x, k }); this.shelf.add(k); }
  /** Goes to picture `n`. `most` steps at most, and `false` while there are more to take. */
  go(n: number, most = Infinity): boolean {
    const good = this.good(n + 1), here = !this.rough_ && this.at <= Math.min(good, n + 1); let best = 0; for (const k of this.states.keys()) if (k <= Math.min(good, n + 1) && k > best) best = k;
    if (!here || best > this.at) { if (best) { this.engine.load!(this.states.get(best)!.s); this.at = best; } else { this.engine.reset(); this.at = 0; } this.rough_ = false; }
    for (; this.at <= n; most--) {
      if (most <= 0) return false; const t = performance.now(); this.engine.step(this.at); this.clock.made(this.at); this.at++; this.made++; const { engine: e } = this, cost = performance.now() - t;
      if (e.result && !this.results.has(this.at)) { const { result, bytes } = e.result(); this.keep(this.results, this.at, { r: result }, 'state', bytes, cost, () => {}); }
      if (e.save && e.load && this.at % this.every === 0 && !this.states.has(this.at)) { const { state, bytes } = e.save(); this.keep(this.states, this.at, { s: state }, 'state', bytes, cost * this.every, () => e.free?.(state)); }
    } return true;
  }
  /** What others need of picture `n`, without a step if it is kept. */
  read(n: number): R { const x = this.good(n + 1) > n ? this.results.get(n + 1) : undefined; if (x) return x.r; this.go(n); return this.results.get(n + 1)?.r ?? this.engine.result!().result; }
  drop() { this.shelf.clear((k) => k.of === this.of); this.states.clear(); this.results.clear(); }
}
