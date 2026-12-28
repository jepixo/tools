import type { Device } from '../devices';
import { build, shapeOf, turns, type Brick, type Built } from './graph';
import { INSTRUMENTS, effectSound, type Own, type Zone } from './instruments';
import { tableOf } from './tables';

/* Between the studio and the sound engine on the audio thread: what an instrument needs is put together here, and what is turned on it is passed on. */

const rows = new WeakMap<number[], Float32Array>(), zones = new WeakMap<Zone, unknown>();
const rowOf = (r: number[]) => { let f = rows.get(r); if (!f) rows.set(r, (f = Float32Array.from(r))); return f; };
const zoneOf = (z: Zone) => { let o = zones.get(z); if (!o) { const b = z.buffer, L = b.getChannelData(0); zones.set(z, (o = { lo: z.lo, hi: z.hi, vl: z.vl, vh: z.vh, root: z.root, L, R: b.numberOfChannels > 1 ? b.getChannelData(1) : L, rate: b.sampleRate, ls: z.ls === undefined ? undefined : Math.round(z.ls * b.sampleRate), le: z.le === undefined ? undefined : Math.round(z.le * b.sampleRate), gain: z.gain, tune: z.tune })); } return o; };
const none: Zone[] = [];
/** What a part plays besides its knobs. */
export const dataOf = (own?: Own) => (b: Brick): unknown[] => {
  if (b.k === 'wave') return [tableOf(Math.round(b.p.table ?? 0))];
  if (b.k === 'sample' || b.k === 'grain') { const all = own?.zones ?? none, l = b.use ? all.filter((z) => z.id === b.use || z.id.startsWith(`${b.use}:`)) : all; return l.length ? [{ zones: l.map(zoneOf) }] : []; }
  return b.row?.length ? [rowOf(b.row)] : [];
};
/** The instrument as the engine wants it. Knobs that move by themselves keep their parts, even while they are at nothing. */
export function soundOf(d: Device): Built {
  const own: Own | undefined = d.keys || d.fns ? { ...d.own, moving: [...Object.keys(d.keys ?? {}), ...Object.keys(d.fns ?? {})] } : d.own, inst = INSTRUMENTS[d.kind];
  return build(inst ? inst.sound(d.p, own) : effectSound(d.p, own), dataOf(own));
}
const flat = (b: Built) => b.nodes.flatMap((n) => n.data).flatMap((x) => (x && typeof x === 'object' && 'zones' in x ? (x as { zones: unknown[] }).zones : [x]));
const alike = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export interface Look { /** How many notes sound. */ n: number; /** Pairs of part and where it is. */ l: number[]; keys: number[] }
export interface First { list?: number[]; bpm?: number; zero?: number; rolling?: boolean; auto?: number[] }
/** One instrument, or an effect made of nodes, on the audio thread. */
export class Voicebox {
  node: AudioWorkletNode; built: Built; seen?: Look; private shape: string; private data: unknown[]; private was: Device; private ctl: string; private lookers = 0;
  constructor(ctx: BaseAudioContext, d: Device, first: First = {}) {
    this.was = d; this.built = soundOf(d); this.shape = shapeOf(this.built); this.data = flat(this.built); this.ctl = JSON.stringify(this.built.ctl);
    this.node = new AudioWorkletNode(ctx, 'jx-synth', { numberOfInputs: this.built.fx ? 1 : 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { sound: this.built, ...first } });
    this.node.port.onmessage = ({ data: m }) => { if (m.bad) console.warn('The sound engine:', m.bad); else this.seen = m as Look; };
  }
  /** Follows a change. What plays goes on, unless other parts are needed: then the old sound fades into the new one. */
  set(d: Device) {
    if (d === this.was) return; const same = d.p === this.was.p && d.own === this.was.own && d.keys === this.was.keys && d.fns === this.was.fns; this.was = d; if (same) return;
    const b = soundOf(d), shape = shapeOf(b), data = flat(b), ctl = JSON.stringify(b.ctl);
    if (shape !== this.shape || !alike(data, this.data)) this.node.port.postMessage({ k: 'sound', sound: b });
    else { const l = turns(this.built, b); if (l.length) this.node.port.postMessage({ k: 'set', l }); if (ctl !== this.ctl) this.node.port.postMessage({ k: 'ctl', ctl: b.ctl }); }
    this.built = b; this.shape = shape; this.data = data; this.ctl = ctl;
  }
  say(m: Record<string, unknown>) { this.node.port.postMessage(m); }
  on(p: number, v = 0.8, id: number | string = p) { this.say({ k: 'on', p, v, id }); }
  off(id: number | string) { this.say({ k: 'off', id }); }
  /** Tells what is moving, for as long as a picture wants to know. */
  look() { if (!this.lookers++) this.say({ k: 'look', on: true }); return () => { if (!--this.lookers) this.say({ k: 'look', on: false }); }; }
  die() { this.node.port.postMessage('die'); this.node.disconnect(); }
}
/** Every change of an instrument's knobs over time, for an export: when, which part, which knob, how far. */
export function written(d: Device, at: (t: number) => Device, from: number, long: number, step = 0.02): number[] {
  const out: number[] = []; let was = soundOf(at(from)); const shape = shapeOf(was);
  for (let t = step; t < long; t += step) { const now = soundOf(at(from + t)); if (shapeOf(now) !== shape) continue; const l = turns(was, now); for (let i = 0; i < l.length; i += 3) out.push(t, l[i], l[i + 1], l[i + 2]); was = now; } return out;
}
