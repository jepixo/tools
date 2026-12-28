/** A short word for a long one. Two different ones have the same with a chance of one in two to the 53. */
export function hash(s: string): string { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }

/** Remembers what a simulation was made of at each picture of a film. After a change it finds out up to where that still holds: a simulation at a picture depends on all pictures before it, so the first one that differs is where it ends. */
export class Clock {
  private words: string[] = []; private sig = ''; /** Pictures that are known to hold with what the graph says now. */ private sure = 0; /** Counts the changes that took something away. */ turn = 0;
  /** `sig` changes with anything that could matter, and is quick to make. `at` says what a picture is made of. */
  constructor(private at: (n: number) => string = () => '') {}
  /** Tells it how the graph is now. */
  set(sig: string, at: (n: number) => string) { if (sig === this.sig) return; this.sig = sig; this.at = at; this.sure = 0; }
  /** How many pictures from the start on hold, looked up to `many`, but not for longer than `ms`. Fewer only says that it has not looked further yet, unless `over` says that it has ended there. */
  holds(many: number, ms = Infinity): { many: number; over: boolean } {
    const end = Math.min(many, this.words.length), t = performance.now(); while (this.sure < end) { if (hash(this.at(this.sure)) !== this.words[this.sure]) { this.words.length = this.sure; this.turn++; return { many: this.sure, over: true }; } this.sure++; if ((this.sure & 3) === 0 && performance.now() - t > ms) return { many: this.sure, over: false }; } return { many: Math.min(many, this.sure), over: this.sure >= this.words.length };
  }
  /** Picture `n` was made just now, after all before it. */
  made(n: number) { if (n > this.words.length || this.sure < Math.min(n, this.words.length)) return false; if (n === this.words.length) this.words.push(hash(this.at(n))); else if (this.sure === n && hash(this.at(n)) !== this.words[n]) { this.words.length = n; this.turn++; this.words.push(hash(this.at(n))); } this.sure = Math.max(this.sure, n + 1); return true; }
  get length() { return this.words.length; }
  /** How many pictures are known to hold, without looking further. */
  get known() { return this.sure; }
  /** The word of everything up to a picture. */
  word(n: number) { return this.words[n]; }
}
