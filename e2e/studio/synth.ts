import fs from 'node:fs';
import type { Device } from '../../src/tools/audio/devices';
import { soundOf } from '../../src/tools/audio/synth/host';
import { INSTRUMENTS, instParams, type Own, type Zone } from '../../src/tools/audio/synth/instruments';

/* The sound engine without a browser: the same file that runs on the audio thread, given a clock by hand. */
export const RATE = 48000;
type Engine = { process: (i: Float32Array[][], o: Float32Array[][]) => boolean; port: { onmessage: (e: { data: unknown }) => void } };
const clock = { now: 0 }, said: unknown[] = [], made: Record<string, new (o: unknown) => Engine> = {};
class Processor { port = { postMessage: (m: { bad?: string }) => { if (m?.bad) said.push(m.bad); }, onmessage: null }; }
const code = fs.readFileSync('src/tools/audio/synth/synth.worklet.js', 'utf8').replace(/\bcurrentTime\b/g, 'T.now').replace('/* global sampleRate, T.now', '/*');
new Function('sampleRate', 'registerProcessor', 'AudioWorkletProcessor', 'T', code)(RATE, (n: string, c: new (o: unknown) => Engine) => { made[n] = c; }, Processor, clock);

/** Notes as the engine takes them: when, which key, how hard, how long, how loud. */
export type Played = [number, number, number, number][];
export const listOf = (l: Played) => l.flatMap(([t, p, v, d]) => [t, p, v, d, 1]);
/** Plays an instrument. What happens on the way is sent to the engine at its moment. */
export function render(d: Device, notes: Played, long: number, on: { t: number; say: unknown }[] = []) {
  clock.now = 0; said.length = 0; const e = new made['jx-synth']({ processorOptions: { sound: soundOf(d), list: listOf(notes), bpm: 120, zero: 0, rolling: true } }), n = Math.ceil((long * RATE) / 128), L = new Float32Array(n * 128), R = new Float32Array(n * 128), todo = [...on];
  for (let i = 0; i < n; i++) { clock.now = (i * 128) / RATE; while (todo.length && todo[0].t <= clock.now) e.port.onmessage({ data: todo.shift()!.say }); const o = [new Float32Array(128), new Float32Array(128)]; e.process([[]], [o]); L.set(o[0], i * 128); R.set(o[1], i * 128); }
  if (said.length) throw new Error(String(said[0])); return { L, R };
}
export type Heard = ReturnType<typeof render>;
export const rms = (x: Heard, a = 0, b = x.L.length / RATE) => { let s = 0, n = 0; for (let i = Math.floor(a * RATE); i < Math.min(x.L.length, b * RATE); i++, n++) s += x.L[i] ** 2 + x.R[i] ** 2; return Math.sqrt(s / 2 / Math.max(1, n)); };
/** How far two sounds are from each other, against how loud the first is. */
export const apart = (x: Heard, y: Heard) => { let s = 0, t = 0; for (let i = 0; i < x.L.length; i++) { s += (x.L[i] - y.L[i]) ** 2 + (x.R[i] - y.R[i]) ** 2; t += x.L[i] ** 2 + x.R[i] ** 2; } return Math.sqrt(s / (t + 1e-12)); };
/** The largest step from one moment to the next, which is what a click is. */
export const jump = (x: Heard, a = 0, b = x.L.length / RATE) => { let m = 0; for (let i = Math.max(1, Math.floor(a * RATE)); i < Math.min(x.L.length, b * RATE); i++) m = Math.max(m, Math.abs(x.L[i] - x.L[i - 1])); return m; };
/** The pitch between two moments, from how the wave repeats. */
export function pitch(x: Heard, a: number, b: number) { const l = x.L.subarray(a * RATE, b * RATE), n = Math.min(4096, l.length >> 1), r: number[] = []; let top = 0; for (let lag = 24; lag < n; lag++) { let s = 0, p = 0, q = 0; for (let i = 0; i < n; i++) { s += l[i] * l[i + lag]; p += l[i] ** 2; q += l[i + lag] ** 2; } r[lag] = s / Math.sqrt(p * q + 1e-12); top = Math.max(top, r[lag]); } for (let k = 25; k < n - 1; k++) if (r[k] > top * 0.93 && r[k] >= r[k - 1] && r[k] >= r[k + 1]) return RATE / (k + (r[k - 1] - r[k + 1]) / (2 * (r[k - 1] - 2 * r[k] + r[k + 1]))); return 0; }

/** A recording to play: a tone that gets brighter. */
export const zone = (id = 'z'): Zone => { const n = RATE, d = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / n; d[i] = 0.4 * Math.sin(2 * Math.PI * 262 * t) + 0.35 * t * Math.sin(2 * Math.PI * 786 * t) + 0.1 * Math.sin(i * i * 0.0007); } return { id, name: 'Tone', buffer: { numberOfChannels: 1, sampleRate: RATE, length: n, duration: 1, getChannelData: () => d } as unknown as AudioBuffer, lo: 0, hi: 127, vl: 0, vh: 1, root: 60 }; };
export const device = (kind: string, p: Record<string, number> = {}, own: Own = {}): Device => ({ id: 'x', kind, on: true, p: instParams(kind, p), own: kind === 'sampler' && !own.zones ? { ...own, zones: [zone()] } : own });
export const KINDS_ = Object.keys(INSTRUMENTS);
