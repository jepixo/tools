import { beatOf, bpmOf } from './time';
import { sung, type Piece, type Project, type Track } from './mixer';
import { KINDS } from './devices';

/* Works out ahead of time what instruments play, away from the audio thread, so that a big song plays on a small phone. Only clips that nobody is working on are taken, and each is let go the moment it changes. */

const ids = new WeakMap<object, number>(); let serial = 0; const idOf = (x?: object) => { if (!x) return 0; let n = ids.get(x); if (!n) ids.set(x, (n = ++serial)); return n; };
/** Everything that decides how a clip of notes sounds. Things that are not changed stay the same objects, so their names are enough. */
const keyOf = (p: Project, k: Track, c: Piece) => { const sixteen = 16 * beatOf(p), at = Math.round((c.start % sixteen) * 1000) % Math.round(sixteen * 1000); return [bpmOf(p), p.set?.swing ?? 0, ...(k.inst ?? []).flatMap((d) => [d.kind, d.on ? 1 : 0, idOf(d.p), idOf(d.own), idOf(d.keys), idOf(d.fns), d.keys || d.fns ? c.start : 0]), idOf(c.notes), c.span, c.from, c.to, c.fadeIn, c.fadeOut, c.gain, idOf(c.keys), idOf(c.fns), at].join(); };
const sizeOf = (b: AudioBuffer) => b.length * b.numberOfChannels * 4;
/** The same on both sides: one is enough. */
function slim(b: AudioBuffer): AudioBuffer { const l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < l.length; i += 7) if (Math.abs(l[i]! - r[i]!) > 1e-5) return b; const o = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: b.sampleRate }); o.copyToChannel(l, 0); return o; }

export class Frost {
  private kept = new Map<string, AudioBuffer>(); private now = new Map<string, string>(); private p?: Project; private busy = false; private timer = 0; private off = false; private bad = new Set<string>();
  /** The track that is worked on. It is always played live. */ hot = ''; /** Where the song is, and whether it goes on. */ where: () => { t: number; playing: boolean } = () => ({ t: 0, playing: false }); /** A clip is ready. */ onReady: (track: Track, clip: Piece) => void = () => undefined;
  private room: number; private least: number;
  constructor() { const n = navigator as { deviceMemory?: number }, small = matchMedia('(pointer: coarse)').matches; this.room = Math.min(420, Math.max(90, (n.deviceMemory ?? (small ? 4 : 8)) * 45)) * 1e6; this.least = small ? 3 : 8; }
  /** A new state of the project. Clips that changed are forgotten at once. */
  load(p: Project) { this.p = p; this.now.clear(); for (const k of p.tracks) if (k.inst?.some((d) => d.on && KINDS[d.kind])) for (const c of k.clips) if (c.notes) this.now.set(c.id, keyOf(p, k, c)); this.wake(1200); }
  key(c: Piece) { return this.now.get(c.id); }
  /** The sound of a clip, if it is ready and may be used. */
  of(k: Track, c: Piece): AudioBuffer | undefined { if (this.off || !c.notes || c.off || k.id === this.hot) return undefined; const key = this.now.get(c.id), b = key ? this.kept.get(key) : undefined; if (b) { this.kept.delete(key!); this.kept.set(key!, b); } return b; }
  wake(ms = 60) { clearTimeout(this.timer); if (!this.off) this.timer = window.setTimeout(() => void this.work(), ms); }
  /** What is played next comes first. */
  private next(): [Track, Piece, string] | undefined {
    const p = this.p; if (!p || p.tracks.filter((k) => k.inst?.length && k.clips.some((c) => c.notes)).length < this.least) return; const { t, playing } = this.where(); let best: [Track, Piece, string] | undefined, far = Infinity;
    for (const k of p.tracks) if (k.id !== this.hot && !k.muted) for (const c of k.clips) { const key = this.now.get(c.id); if (!key || c.off || !c.notes?.length || this.kept.has(key) || this.bad.has(key)) continue; const lead = c.start - t, d = playing ? (lead > 1.5 ? lead : 1e4 + c.start) : lead > -0.5 ? lead : 1e4 + c.start; if (d < far) { far = d; best = [k, c, key]; } } return best;
  }
  private spare() { const live = new Set(this.now.values()); let all = 0; for (const b of this.kept.values()) all += sizeOf(b); for (const [key, b] of this.kept) { if (all < this.room) break; if (live.has(key)) continue; this.kept.delete(key); all -= sizeOf(b); } return this.room - all; }
  private async work() {
    if (this.busy || this.off) return; this.busy = true;
    try { for (;;) { const n = this.next(); if (this.off || !n || this.spare() < 4e6) break; const [k, c, key] = n, p = this.p!; try { const b = slim(await sung(p, k, [c], 48000)); if (this.off) return; this.kept.set(key, b); if (this.now.get(c.id) === key) { const track = this.p!.tracks.find((x) => x.id === k.id), clip = track?.clips.find((x) => x.id === c.id); if (track && clip) this.onReady(track, clip); } } catch (e) { console.warn('A clip could not be worked out ahead', e); this.bad.add(key); } await new Promise((r) => setTimeout(r, 30)); } } finally { this.busy = false; }
  }
  /** How much is ready, for tests and for looking. */
  get state() { let ready = 0, all = 0, bytes = 0; for (const key of this.now.values()) { all++; if (this.kept.has(key)) ready++; } for (const b of this.kept.values()) bytes += sizeOf(b); return { ready, all, bytes }; }
  open() { this.off = false; if (this.p) this.wake(1200); }
  close() { this.off = true; clearTimeout(this.timer); this.kept.clear(); }
}
