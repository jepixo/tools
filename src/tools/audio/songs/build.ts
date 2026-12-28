import { uid } from '../../media/small';
import { freshOf, newDevice, paramsOf, type Device } from '../devices';
import type { Entry } from '../library/entries';
import { notesPiece, pieceOf, trackOf, type Project, type Scene, type Track } from '../mixer';
import { SCALES, type Note } from '../scales';
import { PRESETS } from '../synth/presets';

/* Turns a written song into a project: patterns, clips on the timeline, plugins, buses and knobs that move. */

type Points = string; /* `0:0.2 8:1` is a value at a bar. A trailing `_` holds the one before until then. */
export interface Part {
  name: string; sound: string; hue: string; gain: number; pan?: number; /** Knobs of the instrument that differ from the preset. */ p?: Record<string, number>; fx?: [string, Record<string, number>?][]; /** How much of it goes to the buses. */ to?: Record<string, number>;
  /** What it plays in each section. */ in: Record<string, Note[]>;
  /** Knobs that move: `gain`, `pan`, `inst.f1_freq`, or `0.mix` for the first effect. */ move?: Record<string, Points>;
}
export interface Song {
  name: string; about: string; hue: string; bpm: number; beats: number; unit: number; key: number; scale: string; swing?: number; /** The sections in order, with their bars. */ order: [string, number][]; parts: Part[];
  buses?: { name: string; hue: string; gain: number; fx: [string, Record<string, number>?][] }[]; /** Sounds of the library, laid at a bar. With `bars` they go round that long. With `end` they stop there. */ sounds?: { name: string; cat: string; bar: number; gain: number; bars?: number; end?: boolean; to?: Record<string, number>; hue: string }[]; master?: [string, Record<string, number>?][]; end?: number;
}
const device = ([kind, p]: [string, Record<string, number>?]): Device => { const d = newDevice(kind); return { ...d, p: { ...d.p, ...p } }; };

export async function build(s: Song): Promise<Project> {
  const beat = 60 / s.bpm, bar = (s.beats * 4) / s.unit, names = [...new Set(s.order.map(([n]) => n))], scenes: Scene[] = names.map((name) => ({ id: uid(), name })), idOf = (n: string) => scenes.find((x) => x.name === n)!.id, long = Object.fromEntries(s.order) as Record<string, number>, all = s.order.reduce((a, [, n]) => a + n, 0);
  const points = (text: Points) => text.split(/\s+/).map((w) => { const m = /^([\d.]+):(-?[\d.]+)(_?)$/.exec(w); if (!m) throw new Error(`${w} is not a point`); return { t: Number(m[1]) * bar * beat, v: Number(m[2]), how: m[3] ? 'hold' as const : 'smooth' as const }; });
  const buses = (s.buses ?? []).map((b): Track => ({ ...trackOf(b.name, b.hue, [], true), gain: b.gain, fx: b.fx.map(device) })), to = (x?: Record<string, number>) => Object.fromEntries(Object.entries(x ?? {}).map(([n, v]) => { const b = buses.find((y) => y.name === n); if (!b) throw new Error(`There is no bus called ${n}`); return [b.id, v]; }));
  const tracks = s.parts.map((part): Track => {
    const p = PRESETS.find((x) => x.name === part.sound); if (!p) throw new Error(`There is no sound called ${part.sound}`); for (const n of Object.keys(part.in)) if (!names.includes(n)) throw new Error(`There is no section called ${n}`);
    const inst: Device = { id: uid(), kind: p.kind, on: true, p: { ...paramsOf(p.kind, p.p), ...part.p }, own: { ...p.own, from: p.name } }, fx = [...freshOf(p.fx ?? []), ...(part.fx ?? []).map(device)], k: Track = { ...trackOf(part.name, part.hue), gain: part.gain, pan: part.pan ?? 0, inst: [inst], fx, sends: to(part.to), cells: {} };
    for (const [n, notes] of Object.entries(part.in)) k.cells![idOf(n)] = { id: uid(), name: part.name, notes, span: long[n]! * bar };
    let at = 0; for (const [n, bars] of s.order) { const c = k.cells![idOf(n)]; if (c) k.clips.push({ ...notesPiece(n, c.notes!, c.span, at * bar * beat, beat, bars * bar), cell: idOf(n) }); at += bars; }
    for (const [what, text] of Object.entries(part.move ?? {})) { const [a, b] = what.split('.'), x = b === undefined ? k : a === 'inst' ? inst : fx[Number(a) + (p.fx?.length ?? 0)]!; x.keys = { ...x.keys, [b ?? a!]: points(text) }; }
    return k;
  });
  if (s.sounds?.length) { const [{ cook, entries }] = await Promise.all([import('../library/library')]), list: Entry[] = await entries();
    // All of them are asked for at once, so that they are made side by side.
    const all = s.sounds.map((x) => { const e = list.find((y) => y.name === x.name && y.cat === x.cat); if (!e) throw new Error(`There is no sound called ${x.name}`); return [x, cook(e)] as const; }); await Promise.all(all.map(([, p]) => p));
    for (const [x, made] of all) { const { buffer } = await made, one = buffer.duration, from = x.bar * bar * beat - (x.end ? one : 0), until = x.bars ? x.bars * bar * beat : one; let k = tracks.find((t) => t.name === x.name && !t.inst); if (!k) tracks.push((k = { ...trackOf(x.name, x.hue), gain: x.gain, sends: to(x.to) }));
      for (let t = 0; t < until - 0.01; t += one) { const c = pieceOf(x.name, buffer, Math.max(0, from + t)); if (from + t < 0) c.from = -(from + t); if (x.bars) { c.to = Math.min(one, until - t); if (t === 0) c.fadeIn = Math.min(1.5, one / 4); if (t + one >= until - 0.01) c.fadeOut = Math.min(2.5, c.to / 2); } k.clips.push(c); } }
  }
  void all; return { set: { bpm: s.bpm, beats: s.beats, unit: s.unit, key: s.key, scale: Math.max(0, SCALES.findIndex(([n]) => n === s.scale)), swing: s.swing ?? 0, bars: true }, scenes, tracks: [...tracks, ...buses], master: { gain: 1, fx: (s.master ?? [['limit', { ceiling: -1 }]]).map(device) } };
}
