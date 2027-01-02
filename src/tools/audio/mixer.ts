import { getAudioContext } from '../../utils/audioCore';
import { Clock, uid } from '../media/small';
import { allAt, anyMoving, boostAt, deviceAt, masterAt, shiftOf, trackAt, varied, type Moving } from './auto';
import { KINDS, Unit, freshOf, newDevice, origin, ready, setEase, setPen, tempo, turn, type Device, type Pen } from './devices';
import { loudness, meter, toAmp } from './dsp';
import { book, within } from '../media/links';
import { Frost } from './frost';
import { Mix, Reel } from './mix';
import { Voicebox, written } from './synth/host';
import { barOf, beatOf, bpmOf, notesOf, sameNotes, type Note } from './time';

/** A stretch of sound on a track. Trimming only moves `from` and `to`, so what was trimmed can be pulled out again. */
export interface Piece extends Moving {
  id: string; name: string; buffer: AudioBuffer; /** Where in the file the buffer begins, when it holds only a part of it. */ zero?: number; start: number; from: number; to: number; fadeIn: number; fadeOut: number;
  /** In decibels, or as a share of the full sound when it is `plain`, which is how the video studio counts. */ gain: number; plain?: boolean; /** Makes no sound. */ off?: boolean; fx: Device[];
  /** Notes for the track's instrument, in beats from the start of the clip. Such a clip has no sound of its own. */ notes?: Note[]; /** How many beats of notes there are. A longer clip plays them again. */ span?: number; /** The pattern it belongs to. All clips of a pattern on a track hold the same notes. */ cell?: string;
  /** The voice it wears, and how it sounded before. */
  voice?: { id: string; buffer: AudioBuffer; from: number; to: number };
}
/** What one track plays in a pattern: notes, or a stretch of sound that goes round. */
export interface Cell { id: string; name: string; span: number; notes?: Note[]; buffer?: AudioBuffer; from?: number; gain?: number }
/** A pattern: it has a cell on every track that plays in it, and can be started by itself or laid on the timeline. */
export interface Scene { id: string; name: string }
export interface Track extends Moving { id: string; name: string; hue: string; gain: number; pan: number; muted: boolean; solo: boolean; clips: Piece[]; fx: Device[]; /** A bus has no clips: it plays what other tracks send to it. */ bus?: boolean; /** Instruments that play the notes on it, all at once. */ inst?: Device[]; /** What it plays in each pattern. */ cells?: Record<string, Cell>; /** Only in the video studio: the notes its sound was made of. */ written?: Written; sends: Record<string, number> }
/** What holds for the whole project. An export starts from these. */
export interface Settings { rate: number; bits: 16 | 24 | 32; /** Loudness an export is brought to, in LUFS. 0 leaves it as mixed. */ loud: number;
  bpm: number; /** Beats in a bar, and which note a beat is. */ beats: number; unit: number; /** The key the song is in, and its scale by its place in the list. */ key: number; scale: number; /** How late every second sixteenth comes. */ swing: number; /** Counts in bars and not in seconds. */ bars?: boolean }
export const SET: Settings = { rate: 48000, bits: 24, loud: 0, bpm: 120, beats: 4, unit: 4, key: 0, scale: 0, swing: 0 };
export const RATES = [44100, 48000, 88200, 96000], LOUD: [number, string][] = [[0, 'As mixed'], [-14, 'Streaming, -14 LUFS'], [-16, 'Podcast, -16 LUFS'], [-23, 'Broadcast, -23 LUFS']];
export interface Project { set?: Partial<Settings>; scenes?: Scene[]; tracks: Track[]; master: { gain: number; fx: Device[] } & Moving }
export const MASTER = 'master';
export const EMPTY: Project = { tracks: [], master: { gain: 1, fx: [] } };

/** How much louder or quieter a clip is made. */
export const ampOf = (c: Piece, gain = c.gain) => (c.plain ? gain : toAmp(gain));
export const lengthOf = (c: Piece) => c.to - c.from;
export const endOf = (c: Piece) => c.start + lengthOf(c);
export const totalOf = (tracks: Track[]) => Math.max(0, ...tracks.flatMap((t) => t.clips.map(endOf)));
export const pieceOf = (name: string, buffer: AudioBuffer, start = 0): Piece => ({ id: uid(), name, buffer, start, from: 0, to: buffer.duration, fadeIn: 0, fadeOut: 0, gain: 0, fx: [] });
export const trackOf = (name: string, hue: string, clips: Piece[] = [], bus = false): Track => ({ id: uid(), name, hue, gain: 1, pan: 0, muted: false, solo: false, clips, fx: [], bus, sends: {} });
let quiet: AudioBuffer | undefined;
/** What stands in for the sound of a clip that holds notes. */
export const silent = () => (quiet ??= new AudioBuffer({ length: 1, sampleRate: 44100 }));
export const isSilent = (b: AudioBuffer) => b === quiet;
/** A clip of notes, so many beats long. */
export const notesPiece = (name: string, notes: Note[], span: number, start: number, beat: number, long = span): Piece => ({ id: uid(), name, buffer: silent(), start, from: 0, to: long * beat, fadeIn: 0, fadeOut: 0, gain: 0, fx: [], notes, span });
/** A bus keeps playing while something else is soloed, or its reverb would go missing. */
export const heard = (t: Track, all: Track[]) => !t.muted && (t.solo || !!t.bus || !all.some((x) => x.solo && !x.bus)) && !(!t.solo && t.bus && all.some((x) => x.solo && x.bus));

/** Cuts a clip in two at a time on the timeline. */
export function halves(c: Piece, t: number): [Piece, Piece] | null {
  if (t <= c.start + 0.02 || t >= endOf(c) - 0.02) return null;
  const at = c.from + t - c.start, a = t - c.start, b = endOf(c) - t;
  return [{ ...c, to: at, fadeIn: Math.min(c.fadeIn, a), fadeOut: 0, voice: undefined }, { ...c, id: uid(), start: t, from: at, fadeIn: 0, fadeOut: Math.min(c.fadeOut, b), fx: freshOf(c.fx), voice: undefined }];
}

/** A row of plugins between two fixed ends. Plugins that stay keep running while others come and go. Rewiring a running sound clicks, so it is faded down for a moment around it. */
class Chain {
  input: GainNode; output: GainNode; late = 0; units: Unit[] = []; private ids = ''; private ctx: BaseAudioContext; private all: Map<string, Unit>; private next: Device[] = []; private timer = 0; private used = false;
  constructor(ctx: BaseAudioContext, all: Map<string, Unit>) { this.ctx = ctx; this.all = all; this.input = ctx.createGain(); this.output = ctx.createGain(); this.input.connect(this.output); }
  sync(list: Device[]) {
    const fx = list.filter((d) => KINDS[d.kind]), ids = fx.map((d) => d.id).join(), ctx = this.ctx, g = this.output.gain; this.next = fx;
    if (ids !== this.ids) {
      this.ids = ids; this.late = fx.reduce((n, d) => n + (KINDS[d.kind].late?.(ctx.sampleRate) ?? 0), 0);
      if (this.used && ctx instanceof AudioContext && ctx.state === 'running') {
        if (!this.timer) { g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0, ctx.currentTime, 0.003); this.timer = window.setTimeout(() => { this.timer = 0; this.wire(); const at = ctx.currentTime + this.late / ctx.sampleRate + 0.006; g.cancelScheduledValues(ctx.currentTime); g.setValueAtTime(0, ctx.currentTime); g.setTargetAtTime(1, at, 0.005); }, 30); }
      } else this.wire();
    }
    this.used = true; if (!this.timer) this.next.forEach((d, i) => this.units[i].set(d));
  }
  private wire() {
    const next = this.next.map((d) => { let u = this.all.get(d.id); if (!u || !this.units.includes(u)) { u = new Unit(this.ctx, d); this.all.set(d.id, u); } else u.set(d); return u; });
    this.input.disconnect(); this.units.forEach((u) => u.output.disconnect()); this.units.filter((u) => !next.includes(u)).forEach((u) => { u.die(); for (const [k, v] of this.all) if (v === u) this.all.delete(k); });
    next.reduce<AudioNode>((a, u) => { a.connect(u.input); return u.output; }, this.input).connect(this.output); this.units = next;
  }
  /** Every plugin anew, so that nothing is left ringing in it. */
  flush() { clearTimeout(this.timer); this.timer = 0; if (!this.units.length && !this.next.length) return; const now = this.ctx.currentTime, g = this.output.gain; this.input.disconnect(); this.units.forEach((u) => { u.die(); for (const [k, v] of this.all) if (v === u) this.all.delete(k); }); this.units = []; this.wire(); g.cancelScheduledValues(now); g.setValueAtTime(1, now); }
  die() { clearTimeout(this.timer); this.units.forEach((u) => { u.die(); for (const [k, v] of this.all) if (v === u) this.all.delete(k); }); this.units = []; this.input.disconnect(); this.output.disconnect(); }
}

/** Two ears on a signal, for meters and pictures. */
export class Tap {
  l: AnalyserNode; r: AnalyserNode; /** Both sides together, in finer steps, for drawing. */ f: AnalyserNode; private s: ChannelSplitterNode; private buf = new Float32Array(2048); private seen = -1; private last: [number, number] = [0, 0];
  constructor(ctx: BaseAudioContext, from: AudioNode) { this.s = ctx.createChannelSplitter(2); const up = ctx.createGain(); up.channelCount = 2; up.channelCountMode = 'explicit'; this.l = ctx.createAnalyser(); this.r = ctx.createAnalyser(); this.l.fftSize = this.r.fftSize = 2048; this.l.smoothingTimeConstant = this.r.smoothingTimeConstant = 0.72; from.connect(up).connect(this.s); this.f = ctx.createAnalyser(); this.f.fftSize = 8192; this.f.smoothingTimeConstant = 0.72; up.connect(this.f); this.s.connect(this.l, 0); this.s.connect(this.r, 1); }
  peaks(): [number, number] { const now = performance.now(); if (now - this.seen < 8) return this.last; this.seen = now; this.last = [this.l, this.r].map((a) => { a.getFloatTimeDomainData(this.buf); let m = 0; for (let i = 512; i < 2048; i++) { const v = Math.abs(this.buf[i]); if (v > m) m = v; } return m; }) as [number, number]; return this.last; }
}

/** What a meter needs. The finer picture is only there while the instruments themselves play, or for the whole song. */
export interface Ear { peaks: () => [number, number]; f?: AnalyserNode; l?: AnalyserNode; r?: AnalyserNode }
/** An instrument on a track, and how loud it is let through. */
interface Player_ { box: Voicebox; out: GainNode }
interface Strip { insts: Map<string, Player_>; chain: Chain; clips: GainNode; gain: GainNode; pan: StereoPannerNode; hold: DelayNode; sends: Map<string, GainNode>; tap?: Tap }
const glide = (p: AudioParam, v: number, now: number, first: boolean) => { if (first) p.value = v; else p.setTargetAtTime(v, now, 0.015); };

/** One clip being played. `gate` can cut the sound off before its plugins, `cut` after them. */
export interface Bit { of: string; track: string; vol: GainNode; src: AudioBufferSourceNode; shape: GainNode; gate: GainNode; cut: GainNode; chain?: Chain; hold?: DelayNode; old?: boolean; /** Notes that were worked out ahead: under which name, and when the last of them is let go. */ cold?: string; done?: number }
/** The whole project as an audio graph. Playing and exporting both use it, so they sound the same. */
export class Rig {
  units = new Map<string, Unit>(); strips = new Map<string, Strip>(); master: Chain; gain: GainNode; /** The last thing a sound passes. It is shut for a moment to end everything. */ private door?: GainNode; private calm = 0; tap?: Tap; loud?: AudioWorkletNode; late = 0;
  /** Clips of notes that are there as sound already. */ frost?: Frost; private bits: Bit[] = []; private ctx: BaseAudioContext; private live: boolean;
  constructor(ctx: BaseAudioContext, live: boolean, to: AudioNode = ctx.destination) {
    this.ctx = ctx; this.live = live; this.master = new Chain(ctx, this.units); this.gain = ctx.createGain(); this.master.output.connect(this.gain);
    if (!live) this.gain.connect(to); else { const door = this.door = ctx.createGain(); this.gain.connect(door).connect(to); this.tap = new Tap(ctx, door); this.loud = new AudioWorkletNode(ctx, 'jx-loud', { outputChannelCount: [1] }); door.connect(this.loud).connect(to); }
  }
  sync({ tracks, master }: Project) {
    const ctx = this.ctx, now = ctx.currentTime;
    for (const [id, s] of this.strips) if (!tracks.some((t) => t.id === id)) { s.insts.forEach((v) => { v.box.die(); v.out.disconnect(); }); s.chain.die(); s.clips.disconnect(); s.gain.disconnect(); s.pan.disconnect(); s.hold.disconnect(); s.sends.forEach((g) => g.disconnect()); this.strips.delete(id); }
    const fresh = new Set<string>();
    for (const t of tracks) if (!this.strips.has(t.id)) { const s: Strip = { insts: new Map(), chain: new Chain(ctx, this.units), clips: ctx.createGain(), gain: ctx.createGain(), pan: ctx.createStereoPanner(), hold: ctx.createDelay(1), sends: new Map() }; /* Always two sides, so a mono sound is as loud with a plugin on it as without. */ s.pan.channelCount = 2; s.pan.channelCountMode = 'explicit'; s.clips.connect(s.chain.input); s.chain.output.connect(s.gain).connect(s.pan).connect(s.hold).connect(this.master.input); if (this.live) s.tap = new Tap(ctx, s.pan); this.strips.set(t.id, s); fresh.add(t.id); }
    const lates = new Map<string, number>();
    for (const t of tracks) {
      const s = this.strips.get(t.id)!, first = fresh.has(t.id); s.chain.sync(t.fx); if (this.live) this.cast(t, s); glide(s.gain.gain, heard(t, tracks) ? t.gain : 0, now, first); glide(s.pan.pan, t.pan, now, first); lates.set(t.id, this.lateOf(t) + s.chain.late);
      for (const [id, g] of s.sends) if (!(id in t.sends) || !this.strips.has(id)) { g.disconnect(); s.sends.delete(id); }
      if (!t.bus) for (const [id, v] of Object.entries(t.sends)) { const to = this.strips.get(id); if (!to) continue; let g = s.sends.get(id); if (!g) { g = ctx.createGain(); g.gain.value = v; s.pan.connect(g).connect(to.clips); s.sends.set(id, g); } else glide(g.gain, v, now, first); }
    }
    // Every track waits for the slowest one, so plugins that look ahead never push things out of time.
    const most = Math.max(0, ...lates.values()); for (const t of tracks) { const p = this.strips.get(t.id)!.hold.delayTime, v = (most - lates.get(t.id)!) / ctx.sampleRate; if (Math.abs(p.value - v) > 1e-6) glide(p, v, now, !this.live || fresh.has(t.id)); }
    this.master.sync(master.fx); glide(this.gain.gain, master.gain, now, !this.live); this.late = most + this.master.late;
    for (const t of tracks) for (const c of t.clips) { for (const d of c.fx) this.units.get(d.id)?.set(d); for (const b of this.bits) if (b.of === c.id) turn(ctx, b.vol.gain, ampOf(c), false); }
  }
  /** Brings the instruments of a track in line with the project. */
  private cast(t: Track, s: Strip) {
    const ctx = this.ctx, l = t.inst ?? []; for (const [id, v] of s.insts) if (!l.some((d) => d.id === id && KINDS[d.kind])) { s.insts.delete(id); const now = ctx.currentTime; v.out.gain.setTargetAtTime(0, now, 0.004); setTimeout(() => { v.box.die(); v.out.disconnect(); }, 60); }
    for (const d of l) { if (!KINDS[d.kind]) continue; let v = s.insts.get(d.id); if (!v) { v = this.enter(d, s); const from = this.staged.has(t.id) ? undefined : this.told.get(t.id); if (from) v.box.say({ k: 'time', ...this.beat() }); if (from) v.box.say({ k: 'play', list: from, zero: origin.get(ctx) ?? 0 }); } else v.box.set(d); glide(v.out.gain, d.on ? 1 : 0, ctx.currentTime, false); }
  }
  private enter(d: Device, s: Strip, first?: ConstructorParameters<typeof Voicebox>[2]): Player_ { const box = new Voicebox(this.ctx, d, first), out = this.ctx.createGain(), v = { box, out }; out.gain.value = d.on ? 1 : 0; box.node.connect(out).connect(s.clips); s.insts.set(d.id, v); return v; }
  /** What the instruments of each track were told to play, for one that joins in. */
  private told = new Map<string, number[]>(); private rolling = false;
  private beat(at = 0) { return { bpm: tempo.get(this.ctx) ?? 120, zero: origin.get(this.ctx) ?? 0, rolling: this.rolling, at }; }
  /** Hands out the notes from `from` on, which is heard at `at`. `keep` leaves what sounds already, `cut` ends it there. */
  private score(p: Project, from: number, at: number, keep = false, cut = false, only?: (t: Track) => boolean) {
    const ctx = this.ctx, zero = origin.get(ctx) ?? 0;
    for (const t of p.tracks) { const s = this.strips.get(t.id); if (!s || (!t.inst && !s.insts.size) || this.staged.has(t.id) || (only && !only(t))) continue; const wait = at - from + this.lateOf(t) / ctx.sampleRate, list = heard(t, p.tracks) ? notesOf(p, this.frost ? { ...t, clips: t.clips.filter((c) => !this.cold(t, c, !only)) } : t, from) : []; for (let i = 0; i < list.length; i += 5) list[i] += wait; this.told.set(t.id, list); s.insts.forEach((v) => { if (!only) v.box.say({ k: 'time', ...this.beat(keep ? at : 0) }); v.box.say({ k: 'play', list, zero, ...(keep && { from: at + this.lateOf(t) / ctx.sampleRate, cut }) }); }); }
  }
  /** When somebody last played by hand. */ touched = 0;
  private trial?: { box: Voicebox; out: GainNode; id: string; timer: number };
  /** Lets an instrument be heard that is on no track yet, such as a preset in the library. */
  audition(d: Device, notes: number[] = []) {
    this.touched = performance.now(); this.settle(); const ctx = this.ctx, now = ctx.currentTime; if (this.trial?.id !== d.id) { this.away(); const box = new Voicebox(ctx, d, { bpm: tempo.get(ctx) ?? 120, zero: now, rolling: false }), out = ctx.createGain(); box.node.connect(out).connect(this.gain); this.trial = { box, out, id: d.id, timer: 0 }; } else this.trial.box.set(d);
    const t = this.trial!; clearTimeout(t.timer); if (notes.length) { const list = [...notes]; let end = 0; for (let i = 0; i < list.length; i += 5) { list[i] += now + 0.03; end = Math.max(end, list[i] + list[i + 3] - now); } t.box.say({ k: 'stop' }); t.box.say({ k: 'time', bpm: tempo.get(ctx) ?? 120, zero: now + 0.03, rolling: true, at: 0 }); t.box.say({ k: 'play', list, zero: now + 0.03 }); t.timer = window.setTimeout(() => this.away(), (end + tailOf(d.p) + 1) * 1000); } return t.box;
  }
  away() { const t = this.trial; if (!t) return; this.trial = undefined; clearTimeout(t.timer); t.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); setTimeout(() => { t.box.die(); t.out.disconnect(); }, 150); }
  /** The instruments on a track, as they sound now. */
  boxes(track: string) { this.touched = performance.now(); return [...(this.strips.get(track)?.insts.values() ?? [])].map((v) => v.box); }
  /** Tracks that play patterns now and not what lies on the timeline. */
  staged = new Set<string>();
  /** Notes for one track, on the clock of the context. From `at` on they take the place of all that was to come. `cut` ends what sounds at that moment. */
  feed(id: string, list: number[], at: number, cut: boolean) { const s = this.strips.get(id), zero = origin.get(this.ctx) ?? 0; s?.insts.forEach((v) => v.box.say({ k: 'play', list, zero, from: at, cut })); if (cut) for (const b of this.bits) if (b.track === id && !b.old) { b.old = true; const now = this.ctx.currentTime, g = b.gate.gain; g.setValueAtTime(1, Math.max(at - 0.004, now)); g.linearRampToValueAtTime(0, Math.max(at, now + 0.004)); try { b.src.stop(Math.max(at, now + 0.01)); } catch { /* over already */ } } }
  /** A stretch of sound that goes round and round from `at` on. */
  round(id: string, c: Cell, long: number, at: number, late = 0) {
    const s = this.strips.get(id); if (!s || !c.buffer) return; const ctx = this.ctx, src = ctx.createBufferSource(), g = () => ctx.createGain(), shape = g(), vol = g(), gate = g(), cut = g(), from = c.from ?? 0; src.buffer = c.buffer; src.loop = true; src.loopStart = from; src.loopEnd = Math.min(c.buffer.duration, from + long); vol.gain.value = toAmp(c.gain ?? 0);
    src.connect(shape).connect(vol).connect(gate).connect(cut).connect(s.clips); src.start(at, from + (late % Math.max(0.01, src.loopEnd - from))); this.bits.push({ of: c.id, track: id, vol, src, shape, gate, cut });
  }
  /** Whether a clip is played from what was worked out ahead: any that is ready when the song starts, and later only those that were laid. */
  private cold(t: Track, c: Piece, begins: boolean) { return !!this.frost && !!c.notes && (begins ? !!this.frost.of(t, c) : this.bits.some((b) => b.of === c.id && b.cold && !b.old && b.cold === this.nameOf(c))); }
  private nameOf(c: Piece) { return `${this.frost!.key(c)}@${c.start}`; }
  /** Clips that were changed since they were worked out go back to their instrument. Says which tracks have to be told their notes again. */
  thaw(p: Project): Set<string> { const out = new Set<string>(), now = this.ctx.currentTime; if (!this.frost) return out; const all = new Map(p.tracks.flatMap((t) => t.clips.map((c) => [c.id, c] as const))); for (const b of this.bits) if (b.cold && !b.old) { const c = all.get(b.of); if (c && !c.off && this.nameOf(c) === b.cold) continue; b.old = true; out.add(b.track); b.cut.gain.setTargetAtTime(0, now + 0.012, 0.006); try { b.src.stop(now + 0.08); } catch { /* over already */ } } return out; }
  /** A clip that is still to come was worked out: from now on its sound is played and not its notes. */
  freeze(p: Project, t: Track, c: Piece) { const zero = origin.get(this.ctx) ?? 0, now = this.ctx.currentTime - zero; if (!this.rolling || this.staged.has(t.id) || c.start < now + 0.4 || this.bits.some((b) => b.of === c.id && !b.old)) return; this.lay(t, c, now, zero + now); this.renote(p, now, (x) => x.id === t.id); }
  /** Notes were changed while the song goes on. */
  renote(p: Project, t: number, which: (t: Track) => boolean) { const at = this.ctx.currentTime + 0.02; this.score(p, at - (origin.get(this.ctx) ?? 0), at, true, false, which); void t; }
  /** For an export: every instrument with all its notes and movements in hand from the start. */
  async band(p: Project, from: number, long: number) {
    const ctx = this.ctx, zero = -from; this.rolling = true;
    for (const t of p.tracks) { const s = this.strips.get(t.id); if (!s || !t.inst || !heard(t, p.tracks)) continue; const list = notesOf(p, t, from, from + long); if (!list.length) continue; const wait = this.lateOf(t) / ctx.sampleRate - from; for (let i = 0; i < list.length; i += 5) list[i] += wait;
      for (const d of t.inst) { if (!d.on || !KINDS[d.kind]) continue; await new Promise((r) => setTimeout(r)); this.enter(varied(d) ? deviceAt(d, from) : d, s, { list, bpm: bpmOf(p), zero, rolling: true, auto: varied(d) ? within(book()?.at(from), () => written(d, (x) => deviceAt(d, x), from, long)) : undefined }); } }
  }
  /** Turns every knob that moves by itself to where it is at `s` on the timeline. What sits behind plugins that hold the sound back gets the sound later, so it is turned later as well. */
  move(p: Project, s: number, loop?: { a: number; b: number } | null) { within(book()?.at(s), () => this.moveAll(p, s, loop)); }
  private moveAll(p: Project, s: number, loop?: { a: number; b: number } | null) {
    const ctx = this.ctx, sr = ctx.sampleRate, at = (behind: number) => { const x = s - behind / sr; return loop && x >= loop.b ? x - loop.b + loop.a : x; };
    const chain = (fx: Device[], behind: number, by: number) => { for (const d of fx) { if (varied(d)) this.units.get(d.id)?.set(deviceAt(d, at(behind) - by)); behind += KINDS[d.kind]?.late?.(sr) ?? 0; } return behind; };
    let most = 0;
    for (const k of p.tracks) {
      for (const c of k.clips) if (varied(c) || c.fx.some(varied)) { const by = shiftOf(c); chain(c.fx, 0, by); if (varied(c)) for (const b of this.bits) if (b.of === c.id) turn(ctx, b.vol.gain, ampOf(c, boostAt(c, at(0) - by)), false); }
      const strip = this.strips.get(k.id); if (this.live) for (const d of k.inst ?? []) if (varied(d)) strip?.insts.get(d.id)?.box.set(deviceAt(d, at(0))); const end = chain(k.fx, this.lateOf(k), 0); most = Math.max(most, end); if (!strip || !varied(k)) continue;
      const now = trackAt(k, at(end)); turn(ctx, strip.gain.gain, heard(k, p.tracks) ? now.gain : 0, false); turn(ctx, strip.pan.pan, now.pan, false); strip.sends.forEach((g, id) => turn(ctx, g.gain, now.sends[id] ?? 0, false));
    }
    const end = chain(p.master.fx, most, 0); if (varied(p.master)) turn(ctx, this.gain.gain, masterAt(p.master, at(end)), false);
  }
  /** Writes down every movement for an export, from `from` on the timeline for so many seconds. */
  async plan(p: Project, from: number, long: number) {
    if (!anyMoving(p)) return; const step = 0.008, pen = { t: 0, step, last: new Map() }; setPen(pen);
    // In short stretches, so the page stays usable. The pen is put down in between, as playing uses the same functions.
    let since = performance.now(); try { for (let t = 0; t < long + step; t += step) { pen.t = t; this.move(p, from + t); if (performance.now() - since > 24) { setPen(null); await new Promise((r) => setTimeout(r)); setPen(pen); since = performance.now(); } } } finally { setPen(null); }
  }
  /** The same for one stretch of it, for a mix that is worked out bit by bit. `last` is what was written before. */
  async planned(p: Project, from: number, a: number, b: number, last: Pen['last']) {
    if (!anyMoving(p)) return; const step = 0.008, pen: Pen = { t: a, step, last }; let since = performance.now();
    setPen(pen); try { for (let i = Math.ceil(a / step - 1e-6); i * step < b - 1e-9; i++) { pen.t = i * step; this.move(p, from + pen.t); if (performance.now() - since > 24) { setPen(null); await new Promise((r) => setTimeout(r)); setPen(pen); since = performance.now(); } } } finally { setPen(null); }
  }
  private lateOf(t: Track) { return Math.max(0, ...t.clips.map((c) => c.fx.reduce((n, d) => n + (KINDS[d.kind]?.late?.(this.ctx.sampleRate) ?? 0), 0))); }
  /** Lines up every clip so that `from` on the timeline sounds at `at`. */
  start(p: Project, from: number, at: number, on = false) {
    const { tracks } = p, ctx = this.ctx; origin.set(ctx, at - from); if (this.live) { this.rolling = true; this.score(p, from, at, on, on); } if (this.live) this.units.forEach((u) => u.guts.clock?.(at - from, at));
    for (const track of tracks) {
      if (!this.staged.has(track.id)) for (const c of track.clips) if (!c.off) this.lay(track, c, from, at, tracks);
    }
  }
  /** One clip, so that `from` on the timeline sounds at `at`. */
  lay(track: Track, c0: Piece, from: number, at: number, tracks?: Track[]): Bit | undefined {
    const ctx = this.ctx, strip = this.strips.get(track.id)!, most = this.lateOf(track); let c = c0, cold: string | undefined; if (c.notes) { if (tracks && !heard(track, tracks)) return undefined; const b = this.live ? this.frost?.of(track, c) : undefined; if (!b) return undefined; cold = this.nameOf(c); c = { ...c, buffer: b, from: 0, to: b.duration, fadeIn: 0, fadeOut: 0, gain: 0, fx: [], keys: undefined, fns: undefined }; }
    const len = lengthOf(c), skip = Math.max(0, from - c.start); if (skip >= len) return undefined;
    const src = ctx.createBufferSource(), shape = ctx.createGain(), when = (local: number) => at + c.start + local - from, vol = ctx.createGain(); vol.gain.value = ampOf(c); src.buffer = c.buffer; src.connect(shape);
    const level = (local: number) => Math.max(0, Math.min(c.fadeIn ? local / c.fadeIn : 1, c.fadeOut ? (len - local) / c.fadeOut : 1, 1));
    shape.gain.setValueAtTime(level(skip), when(skip)); for (const p of [c.fadeIn, len - c.fadeOut, len]) if (p > skip && (c.fadeIn || c.fadeOut)) shape.gain.linearRampToValueAtTime(level(p), when(p));
    const gate = ctx.createGain(), cut = ctx.createGain(); shape.connect(vol).connect(gate); if (this.live && skip > 0) { gate.gain.setValueAtTime(0, when(skip)); gate.gain.linearRampToValueAtTime(1, when(skip) + 0.004); }
    let end: AudioNode = gate, chain: Chain | undefined, hold: DelayNode | undefined; if (c.fx.length) { chain = new Chain(ctx, this.units); chain.sync(c.fx); gate.connect(chain.input); end = chain.output; }
    const wait = most - (chain?.late ?? 0); if (wait > 0) { hold = ctx.createDelay(1); hold.delayTime.value = wait / ctx.sampleRate; end.connect(hold); end = hold; } end.connect(cut).connect(strip.clips); const into = c.from + skip - (c.zero ?? 0); if (into >= 0) src.start(when(skip), into, len - skip); else src.start(when(skip) - into, 0, Math.max(0, len - skip + into)); const bit: Bit = { of: c.id, track: track.id, vol, src, shape, gate, cut, chain, hold, ...(cold && { cold, done: at + c0.start + c0.to - c0.from - from }) }; this.bits.push(bit); return bit;
  }
  /** Clips that are over. */
  lose(l: Bit[]) { this.bits = this.bits.filter((b) => !l.includes(b)); this.drop(l); }
  private drop(l: Bit[]) { for (const b of l) { try { b.src.stop(); } catch { /* over already */ } b.src.disconnect(); b.shape.disconnect(); b.vol.disconnect(); b.gate.disconnect(); b.cut.disconnect(); b.chain?.die(); b.hold?.disconnect(); } }
  /** Lets go of every sound after an export. A browser keeps a finished mix for good while a clip in it has not come to its end, once plugins were loaded. */
  over() { this.units.forEach((u) => u.guts.stop?.()); this.strips.forEach((s) => s.insts.forEach((v) => v.box.die())); this.bits.forEach((b) => { b.src.disconnect(); b.src.buffer = null; }); this.bits = []; }
  /** Silences every clip, with a fade too short to hear. */
  hush() { this.rolling = false; this.told.clear(); if (this.live) this.strips.forEach((s) => s.insts.forEach((v) => { v.box.say({ k: 'stop' }); v.box.say({ k: 'time', ...this.beat() }); })); const l = this.bits, now = this.ctx.currentTime; this.bits = []; if (!l.length) return; for (const b of l) b.cut.gain.setTargetAtTime(0, now, 0.003); setTimeout(() => this.drop(l), 35); }
  /** Ends all there is to hear within a moment: notes, held keys, echoes and halls. What was left in a plugin does not come back later. */
  silence() { this.hush(); this.away(); if (!this.door) return; const now = this.ctx.currentTime, g = this.door.gain; g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.004); this.strips.forEach((s) => s.insts.forEach((v) => v.box.say({ k: 'flush' }))); clearTimeout(this.calm); this.calm = window.setTimeout(() => this.settle(), 45); }
  /** Empties the plugins behind the shut door and opens it. Whoever wants to be heard right after a silence calls this first. */
  settle() { if (!this.calm || !this.door) return; clearTimeout(this.calm); this.calm = 0; this.strips.forEach((s) => s.chain.flush()); this.master.flush(); const now = this.ctx.currentTime, g = this.door.gain, at = now + 0.02 + this.late / this.ctx.sampleRate; g.cancelScheduledValues(now); g.setTargetAtTime(0, now, 0.003); g.setValueAtTime(0, at); g.linearRampToValueAtTime(1, at + 0.006); }
  /** Leaving the studio. */
  quit() { this.hush(); this.away(); clearTimeout(this.calm); this.calm = 0; this.units.forEach((u) => u.die()); this.strips.forEach((s) => s.insts.forEach((v) => v.box.die())); this.gain.disconnect(); this.door?.disconnect(); this.loud?.port.postMessage('die'); }
  /** For loops: what plays now ends exactly at `at`, and the project goes on from `from` in the same instant. Plugins on clips may ring out. */
  again(p: Project, from: number, at: number) {
    const l = this.bits.filter((b) => !b.old); for (const b of l) { b.old = true; if (b.done !== undefined && b.done <= at + 0.01) continue; b.gate.gain.setValueAtTime(1, Math.max(at - 0.004, this.ctx.currentTime)); b.gate.gain.linearRampToValueAtTime(0, at); try { b.src.stop(at); } catch { /* over already */ } }
    setTimeout(() => { const gone = l.filter((b) => this.bits.includes(b)); this.bits = this.bits.filter((b) => !gone.includes(b)); this.drop(gone); }, (at - this.ctx.currentTime + 8) * 1000); this.start(p, from, at, true);
  }
}

/** How long an instrument sounds on once the last key is let go. */
const tailOf = (p: Record<string, number>) => Math.min(12, Math.max(p.e1_r ?? 0.6, 0.3) + (p.ring ? Math.min(6, p.ring) : 0) + (p.room > 0 ? p.room_time : 0) + (p.echo > 0 ? 1 + p.echo_back * 5 : 0));
/** A plugin of an older project may lack a knob that is counted here. One that says nothing of ringing on does not. */
const sure = (n = 0) => (Number.isFinite(n) ? n : 1);
/** How long things ring on after the last clip. */
export const ring = (p: Project) => { const top = (d: Device) => (d.keys ? { ...d.p, ...Object.fromEntries(Object.entries(d.keys).map(([id, l]) => [id, Math.max(...l.map((k) => k.v))])) } : d.p), of = (l: Device[]) => l.reduce((n, d) => n + (d.on ? sure(KINDS[d.kind]?.tail?.(top(d))) : 0), 0); return Math.min(15, of(p.master.fx) + Math.max(0, ...p.tracks.map((t) => Math.max(0, ...(t.inst ?? []).map((d) => (d.on ? sure(tailOf(top(d))) : 0))) + of(t.fx) + Math.max(0, ...t.clips.map((c) => of(c.fx)))))); };

/** Everything that can be heard, as one stereo recording. */
export async function mixdown(project: Project, from = 0, to?: number, rate = getAudioContext().sampleRate): Promise<AudioBuffer> {
  const end = to ?? totalOf(project.tracks) + ring(project), late = Math.ceil(rate * 0.6) + 256, want = Math.max(1, Math.ceil((end - from) * rate)), ctx = new OfflineAudioContext(2, want + late, rate);
  await ready(ctx); origin.set(ctx, -from); tempo.set(ctx, bpmOf(project)); const rig = new Rig(ctx, false); rig.sync(allAt(project, from)); await rig.band(project, from, (want + late) / rate); rig.start(project, from, 0); await rig.plan(project, from, (want + late) / rate); const raw = await ctx.startRendering(); rig.over();
  let n = want; const a = raw.getChannelData(0), b = raw.getChannelData(1), least = to === undefined ? Math.min(want, Math.ceil(totalOf(project.tracks) * rate)) : want; while (n > least && Math.abs(a[n - 1 + rig.late]) < 3e-5 && Math.abs(b[n - 1 + rig.late]) < 3e-5) n--;
  const out = getAudioContext().createBuffer(2, n, rate); out.copyToChannel(a.subarray(rig.late, rig.late + n), 0); out.copyToChannel(b.subarray(rig.late, rig.late + n), 1); return out;
}
/** What the instruments of a track play, as sound, before its plugins. */
export async function sung(p: Project, k: Track, clips: Piece[], rate = SET.rate): Promise<AudioBuffer> {
  const from = Math.min(...clips.map((c) => c.start)), one: Track = { ...trackOf(k.name, k.hue, clips), inst: k.inst }, q: Project = { set: p.set, tracks: [one], master: { gain: 1, fx: [] } };
  return mixdown(q, from, undefined, rate);
}
/** What a sound was before its notes were turned into it. */
export interface Written { at: { start: number; long: number }; clips: Omit<Piece, 'buffer'>[]; inst: Device[]; cells?: Track['cells']; set?: Project['set']; scenes?: Scene[] }
/** The same project with sound in place of notes, for studios that have no instruments. The notes go along, so that they are there again when it comes back. Instruments that play recordings are too heavy for that: only their sound goes. */
export async function bounced(p: Project): Promise<Project> {
  const tracks: Track[] = []; for (const k of p.tracks) {
    const { inst, cells, ...rest } = k, notes = k.clips.filter((c) => c.notes), l = notes.filter((c) => !c.off), sounds = k.clips.filter((c) => !c.notes); if (!inst) { tracks.push(k); continue; } if (!l.length) { tracks.push({ ...rest, clips: sounds }); continue; }
    const start = Math.min(...l.map((c) => c.start)), b = await sung(p, k, l), whole = !inst.some((d) => d.own?.zones?.length) && !Object.values(cells ?? {}).some((c) => c.buffer);
    tracks.push({ ...rest, clips: [...sounds, pieceOf(k.name, b, start)], ...(whole && { written: { at: { start, long: b.duration }, clips: notes.map(({ buffer: _, ...c }) => c), inst, cells, set: p.set, scenes: p.scenes } }) });
  } return { ...p, tracks };
}
/** Puts the notes back where their sound was left as it came. All of them count in the tempo of the first. */
export function unbounced(p: Project): Project {
  const first = p.tracks.find((k) => k.written)?.written; if (!first) return p; const like = (w: Written) => (['bpm', 'beats', 'unit', 'swing'] as const).every((x) => (w.set?.[x] ?? SET[x]) === (first.set?.[x] ?? SET[x]));
  const tracks = p.tracks.map(({ written: w, ...k }): Track => {
    const c = w && like(w) && k.clips.find((x) => Math.abs(x.start - w.at.start) < 1e-4 && x.from < 1e-4 && Math.abs(x.to - w.at.long) < 0.01 && x.gain === (x.plain ? 1 : 0) && !x.fadeIn && !x.fadeOut && !x.fx.length && !x.off && !x.voice && !x.keys && !x.fns); if (!w || !c) return k;
    return { ...k, inst: w.inst, ...(w.cells && { cells: w.cells }), clips: [...k.clips.filter((x) => x !== c), ...w.clips.map((x) => ({ ...x, buffer: silent() }))] };
  }); return { ...p, ...(first.set && { set: { ...p.set, ...first.set } }), ...(first.scenes && { scenes: first.scenes }), tracks };
}
/** Brings a mix to a loudness. That can push peaks over the top, so a limiter catches them. */
export async function leveled(mix: AudioBuffer, aim: number, now?: number): Promise<AudioBuffer> { const by = aim ? aim - (now ?? loudness(mix)) : NaN; if (!Number.isFinite(by)) return mix; const k = trackOf('mix', '', [{ ...pieceOf('mix', mix), gain: by }]); return mixdown({ tracks: [k], master: { gain: 1, fx: [newDevice('limit')] } }, 0, mix.duration, mix.sampleRate); }
/** Seconds of sound that are made in one go. */
const PART = 60;
/** What `make` mixes between two times, stretch by stretch, brought to a loudness. Whoever gets a stretch may keep it. With `least`, silence at the end is left out, but not before that second. */
export async function* stretched(make: (from: number, to: number) => Promise<AudioBuffer>, { from, to, rate, lead: rings, loud = 0, least, off = () => false }: { from: number; to: number; rate: number; lead: () => number; loud?: number; least?: number; off?: () => boolean }): AsyncGenerator<AudioBuffer> {
  const total = Math.max(1, Math.ceil((to - from) * rate)), long = to - from > PART * 2, step = PART * rate, join = long ? Math.round(rate / 50) : 0, lead = long ? Math.max(2, rings()) : 0, span = (at: number) => (long && total - at > step * 1.5 ? step : total - at);
  // Every part starts a little early, so that echoes and compressors are where they would be, and fades over into the next.
  const part = async (at: number, n: number, now?: number) => { const x = from + at / rate, pre = Math.min(lead, x), mix = await make(x - pre, x + n / rate), even = long && now === undefined ? mix : await leveled(mix, loud, now), skip = Math.round(pre * rate); return Array.from({ length: 2 }, (_, c) => even.getChannelData(Math.min(c, even.numberOfChannels - 1)).subarray(skip, skip + n)); };
  let now: number | undefined; if (long && loud) { const m = meter(rate); for (let at = 0; at < total; at += span(at)) { if (off()) return; const [l, r] = await part(at, span(at)), b = new AudioBuffer({ length: l.length, numberOfChannels: 2, sampleRate: rate }); b.copyToChannel(l, 0); b.copyToChannel(r, 1); m.add(b); } now = m.value(); }
  let tail: Float32Array[] | undefined;
  for (let at = 0, n = 0; at < total; at += n) {
    if (off()) return; n = span(at); const last = at + n >= total, d = await part(at, n + (last ? 0 : join), now); let size = n;
    if (last && least !== undefined) while (size > 1 && at + size > least * rate && Math.abs(d[0][size - 1]) < 3e-5 && Math.abs(d[1][size - 1]) < 3e-5) size--;
    const out = new AudioBuffer({ length: size, numberOfChannels: 2, sampleRate: rate });
    d.forEach((x, c) => { const o = out.getChannelData(c); o.set(x.subarray(0, size)); if (tail) for (let i = 0; i < Math.min(join, size); i++) { const w = (i + 0.5) / join; o[i] = o[i] * w + tail[c][i] * (1 - w); } });
    tail = last ? undefined : d.map((x) => x.slice(n, n + join)); yield out;
  }
}

const names = new WeakMap<AudioBuffer, number>(); let nextName = 0;
const nameOf = (b: AudioBuffer) => { if (!names.has(b)) names.set(b, nextName++); return names.get(b)!; };
/** What has to be started again when it changes. Everything else is turned on the running sound. */
export const laid = (p: Project) => p.tracks.map((t) => `${t.id}:${t.clips.filter((c) => !c.notes).map((c) => [nameOf(c.buffer), c.off ? 1 : 0, c.start, c.from, c.to, c.fadeIn, c.fadeOut, ...c.fx.map((d) => d.id)].join()).join(';')}`).join('|');

export interface Loudness { m: number; s: number; i: number; top: number; l: number; r: number; alike: number }
/** Which instruments a track has. One that joins has to be told what is playing. */
const of1 = (t: Track) => t.inst?.map((d) => d.id).join() ?? '';
/** Whether a track holds recordings. */
export const recorded = (k: Track) => k.clips.some((c) => !c.notes) || Object.values(k.cells ?? {}).some((c) => c.buffer);
/** Only for the compiler: a check that fails says nothing about there being a track. */ interface Checked extends Track { readonly _: true }
/** Whether notes can go on a track: one that has some or an instrument, or one that is still empty. */
export const forNotes = (k?: Track): k is Checked => !!k && !k.bus && (!!k.inst || !recorded(k));
/** Whether a track is waiting for an instrument. Nobody gets one without asking for it. */
export const unplayed = (k?: Track): k is Checked => forNotes(k) && !k.inst?.length;
/** A pattern on a track: `until` is how far its notes are handed out. */
export interface Cue { scene: string | null; start: number; until: number }
export class Player {
  constructor() { this.mix.onMore = () => { if (!this.mixing && !this.late_ && this.mix.cost && this.light) { this.mix.halt(); } }; this.frost.all = this.slow; this.frost.where = () => ({ t: this.slow && (this.mixing || !this.playing) ? this.mix.front : this.clock.t, playing: this.playing && !this.mixing }); this.reel.onLoud = (n) => { n.port.onmessage = (e) => { if (this.mixing) this.loud = e.data as Loudness; }; }; }
  clock = new Clock(); playing = false; loop = false; range: { a: number; b: number } | null = null; rig?: Rig; loud?: Loudness;
  /** While recording, time runs on past the last clip. */
  open = false; /** What plays patterns: which one on each track, and since when. A track that is there without one keeps still. */ stage = new Map<string, Cue>(); /** Every start of a pattern, so that what was played can be laid on the timeline. */ log: { track: string; scene: string | null; at: number }[] = []; private hears = new Set<() => void>(); /** Ticks along with the beat. */ tick = false; /** A loop is about to start over. */ private turning = false; private ticked = 0;
  onState = () => undefined as void; /** Everything was silenced: whoever plays something past the song ends it too. */ onStill = () => undefined as void;
  private project = EMPTY; private frost = new Frost(); private mix = new Mix(this.frost); private reel = new Reel(this.mix); /** The finished song plays, and not the instruments themselves. */ private mixing = false; /** The next stretch is still being made. */ waits = false;
  /** A phone, or a computer that has run late once. It plays a big song from a mix that is made ahead. */ slow = matchMedia('(pointer: coarse)').matches; /** This song was too much for it. */ private late_ = false; private pulse = { at: 0, c: 0, lost: 0 }; private touched = 0; private weighed = 0; private resting = 0;
 private raf = 0; private beat = 0; private zero = 0; /** When moving knobs were last turned. */ private seen = 0; private asked = 0; private sig = '';

  async boot() { const ctx = getAudioContext(); await ready(ctx); tempo.set(ctx, bpmOf(this.project)); if (!this.rig) { this.rig = new Rig(ctx, true); this.rig.frost = this.frost; this.frost.open();  this.frost.onReady = (k, c) => { if (this.playing && !this.turning && !this.loop) this.rig?.freeze(this.project, k, c); }; this.rig.loud!.port.onmessage = (e) => { if (!this.mixing) this.loud = e.data as Loudness; }; this.rig.sync(allAt(this.project, this.clock.t)); } return this.rig; }
  load(p: Project) {
    const was = this.project, sig = `${laid(p)}@${bpmOf(p)}`, same = sig === this.sig; this.project = p; this.sig = sig; this.frost.open(); this.frost.load(p); if (this.rig) tempo.set(getAudioContext(), bpmOf(p)); this.rig?.sync(allAt(p, this.clock.t)); if (!same && bpmOf(was) !== bpmOf(p) && was.tracks.length) this.clock.set((this.clock.t * bpmOf(was)) / bpmOf(p));
    const from = this.slow ? this.mix.load(p, this.mixing && this.playing ? this.reel.slabs : undefined) : Infinity; if (from !== Infinity) { if (this.mixing && this.playing) { this.mix.at = this.clock.t; this.mix.need(this.soon(), 120, 1); } else { const a = this.weight, n = a.tracks * 100 + a.devices; if (n !== this.weighed) { this.weighed = n; this.mix.peak = 0; this.mix.whole = false; } if (this.late_ || !this.light) { this.mix.need(this.clock.t, 250); if (this.heavy && !this.playing) { this.reel.warm(); this.reel.sleep(); } } } }
    if (this.mixing && this.playing) { if (bpmOf(was) !== bpmOf(p) || !this.heavy) void this.play(); return; }
    if (this.playing && same && this.rig) { const warm = this.rig.thaw(p), other = (k: Track) => { if (warm.has(k.id)) return true; const o = was.tracks.find((x) => x.id === k.id); return !!k.inst && (!o || heard(o, was.tracks) !== heard(k, p.tracks) || !sameNotes(was, p, o, k)); }; if (p.tracks.some(other)) { if (this.turning) void this.play(); else this.rig.renote(p, this.clock.t, other); } }
    if (this.playing && same) this.stage.forEach((c, id) => { const of = (l: Track[]) => l.find((x) => x.id === id), a = of(was.tracks), b = of(p.tracks); if (a?.cells?.[c.scene ?? ''] !== b?.cells?.[c.scene ?? ''] || (a && b && (heard(a, was.tracks) !== heard(b, p.tracks) || of1(a) !== of1(b)))) this.refeed(id); });
    if (this.playing && !same) void this.play(); else if (!same && !totalOf(p.tracks)) this.clock.set(0);
  }
  /** The track that is picked is always played by its instrument, so that every knob is heard at once. */
  set hot(id: string) { if (this.frost.hot !== id) { this.frost.hot = id; this.frost.wake(); } }
  get ahead() { return this.frost.state; }
  resetLoud() { this.loud = undefined; this.reel.loud?.port.postMessage('reset'); this.rig?.loud?.port.postMessage('reset'); }
  /** Whether this song is played from the mix made ahead. A few tracks are no trouble for a phone, and then every knob is heard at once. How much a song takes is known once it was made: a small one after a moment, a big one after all of it. */
  private get heavy() { if (!this.slow || this.stage.size || this.mix.broken) return false; if (this.open && this.mix.covered(this.clock.t) !== Infinity) return false; if (this.late_) return true; const { devices, tracks } = this.weight; return tracks > 0 && (devices > 3 || tracks > 2) && !(this.light && this.bare < 0.3); }
  /** What the instruments take that are not worked out yet, as a share of what the sound has time for. */
  private get bare() { const t = this.clock.t; return this.project.tracks.reduce((n, k) => { if (!k.inst?.length || !heard(k, this.project.tracks) || !k.clips.some((c) => c.notes && !c.off && c.start < t + 6 && endOf(c) > t && !this.frost.of(k, c))) return n; return n + (this.frost.cost(k.id) || (k.id === this.frost.hot ? 0.05 : 1)); }, 0); }
  private get tiny() { const { devices, tracks } = this.weight; return devices <= 9 && tracks <= 5; }
  private get light() { const m = this.mix; if (this.tiny ? !m.cost : !m.whole) return false; return Math.max(m.peak, m.whole ? 0 : m.cost) * 3.2 + this.frost.cost(this.frost.hot) * 1.4 + 0.1 < 0.42; }
  private get weight() { const l = this.project.tracks.filter((k) => k.bus || k.inst?.length || k.clips.length); return { tracks: l.length, devices: this.project.master.fx.length + l.reduce((n, k) => n + k.fx.length + (k.inst?.length ?? 0), 0) }; }
  /** Where a change can take over: far enough ahead to be made in time. */
  private soon() { const p = this.mix.pace; return this.clock.t + (this.waits ? 0 : p > 6 ? 0.35 : p > 2 ? 0.7 : 1.2); }
  /** Plays the finished sound. What is missing is waited for, as a gap is better than noise. */
  private roll(from: number) {
    const ask = ++this.asked, total = totalOf(this.project.tracks), ctx = this.reel.open(); if (!total && !this.open) { this.stop(); return; } if (!this.open && from >= total - 0.01) from = 0;
    cancelAnimationFrame(this.raf); clearInterval(this.beat); if (!this.mixing) { this.rig?.silence(); this.mixing = true; } this.quiet(); this.turning = false; let pos = from, said = 0, seen = -1, since = performance.now(); this.mix.playing = true; this.waits = !this.mix.enough(from); if (this.waits) this.reel.hush(); this.mix.need(from); this.clock.set(from); this.playing = true; this.onState();
    const loop = () => { const end = totalOf(this.project.tracks), a = this.range?.a ?? 0, b = Math.min(this.range?.b ?? end, end); return this.loop && !this.open && pos < b && b - a > 0.05 ? { a, b } : null; }; let round = loop(); this.ticked = Math.ceil(from / this.unit() - 1e-3); if (!this.waits) this.reel.play(from, ctx.currentTime + 0.03, round);
    const step = () => {
      if (ask !== this.asked) return; const end = totalOf(this.project.tracks), now = ctx.currentTime;
      if (this.waits) { this.mix.at = pos; if (!this.mix.enough(pos)) { /* Should nothing come of it, the instruments play after all. */ const c = this.mix.covered(pos) + this.mix.cost; if (c !== seen) { seen = c; since = performance.now(); } else if (this.mix.broken || performance.now() - since > 15000) { this.mix.broken = true; void this.play(pos); return; } if (performance.now() - said > 200) { said = performance.now(); this.mix.need(pos); this.onState(); } return; } this.waits = false; round = loop(); this.reel.play(pos, now + 0.03, round); this.ticked = Math.ceil(pos / this.unit() - 1e-3); this.onState(); return; }
      const t = this.reel.where(); if (t < pos - 0.05) this.ticked = Math.ceil(t / this.unit() - 1e-3); pos = t; this.zero = now - t; this.mix.at = t; if (performance.now() - said > 500) { said = performance.now(); if (!this.reel.stale) this.mix.need(t); }
      const want = loop(); if (want?.a !== round?.a || want?.b !== round?.b) { round = want; if (!this.reel.stale || this.mix.enough(t + 0.05)) this.reel.play(t + 0.04, now + 0.04, round); }
      // A change was made: the new sound takes over where enough of it is there.
      if (this.reel.stale && this.mix.enough(t + 0.08)) { this.reel.play(t + 0.08, now + 0.08, round); } else if (this.reel.stale && this.mix.front < t && !this.mix.covered(t + 0.1)) this.mix.need(this.soon(), 0, 0.5);
      const left = this.reel.pump(); if (left < 0.12 && t < end - 0.05 && (!round || t < round.b - 0.05)) { this.reel.hush(0, 0.05); this.waits = true; this.mix.need(t); this.onState(); return; }
      if (this.tick) this.beats(t, round ? round.b : Infinity); else this.ticked = Math.ceil(t / this.unit()); if (t >= end && !this.open && !round) { this.stop(true); this.clock.set(0); return; } this.clock.set(t);
    };
    const tick = () => { step(); if (ask === this.asked) this.raf = requestAnimationFrame(tick); }; this.beat = window.setInterval(step, 100); this.raf = requestAnimationFrame(tick);
  }
  /** Rests the live instruments when nobody has touched them for a while, as even a silent studio takes work. */
  private quiet(ms = 1000) { clearTimeout(this.resting); this.resting = window.setTimeout(() => { if (!this.mixing || !this.rig) return; const c = getAudioContext(); if (performance.now() - Math.max(this.touched, this.rig.touched) < 20000) { this.quiet(5000); return; } if (c.state === 'running') void c.suspend(); this.quiet(5000); }, ms); }
  /** The song plays without the instruments, so they are only woken when one is touched. */
  get apart() { return this.mixing && this.playing; }
  /** Notices when the sound falls behind the clock on the wall, which is what a crackle is, and changes over to the mix made ahead. */
  private listen(ctx: AudioContext, t: number) {
    const now = performance.now() / 1000, c = ctx.currentTime, p = this.pulse; if (!p.at || now - p.at > 4 || c < p.c) { this.pulse = { at: now, c, lost: 0 }; return; } if (now - p.at < 1) return; const lost = now - p.at - (c - p.c); this.pulse = { at: now, c, lost: lost > 0.04 ? p.lost + lost : p.lost * 0.7 }; if (this.pulse.lost < 0.12 || this.stage.size || this.open || this.late_) return;
    this.late_ = true; if (!this.slow) { this.slow = true; this.frost.all = true; this.mix.load(this.project); } this.mix.need(t);
  }
  /** What a track, or everything, sounds like right now, for meters and pictures. */
  ear(id?: string): Ear | undefined { if (this.mixing && (this.playing || this.reel.on)) { if (!id) return this.reel.tap; let l = this.levels.get(id); if (!l) this.levels.set(id, (l = { peaks: () => this.reel.level(id) })); return l; } return id ? this.rig?.strips.get(id)?.tap : this.rig?.tap; }
  private levels = new Map<string, Ear>();
  /** How much of what a song needs to begin is there, while it waits. */
  get share() { return this.waits ? this.mix.part(this.clock.t) : 1; }
  /** The song as an export has it, for tests. */ mixdown(from: number, to: number) { return mixdown(this.project, from, to, this.mix.rate); }
  /** What plays the song now, for tests. */
  get how() { return { mixing: this.mixing, waits: this.waits, slow: this.slow, late: this.late_, cost: this.mix.cost, pace: this.mix.pace, slabs: this.mix.slabs.size, ctx: this.mixing ? this.reel.ctx : getAudioContext() }; }
  async play(from = this.clock.t) {
    if (this.heavy) { this.roll(from); return; } if (this.mixing) { this.reel.hush(); this.mixing = this.waits = this.mix.playing = false; clearTimeout(this.resting); }
    const ask = ++this.asked, ctx = getAudioContext(), rig = await this.boot(); if (ctx.state === 'suspended') await ctx.resume(); if (ask !== this.asked) return;
    const total = totalOf(this.project.tracks), staged = this.stage.size > 0; if (!total && !this.open && !staged) { this.stop(); return; }
    cancelAnimationFrame(this.raf); rig.settle(); rig.hush(); if (!this.open && !staged && from >= total - 0.01) from = 0; rig.staged = new Set(this.stage.keys()); rig.sync(allAt(this.project, from)); const at = ctx.currentTime + 0.04, late = rig.late / ctx.sampleRate; this.zero = at - from + late; rig.start(allAt(this.project, from), from, at); this.stage.forEach((c) => { const bar = this.bar(); c.start = Math.floor(from / bar + 1e-6) * bar; c.until = c.start; }); this.pump(from, true); this.seen = 0; this.pulse = { at: 0, c: 0, lost: 0 }; this.clock.set(from);
    if (!this.playing) { this.playing = true; this.onState(); }
    // Screen frames pause in a hidden tab, so a timer keeps time as well.
    let next: { a: number; b: number } | null = null; this.turning = false; this.ticked = Math.ceil(from / this.unit() - 1e-3);
    const step = () => {
      if (ask !== this.asked) return; if (ctx.currentTime - this.seen > 0.012 && anyMoving(this.project)) { setEase(this.seen ? Math.min(0.08, (ctx.currentTime - this.seen) * 0.6) : 0); rig.move(this.project, Math.max(from, ctx.currentTime + 0.012 - this.zero + late), next); setEase(0); this.seen = ctx.currentTime; }
      const t = Math.max(from, ctx.currentTime - this.zero), end = totalOf(this.project.tracks), a = this.range?.a ?? 0, b = Math.min(this.range?.b ?? end, end), round = this.loop && !this.open && !this.stage.size && from < b && b - a > 0.02;
      if (next && (!round || next.a !== a || next.b !== b)) { void this.play(Math.min(t, end)); return; }
      if (round) {
        if (!next && t < b && t > b - 0.3) { next = { a, b }; this.turning = true; rig.again(allAt(this.project, a), a, Math.max(ctx.currentTime + 0.005, this.zero - late + b)); }
        if (t >= b) { if (!next) { void this.play(a); return; } this.zero += b - a; from = a; next = null; this.turning = false; this.ticked = Math.ceil(a / this.unit() - 1e-3); this.clock.set(Math.max(a, ctx.currentTime - this.zero)); return; }
      }
      if (this.stage.size) this.pump(t); if (!document.hidden) this.listen(ctx, t); if (this.late_ && !this.stage.size && !this.open && this.mix.enough(t + 0.2)) { void this.play(t); return; }
      if (this.tick) this.beats(t, next ? next.b : Infinity); else this.ticked = Math.ceil(t / this.unit());
      if (t >= end && !this.open && !this.stage.size) { this.stop(true); this.clock.set(0); return; }
      this.clock.set(t);
    };
    const tick = () => { step(); if (ask === this.asked) this.raf = requestAnimationFrame(tick); };
    clearInterval(this.beat); this.beat = window.setInterval(step, 100); this.raf = requestAnimationFrame(tick);
  }
  private bar() { return barOf(this.project) * beatOf(this.project); }
  hearStage = (f: () => void) => { this.hears.add(f); return () => { this.hears.delete(f); }; };
  private told() { this.hears.forEach((f) => f()); }
  /** Hands out the notes of patterns a little ahead of time, round after round. */
  private pump(t: number, first = false) {
    const rig = this.rig; if (!rig) return; const beat = beatOf(this.project), late = rig.late / getAudioContext().sampleRate, to = (s: number) => this.zero - late + s;
    this.stage.forEach((c, id) => {
      const k = this.project.tracks.find((x) => x.id === id), cell = c.scene ? k?.cells?.[c.scene] : undefined; if (!k || !cell) return; const long = cell.span * beat;
      if (cell.buffer) { if (c.until === c.start) { rig.round(id, cell, long, Math.max(getAudioContext().currentTime, to(Math.max(c.start, t))), Math.max(0, t - c.start)); c.until = Infinity; } return; }
      for (let n = 0; c.until < t + 0.35 && n < 64; n++) { const a = c.until; if (a + long > t) { const list = this.cellNotes(k, cell, a, a + long, first ? t : a - 1); for (let i = 0; i < list.length; i += 5) list[i] = to(list[i]); rig.feed(id, list, to(a), a === c.start && !first); } c.until = a + long; }
    });
  }
  private cellNotes(k: Track, cell: Cell, a: number, b: number, from: number) { return heard(k, this.project.tracks) ? notesOf(this.project, { ...k, clips: [{ ...pieceOf(cell.name, silent(), a), to: b - a, notes: cell.notes ?? [], span: cell.span }] }, Math.max(from, a - 1)) : []; }
  /** The notes of a pattern were changed while it plays. */
  private refeed(id: string) {
    const c = this.stage.get(id), k = this.project.tracks.find((x) => x.id === id), cell = c?.scene ? k?.cells?.[c.scene] : undefined; if (!c || !k || !this.rig || cell?.buffer) return;
    const now = getAudioContext().currentTime + 0.02, late = this.rig.late / getAudioContext().sampleRate, t = now - this.zero + late; if (!cell) { this.rig.feed(id, [], now, true); return; }
    const long = cell.span * beatOf(this.project), list: number[] = [], from = c.start + Math.max(0, Math.floor((t - c.start) / long)) * long; let a = from; for (let n = 0; a < Math.max(t + 0.35, from + long) && n < 64; n++, a += long) list.push(...this.cellNotes(k, cell, a, a + long, t)); for (let i = 0; i < list.length; i += 5) list[i] += this.zero - late; this.rig.feed(id, list, now, false); c.until = a;
  }
  /** Starts a pattern on some tracks on the next bar, or at once while nothing plays. Null brings a track to rest. */
  launch(list: { track: string; scene: string | null }[], only = false) {
    const live = this.playing && !!this.rig && !this.mixing, on = this.playing, bar = this.bar(), t = this.clock.t, at = on ? Math.ceil((t + 0.08) / bar) * bar : 0; if (only) for (const id of this.stage.keys()) if (!list.some((x) => x.track === id)) list = [...list, { track: id, scene: null }]; if (!live) this.log = [];
    for (const { track, scene } of list) { this.stage.set(track, { scene, start: at, until: at }); this.log.push({ track, scene, at }); if (live) { this.rig!.staged.add(track); this.rig!.feed(track, [], this.zero - this.rig!.late / getAudioContext().sampleRate + at, true); } }
    this.told(); if (live) this.pump(t); else void this.play(on ? t : 0);
  }
  /** Back to what lies on the timeline. */
  song() { if (!this.stage.size) return; this.stage.clear(); if (this.rig) this.rig.staged = new Set(); this.told(); if (this.playing) void this.play(); }
  private unit() { return beatOf(this.project) * (4 / (this.project.set?.unit ?? 4)); }
  /** Short clicks a little ahead of time, a higher one on every first beat. */
  private beats(t: number, end: number) {
    const ctx = this.mixing ? this.reel.open() : getAudioContext(), unit = this.unit(), bar = Math.round((barOf(this.project) * beatOf(this.project)) / unit); if (this.ticked * unit < t - 0.2) this.ticked = Math.ceil(t / unit);
    for (; this.ticked * unit < Math.min(t + 0.25, end - 1e-3); this.ticked++) this.click(Math.max(ctx.currentTime, this.zero + this.ticked * unit), this.ticked % bar === 0, ctx);
  }
  /** One bar of clicks before something begins. */
  async count() { const ctx = getAudioContext(), ask = ++this.asked; if (ctx.state === 'suspended') await ctx.resume(); const unit = this.unit(), n = Math.round(this.bar() / unit), t = ctx.currentTime + 0.05; for (let i = 0; i < n; i++) this.click(t + i * unit, !i); await new Promise((r) => setTimeout(r, (n * unit + 0.01) * 1000)); return ask === this.asked; }
  private clicks?: GainNode;
  private click(at: number, first: boolean, ctx = getAudioContext()) { if (this.clicks && this.clicks.context !== ctx) { this.clicks.disconnect(); this.clicks = undefined; } const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = first ? 1580 : 1050; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.32, at + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05); if (!this.clicks) { this.clicks = ctx.createGain(); this.clicks.connect(ctx.destination); } o.connect(g).connect(this.clicks); o.start(at); o.stop(at + 0.06); }
  /** Ends all sound at once. A song that came to its end by itself may ring out. */
  stop(rings = false) { this.asked++; cancelAnimationFrame(this.raf); clearInterval(this.beat); const c = this.clicks; if (c) { this.clicks = undefined; c.gain.setTargetAtTime(0, c.context.currentTime, 0.003); setTimeout(() => c.disconnect(), 60); } if (this.mixing) { if (!rings) this.reel.hush(); this.waits = this.mix.playing = false; this.reel.sleep(rings ? 15000 : 3000); this.mix.need(this.clock.t, 600); } if (rings) { if (!this.mixing) this.rig?.hush(); } else { this.rig?.silence(); this.onStill(); } if (this.playing) { this.playing = false; this.onState(); } }
  toggle() { if (this.playing) this.stop(); else void this.play(); }
  seek(t: number) { this.clock.set(Math.max(0, t)); if (this.playing) void this.play(); else if (this.slow) { this.reel.hush(); if (this.late_ || !this.light) this.mix.need(this.clock.t, 200); } }
  /** Leaving the studio. */
  close() { this.stop(); clearTimeout(this.resting); if (this.mixing && getAudioContext().state === 'suspended') void getAudioContext().resume(); this.mix.quit(); this.reel.quit(); this.mixing = false; this.frost.close(); this.rig?.quit(); this.rig = undefined; }
}
