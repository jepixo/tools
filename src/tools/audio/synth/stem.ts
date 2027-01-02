import type { Built } from './graph';

/* Workers that play instruments ahead of time. */

/** How many samples are worked out and handed over at a time: about half a second, in whole blocks of the engine. */
export const partOf = (rate: number) => Math.round((rate * 0.5) / 128) * 128;
export interface Voice_ { sound: Built; list: number[]; auto?: number[] }
export interface Ask { insts: Voice_[]; bpm: number; zero: number; /** Where on the timeline it begins, to know what is needed first. */ when: number; /** At most and at least so many seconds, and when its last note ends. */ long: number; least: number; last: number }
export type Order = { k: 'thing'; id: number; x: unknown } | { k: 'now'; t: number } | { k: 'drop'; n: number } | ({ k: 'play'; n: number; now: number } & Ask);
type Got = { n: number; bad: string } | { n: number; i: number; l: Float32Array; r?: Float32Array; over: boolean; ms: number };

/** What the instruments of a track play in one clip. It can be used up to where it is made. */
export class Stem {
  parts: [Float32Array, Float32Array?][] = []; size = 0; done = false; bad = false; /** Working time for a second of sound, in seconds. */ cost = 0; whole?: AudioBuffer; private spent = 0; private waits: { at: number; ok: () => void }[] = [];
  readonly rate: number; readonly part: number;
  constructor(rate: number) { this.rate = rate; this.part = partOf(rate); }
  get bytes() { return this.parts.reduce((n, [l, r]) => n + (l.length + (r?.length ?? 0)) * 4, 0); }
  add(l: Float32Array, r: Float32Array | undefined, over: boolean, ms: number) { this.parts.push([l, r]); this.size += l.length; this.spent += ms; this.cost = (this.spent / 1000) / Math.max(0.1, this.size / this.rate); if (over) this.finish(); this.tell(); }
  /** All of it as one sound. Its stretches are looks into it from then on, so nothing is kept twice. */
  private finish() {
    this.done = true; if (!this.size) return; const two = this.parts.some(([, r]) => r), b = this.whole = new AudioBuffer({ length: this.size, numberOfChannels: two ? 2 : 1, sampleRate: this.rate }), L = b.getChannelData(0), R = two ? b.getChannelData(1) : undefined; let at = 0; for (const [l, r] of this.parts) { L.set(l, at); R?.set(r ?? l, at); at += l.length; }
    this.parts = this.parts.map((_, i) => [L.subarray(i * this.part, (i + 1) * this.part), R?.subarray(i * this.part, (i + 1) * this.part)]);
  }
  take(b: AudioBuffer) { this.whole = b; this.size = b.length; this.done = true; const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : undefined; for (let i = 0; i < b.length; i += this.part) this.parts.push([L.subarray(i, i + this.part), R?.subarray(i, i + this.part)]); this.tell(); }
  fail() { this.bad = this.done = true; this.tell(); }
  /** Whether it is there up to so many seconds. */
  upTo(s: number) { return this.done || this.size >= s * this.rate; }
  until(s: number) { return this.upTo(s) ? Promise.resolve() : new Promise<void>((ok) => { this.waits.push({ at: s, ok }); }); }
  private tell() { const l = this.waits; this.waits = []; for (const w of l) if (this.upTo(w.at)) w.ok(); else this.waits.push(w); }
}

interface Hand { w: Worker; has: Set<number>; jobs: Set<number>; spoke: boolean }
const ids = new WeakMap<object, number>(); let serial = 0;
/** The players of one studio. */
export class Hands {
  readonly most = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 2)); /** This page may not start workers. */ none = false; private all: Hand[] = []; private stems = new Map<number, { s: Stem; h: Hand }>(); private now = 0;
  readonly rate: number; onIdle: () => void = () => undefined;
  constructor(rate: number) { this.rate = rate; }
  get busy() { return this.stems.size; }
  private hire(): Hand | null {
    const free = this.all.find((h) => !h.jobs.size); if (free) return free; if (this.all.length >= this.most) return this.all.reduce((a, b) => (b.jobs.size < a.jobs.size ? b : a)); if (this.none) return null;
    let w: Worker; try { w = new Worker(new URL('./stem.worker.ts', import.meta.url), { type: 'module', name: String(this.rate) }); } catch { this.none = !this.all.length; return this.all[0] ?? null; }
    const h: Hand = { w, has: new Set(), jobs: new Set(), spoke: false }; this.all.push(h);
    w.onmessage = ({ data: m }: MessageEvent<Got>) => { h.spoke = true; const x = this.stems.get(m.n); if (!x) return; if ('l' in m) { if (m.over) this.leave(m.n); x.s.add(m.l, m.r, m.over, m.ms); if (m.over) this.onIdle(); } else { console.warn('A clip could not be worked out ahead:', m.bad); this.leave(m.n); x.s.fail(); this.onIdle(); } };
    w.onerror = () => { w.terminate(); this.all = this.all.filter((y) => y !== h); if (!h.spoke && !this.all.length) this.none = true; for (const n of [...h.jobs]) { const x = this.stems.get(n); this.leave(n); x?.s.fail(); } this.onIdle(); }; return h;
  }
  private leave(n: number) { const x = this.stems.get(n); x?.h.jobs.delete(n); this.stems.delete(n); }
  /** Starts on a clip. Nothing comes back where there are no workers. */
  play(q: Ask): Stem | null {
    const h = this.hire(); if (!h) return null; const s = new Stem(this.rate), n = ++serial, ref = (x: unknown): unknown => { if (x && typeof x === 'object' && 'zones' in x) return { zones: (x as { zones: unknown[] }).zones.map(ref) }; const o = x as object; let id = ids.get(o); if (!id) ids.set(o, (id = ++serial)); if (!h.has.has(id)) { h.has.add(id); h.w.postMessage({ k: 'thing', id, x } satisfies Order); } return { $: id }; };
    const insts = q.insts.map((v) => ({ ...v, sound: { ...v.sound, nodes: v.sound.nodes.map((x) => ({ ...x, data: x.data.map(ref) })) } })); this.stems.set(n, { s, h }); h.jobs.add(n); h.w.postMessage({ k: 'play', n, now: this.now, ...q, insts } satisfies Order); return s;
  }
  drop(s: Stem) { for (const [n, x] of this.stems) if (x.s === s) { x.h.w.postMessage({ k: 'drop', n } satisfies Order); this.leave(n); } }
  /** From where on the song is needed. */
  at(t: number) { if (Math.abs(t - this.now) < 0.2) return; this.now = t; for (const h of this.all) h.w.postMessage({ k: 'now', t } satisfies Order); }
  quit() { for (const h of this.all) h.w.terminate(); this.all = []; this.stems.clear(); }
}
