import { getAudioContext } from '../../utils/audioCore';
import { allAt } from './auto';
import { listening, origin, ready, tempo, type Device, type Pen } from './devices';
import type { Frost } from './frost';
import { Rig, Tap, endOf, heard, ring, totalOf, type Bit, type Piece, type Project, type Track } from './mixer';
import reelUrl from './reel.worklet.js?url&no-inline';
import { partOf, type Stem } from './synth/stem';
import { bpmOf } from './time';

/* For devices that cannot work a whole song out while it plays: the finished sound is made ahead of the playhead, effects and all, and playing only has to play it. A change is made from the playhead on, and takes over as soon as enough of it is there. */

const CELLS = 16;
/** About half a second of the finished song, as whole numbers to save room. */
interface Slab { pcm: Int16Array; top: number; /** The loudest moments of each track. */ lv: Float32Array; ids: string[]; /** Made right after a jump, so what rang on from before is missing. */ cold: boolean }
export type Slabs = Map<number, Slab>;
interface Run { dead: boolean; /** What it fills. */ slabs: Slabs; /** A newer one is on its way, and this one only keeps the song going until then. */ old?: boolean; /** Which stretch comes next. */ next: number; /** Where it stops, and whether what it makes has to be made anew one day. */ until: number; cold?: boolean; kill: () => void }

const fixed = (list: Device[]) => list.every((d) => !d.fns);
/** From when on a change can be heard. Everything before stays as it is. */
export function changedFrom(a: Project, b: Project): number {
  if (a === b) return Infinity; if (a.master !== b.master && (a.master.gain !== b.master.gain || a.master.fx !== b.master.fx || a.master.keys !== b.master.keys || a.master.fns !== b.master.fns)) return 0; if (bpmOf(a) !== bpmOf(b) || (a.set?.swing ?? 0) !== (b.set?.swing ?? 0)) return 0;
  let from = Infinity; const first = (k: Track) => (k.bus ? 0 : Math.min(...k.clips.filter((c) => !c.off).map((c) => c.start))), old = new Map(a.tracks.map((k) => [k.id, k])), all = new Set(b.tracks.map((k) => k.id));
  for (const k of a.tracks) if (!all.has(k.id)) from = Math.min(from, first(k));
  for (const k of b.tracks) {
    const o = old.get(k.id); if (!o) { from = Math.min(from, first(k)); continue; } const on = heard(k, b.tracks), was = heard(o, a.tracks); if (!on && !was) continue; if (o === k && on === was) continue;
    // A knob that follows another one can reach anywhere.
    if (o !== k && (k.fns || o.fns || !fixed(k.fx) || !fixed(k.inst ?? []))) return 0;
    if (on !== was || o.gain !== k.gain || o.pan !== k.pan || o.fx !== k.fx || o.keys !== k.keys || o.inst !== k.inst || JSON.stringify(o.sends) !== JSON.stringify(k.sends)) from = Math.min(from, first(k), first(o));
    else if (o.clips !== k.clips) { const l = new Set(o.clips), m = new Set(k.clips); for (const c of [...o.clips, ...k.clips]) if (!l.has(c) || !m.has(c)) from = Math.min(from, c.start); }
  }
  return from;
}
/** Sounds that join a song after it was opened. Nobody waits for them, so what is made already is still played, and made anew later. */
export const joining = new WeakSet<Track>();
/** Joins two takes of the same moment without a step. */
function blend(old: Slab, fresh: Slab) { const n = Math.min(1536, old.pcm.length / 2), top = Math.max(old.top, fresh.top), a = old.top / top, b = fresh.top / top, p = old.pcm; if (a !== 1) for (let i = 0; i < p.length; i++) p[i] = Math.round(p[i]! * a); for (let i = 0; i < n; i++) { const w = (i + 0.5) / n; for (const k of [i * 2, i * 2 + 1]) p[k] = Math.round(p[k]! * w + fresh.pcm[k]! * b * (1 - w)); } old.top = top; }

/** Lets one take end in another that has been going for a while. */
function follow(old: Slab, fresh: Slab) { const len = old.pcm.length / 2, n = Math.min(1536, len), b = fresh.top / old.top; for (let i = 0; i < n; i++) { const w = (i + 0.5) / n, at = (len - n + i) * 2; for (const k of [at, at + 1]) old.pcm[k] = Math.max(-32767, Math.min(32767, Math.round(old.pcm[k]! * (1 - w) + fresh.pcm[k]! * b * w))); } }
/** The most that is made in one go, in seconds, as a browser sets the room for it aside at once. */
const GO = 150;

/** The finished sound of a project, as far as it is made. */
export class Mix {
  slabs: Slabs = new Map(); readonly rate: number; readonly size: number; /** How long one stretch is, in seconds. */ readonly step: number; private frost: Frost; private p?: Project; private runs = new Set<Run>(); private run?: Run; private timer = 0; private room: number;
  /** Working time for a second of sound, once the clips are there: lately, and where it was most. */ cost = 0; peak = 0; /** All of the song has been made once. */ whole = false; /** It cannot be made here. */ broken = false; /** Seconds of sound made in a second, waiting for clips included. */ pace = 0; /** From where the song is needed. */ at = 0; /** While it plays, what is there stays as it is. */ playing = false; /** Somebody waits for more. */ onMore: () => void = () => undefined; private long = 0; private song = 0;
  constructor(frost: Frost) { this.frost = frost; this.rate = getAudioContext().sampleRate; this.size = partOf(this.rate); this.step = this.size / this.rate; const m = (navigator as { deviceMemory?: number }).deviceMemory ?? 4; this.room = Math.floor((m >= 6 ? 600 : m >= 4 ? 420 : 240) / this.step); }
  /** Where the sound is being made now. */
  get front() { return this.run && !this.run.dead ? this.run.next * this.step : this.at; }
  /** A new state of the project. Says from when on it sounds different. */
  load(p: Project, playing?: Slabs): number {
    const was = this.p, from = was ? changedFrom(was, p) : 0; this.p = p; if (from !== Infinity) this.broken = false; this.song = totalOf(p.tracks); this.long = this.song ? this.song + ring(p) : 0; if (from === Infinity) return from;
    if (was && (!playing || playing === this.slabs)) {
      const had = new Set(was.tracks.map((k) => k.id)), next = Math.floor(this.at / this.step);
      if (changedFrom(was, { ...p, tracks: p.tracks.filter((k) => had.has(k.id) || !joining.has(k)) }) === Infinity) { const r = this.run?.dead ? undefined : this.run, far = Math.max(next, Math.min(r?.next ?? next, next + 16)) + Math.ceil(8 / this.step); for (const [i, s] of this.slabs) if (i >= from / this.step - 1) { if (i > far) this.slabs.delete(i); else s.cold = true; } if (r) { r.cold = true; r.until = Math.min(r.until, far); } else this.need(this.at); return Infinity; }
    }
    // What plays now keeps its own list until the new one takes over.
    const keep = new Map<number, Slab>(), first = Math.floor(from / this.step); for (const [i, s] of this.slabs) if (i < first) keep.set(i, s); this.slabs = keep; this.runs.forEach((r) => { if (playing && r.slabs === playing) r.old = true; else r.kill(); }); this.run = undefined; return from;
  }
  /** The newest sound has taken over. */
  took() { this.runs.forEach((r) => { if (r.old) r.kill(); }); }
  /** Seconds that are there without a gap from a moment on. */
  covered(t: number) { let i = Math.floor(t / this.step + 1e-6); const a = i, end = Math.ceil(this.long / this.step - 1e-6); while (this.slabs.has(i)) i++; if (i >= end) return Infinity; return i === a ? 0 : i * this.step - t; }
  /** Whether a song that begins here will not run dry. */
  enough(t: number) { const c = this.covered(t); if (c === Infinity || t >= this.long) return true; const rest = this.long - t, slow = this.pace ? Math.max(0, 1 - this.pace * 0.85) : 0.1; return c >= Math.min(rest, Math.max(this.pace > 2.5 ? this.step * 0.9 : 1.4, Math.min(14, rest * slow))); }
  /** How much of what has to be there before it begins is there, from 0 to 1. */
  part(t: number) { const rest = this.long - t, slow = this.pace ? Math.max(0, 1 - this.pace * 0.85) : 0.1, need = Math.min(rest, Math.max(this.pace > 2.5 ? this.step * 0.9 : 1.4, Math.min(14, rest * slow))); return Math.min(1, this.covered(t) / Math.max(0.1, need)); }
  /** Makes sure that the song is being made from here on. With `ahead` a change may take a moment longer, so that echoes are there when it takes over. */
  need(t: number, wait = 0, ahead = 0) {
    this.at = t; clearTimeout(this.timer); const go = () => {
      if (!this.p || !this.song) return; const end = Math.ceil(this.long / this.step - 1e-6), a = Math.max(0, Math.floor(t / this.step + 1e-6)); let i = a; while (this.slabs.has(i)) i++;
      // Once all from here on is there, gaps before it are filled, so that jumping back finds something.
      let pre = ahead, fill = false; if (i >= end) { i = 0; while (i < end && this.slabs.has(i) && (this.playing || !this.slabs.get(i)!.cold)) i++; if (i >= end || this.slabs.size >= this.room * 0.8) return; pre = i > 0 ? 4 : 0; fill = true; } else if (i > a) pre = Math.min(4, (i - a) * this.step * 0.5);
      if (this.run && !this.run.dead && this.run.next <= i && i - this.run.next <= 2) return; this.run?.kill(); this.run = this.make(this.p, i, Math.min(i, Math.round(pre / this.step)), fill); this.frost.wake(0);
    }; if (wait) this.timer = window.setTimeout(go, wait); else go();
  }
  private make(p: Project, first: number, pre: number, fill: boolean): Run {
    const run: Run = { dead: false, slabs: this.slabs, next: first, until: Infinity, kill: () => { run.dead = true; } }; this.runs.add(run); void this.go(p, first - pre, first, run, fill).catch((e) => { if (!run.dead) { console.warn('The song could not be worked out ahead', e); this.broken = true; } }).finally(() => { this.runs.delete(run); if (this.run === run) { this.run = undefined; if (!run.dead && run.next > first) this.need(this.at); } }); return run;
  }
  private async go(p: Project, zero: number, first: number, run: Run, fill: boolean) {
    const { rate, size, step } = this, from = zero * step, final = Math.ceil(this.long / step - 1e-6), end = Math.min(final, zero + Math.ceil(GO / step)), tracks = p.tracks.filter((k) => heard(k, p.tracks)), ids = tracks.map((k) => k.id);
    // How late the plugins let the sound out is only known once they are there, so there is room for a second of it.
    const ctx = new OfflineAudioContext(1, (end - zero) * size + rate, rate); await Promise.all([ready(ctx), ctx.audioWorklet.addModule(reelUrl)]); if (run.dead) return; origin.set(ctx, -from); tempo.set(ctx, bpmOf(p));
    const inlet = ctx.createGain(); inlet.channelCount = 2; inlet.channelCountMode = 'explicit'; const rig = new Rig(ctx, false, inlet); rig.sync(allAt(p, from)); const reel = new AudioWorkletNode(ctx, 'jx-reel', { numberOfInputs: ids.length + 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { size, skip: rig.late, ears: ids.length } }); inlet.connect(reel, 0, 0); ids.forEach((id, i) => rig.strips.get(id)!.pan.connect(reel, 0, i + 1)); reel.connect(ctx.destination);
    let caught = 0, met = false, cold0 = zero > 0 && !fill ? zero + Math.ceil(4 / step) : 0; const seen = new Set<() => void>(), over = () => { rig.over(); reel.port.onmessage = null; inlet.disconnect(); reel.disconnect(); rig.strips.forEach((s) => { s.gain.disconnect(); s.pan.disconnect(); s.clips.disconnect(); }); seen.forEach((f) => f()); notes.forEach((x) => { if (x.own && x.s && !x.s.done) this.frost.drop(x.s); }); };
    reel.port.onmessage = ({ data }: MessageEvent<{ i: number; l: Float32Array; r: Float32Array; lv: Float32Array }>) => {
      caught++; seen.forEach((f) => f()); const i = zero + data.i; if (run.dead || met || i < first - 1 || i >= end) return; const { l, r } = data; let top = 1; for (let k = 0; k < l.length; k++) { const a = Math.abs(l[k]!), b = Math.abs(r[k]!); if (a > top) top = a; if (b > top) top = b; }
      const pcm = new Int16Array(l.length * 2), q = 32767 / top; for (let k = 0; k < l.length; k++) { pcm[k * 2] = Math.round(l[k]! * q); pcm[k * 2 + 1] = Math.round(r[k]! * q); } const s: Slab = { pcm, top, lv: data.lv, ids, cold: i < cold0 || !!run.cold }, old = run.slabs.get(i); if (i < first) { if (old) follow(old, s); return; }
      if (old && (!old.cold || s.cold || this.playing)) { blend(old, s); met = true; run.kill(); if (!run.old) this.need(this.at, 20); return; } run.slabs.set(i, s); run.next = i + 1; if (run.old) return; if (i === final - 1) this.whole = true; this.trim(); if (i >= run.until) { run.kill(); this.need(this.at); } this.onMore();
    };
    // Clips are put in shortly before they are due, and by then their sound has to be there.
    const late = rig.late / rate, notes: { k: Track; c: Piece; s?: Stem; i: number; from: number; /** It was begun in the middle. */ own?: boolean }[] = [], sounds: { k: Track; c: Piece }[] = [], bits: { b: Bit; end: number }[] = []; for (const k of tracks) for (const c of k.clips) if (!c.off && c.start < end * step && (endOf(c) > from || (!!c.notes && endOf(c) + 8 > from && this.frost.has(c, from - c.start)))) { if (c.notes) notes.push({ k, c, i: Math.max(0, Math.floor((from - c.start) / step)), from: Math.round((c.start - from) * rate) / rate, ...(!fill && this.middle(k, c, from)) }); else sounds.push({ k, c }); }
    for (const x of notes) if (x.own) cold0 = Math.max(cold0, Math.ceil(endOf(x.c) / step));
    const last: Pen['last'] = new Map(), serve = async (t: number, long: number) => {
      const until = t + long; for (let i = sounds.length; i--; ) { const x = sounds[i]!; if (x.c.start - from < until) { sounds.splice(i, 1); const b = rig.lay(x.k, x.c, from, 0); if (b) bits.push({ b, end: endOf(x.c) - from + 1 }); } }
      for (let q = notes.length; q--; ) {
        const x = notes[q]!; if (x.from >= until) continue; x.s ??= this.frost.want(x.k, x.c); if (!x.s) { notes.splice(q, 1); continue; } await x.s.until(until - x.from); if (run.dead) return;
        // A worker gave up, or the page may not have any. Then the clip is made here, from its start.
        if (x.s.bad) { if (x.own) { x.own = false; x.i = Math.max(0, Math.floor((from - x.c.start) / step)); x.from = Math.round((x.c.start - from) * rate) / rate; } await new Promise((r) => setTimeout(r)); x.s = this.frost.want(x.k, x.c); if (!x.s) { notes.splice(q, 1); continue; } await x.s.until(until - x.from); if (run.dead) return; }
        for (; x.i * step + x.from < until && x.i < x.s.parts.length; x.i++) { const [l, r] = x.s.parts[x.i]!; if (!l.length) continue; const at = x.from + x.i * step, b = new AudioBuffer({ length: l.length, numberOfChannels: r ? 2 : 1, sampleRate: rate }); b.copyToChannel(l as Float32Array<ArrayBuffer>, 0); if (r) b.copyToChannel(r as Float32Array<ArrayBuffer>, 1); const bit = rig.lay(x.k, { id: x.c.id, name: '', buffer: b, start: at, from: 0, to: b.duration, fadeIn: 0, fadeOut: 0, gain: 0, fx: [] }, 0, 0); if (bit) bits.push({ b: bit, end: at + b.duration + 1 }); }
        if (x.s.done && x.i >= x.s.parts.length) notes.splice(q, 1);
      }
      await rig.planned(p, from, t, until, last); const gone = bits.filter((x) => x.end < t); if (gone.length) { rig.lose(gone.map((x) => x.b)); gone.forEach((x) => bits.splice(bits.indexOf(x), 1)); }
    };
    // Some room before the next stop, as knobs glide and clips begin a little early.
    const spill = 0.25, stops = 'suspend' in ctx, all = (end - zero) * step + 1; let woke = performance.now(), turned = woke;
    if (!stops) { await serve(0, all); if (run.dead) { over(); return; } await (ctx as OfflineAudioContext).startRendering(); over(); return; }
    await serve(0, step + spill + late); if (run.dead) { over(); return; } turned = performance.now();
    const stop = (n: number) => { if (n * size >= ctx.length - 256) return; void ctx.suspend((n * size) / rate).then(async () => {
      const at = performance.now(), busy = (at - woke) / 1000 / step; if (!run.old) this.cost = this.cost ? this.cost * 0.8 + busy * 0.2 : busy; if (n > 12) this.peak = Math.max(this.peak, this.cost); try { if (!run.dead) await serve(n * step, step + spill + late); } catch (e) { console.warn('The song could not be worked out ahead', e); run.kill(); }
      // Stretches come over as messages. Too many of them on the way would fill the memory of a small phone.
      while (!run.dead && n - caught > 6) await new Promise<void>((ok) => { const f = () => { seen.delete(f); ok(); }; seen.add(f); });
      const pace = step / Math.max(0.001, (performance.now() - turned) / 1000); this.pace = this.pace ? this.pace * 0.85 + pace * 0.15 : pace; while (!run.dead && this.full(zero + n, run)) await new Promise((r) => setTimeout(r, 250)); turned = performance.now(); if (run.dead) over(); else { if (!run.old) this.frost.at(from + n * step); stop(n + 1); } woke = performance.now(); await ctx.resume();
    }).catch(() => undefined); };
    stop(1); woke = performance.now(); await ctx.startRendering(); for (let i = 0; i < 40 && !run.dead && run.next < end; i++) await new Promise((r) => setTimeout(r, 25)); over();
  }
  /** A clip that has begun long before is not made from its start, or a jump would take too long. */
  private middle(k: Track, c: Piece, from: number): { s?: Stem; i?: number; from?: number; own?: boolean } { if (c.start > from - 1.2 || endOf(c) <= from || this.frost.has(c, from - c.start + this.step)) return {}; const s = this.frost.late(k, c, from); return s ? { s, i: 0, from: 0, own: true } : {}; }
  /** Far enough ahead of the playhead to rest. */
  private full(i: number, run: Run) { return i - this.at / this.step > (run.old ? 5 / this.step : this.room * 0.7); }
  private trim() { if (this.slabs.size <= this.room) return; const now = this.at / this.step; let far = -1, d = -1; for (const i of this.slabs.keys()) { const x = i < now - 4 ? now - i + 1e5 : i - now; if (x > d) { d = x; far = i; } } this.slabs.delete(far); }
  /** Nobody needs it now. */
  halt() { clearTimeout(this.timer); this.run?.kill(); this.run = undefined; }
  quit() { clearTimeout(this.timer); this.runs.forEach((r) => r.kill()); this.run = undefined; this.slabs = new Map(); }
}

/** Plays finished sound. It has a clock of its own, with more room before a phone runs late. */
export class Reel {
  ctx?: AudioContext; tap?: Tap; loud?: AudioWorkletNode; private out?: GainNode; private mix: Mix; private rest = 0;
  private reel?: { slabs: Slabs; gain: GainNode; srcs: { n: AudioBufferSourceNode; end: number }[]; /** Where the song is, by moments of the clock. */ marks: { at: number; song: number }[]; /** What is laid next: song and clock, in samples. */ song: number; at: number; loop: { a: number; b: number } | null; /** It took over from another one, so the song was on its way already. */ joins: boolean };
  constructor(mix: Mix) { this.mix = mix; }
  /** Has to be called while a finger or a key is still down, or a browser gives no sound. */
  open(): AudioContext { clearTimeout(this.rest); const c = this.warm(); if (c.state !== 'running') void c.resume(); return c; }
  /** Gets the clock and the meters ready, so that nothing has to be loaded once the song sounds. */
  warm(): AudioContext { if (!this.ctx) { const c = this.ctx = new AudioContext({ latencyHint: 'playback', sampleRate: this.mix.rate }); this.out = c.createGain(); this.out.connect(c.destination); this.tap = new Tap(c, this.out); void listening(c).then(() => { if (this.ctx !== c) return; this.loud = new AudioWorkletNode(c, 'jx-loud', { outputChannelCount: [1] }); this.out!.connect(this.loud).connect(c.destination); this.onLoud(this.loud); }).catch(() => undefined); } return this.ctx; }
  onLoud: (n: AudioWorkletNode) => void = () => undefined;
  get on() { return !!this.reel; }
  /** Plays from a place in the song at a moment of the clock. What played before fades into it. */
  play(from: number, at: number, loop: { a: number; b: number } | null) {
    const c = this.open(), { rate } = this.mix, joins = !!this.reel, soft = joins ? 0.02 : 0.004, gain = c.createGain(); gain.connect(this.out!); const n = Math.ceil(Math.max(at, c.currentTime + 0.005) * rate), t = n / rate; gain.gain.setValueAtTime(0, 0); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + soft); this.hush(t, soft);
    const song = Math.round(from * rate); this.reel = { slabs: this.mix.slabs, gain, srcs: [], marks: [{ at: t, song: song / rate }], song, at: n, loop, joins }; this.mix.took(); this.pump(); return t;
  }
  /** Lays what is there a few seconds ahead. Says how many seconds are left before it runs dry. */
  pump(): number {
    const r = this.reel, c = this.ctx; if (!r || !c) return Infinity; const { rate, size } = this.mix, now = c.currentTime * rate;
    while (r.at < now + 4 * rate) {
      const i = Math.floor(r.song / size), s = r.slabs.get(i), end = (i + 1) * size, b = r.loop && r.song < r.loop.b * rate ? Math.round(r.loop.b * rate) : Infinity, to = Math.min(end, b); if (!s) break;
      const buf = c.createBuffer(2, size, rate), q = s.top / 32767, L = buf.getChannelData(0), R = buf.getChannelData(1); for (let k = 0; k < size; k++) { L[k] = s.pcm[k * 2]! * q; R[k] = s.pcm[k * 2 + 1]! * q; }
      const n = c.createBufferSource(), off = r.song - i * size, len = to - r.song; n.buffer = buf; n.connect(r.gain); n.start(r.at / rate, off / rate, len / rate); r.srcs.push({ n, end: r.at + len }); r.at += len; r.song = to; if (to === b) { r.song = Math.round(r.loop!.a * rate); r.marks.push({ at: r.at / rate, song: r.song / rate }); }
    }
    r.srcs = r.srcs.filter((x) => { if (x.end > now - rate) return true; x.n.disconnect(); return false; }); while (r.marks.length > 1 && r.marks[1]!.at < c.currentTime) r.marks.shift(); return (r.at - now) / rate;
  }
  /** Where in the song it is. */
  where(): number { const r = this.reel, c = this.ctx; if (!r || !c) return 0; let m = r.marks[0]!; for (const x of r.marks) if (x.at <= c.currentTime) m = x; return m.song + (r.joins ? c.currentTime - m.at : Math.max(0, c.currentTime - m.at)); }
  /** The newest finished sound is not what plays now. */
  get slabs() { return this.reel?.slabs; }
  get stale() { return !!this.reel && this.reel.slabs !== this.mix.slabs; }
  /** How loud a track is right now. */
  level(id: string): [number, number] { const r = this.reel; if (!r) return [0, 0]; const t = this.where(), i = Math.floor(t / this.mix.step), s = r.slabs.get(i), k = s?.ids.indexOf(id) ?? -1; if (!s || k < 0) return [0, 0]; const v = s.lv[k * CELLS + Math.min(CELLS - 1, Math.floor((t / this.mix.step - i) * CELLS))]!; return [v, v]; }
  /** Fades out what plays. */
  hush(at = 0, soft = 0.012) { const r = this.reel, c = this.ctx; if (!r || !c) return; this.reel = undefined; const t = Math.max(at, c.currentTime); r.gain.gain.cancelScheduledValues(t); r.gain.gain.setValueAtTime(1, t); r.gain.gain.linearRampToValueAtTime(0, t + soft); for (const x of r.srcs) try { x.n.stop(t + soft + 0.01); } catch { /* over already */ } setTimeout(() => { r.srcs.forEach((x) => x.n.disconnect()); r.gain.disconnect(); }, (t - c.currentTime + soft + 0.1) * 1000); }
  /** Lets go of the speaker a while after the last sound. */
  sleep(ms = 3000) { clearTimeout(this.rest); this.rest = window.setTimeout(() => { if (!this.reel) void this.ctx?.suspend(); }, ms); }
  quit() { clearTimeout(this.rest); this.hush(); const c = this.ctx; this.ctx = undefined; this.loud?.port.postMessage('die'); setTimeout(() => void c?.close(), 80); }
}
