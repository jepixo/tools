import { getAudioContext } from '../../utils/audioCore';
import { book, within } from '../media/links';
import { deviceAt, varied } from './auto';
import { KINDS } from './devices';
import { heard, lengthOf, ring, sung, trackOf, type Piece, type Project, type Track } from './mixer';
import { soundOf, written } from './synth/host';
import { Hands, Stem } from './synth/stem';
import { beatOf, bpmOf, notesOf } from './time';

/* Works out ahead of time what instruments play, away from the audio thread, so that a big song plays on a small phone. Only clips that nobody is working on are taken, and each is let go the moment it changes. */

/** How long until a clip begins. What has begun already comes last. A live song can only take in what is still a moment away. */
const comes = (c: Piece, t: number, joins: boolean) => { const lead = c.start - t; return lead > (joins ? 1.5 : -0.6) ? Math.max(0, lead) : 1e4 + c.start; };
/** How long until a clip is used, which is now while it plays. What is over is needed last. */
const used = (c: Piece, t: number) => (c.start + lengthOf(c) > t ? Math.max(0, c.start - t) : 1e4 + c.start);
const ids = new WeakMap<object, number>(); let serial = 0; const idOf = (x?: object) => { if (!x) return 0; let n = ids.get(x); if (!n) ids.set(x, (n = ++serial)); return n; };
/** Everything that decides how a clip of notes sounds. Things that are not changed stay the same objects, so their names are enough. */
const keyOf = (p: Project, k: Track, c: Piece) => { const sixteen = 16 * beatOf(p), at = Math.round((c.start % sixteen) * 1000) % Math.round(sixteen * 1000); return [bpmOf(p), p.set?.swing ?? 0, ...(k.inst ?? []).flatMap((d) => [d.kind, d.on ? 1 : 0, idOf(d.p), idOf(d.own), idOf(d.keys), idOf(d.fns), d.keys || d.fns ? c.start : 0]), idOf(c.notes), c.span, c.from, c.to, c.fadeIn, c.fadeOut, c.gain, idOf(c.keys), idOf(c.fns), at].join(); };

export class Frost {
  private kept = new Map<string, Stem>(); private now = new Map<string, string>(); private p?: Project; private hands?: Hands; private timer = 0; private off = false; private bad = new Set<string>(); private alone: Promise<unknown> = Promise.resolve();
  /** The track that is worked on. It is always played live. */ hot = ''; /** Where the song is, and whether it goes on. */ where: () => { t: number; playing: boolean } = () => ({ t: 0, playing: false }); /** A clip is ready. */ onReady: (track: Track, clip: Piece) => void = () => undefined;
  /** Everything is made for a mix that is worked out ahead as well, so no track is left out and nothing waits. */ all = false; private room: number; private least: number;
  constructor() { const n = navigator as { deviceMemory?: number }, small = matchMedia('(pointer: coarse)').matches; this.room = Math.min(420, Math.max(90, (n.deviceMemory ?? (small ? 4 : 8)) * 45)) * 1e6; this.least = small ? 3 : 8; }
  /** A new state of the project. Clips that changed are forgotten at once. */
  load(p: Project) { this.p = p; this.now.clear(); for (const k of p.tracks) if (k.inst?.some((d) => d.on && KINDS[d.kind])) for (const c of k.clips) if (c.notes) this.now.set(c.id, keyOf(p, k, c)); const live = new Set(this.now.values()); for (const [key, s] of this.kept) if (!s.done && !live.has(key)) { this.hands?.drop(s); this.kept.delete(key); } this.wake(this.all ? 80 : 1200); }
  key(c: Piece) { return this.now.get(c.id); }
  /** The sound of a clip, if it is ready and may be used. */
  of(k: Track, c: Piece): AudioBuffer | undefined { if (this.off || !c.notes || c.off || k.id === this.hot) return undefined; return this.stem(c)?.whole; }
  private stem(c: Piece) { const key = this.now.get(c.id), s = key ? this.kept.get(key) : undefined; if (s) { this.kept.delete(key!); this.kept.set(key!, s); } return s; }
  /** The sound of a clip that is needed now, whatever else is going on. It may still be growing. */
  want(k: Track, c: Piece): Stem | undefined { const key = this.now.get(c.id); if (this.off || !key || c.off || !c.notes?.length) return undefined; const s = this.stem(c); if (s?.bad) { this.kept.delete(key); if (this.bad.has(key)) return undefined; } else if (s) return s; return this.bad.has(key) ? undefined : this.begin(k, c, key); }
  /** Whether a clip is there up to so many seconds after its start, or will be right away. */
  has(c: Piece, s: number) { const x = this.kept.get(this.now.get(c.id) ?? ''); return !!x && (x.upTo(s) || x.size > (s - 1) * x.rate); }
  /** A clip from its middle on, for a jump into it. Notes that sound there begin anew. It is not kept. */
  late(k: Track, c: Piece, from: number): Stem | undefined { if (this.off || c.off || !c.notes?.length) return undefined; return this.make(k, c, from) ?? undefined; }
  drop(s: Stem) { this.hands?.drop(s); }
  private make(k: Track, c: Piece, from: number): Stem | null {
    const p = this.p; if (!p) return null; const rate = getAudioContext().sampleRate, hands = this.hands ??= new Hands(rate); hands.onIdle = () => this.wake(1);
    const q = { ...p, tracks: [{ ...trackOf(k.name, k.hue, [c]), inst: k.inst }], master: { gain: 1, fx: [] } }, list = notesOf(p, q.tracks[0]!, from), least = c.start + lengthOf(c) - from, long = least + ring(q); let last = 0; for (let i = 0; i < list.length; i += 5) { list[i]! -= from; last = Math.max(last, list[i]! + list[i + 3]!); }
    const insts = (k.inst ?? []).filter((d) => d.on && KINDS[d.kind]).map((d) => ({ sound: soundOf(varied(d) ? deviceAt(d, from) : d), list, auto: varied(d) ? within(book()?.at(from), () => written(d, (x) => deviceAt(d, x), from, long)) : undefined }));
    return hands.play({ insts, bpm: bpmOf(p), zero: -from, when: from, long, least, last });
  }
  private begin(k: Track, c: Piece, key: string): Stem | undefined {
    const p = this.p; if (!p) return undefined; let s = this.make(k, c, c.start); const rate = getAudioContext().sampleRate, ready = () => { if (this.off) return; if (s!.bad) { this.kept.delete(key); if (!this.hands?.none) this.bad.add(key); return; } for (const x of this.p?.tracks ?? []) for (const y of x.clips) if (this.now.get(y.id) === key) this.onReady(x, y); };
    if (!s) { const own = s = new Stem(rate); this.alone = this.alone.then(async () => { if (this.off || this.kept.get(key) !== own) return; try { own.take(await sung(p, k, [c], rate)); } catch (e) { console.warn('A clip could not be worked out ahead', e); own.fail(); } this.wake(30); }); }
    this.kept.set(key, s); void s.until(Infinity).then(ready); return s;
  }
  /** Tells the workers from where on the song is needed, and lets them go on. */
  at(t: number) { this.hands?.at(t); this.wake(0); }
  wake(ms = 60) { clearTimeout(this.timer); if (!this.off) this.timer = window.setTimeout(() => this.work(), ms); }
  /** What is played next comes first. */
  private next(): [Track, Piece, string] | undefined {
    const p = this.p; if (!p || (!this.all && p.tracks.filter((k) => k.inst?.length && k.clips.some((c) => c.notes)).length < this.least)) return; const { t, playing } = this.where(); let best: [Track, Piece, string] | undefined, far = Infinity;
    for (const k of p.tracks) if ((this.all || k.id !== this.hot) && heard(k, p.tracks)) for (const c of k.clips) { const key = this.now.get(c.id); if (!key || c.off || !c.notes?.length || this.kept.has(key) || this.bad.has(key)) continue; const d = comes(c, t, playing && !this.all); if (d < far) { far = d; best = [k, c, key]; } } return best;
  }
  /** Makes room by letting go of what is needed last, and says how much there is. */
  private spare(need: number) {
    let all = 0; for (const s of this.kept.values()) all += s.bytes; if (all + need <= this.room) return this.room - all; const { t } = this.where(), when = new Map<string, number>(); for (const k of this.p?.tracks ?? []) for (const c of k.clips) { const key = this.now.get(c.id); if (key) when.set(key, Math.min(when.get(key) ?? Infinity, used(c, t))); }
    const l = [...this.kept].filter(([, s]) => s.done).map(([key, s]) => ({ key, s, d: when.get(key) ?? Infinity })).sort((a, b) => b.d - a.d); for (const x of l) { if (all + need <= this.room || (x.d < 1e4 && !this.all)) break; if (x.d < 12) break; this.kept.delete(x.key); all -= x.s.bytes; } return this.room - all;
  }
  private work() {
    if (this.off) return; const { t } = this.where(); this.hands?.at(t);
    for (let i = 0; i < 64; i++) { const n = this.next(); if (!n) return; const [k, c, key] = n, size = (lengthOf(c) + 1) * 48000 * 8, soon = c.start < t + 2 && c.start + lengthOf(c) > t; if (!soon && (this.hands?.busy ?? 0) >= (this.hands?.most ?? 1) * 2) return; if (this.spare(size) < Math.min(size, 4e6)) return; this.begin(k, c, key); }
  }
  /** How much is ready, for tests and for looking. */
  get state() { let ready = 0, all = 0, bytes = 0; for (const key of this.now.values()) { all++; if (this.kept.get(key)?.done) ready++; } for (const s of this.kept.values()) bytes += s.bytes; return { ready, all, bytes }; }
  /** What a track costs to play, as a share of this device's time. */
  cost(id: string) { const k = this.p?.tracks.find((x) => x.id === id), l = (k?.clips ?? []).flatMap((c) => { const s = this.kept.get(this.now.get(c.id) ?? ''); return s?.cost ? [s.cost] : []; }); return l.length ? Math.max(...l) : 0; }
  open() { if (!this.off) return; this.off = false; if (this.p) this.wake(1200); }
  close() { this.off = true; clearTimeout(this.timer); this.kept.clear(); this.hands?.quit(); this.hands = undefined; }
}
