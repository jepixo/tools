import { HUE } from '../../app/ToolIcon';
import { uid } from '../media/small';
import type { Moving } from './auto';
import { toAmp } from './dsp';
import workletUrl from './dsp.worklet.js?url&no-inline';
import moreUrl from './fx.worklet.js?url&no-inline';
import { Voicebox } from './synth/host';
import { FRONT, INSTRUMENTS, type Own } from './synth/instruments';
import synthUrl from './synth/synth.worklet.js?url&no-inline';

/** The studio's own plugins. Each one lists its controls and builds its own little graph, so live playback and export run the same thing. */
export interface Param { id: string; name: string; min: number; max: number; def: number; unit?: string; log?: boolean; digits?: number; scale?: number; options?: string[]; /** Cannot be turned while it sounds, only set. */ still?: boolean; /** Every slot has it, so it sits in the mixer and not on the plugin. */ slot?: boolean }
export interface Device extends Moving { id: string; kind: string; on: boolean; p: Record<string, number>; /** A noise print. */ data?: Float32Array; /** What an instrument or a node effect holds besides its knobs. */ own?: Own }
export interface Guts { input: AudioNode; output: AudioNode; set: (p: Record<string, number>, first: boolean) => void; data?: (d?: Float32Array) => void; meter?: AudioWorkletNode; extra?: AudioNode[]; /** Told where the timeline starts, for plugins that keep the beat. */ clock?: (zero: number, at: number) => void; stop?: () => void; /** Wants the whole plugin and not only its knobs. */ whole?: (d: Device) => void; box?: Voicebox }
export interface Kind {
  name: string; group: 'Level' | 'Tone' | 'Voice' | 'Space' | 'Movement' | 'Rhythm' | 'Colour' | 'Repair' | 'Nodes' | 'Instrument'; hue: string; about: string; params: Param[]; presets: Record<string, Record<string, number>>; make: (ctx: BaseAudioContext, d: Device) => Guts;
  /** Samples it holds the sound back. */
  late?: (sr: number) => number; /** Seconds it rings on. */ tail?: (p: Record<string, number>) => number;
  /** A curve from 0 to 1 across and up, for its picture. */ plot?: (x: number, p: Record<string, number>) => number; axis?: 'transfer' | 'time' | 'freq';
}

const loaded = new WeakMap<BaseAudioContext, Promise<void>>();
/** Only what a meter needs, for a clock that plays finished sound. */
export const listening = (ctx: BaseAudioContext) => ctx.audioWorklet.addModule(workletUrl);
/** Plugins need their audio-thread code in place before they can be made. */
export const ready = (ctx: BaseAudioContext) => { let p = loaded.get(ctx); if (!p) { p = Promise.all([workletUrl, moreUrl, synthUrl].map((u) => ctx.audioWorklet.addModule(u))).then(() => undefined); loaded.set(ctx, p); } return p; };

/** When the start of the timeline is, on a context's own clock. */
export const origin = new WeakMap<BaseAudioContext, number>();
/** Beats a minute of the project that a context plays. */
export const tempo = new WeakMap<BaseAudioContext, number>();
/** For an export every change is written down ahead of time. `t` is the moment being written, `step` the gap since the one before. */
export interface Pen { t: number; step: number; last: Map<AudioParam, { v: number; t: number }> }
let pen: Pen | null = null, ease = 0;
export const setPen = (p: Pen | null) => { pen = p; };
/** How slowly live changes glide, for when they come seldom. */
export const setEase = (s: number) => { ease = s; };
export const turn = (ctx: BaseAudioContext, a: AudioParam, v: number, first: boolean, slow = 0.012) => {
  if (pen) { const l = pen.last.get(a); if (l && l.v === v) return; if (!l) a.setValueAtTime(v, pen.t); else { if (pen.t - l.t > pen.step * 1.5) a.setValueAtTime(l.v, pen.t - pen.step); a.linearRampToValueAtTime(v, pen.t); } pen.last.set(a, { v, t: pen.t }); return; }
  slow = Math.max(slow, ease); if (first) { a.value = v; a.setValueAtTime(v, ctx.currentTime); } else { a.cancelScheduledValues(ctx.currentTime); a.setTargetAtTime(v, ctx.currentTime, slow); }
};
const node = (ctx: BaseAudioContext, name: string, d: Device): AudioWorkletNode => new AudioWorkletNode(ctx, `jx-${name}`, { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { data: d.data, zero: origin.get(ctx) ?? 0 } });
/** A plugin that is one audio-thread processor whose controls have the same names. */
const worklet = (name: string, meter = false, beat = false) => (ctx: BaseAudioContext, d: Device): Guts => {
  const n = node(ctx, name, d); return { input: n, output: n, meter: meter ? n : undefined, set: (p, first) => { n.parameters.forEach((a, k) => { if (k in p) turn(ctx, a, p[k], first); }); }, data: (x) => n.port.postMessage({ data: x }), clock: beat ? (zero, at) => n.port.postMessage({ zero, at }) : undefined, stop: () => n.port.postMessage('die') };
};
const filter = (ctx: BaseAudioContext, type: BiquadFilterType, f = 1000, q = 0.707, g = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; };
const lfo = (ctx: BaseAudioContext, type: OscillatorType = 'sine') => { const o = ctx.createOscillator(); o.type = type; o.start(); /* In an export it ends just before the mix does, or the browser never lets go of the mix. */ if (ctx instanceof OfflineAudioContext) o.stop((ctx.length - 256) / ctx.sampleRate); return o; };
/** How a stage bends a sound. Everything past 8 is flat, so the drive only has to turn the sound up before it. */
const HOT = 8, bend = (x: number, how: number) => (
  how === 0 ? Math.tanh(x) : how === 1 ? (x > 0 ? 1 - Math.exp(-x) : -Math.tanh(-x * 0.8) * 0.9) : how === 2 ? Math.max(-0.9, Math.min(0.9, x)) : Math.sin(Math.max(-HOT, Math.min(HOT, x)) * 1.2) * 0.9);
const bows = [0, 1, 2, 3].map((how) => Float32Array.from({ length: 8193 }, (_, i) => bend((i / 4096 - 1) * HOT, how)));

const rooms = new Map<string, AudioBuffer>();
/** The sound of a space: noise that dies away, darker as it goes, after a few first bounces. */
function room(ctx: BaseAudioContext, size: number, decay: number, damp: number, wide: number) {
  const key = [ctx.sampleRate, size, decay, damp, wide].join(); let b = rooms.get(key); if (b) return b;
  const sr = ctx.sampleRate, n = Math.ceil(sr * Math.min(12, decay * 1.1 + 0.05)); b = ctx.createBuffer(2, n, sr); let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const L = b.getChannelData(0), R = b.getChannelData(1), one = [0, 0], build = Math.max(1, sr * 0.004 * (1 + size * 12));
  for (let i = 0; i < n; i++) { const t = i / sr, e = 10 ** ((-3 * t) / decay) * Math.min(1, i / build), c = Math.exp(-(1 - damp) * 2.6 - t * (0.2 + damp * 3) / Math.max(0.3, decay) * 1.6) * 0.98 + 0.02, a = rand(), d = rand(), l = a, r = a * (1 - wide) + d * wide; one[0] += (l - one[0]) * c; one[1] += (r - one[1]) * c; L[i] = one[0] * e; R[i] = one[1] * e; }
  for (let k = 0; k < 9; k++) { const at = Math.round(sr * (0.003 + size * 0.075 * ((k + 1) / 9) ** 1.4)), g = 0.9 * 0.78 ** k; if (at < n) { (k % 2 ? L : R)[at] += g; (k % 2 ? R : L)[Math.min(n - 1, at + 37 + k * 11)] += g * 0.6; } }
  let sum = 0; for (let i = 0; i < n; i++) sum += L[i] * L[i] + R[i] * R[i]; const g = 1 / Math.sqrt(sum / 2 + 1e-9); for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
  if (rooms.size > 12) rooms.delete(rooms.keys().next().value!); rooms.set(key, b); return b;
}

const P = (id: string, name: string, min: number, max: number, def: number, o: Partial<Param> = {}): Param => ({ id, name, min, max, def, ...o });
const Hz = { unit: ' Hz', log: true }, dB = { unit: ' dB', digits: 1 }, ms = { unit: ' ms', log: true, digits: 0 }, pct = { unit: '%', scale: 100 };
const MIX = (def: number) => P('mix', 'Mix', 0, 1, def, pct);
/** The equaliser's bands: which filter, and where it starts. */
export const BANDS: { type: BiquadFilterType; f: number; hue: string }[] = [{ type: 'highpass', f: 20, hue: HUE.red }, { type: 'lowshelf', f: 110, hue: HUE.yellow }, { type: 'peaking', f: 320, hue: HUE.green }, { type: 'peaking', f: 1200, hue: HUE.green }, { type: 'peaking', f: 4000, hue: HUE.blue }, { type: 'highshelf', f: 9000, hue: HUE.yellow }, { type: 'lowpass', f: 20000, hue: HUE.red }];
const { green, blue, red, yellow } = HUE;
const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'], CHORDS = ['One note', 'Fifth', 'Major', 'Minor', 'Major 7', 'Minor 7', 'Sus 4', 'Octave'], EVERY = ['1 beat', '2 beats', '4 beats', '8 beats', '16 beats'];
const pick = (id: string, name: string, options: string[], def = 0) => P(id, name, 0, options.length - 1, def, { options }), BPM = P('bpm', 'Tempo', 40, 220, 120, { digits: 0 }), plus = { digits: 0 };
const mid1 = (v: number) => Math.max(0, Math.min(1, v));
const SLICES = [1, 0.5, 1 / 3, 0.25, 1 / 6, 0.125, 1 / 16], BEATS = ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', 'x.xxx.xxx.xxx.xx', '..x...x...x...x.', 'xx.x.xx.xx.x.xx.', 'x...x..xx...x.xx', 'xxxxxxxxxxxxxxxx'];
const comp = (x: number, p: Record<string, number>) => { const i = x * 72 - 72, over = i - p.threshold; return (i + (over > 0 ? over * (1 / p.ratio - 1) : 0) + p.makeup + 72) / 72; };

export const KINDS: Record<string, Kind> = {
  eq: {
    name: 'Equaliser', group: 'Tone', hue: green, about: 'Seven bands on a live picture of the sound',
    params: BANDS.flatMap((b, i) => [P(`f${i}`, 'Freq', 20, 20000, b.f, Hz), P(`g${i}`, 'Gain', -24, 24, 0, dB), P(`q${i}`, 'Q', 0.2, 18, i > 1 && i < 5 ? 1 : 0.707, { log: true, digits: 2 })]),
    presets: { 'Clear voice': { f0: 85, f2: 300, g2: -3, f4: 3600, g4: 3, g5: 2 }, 'Warm voice': { f0: 70, f1: 180, g1: 3, f4: 5200, g4: -2 }, 'More bass': { f1: 95, g1: 5, f2: 320, g2: -2 }, 'More air': { f5: 10500, g5: 5 }, 'Less mud': { f0: 40, f2: 280, g2: -5, q2: 1.2 }, 'Telephone': { f0: 420, f6: 3200, f3: 1600, g3: 5 } },
    make: (ctx) => {
      const b = BANDS.map((x) => filter(ctx, x.type, x.f)); b.reduce((a, z) => { a.connect(z); return z; });
      return { input: b[0], output: b[6], extra: b, set: (p, first) => b.forEach((x, i) => { turn(ctx, x.frequency, p[`f${i}`], first); turn(ctx, x.gain, p[`g${i}`], first); turn(ctx, x.Q, i === 0 || i === 6 ? 20 * Math.log10(p[`q${i}`]) : p[`q${i}`], first); }) };
    },
  },
  comp: {
    name: 'Compressor', group: 'Level', hue: blue, about: 'Evens out loud and quiet', make: worklet('comp', true), axis: 'transfer', plot: comp,
    params: [P('threshold', 'Threshold', -60, 0, -20, dB), P('ratio', 'Ratio', 1, 20, 4, { unit: ':1', log: true, digits: 1 }), P('knee', 'Knee', 0, 24, 6, dB), P('attack', 'Attack', 0.1, 200, 10, { ...ms, digits: 1 }), P('release', 'Release', 5, 1500, 120, ms), P('makeup', 'Make-up', -12, 24, 0, dB), MIX(1)],
    presets: { 'Smooth voice': { threshold: -24, ratio: 3, attack: 8, release: 140, makeup: 5 }, 'Podcast': { threshold: -28, ratio: 5, attack: 4, release: 90, makeup: 9 }, 'Drum punch': { threshold: -18, ratio: 4, attack: 28, release: 70, makeup: 4 }, 'Glue': { threshold: -16, ratio: 2, attack: 30, release: 250, makeup: 2 }, 'Squash': { threshold: -38, ratio: 14, attack: 0.5, release: 60, makeup: 16, mix: 0.4 } },
  },
  gate: {
    name: 'Gate', group: 'Level', hue: blue, about: 'Silences the gaps between sounds', make: worklet('gate', true), axis: 'transfer', plot: (x, p) => { const i = x * 72 - 72; return (i + (i < p.threshold ? p.range : 0) + 72) / 72; },
    params: [P('threshold', 'Threshold', -80, 0, -45, dB), P('range', 'Reduce', -90, 0, -60, dB), P('attack', 'Attack', 0.1, 100, 2, { ...ms, digits: 1 }), P('hold', 'Hold', 0, 800, 60, { unit: ' ms' }), P('release', 'Release', 5, 1500, 150, ms)],
    presets: { 'Gentle': { threshold: -48, range: -14, release: 300 }, 'Tight drums': { threshold: -30, attack: 0.3, hold: 30, release: 60 } },
  },
  limit: {
    name: 'Limiter', group: 'Level', hue: blue, about: 'Louder, and never over the ceiling', make: worklet('limit', true), late: (sr) => Math.round(sr * 0.005) - 1, axis: 'transfer', plot: (x, p) => (Math.min(p.ceiling, x * 72 - 72 + p.drive) + 72) / 72,
    params: [P('drive', 'Drive', -12, 24, 0, dB), P('ceiling', 'Ceiling', -12, 0, -1, dB), P('release', 'Release', 5, 800, 80, ms)], presets: { 'Safety': {}, 'Loud': { drive: 6 }, 'Very loud': { drive: 11, release: 50 } },
  },
  gain: {
    name: 'Utility', group: 'Level', hue: blue, about: 'Level, width, and flipping a side',
    params: [P('gain', 'Gain', -36, 36, 0, dB), P('width', 'Width', 0, 2, 1, pct), P('flip', 'Polarity', 0, 1, 0, { options: ['Normal', 'Flipped'] })], presets: { 'Mono': { width: 0 }, 'Wide': { width: 1.5 } },
    make: (ctx) => {
      const i = ctx.createGain(), s = ctx.createChannelSplitter(2), m = ctx.createChannelMerger(2), g = [0, 1, 2, 3].map(() => ctx.createGain()); i.channelCount = 2; i.channelCountMode = 'explicit'; i.connect(s); s.connect(g[0], 0); s.connect(g[1], 1); s.connect(g[2], 0); s.connect(g[3], 1); g[0].connect(m, 0, 0); g[1].connect(m, 0, 0); g[2].connect(m, 0, 1); g[3].connect(m, 0, 1);
      return { input: i, output: m, extra: [i, s, ...g], set: (p, first) => { const v = toAmp(p.gain) * (p.flip > 0.5 ? -1 : 1), a = ((1 + p.width) / 2) * v, b = ((1 - p.width) / 2) * v; [a, b, b, a].forEach((x, k) => turn(ctx, g[k].gain, x, first)); } };
    },
  },
  filter: {
    name: 'Filter', group: 'Tone', hue: green, about: 'One sweeping filter, with movement', axis: 'freq', plot: (x, p) => { const f = 20 * 1000 ** x, r = f / p.freq, q = p.q, n = 1 / Math.sqrt((1 - r * r) ** 2 + (r / q) ** 2), v = p.type < 0.5 ? n : p.type < 1.5 ? n * r * r : p.type < 2.5 ? (n * r) / q : Math.abs(1 - r * r) * n; return (20 * Math.log10(v + 1e-6) + 36) / 60; },
    params: [P('type', 'Type', 0, 3, 0, { options: ['Low pass', 'High pass', 'Band pass', 'Notch'] }), P('freq', 'Cutoff', 20, 20000, 1200, Hz), P('q', 'Resonance', 0.3, 20, 1, { log: true, digits: 1 }), P('rate', 'Sweep rate', 0.02, 12, 0.5, { unit: ' Hz', log: true, digits: 2 }), P('depth', 'Sweep', 0, 4, 0, { unit: ' oct', digits: 1 })],
    presets: { 'Underwater': { freq: 480, q: 1.4 }, 'Wah': { type: 2, freq: 900, q: 4, rate: 1.6, depth: 1.4 }, 'Slow sweep': { freq: 1500, q: 3, rate: 0.12, depth: 2 } },
    make: (ctx) => { const f = filter(ctx, 'lowpass'), o = lfo(ctx), g = ctx.createGain(); o.connect(g).connect(f.detune); return { input: f, output: f, extra: [o, g], stop: () => o.stop(), set: (p, first) => { const type = (['lowpass', 'highpass', 'bandpass', 'notch'] as const)[Math.round(p.type)]; if (f.type !== type) f.type = type; turn(ctx, f.frequency, p.freq, first); turn(ctx, f.Q, p.type < 1.5 ? 20 * Math.log10(p.q) : p.q, first); turn(ctx, o.frequency, p.rate, first); turn(ctx, g.gain, p.depth * 1200, first); } }; },
  },
  reverb: {
    name: 'Reverb', group: 'Space', hue: yellow, about: 'Any space, from a cupboard to a cathedral', tail: (p) => p.decay + p.pre / 1000, axis: 'time', plot: (x, p) => { const t = x * 6 - p.pre / 1000; return t < 0 ? 0 : 10 ** ((-1.2 * t) / p.decay) * Math.min(1, t * 60 / (1 + p.size * 12)); },
    params: [P('decay', 'Decay', 0.2, 10, 1.8, { unit: ' s', log: true, digits: 1, still: true }), P('size', 'Size', 0, 1, 0.4, { ...pct, still: true }), P('pre', 'Pre-delay', 0, 200, 12, { unit: ' ms' }), P('damp', 'Damping', 0, 1, 0.4, { ...pct, still: true }), P('low', 'Low cut', 20, 1000, 140, Hz), P('wide', 'Width', 0, 1, 0.9, { ...pct, still: true }), MIX(0.25)],
    presets: { 'Room': { decay: 0.5, size: 0.15, pre: 4, damp: 0.5 }, 'Plate': { decay: 1.6, size: 0.05, pre: 0, damp: 0.15 }, 'Hall': { decay: 2.8, size: 0.6, pre: 24, damp: 0.45, mix: 0.3 }, 'Cathedral': { decay: 6, size: 1, pre: 45, damp: 0.6, mix: 0.4 }, 'Voice': { decay: 1, size: 0.2, pre: 30, damp: 0.4, low: 260, mix: 0.14 } },
    make: (ctx) => {
      const pre = ctx.createDelay(0.5), hp = filter(ctx, 'highpass', 140), c = [ctx.createConvolver(), ctx.createConvolver()], g = c.map(() => ctx.createGain()), out = ctx.createGain(); let at = 0, was = '', wait = 0; c.forEach((x, i) => { x.normalize = false; g[i].gain.value = i ? 0 : 1; pre.connect(hp).connect(x).connect(g[i]).connect(out); });
      return { input: pre, output: out, extra: [hp, ...c, ...g], stop: () => clearTimeout(wait), set: (p, first) => {
        turn(ctx, pre.delayTime, p.pre / 1000, first); turn(ctx, hp.frequency, p.low, first); const key = [p.decay, p.size, p.damp, p.wide].join(); if (key === was) return; was = key;
        if (first) { c[0].buffer = room(ctx, p.size, p.decay, p.damp, p.wide); return; }
        clearTimeout(wait); wait = window.setTimeout(() => { const n = 1 - at; c[n].buffer = room(ctx, p.size, p.decay, p.damp, p.wide); turn(ctx, g[n].gain, 1, false, 0.04); turn(ctx, g[at].gain, 0, false, 0.04); at = n; }, 90);
      } };
    },
  },
  delay: {
    name: 'Delay', group: 'Space', hue: yellow, about: 'Echoes that can bounce from side to side', tail: (p) => (p.time / 1000) * Math.min(24, Math.log(0.001) / Math.log(Math.max(0.05, p.back))), axis: 'time', plot: (x, p) => { const t = x * 2400, k = Math.round(t / p.time); return k > 0 && Math.abs(t - k * p.time) < 14 ? p.back ** (k - 1) : 0; },
    params: [P('time', 'Time', 10, 1500, 320, ms), P('back', 'Feedback', 0, 0.92, 0.35, pct), P('ping', 'Ping-pong', 0, 1, 0.6, pct), P('low', 'Low cut', 20, 2000, 180, Hz), P('high', 'High cut', 500, 20000, 6500, Hz), MIX(0.28)],
    presets: { 'Slapback': { time: 105, back: 0.08, ping: 0, mix: 0.3 }, 'Ping-pong': { time: 375, back: 0.5, ping: 1 }, 'Dub': { time: 480, back: 0.72, high: 1900, low: 320, mix: 0.35 }, 'Double': { time: 24, back: 0, ping: 1, mix: 0.4 } },
    make: (ctx) => {
      const i = ctx.createGain(), l = ctx.createDelay(2), r = ctx.createDelay(2), hp = filter(ctx, 'highpass'), lp = filter(ctx, 'lowpass'), fb = ctx.createGain(), pl = ctx.createStereoPanner(), pr = ctx.createStereoPanner(), odd = ctx.createGain(), even = ctx.createGain(), out = ctx.createGain(); i.connect(hp); fb.connect(hp); hp.connect(lp).connect(l); l.connect(pl).connect(out); l.connect(r); l.connect(odd).connect(fb); r.connect(pr).connect(even).connect(out); const back2 = ctx.createGain(); r.connect(back2).connect(fb);
      return { input: i, output: out, extra: [l, r, hp, lp, fb, pl, pr, odd, even, back2], set: (p, first) => { const bounce = p.ping > 0.02; turn(ctx, l.delayTime, p.time / 1000, first, 0.05); turn(ctx, r.delayTime, p.time / 1000, first, 0.05); turn(ctx, odd.gain, bounce ? 0 : p.back, first); turn(ctx, back2.gain, bounce ? p.back * p.back : 0, first); turn(ctx, even.gain, bounce ? p.back : 0, first); turn(ctx, pl.pan, -p.ping, first); turn(ctx, pr.pan, p.ping, first); turn(ctx, hp.frequency, p.low, first); turn(ctx, lp.frequency, p.high, first); } };
    },
  },
  chorus: {
    name: 'Chorus', group: 'Movement', hue: red, about: 'Thickens; short times make a flanger', params: [P('rate', 'Rate', 0.03, 8, 0.6, { unit: ' Hz', log: true, digits: 2 }), P('depth', 'Depth', 0, 1, 0.35, pct), P('time', 'Time', 0.5, 30, 14, { ...ms, digits: 1 }), P('back', 'Feedback', 0, 0.9, 0, pct), MIX(0.45)], axis: 'time', plot: (x, p) => 0.5 + Math.sin(x * Math.PI * 2 * Math.min(8, 1 + p.rate * 2)) * p.depth * 0.42,
    presets: { 'Wide': { rate: 0.35, depth: 0.5, time: 18, mix: 0.5 }, 'Flanger': { rate: 0.18, depth: 0.8, time: 2.2, back: 0.7, mix: 0.5 }, 'Vibrato': { rate: 5.2, depth: 0.25, time: 6, mix: 1 } },
    make: (ctx) => { const i = ctx.createGain(), out = ctx.createChannelMerger(2), o = lfo(ctx), bits: AudioNode[] = [i, o], sides = [1, -1].map((s, c) => { const d = ctx.createDelay(0.1), g = ctx.createGain(), fb = ctx.createGain(), mono = ctx.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; i.connect(mono).connect(d); d.connect(fb).connect(d); d.connect(out, 0, c); o.connect(g).connect(d.delayTime); bits.push(d, g, fb, mono); return { d, g, fb, s }; });
      return { input: i, output: out, extra: bits, stop: () => o.stop(), set: (p, first) => { turn(ctx, o.frequency, p.rate, first); for (const x of sides) { turn(ctx, x.d.delayTime, p.time / 1000 + 0.003, first, 0.05); turn(ctx, x.g.gain, x.s * p.depth * (p.time / 1000) * 0.7, first); turn(ctx, x.fb.gain, p.back, first); } } }; },
  },
  phaser: {
    name: 'Phaser', group: 'Movement', hue: red, about: 'A sweeping, hollow swirl', params: [P('rate', 'Rate', 0.03, 8, 0.4, { unit: ' Hz', log: true, digits: 2 }), P('depth', 'Depth', 0, 3, 1.6, { unit: ' oct', digits: 1 }), P('freq', 'Centre', 100, 6000, 900, Hz), P('back', 'Feedback', 0, 0.9, 0.4, pct), MIX(0.5)], presets: { 'Slow swirl': { rate: 0.12, depth: 2.4, back: 0.6 }, 'Fast': { rate: 3, depth: 0.8 } }, axis: 'time', plot: (x, p) => 0.5 + Math.sin(x * Math.PI * 2 * Math.min(8, 1 + p.rate * 2)) * (p.depth / 3) * 0.42,
    make: (ctx) => { const i = ctx.createGain(), ap = Array.from({ length: 6 }, () => filter(ctx, 'allpass', 900, 0.6)), o = lfo(ctx), g = ctx.createGain(), fb = ctx.createGain(), hold = ctx.createDelay(0.01); ap.reduce<AudioNode>((a, z) => { a.connect(z); return z; }, i); ap[5].connect(fb).connect(hold).connect(i); o.connect(g); ap.forEach((a) => g.connect(a.detune)); return { input: i, output: ap[5], extra: [...ap, o, g, fb, hold], stop: () => o.stop(), set: (p, first) => { turn(ctx, o.frequency, p.rate, first); turn(ctx, g.gain, p.depth * 1200, first); turn(ctx, fb.gain, p.back, first); ap.forEach((a, k) => turn(ctx, a.frequency, p.freq * (0.6 + k * 0.2), first)); } }; },
  },
  tremolo: {
    name: 'Tremolo', group: 'Movement', hue: red, about: 'Pulses the volume, or swings left and right', params: [P('rate', 'Rate', 0.05, 40, 5, { unit: ' Hz', log: true, digits: 2 }), P('depth', 'Depth', 0, 1, 0.6, pct), P('shape', 'Shape', 0, 1, 0, { options: ['Smooth', 'Chop'] }), P('pan', 'Auto-pan', 0, 1, 0, pct)], presets: { 'Auto-pan': { rate: 0.4, depth: 0, pan: 0.9 }, 'Chopper': { rate: 8, depth: 1, shape: 1 }, 'Robot': { rate: 38, depth: 1 } }, axis: 'time', plot: (x, p) => { const s = Math.sin(x * Math.PI * 2 * Math.min(10, 1 + p.rate)), v = p.shape > 0.5 ? Math.sign(s) : s; return 0.9 - p.depth * 0.4 * (1 - v); },
    make: (ctx) => { const v = ctx.createGain(), pan = ctx.createStereoPanner(), o = lfo(ctx), a = ctx.createGain(), b = ctx.createGain(); o.connect(a).connect(v.gain); o.connect(b).connect(pan.pan); v.connect(pan); return { input: v, output: pan, extra: [o, a, b], stop: () => o.stop(), set: (p, first) => { const type = p.shape > 0.5 ? 'square' : 'sine'; if (o.type !== type) o.type = type; turn(ctx, o.frequency, p.rate, first); turn(ctx, a.gain, p.depth / 2, first); turn(ctx, v.gain, 1 - p.depth / 2, first); turn(ctx, b.gain, p.pan, first); } }; },
  },
  drive: {
    name: 'Saturator', group: 'Colour', hue: red, about: 'From tape warmth to full distortion', axis: 'transfer', plot: (x, p) => (bend(x * toAmp(p.drive), Math.round(p.type)) + 0.02) * 0.95,
    params: [P('drive', 'Drive', 0, 48, 9, dB), P('type', 'Type', 0, 3, 0, { options: ['Tape', 'Tube', 'Hard', 'Fold'] }), P('tone', 'Tone', 500, 20000, 12000, Hz), P('out', 'Output', -36, 12, -6, dB), MIX(1)], presets: { 'Warmth': { drive: 5, out: -2, mix: 0.7 }, 'Radio': { drive: 22, type: 2, tone: 3500, out: -12 }, 'Fuzz': { drive: 40, type: 2, out: -16 } },
    make: (ctx) => { const hot = ctx.createGain(), s = ctx.createWaveShaper(), lp = filter(ctx, 'lowpass', 12000), g = ctx.createGain(); let was = -1; s.oversample = '4x'; hot.connect(s).connect(lp).connect(g); return { input: hot, output: g, extra: [s, lp], set: (p, first) => { const how = Math.round(p.type); if (how !== was) { was = how; s.curve = bows[how]; } turn(ctx, hot.gain, toAmp(p.drive) / HOT, first); turn(ctx, lp.frequency, p.tone, first); turn(ctx, g.gain, toAmp(p.out), first); } }; },
  },
  crush: { name: 'Bitcrusher', group: 'Colour', hue: red, about: 'Old samplers and game consoles', make: worklet('crush'), params: [P('bits', 'Bits', 1, 16, 8, { digits: 0 }), P('rate', 'Rate', 200, 48000, 8000, Hz), MIX(1)], presets: { '8-bit': { bits: 8, rate: 11025 }, 'Broken': { bits: 3, rate: 3000 } }, axis: 'transfer', plot: (x, p) => { const q = 2 ** Math.min(6, p.bits / 1.8); return Math.round(x * q) / q; } },
  ring: {
    name: 'Ring modulator', group: 'Colour', hue: red, about: 'Metallic, robotic voices', params: [P('freq', 'Pitch', 5, 2000, 52, Hz), MIX(1)], presets: { 'Robot': { freq: 52 }, 'Alien': { freq: 430, mix: 0.7 } }, axis: 'time', plot: (x, p) => 0.5 + 0.42 * Math.sin(x * Math.PI * 2 * Math.min(18, p.freq / 14)),
    make: (ctx) => { const g = ctx.createGain(), o = lfo(ctx); g.gain.value = 0; o.connect(g.gain); return { input: g, output: g, extra: [o], stop: () => o.stop(), set: (p, first) => turn(ctx, o.frequency, p.freq, first) }; },
  },
  pitch: { name: 'Pitch shifter', group: 'Colour', hue: red, about: 'Higher or lower at the same speed', make: worklet('pitch'), late: (sr) => Math.round(sr * 0.03), params: [P('semi', 'Semitones', -24, 24, 0, { digits: 0 }), P('fine', 'Fine', -100, 100, 0, { unit: ' ct' }), P('grain', 'Grain', 15, 150, 60, { unit: ' ms' }), MIX(1)], presets: { 'Chipmunk': { semi: 7 }, 'Deep': { semi: -5 }, 'Octave under': { semi: -12, mix: 0.4 } } },
  denoise: {
    name: 'Noise reduction', group: 'Repair', hue: green, about: 'Learns a noise, then takes it away', make: worklet('denoise'), late: () => 2048,
    params: [P('reduce', 'Reduce', 0, 40, 18, dB), P('sense', 'Sensitivity', 0.5, 5, 1.6, { digits: 1 }), P('smooth', 'Smoothing', 0, 0.95, 0.6, pct)], presets: { 'Light': { reduce: 9, sense: 1.3 }, 'Strong': { reduce: 28, sense: 2.4, smooth: 0.75 } },
  },
  deess: { name: 'De-esser', group: 'Repair', hue: green, about: 'Softens sharp S sounds', make: worklet('deess', true), params: [P('freq', 'From', 2500, 12000, 6000, Hz), P('threshold', 'Threshold', -60, 0, -32, dB), P('range', 'Most', -24, 0, -12, dB)], presets: { 'Soft': { threshold: -26, range: -6 }, 'Strong': { threshold: -40, range: -18 } } },
  hum: {
    name: 'Hum remover', group: 'Repair', hue: green, about: 'Cuts mains hum and its overtones', params: [P('freq', 'Mains', 40, 70, 50, { unit: ' Hz', digits: 1 }), P('count', 'Overtones', 1, 8, 5, { digits: 0 }), P('q', 'Narrow', 5, 80, 30, { log: true, digits: 0 })], presets: { '50 Hz': { freq: 50 }, '60 Hz': { freq: 60 } }, axis: 'freq', plot: (x, p) => { const f = 20 * 1000 ** x; let v = 0.85; for (let k = 1; k <= p.count; k++) v = Math.min(v, 0.85 - 0.8 / (1 + ((f / (p.freq * k) - 1) * p.q * 1.6) ** 2)); return v; },
    make: (ctx) => { const n = Array.from({ length: 8 }, () => filter(ctx, 'notch')); n.reduce((a, z) => { a.connect(z); return z; }); return { input: n[0], output: n[7], extra: n, set: (p, first) => n.forEach((f, k) => { const on = k < Math.round(p.count); turn(ctx, f.frequency, on ? p.freq * (k + 1) : 1, first); turn(ctx, f.Q, on ? p.q : 1000, first); }) }; },
  },
  multi: {
    name: 'Multiband compressor', group: 'Level', hue: blue, about: 'Lows, mids and highs, each evened out alone', make: worklet('multi', true), axis: 'freq', plot: (x, p) => { const f = 20 * 1000 ** x, a = 1 / (1 + (f / p.x1) ** 4), c = 1 / (1 + (p.x2 / f) ** 4), b = Math.max(0, 1 - a - c); return 0.5 + (a * p.g1 + b * p.g2 + c * p.g3) / 40; },
    params: [P('t1', 'Low thresh', -60, 0, -24, dB), P('g1', 'Low gain', -18, 18, 0, dB), P('t2', 'Mid thresh', -60, 0, -24, dB), P('g2', 'Mid gain', -18, 18, 0, dB), P('t3', 'High thresh', -60, 0, -28, dB), P('g3', 'High gain', -18, 18, 0, dB), P('x1', 'Low to mid', 40, 800, 160, Hz), P('x2', 'Mid to high', 1000, 12000, 2800, Hz), P('ratio', 'Ratio', 1, 20, 3, { unit: ':1', log: true, digits: 1 }), P('attack', 'Attack', 0.5, 200, 12, { ...ms, digits: 1 }), P('release', 'Release', 10, 1500, 140, ms)],
    presets: { 'Master polish': { t1: -20, t2: -20, t3: -24, ratio: 1.8, g1: 1, g2: 0.5, g3: 1.5, attack: 25 }, 'Everything loud': { t1: -38, t2: -38, t3: -40, ratio: 8, g1: 12, g2: 11, g3: 14, attack: 3, release: 70 }, 'Tame bass': { t1: -32, ratio: 5, t2: 0, t3: 0 }, 'Tame harshness': { t3: -38, ratio: 4, t1: 0, t2: 0 } },
  },
  trans: { name: 'Transient shaper', group: 'Level', hue: blue, about: 'More or less punch, more or less ring', make: worklet('trans'), params: [P('attack', 'Attack', -1, 1, 0, pct), P('sustain', 'Sustain', -1, 1, 0, pct), P('out', 'Output', -18, 12, 0, dB)], presets: { 'Punchy drums': { attack: 0.6, sustain: -0.2, out: -3 }, 'Dry room': { sustain: -0.8 }, 'Soft hits': { attack: -0.7 }, 'Long ring': { sustain: 0.7, out: -3 } }, axis: 'time', plot: (x, p) => { const t = x - 0.08; return t < 0 ? 0 : mid1(0.62 * Math.exp(-t * 3 * (1 - p.sustain * 0.75)) + (0.2 + 0.2 * p.attack) * Math.exp(-t * 40)); } },
  wide: { name: 'Stereo widener', group: 'Space', hue: yellow, about: 'Wide highs, tight bass', make: worklet('wide'), params: [P('low', 'Low width', 0, 2, 0.5, pct), P('mid', 'Mid width', 0, 2, 1.2, pct), P('high', 'High width', 0, 2, 1.5, pct), P('fill', 'From mono', 0, 1, 0, pct), P('x1', 'Low to mid', 60, 600, 200, Hz), P('x2', 'Mid to high', 1000, 10000, 3000, Hz)], presets: { 'Mono bass': { low: 0, mid: 1, high: 1 }, 'Very wide': { low: 0.3, mid: 1.6, high: 2 }, 'Mono to stereo': { fill: 0.7, low: 0, mid: 1, high: 1 }, 'Narrow': { low: 0, mid: 0.4, high: 0.5 } }, axis: 'freq', plot: (x, p) => { const f = 20 * 1000 ** x, a = 1 / (1 + (f / p.x1) ** 2), c = 1 / (1 + (p.x2 / f) ** 2); return ((a * p.low + Math.max(0, 1 - a - c) * p.mid + c * p.high) / 2) * 0.95; } },
  tune: { name: 'Auto-tune', group: 'Voice', hue: yellow, about: 'Pulls a voice onto the right notes', make: worklet('tune'), late: (sr) => Math.round(sr * 0.02), params: [pick('key', 'Key', NOTES), pick('scale', 'Scale', ['Every note', 'Major', 'Minor', 'Five notes, major', 'Five notes, minor', 'Blues']), P('speed', 'Speed', 0, 300, 20, { unit: ' ms', digits: 0 }), P('amount', 'Amount', 0, 1, 1, pct), P('shift', 'Shift', -12, 12, 0, plus)], presets: { 'Natural': { speed: 120, amount: 0.8 }, 'Hard': { speed: 0, scale: 2 }, 'Pop': { speed: 25, scale: 1 }, 'Octave down': { speed: 0, shift: -12 } } },
  harmony: { name: 'Harmoniser', group: 'Voice', hue: yellow, about: 'Two more voices beside yours', make: worklet('harmony'), params: [P('a', 'Voice 1', -24, 24, 4, plus), P('la', 'Level 1', 0, 1, 0.7, pct), P('b', 'Voice 2', -24, 24, 7, plus), P('lb', 'Level 2', 0, 1, 0.6, pct), P('wide', 'Width', 0, 1, 0.7, pct), P('dry', 'Original', 0, 1, 1, pct)], presets: { 'Major chord': { a: 4, b: 7 }, 'Minor chord': { a: 3, b: 7 }, 'Octaves': { a: 12, b: -12 }, 'Thick double': { a: 0, b: 0, wide: 1 }, 'Low crowd': { a: -5, b: -12, dry: 0.7 } } },
  vocoder: { name: 'Vocoder', group: 'Voice', hue: yellow, about: 'Your voice, played by a synthesiser', make: worklet('vocoder'), params: [pick('note', 'Note', NOTES), pick('oct', 'Octave', ['2', '3', '4', '5'], 1), pick('chord', 'Chord', CHORDS, 3), pick('wave', 'Sound', ['Saw', 'Pulse', 'Whisper']), P('breath', 'Breath', 0, 1, 0.25, pct), P('release', 'Release', 5, 600, 30, ms), MIX(1)], presets: { 'Robot': { chord: 0, wave: 1, breath: 0.1 }, 'Choir': { chord: 4, oct: 2, release: 120 }, 'Whisper': { wave: 2, breath: 0.5 }, 'Deep machine': { oct: 0, chord: 1 } } },
  excite: { name: 'Exciter', group: 'Tone', hue: green, about: 'New sparkle above, new weight below', make: worklet('excite'), params: [P('freq', 'Air from', 1500, 12000, 3500, Hz), P('air', 'Air', 0, 1, 0.3, pct), P('under', 'Sub from', 50, 250, 110, Hz), P('sub', 'Sub', 0, 1, 0, pct)], presets: { 'Shiny voice': { freq: 5000, air: 0.4 }, 'Sub bass': { air: 0, sub: 0.7 }, 'Both ends': { air: 0.3, sub: 0.4 } } },
  amp: {
    name: 'Guitar amp', group: 'Colour', hue: red, about: 'An amplifier with its loudspeaker', params: [P('drive', 'Gain', 0, 60, 24, dB), P('bass', 'Bass', -15, 15, 2, dB), P('mids', 'Mids', -15, 15, 0, dB), P('high', 'Treble', -15, 15, 2, dB), P('cab', 'Speaker', 0, 1, 1, pct), P('out', 'Output', -30, 6, -17, dB), MIX(1)], presets: { 'Clean': { drive: 6, out: -6 }, 'Crunch': { drive: 24, mids: 3 }, 'Heavy': { drive: 48, mids: -7, bass: 5, high: 4, out: -19 }, 'Small radio': { drive: 30, bass: -15, mids: 9, high: -4, out: -19 } },
    axis: 'transfer', plot: (x, p) => 0.5 + 0.44 * Math.tanh((x * 2 - 1) * toAmp(p.drive)),
    make: (ctx) => {
      const hp = filter(ctx, 'highpass', 90), s = ctx.createWaveShaper(), lo = filter(ctx, 'lowshelf', 140), md = filter(ctx, 'peaking', 650, 0.8), hi = filter(ctx, 'highshelf', 2600), c1 = filter(ctx, 'highpass', 85), c2 = filter(ctx, 'peaking', 2400, 1.2, 4), c3 = filter(ctx, 'lowpass', 4600), c4 = filter(ctx, 'lowpass', 5200), box = ctx.createGain(), open = ctx.createGain(), out = ctx.createGain(), hot = ctx.createGain(); s.oversample = '4x'; s.curve = bows[1];
      hp.connect(hot).connect(s).connect(lo).connect(md).connect(hi); hi.connect(open).connect(out); hi.connect(c1).connect(c2).connect(c3).connect(c4).connect(box).connect(out);
      return { input: hp, output: out, extra: [hot, s, lo, md, hi, c1, c2, c3, c4, box, open], set: (p, first) => { turn(ctx, hot.gain, toAmp(p.drive) / HOT, first); turn(ctx, lo.gain, p.bass, first); turn(ctx, md.gain, p.mids, first); turn(ctx, hi.gain, p.high, first); turn(ctx, box.gain, p.cab, first); turn(ctx, open.gain, 1 - p.cab, first); turn(ctx, out.gain, toAmp(p.out), first); } };
    },
  },
  tape: { name: 'Tape and vinyl', group: 'Colour', hue: red, about: 'Warm, worn and a little unsteady', make: worklet('tape'), late: (sr) => Math.round(sr * 0.006), params: [P('drive', 'Drive', 0, 30, 6, dB), P('wow', 'Wow', 0, 1, 0.25, pct), P('flutter', 'Flutter', 0, 1, 0.2, pct), P('tone', 'Tone', 1000, 20000, 11000, Hz), P('hiss', 'Hiss', 0, 1, 0, pct), P('crackle', 'Crackle', 0, 1, 0, pct), MIX(1)], presets: { 'Studio tape': { drive: 5, wow: 0.05, flutter: 0.08, tone: 16000 }, 'Old cassette': { drive: 12, wow: 0.5, flutter: 0.6, tone: 6000, hiss: 0.5 }, 'Dusty record': { drive: 4, wow: 0.35, flutter: 0, tone: 7500, crackle: 0.7 }, 'Broken player': { drive: 14, wow: 1, flutter: 1, tone: 3500, hiss: 0.4 } } },
  wah: { name: 'Auto-wah', group: 'Movement', hue: red, about: 'A filter that opens when you play louder', make: worklet('wah'), params: [P('freq', 'Start', 60, 4000, 350, Hz), P('sense', 'Sensitivity', -5, 5, 3, { unit: ' oct', digits: 1 }), P('q', 'Resonance', 0.5, 14, 4, { log: true, digits: 1 }), P('attack', 'Attack', 0.5, 200, 8, { ...ms, digits: 1 }), P('release', 'Release', 10, 1000, 120, ms), pick('type', 'Type', ['Band pass', 'Low pass']), MIX(1)], presets: { 'Funk': { q: 6, sense: 3.5 }, 'Quack': { q: 9, attack: 2, release: 60 }, 'Upside down': { freq: 2600, sense: -3 }, 'Synth bass': { type: 1, freq: 120, sense: 4 } } },
  freq: { name: 'Frequency shifter', group: 'Movement', hue: red, about: 'Bells, barber poles and strange robots', make: worklet('freq'), params: [P('shift', 'Shift', -1500, 1500, 60, { unit: ' Hz', digits: 0 }), P('back', 'Feedback', 0, 0.9, 0, pct), P('wide', 'Split sides', 0, 1, 0, pct), MIX(1)], presets: { 'Slow swirl': { shift: 1, wide: 1, mix: 0.5 }, 'Bells': { shift: 310, mix: 0.6 }, 'Falling': { shift: -40, back: 0.75, mix: 0.6 }, 'Broken radio': { shift: -180 } } },
  shimmer: { name: 'Shimmer reverb', group: 'Space', hue: yellow, about: 'A huge room that climbs into the sky', make: worklet('shimmer'), tail: (p) => p.decay * (1 + p.shine), params: [P('decay', 'Decay', 0.5, 15, 5, { unit: ' s', log: true, digits: 1 }), P('shine', 'Shimmer', 0, 1, 0.5, pct), pick('up', 'Climbs by', ['Octave', 'Fifth', 'Octave and fifth', 'Octave down']), P('damp', 'Damping', 0, 1, 0.35, pct), P('low', 'Low cut', 20, 1000, 200, Hz), MIX(0.35)], presets: { 'Heaven': { decay: 9, shine: 0.8, mix: 0.5 }, 'Soft glow': { decay: 3, shine: 0.3, damp: 0.6 }, 'Dark cave': { up: 3, decay: 8, damp: 0.6, low: 60 } }, axis: 'time', plot: (x, p) => 10 ** ((-1.2 * x * 8) / p.decay) * (0.8 + 0.2 * p.shine * Math.sin(x * 60)) },
  reson: { name: 'Resonator', group: 'Space', hue: yellow, about: 'Strings that ring along, always in tune', make: worklet('reson'), tail: (p) => p.decay, params: [pick('note', 'Note', NOTES), pick('oct', 'Octave', ['2', '3', '4', '5'], 1), pick('chord', 'Chord', CHORDS, 2), P('decay', 'Decay', 0.1, 8, 1.6, { unit: ' s', log: true, digits: 1 }), P('bright', 'Bright', 0, 1, 0.6, pct), MIX(0.5)], presets: { 'Sitar': { chord: 1, decay: 4, bright: 1 }, 'Glass': { oct: 3, chord: 4, decay: 2.5, bright: 0.9 }, 'Drum to chord': { chord: 5, decay: 1, mix: 0.7 }, 'Low hum': { oct: 0, chord: 7, bright: 0.2 } } },
  stutter: { name: 'Stutter', group: 'Rhythm', hue: green, about: 'Catches a slice and repeats it, on the beat', make: worklet('stutter', false, true), params: [BPM, pick('slice', 'Slice', ['1/4', '1/8', '1/8 triplet', '1/16', '1/16 triplet', '1/32', '1/64'], 3), pick('every', 'Every', EVERY, 2), P('long', 'For', 0.05, 1, 0.25, pct), P('gate', 'Gate', 0.1, 1, 1, pct), P('fall', 'Fade', 0, 1, 0, pct), MIX(1)], presets: { 'Drum fill': { slice: 5, every: 3 }, 'Always': { slice: 1, every: 0, long: 1 }, 'Machine gun': { slice: 6, long: 0.25, fall: 0.2 } }, axis: 'time', plot: (x, p) => { const e = [1, 2, 4, 8, 16][Math.round(p.every)], t = x * e, on = e * (1 - p.long), n = SLICES[Math.round(p.slice)]; if (t < on) return 0.5; const j = (t - on) / n, k = Math.floor(j); return j - k < p.gate ? 0.9 * (1 - p.fall) ** (k * 0.35) * (1 - (j - k) * 0.3) : 0; } },
  stop: { name: 'Tape stop', group: 'Rhythm', hue: green, about: 'Slows to a halt, then snaps back', make: worklet('stop', false, true), params: [BPM, pick('every', 'Every', EVERY, 2), P('long', 'For', 0.05, 1, 0.25, pct), P('curve', 'Curve', 0.3, 4, 1, { log: true, digits: 1 }), MIX(1)], presets: { 'End of phrase': { every: 3, long: 0.125 }, 'Slow brake': { every: 3, long: 0.4, curve: 0.6 }, 'Every beat': { every: 0, long: 0.5 } }, axis: 'time', plot: (x, p) => (x < 1 - p.long ? 0.92 : 0.92 * ((1 - x) / p.long) ** p.curve) },
  rhythm: { name: 'Rhythm gate', group: 'Rhythm', hue: green, about: 'Chops a long sound into a beat', make: worklet('rhythm', false, true), params: [BPM, pick('beat', 'Pattern', ['Eighths', 'Three three two', 'Gallop', 'Off beat', 'Busy', 'Broken', 'Sixteenths']), P('depth', 'Depth', 0, 1, 1, pct), P('hold', 'Length', 0.05, 1, 0.6, pct), P('swing', 'Swing', 0, 1, 0, pct), P('smooth', 'Smooth', 1, 80, 6, ms)], presets: { 'Trance': { beat: 2, hold: 0.7 }, 'Pump': { beat: 3, depth: 0.7, smooth: 40, hold: 1 }, 'Clicky': { beat: 6, hold: 0.25, smooth: 2 } }, axis: 'time', plot: (x, p) => { const j = Math.min(15, Math.floor(x * 16)); return BEATS[Math.round(p.beat)][j] === 'x' && x * 16 - j < p.hold ? 0.9 : 0.9 * (1 - p.depth); } },
  reverse: { name: 'Reverse', group: 'Rhythm', hue: green, about: 'Plays each stretch backwards', make: worklet('reverse', false, true), params: [BPM, pick('len', 'Length', ['1/2 beat', '1 beat', '2 beats', '4 beats'], 1), P('smooth', 'Smooth', 0, 1, 0.1, pct), MIX(1)], presets: { 'Dream': { len: 2, smooth: 0.8, mix: 0.5 }, 'Choppy': { len: 0, smooth: 0 } } },
  grains: { name: 'Grain cloud', group: 'Rhythm', hue: green, about: 'Scatters the last seconds into tiny pieces', make: worklet('grains'), tail: () => 2, params: [P('size', 'Size', 10, 600, 120, ms), P('rate', 'Density', 1, 80, 18, { unit: '/s', log: true, digits: 0 }), P('spray', 'Scatter', 0, 1, 0.35, pct), P('pitch', 'Pitch', -24, 24, 0, plus), P('loose', 'Pitch spread', 0, 1, 0, pct), P('back', 'Backwards', 0, 1, 0, pct), P('wide', 'Width', 0, 1, 0.8, pct), MIX(0.6)], presets: { 'Cloud': { size: 300, rate: 24, spray: 0.7, mix: 0.7 }, 'Glitter': { size: 60, rate: 30, pitch: 12, loose: 0.3 }, 'Broken memory': { size: 90, rate: 9, back: 0.5, spray: 1, mix: 1 }, 'Freeze-like': { size: 600, rate: 40, spray: 1, mix: 1 } } },
  patch: { name: 'Node effect', group: 'Nodes', hue: blue, about: 'Wire an effect of your own from parts and cables', tail: () => 4, params: FRONT, presets: {}, make: (ctx, d) => {
    const v = new Voicebox(ctx, d, { bpm: tempo.get(ctx) ?? 120, zero: origin.get(ctx) ?? 0, rolling: ctx instanceof OfflineAudioContext });
    return { input: v.node, output: v.node, set: () => undefined, whole: (x) => v.set(x), clock: (zero, at) => v.say({ k: 'time', bpm: tempo.get(ctx) ?? 120, zero, rolling: true, at }), stop: () => v.node.port.postMessage('die'), box: v };
  } },
};

for (const k of Object.values(KINDS)) if (!k.params.some((q) => q.id === 'mix')) k.params.push({ ...MIX(1), slot: true });
/** Everything a rack can hold. */
export const EFFECTS: Record<string, Kind> = { ...KINDS };
/** Instruments have knobs that move like those of any plugin, but they stand at the head of a track and make their own sound. */
for (const [id, i] of Object.entries(INSTRUMENTS)) KINDS[id] = { name: i.name, group: 'Instrument', hue: HUE[i.hue], about: i.about, params: i.params, presets: {}, make: () => { throw new Error('An instrument is not an effect'); } };
export const MIXED = (d: Device) => KINDS[d.kind].params.find((q) => q.id === 'mix')!;
export const paramsOf = (kind: string, p: Record<string, number> = {}) => Object.fromEntries(KINDS[kind].params.map((x) => [x.id, p[x.id] ?? x.def]));
/** What stays when a preset is picked. */
export const kept = (d: Device): Record<string, number> => (MIXED(d).slot ? { mix: d.p.mix ?? 1 } : {});
export const newDevice = (kind: string, p: Record<string, number> = {}): Device => ({ id: uid(), kind, on: true, p: paramsOf(kind, p) });
export const freshOf = (l: Device[]) => l.map((d) => ({ ...d, id: uid() }));

/** One plugin at work: its guts, the untouched sound beside it for Mix and bypass, held back so both line up. */
export class Unit {
  input: GainNode; output: GainNode; guts: Guts; late: number; /** Decibels it turns down right now. */ gr = 0;
  private wet: GainNode; private dry: GainNode; private hold: DelayNode; private was: Device; private ctx: BaseAudioContext;
  constructor(ctx: BaseAudioContext, d: Device) {
    const k = KINDS[d.kind]; this.ctx = ctx; this.was = d; this.late = k.late?.(ctx.sampleRate) ?? 0; this.input = ctx.createGain(); this.output = ctx.createGain(); this.wet = ctx.createGain(); this.dry = ctx.createGain(); this.hold = ctx.createDelay(0.2); this.hold.delayTime.value = this.late / ctx.sampleRate; this.guts = k.make(ctx, d);
    this.input.connect(this.guts.input); this.guts.output.connect(this.wet).connect(this.output); this.input.connect(this.hold).connect(this.dry).connect(this.output); if (this.guts.meter) this.guts.meter.port.onmessage = (e) => { this.gr = e.data as number; }; this.guts.set(d.p, true); this.blend(d, true);
  }
  private blend(d: Device, first: boolean) { const m = d.on ? d.p.mix ?? 1 : 0; turn(this.ctx, this.wet.gain, m, first); turn(this.ctx, this.dry.gain, 1 - m, first); }
  set(d: Device) { if (d === this.was) return; if (this.guts.whole) this.guts.whole(d); else if (d.p !== this.was.p) this.guts.set(d.p, false); if (d.data !== this.was.data) this.guts.data?.(d.data); this.blend(d, false); this.was = d; }
  die() { this.guts.stop?.(); for (const n of [this.input, this.output, this.wet, this.dry, this.hold, this.guts.input, this.guts.output, ...(this.guts.extra ?? [])]) n.disconnect(); }
}
