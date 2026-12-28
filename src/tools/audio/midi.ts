import { HUE } from '../../app/ToolIcon';
import { uid } from '../media/small';
import { freshOf, paramsOf } from './devices';
import { heard, notesPiece, trackOf, type Project, type Track } from './mixer';
import { PRESETS } from './synth/presets';
import { barOf, beatOf, bpmOf, notesOf, type Note } from './time';

/* Notes in and out as standard MIDI files, the one language that every music program speaks. */

/** What stands in for the 128 sounds a MIDI file may ask for, in its order. */
const VOICES = ['Bright piano', 'Bright piano', 'Bright piano', 'Rave piano', 'Suitcase glow', 'Reed tines', 'Harpsi wire', 'Clav fm', 'Celestial keys', 'Glocken snow', 'Music box', 'Jazz vibes', 'Rosewood bars', 'Bone xylophone', 'Orchestra tubes', 'Santoor rain', 'Sunday morning', 'Jazz trio', 'Rock engine', 'Chapel pipes', 'Harmonium lane', 'Accordion alley', 'Harmonium lane', 'Accordion alley',
  'Nylon porch', 'Steel road', 'Clean electric', 'Clean electric', 'Muted strum', 'Driven electric', 'Power chords', 'Driven electric', 'Upright walk', 'Finger bass', 'Pick bass', 'Finger bass', 'Palm chug', 'Palm chug', 'Rubber floor', 'Tape sub', 'Solo violin', 'Solo violin', 'Lonely cello', 'Bowed low', 'Tremor bows', 'Pizzicato', 'Concert harp', 'Timpani roll', 'Section one', 'Vintage ensemble', 'Silk engine', 'Silk engine', 'Aah choir', 'Ooh choir', 'Synthetic soul', 'Orchestra stab',
  'Muted trumpet', 'Brass section', 'Brass section', 'Muted trumpet', 'Lone horn', 'Brass section', 'Brass circuit', 'Stab horns', 'Smoky reed', 'Smoky reed', 'Smoky reed', 'Smoky reed', 'Smoky reed', 'Smoky reed', 'Clarinet lamp', 'Clarinet lamp', 'Concert flute', 'Concert flute', 'Concert flute', 'Air flute fm', 'Air flute fm', 'Bansuri dusk', 'Whistle path', 'Bansuri dusk',
  'Eight-bit hero', 'Super seven', 'Whistle path', 'Sync razor', 'Buzz saw honey', 'Vox knife', 'Unison blade', 'Solo wire', 'Morning haze', 'Warm blanket', 'Soft poly', 'Aah choir', 'Glass cathedral', 'Slow metal', 'Slow aurora', 'Breathing hill', 'Ice cave', 'Night traffic', 'Dream chimes', 'Slow aurora', 'Star glass', 'Swarm', 'Dub chord', 'Deep space hum', 'Sitar bazaar', 'Banjo creek', 'Koto stream', 'Koto stream', 'Thumb song', 'Accordion alley', 'Solo violin', 'Saffron reed',
  'Hand bells', 'Struck anvil', 'Steel island', 'Log and moss', 'Timpani roll', 'Timpani roll', 'Wood drum fm', 'Noise lift', 'Muted strum', 'Vinyl air', 'Noise lift', 'Insect field', 'Digital ep', 'Machine room', 'Vinyl air', 'Impact zero'];
const NAMES = ['Piano', 'Mallets', 'Organ', 'Guitar', 'Bass', 'Strings', 'Ensemble', 'Brass', 'Reed', 'Pipe', 'Lead', 'Pad', 'Effects', 'World', 'Percussion', 'Noises'];

interface Event { t: number; track: number; kind: number; ch: number; a: number; b: number }
export interface Read { bpm: number; tempos: number; beats: number; unit: number; key?: number; minor?: boolean; parts: { name: string; ch: number; program: number; gain: number; pan: number; notes: Omit<Note, 'id'>[] }[] }
/** Takes a MIDI file apart. */
export function read(bytes: Uint8Array): Read {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), word = (o: number) => String.fromCharCode(...bytes.subarray(o, o + 4)); let at = 0; if (word(0) === 'RIFF') { at = 12; while (at + 8 < bytes.length && word(at) !== 'data') at += 8 + v.getUint32(at + 4, true) + (v.getUint32(at + 4, true) & 1); at += 8; }
  if (word(at) !== 'MThd') throw new Error('it is not a MIDI file'); const format = v.getUint16(at + 8), count = v.getUint16(at + 10), div = v.getUint16(at + 12); at += 8 + v.getUint32(at + 4);
  // A file may keep time in frames and not in beats. Then a beat is half a second.
  const ppq = div & 0x8000 ? ((256 - (div >> 8)) * (div & 255)) / 2 : div || 480, l: Event[] = [], names: string[] = [], tempi: { t: number; bpm: number }[] = []; let beats = 4, unit = 4, key: number | undefined, minor: boolean | undefined, signed = false;
  for (let n = 0; n < count && at + 8 <= bytes.length; n++) {
    const end = Math.min(bytes.length, at + 8 + v.getUint32(at + 4)); if (word(at) !== 'MTrk') { at = end; n--; continue; } let o = at + 8, t = 0, run = 0; const vary = () => { let x = 0; for (let k = 0; k < 4 && o < end; k++) { const b = bytes[o++]!; x = (x << 7) | (b & 127); if (!(b & 128)) break; } return x; };
    while (o < end) {
      t += vary(); let s = bytes[o]!; if (s === undefined) break; if (s & 128) { o++; if (s < 0xf0) run = s; } else s = run; if (!s) break;
      if (s === 0xff) { const kind = bytes[o++]!, len = vary(), d = bytes.subarray(o, o + len); o += len; if (kind === 0x2f) break; if (kind === 3 && !names[n]) names[n] = new TextDecoder().decode(d).replace(/[^\p{L}\p{N}\p{P}\p{Z}]/gu, '').trim().slice(0, 40); if (kind === 0x51 && len >= 3) tempi.push({ t, bpm: 6e7 / ((d[0]! << 16) | (d[1]! << 8) | d[2]! || 5e5) }); if (kind === 0x58 && len >= 2 && !signed) { signed = true; beats = d[0]! || 4; unit = 2 ** Math.min(5, d[1]!); } if (kind === 0x59 && len >= 2 && key === undefined) { const f = (d[0]! << 24) >> 24; minor = !!d[1]; key = (((f * 7) % 12) + 12 + (minor ? 9 : 0)) % 12; } continue; }
      if (s >= 0xf0) { const len = s === 0xf0 || s === 0xf7 ? vary() : s === 0xf2 ? 2 : s === 0xf3 || s === 0xf1 ? 1 : 0; o += len; continue; }
      const kind = s & 0xf0, a = bytes[o++] ?? 0, b = kind === 0xc0 || kind === 0xd0 ? 0 : bytes[o++] ?? 0; l.push({ t, track: format === 0 ? 0 : n, kind, ch: s & 15, a: a & 127, b: b & 127 });
    } at = end;
  }
  type Part = Read['parts'][number] & { open: Map<number, { t: number; v: number }[]>; pedal: boolean; kept: { p: number; t: number; v: number }[] }; const parts = new Map<string, Part>(), programs = new Array<number>(16).fill(0), last = l.reduce((m, e) => Math.max(m, e.t), 0);
  const part = (e: Event) => { const id = `${e.track}/${e.ch}`; let p = parts.get(id); if (!p) parts.set(id, (p = { name: names[e.track] ?? '', ch: e.ch, program: programs[e.ch]!, gain: 1, pan: 0, notes: [], open: new Map(), pedal: false, kept: [] })); return p; };
  const close = (p: Part, x: { p: number; t: number; v: number }, t: number) => { p.notes.push({ p: x.p, t: x.t / ppq, d: Math.max(0.03, (t - x.t) / ppq), v: Math.max(0.05, x.v / 127) }); };
  for (const e of l.map((x, i) => [x, i] as const).sort((x, y) => x[0].t - y[0].t || (x[0].kind === 0x80 || (x[0].kind === 0x90 && !x[0].b) ? 0 : 1) - (y[0].kind === 0x80 || (y[0].kind === 0x90 && !y[0].b) ? 0 : 1) || x[1] - y[1]).map(([x]) => x)) {
    if (e.kind === 0xc0) { programs[e.ch] = e.a; const p = parts.get(`${e.track}/${e.ch}`); if (p && !p.notes.length && !p.open.size) p.program = e.a; continue; }
    if (e.kind === 0xb0) { const p = part(e); if (e.a === 7) p.gain = Math.min(1.3, (e.b / 100) ** 1.4); else if (e.a === 10) p.pan = Math.max(-1, Math.min(1, (e.b - 64) / 63)); else if (e.a === 64) { p.pedal = e.b > 63; if (!p.pedal) { p.kept.forEach((x) => close(p, x, e.t)); p.kept = []; } } continue; }
    if (e.kind !== 0x90 && e.kind !== 0x80) continue; const p = part(e); if (e.kind === 0x90 && e.b) { const again = p.kept.findIndex((x) => x.p === e.a); if (again >= 0) close(p, p.kept.splice(again, 1)[0]!, e.t); p.open.set(e.a, [...(p.open.get(e.a) ?? []), { t: e.t, v: e.b }]); } else { const x = p.open.get(e.a)?.shift(); if (x) { if (p.pedal && e.ch !== 9) p.kept.push({ p: e.a, ...x }); else close(p, { p: e.a, ...x }, e.t); } }
  }
  for (const p of parts.values()) { p.open.forEach((o, k) => o.forEach((x) => close(p, { p: k, ...x }, last))); p.kept.forEach((x) => close(p, x, last)); p.notes.sort((a, b) => a.t - b.t || a.p - b.p); }
  tempi.sort((a, b) => a.t - b.t); return { bpm: Math.round(Math.max(20, Math.min(400, tempi[0]?.bpm ?? 120)) * 100) / 100, tempos: new Set(tempi.map((x) => Math.round(x.bpm))).size, beats, unit, key, minor, parts: [...parts.values()].filter((p) => p.notes.length).map(({ name, ch, program, gain, pan, notes }) => ({ name, ch, program, gain, pan, notes })) };
}
/** A MIDI file as tracks with fitting instruments. `song` is what is open, whose tempo stands if it has one. */
export function tracksOf(r: Read, song: Project): Track[] {
  const beat = beatOf(song), bar = barOf(song), used = new Set(song.tracks.map((k) => k.name)), hues = [HUE.green, HUE.blue, HUE.red, HUE.yellow];
  return r.parts.map((x, i) => {
    const drums = x.ch === 9, p = PRESETS.find((q) => q.name === (drums ? 'Studio kit' : VOICES[x.program]))!, base = x.name || (drums ? 'Drums' : NAMES[x.program >> 3]!); let name = base; for (let n = 2; used.has(name); n++) name = `${base} ${n}`; used.add(name);
    const from = Math.floor(x.notes[0]!.t / bar + 1e-6) * bar, end = Math.max(...x.notes.map((n) => n.t + Math.min(n.d, 0.25))), span = Math.max(bar, Math.ceil((end - from) / bar - 1e-6) * bar);
    return { ...trackOf(name, hues[(song.tracks.length + i) % 4]!), gain: x.gain * 0.8, pan: x.pan, inst: [{ id: uid(), kind: p.kind, on: true, p: paramsOf(p.kind, p.p), own: { ...p.own, from: p.name } }], fx: freshOf(p.fx ?? []), clips: [notesPiece(name, x.notes.map((n) => ({ ...n, id: uid(), t: n.t - from })), span, from * beat, beat)] };
  });
}

/** Every track with an instrument as a MIDI file, as it lies on the timeline. */
export function midiOf(p: Project): Uint8Array {
  const PPQ = 960, beat = beatOf(p), set = p.set, text = (s: string) => [...new TextEncoder().encode(s)], vary = (n: number) => { const o = [n & 127]; while ((n >>= 7)) o.unshift((n & 127) | 128); return o; }, num = (n: number, by: number) => Array.from({ length: by }, (_, i) => (n >>> (8 * (by - 1 - i))) & 255), chunk = (id: string, d: number[]) => [...text(id), ...num(d.length, 4), ...d], meta = (k: number, d: number[]) => [0xff, k, ...vary(d.length), ...d];
  const fifths = ((((set?.key ?? 0) + (set?.scale === 1 || set?.scale === 2 ? 3 : 0)) * 7) % 12 + 12) % 12, head = [0, ...meta(0x51, num(Math.round(6e7 / bpmOf(p)), 3)), 0, ...meta(0x58, [set?.beats ?? 4, Math.round(Math.log2(set?.unit ?? 4)), 24, 8]), 0, ...meta(0x59, [(fifths > 6 ? fifths - 12 : fifths) & 255, set?.scale === 1 || set?.scale === 2 ? 1 : 0]), 0, ...meta(0x2f, [])];
  const list = p.tracks.filter((k) => k.inst?.length && heard(k, p.tracks)); let ch = 0; const chunks = list.map((k) => {
    const from = k.inst![0]!.own?.from, kit = k.inst![0]!.kind === 'drums', c = kit ? 9 : ch % 16 === 9 ? (++ch, ch++ % 16) : ch++ % 16, prog = Math.max(0, VOICES.indexOf(from ?? '')), ev: { t: number; o: number; d: number[] }[] = [], l = notesOf(p, k);
    for (let i = 0; i < l.length; i += 5) { if (l[i + 4]! < 0) continue; const a = Math.round((l[i]! / beat) * PPQ), z = Math.max(a + 1, Math.round(((l[i]! + l[i + 3]!) / beat) * PPQ)), key = Math.round(l[i + 1]!) & 127; ev.push({ t: a, o: 1, d: [0x90 | c, key, Math.max(1, Math.min(127, Math.round(l[i + 2]! * 127)))] }, { t: z, o: 0, d: [0x80 | c, key, 0] }); } ev.sort((a, b) => a.t - b.t || a.o - b.o);
    const out = [0, ...meta(3, text(k.name)), ...(kit ? [] : [0, 0xc0 | c, prog]), 0, 0xb0 | c, 7, Math.max(1, Math.min(127, Math.round((k.gain / 0.8) ** (1 / 1.4) * 100))), 0, 0xb0 | c, 10, Math.max(0, Math.min(127, Math.round(64 + k.pan * 63)))]; let was = 0; for (const e of ev) { for (const x of vary(e.t - was)) out.push(x); for (const x of e.d) out.push(x); was = e.t; } out.push(0, ...meta(0x2f, [])); return chunk('MTrk', out);
  });
  return Uint8Array.from([...chunk('MThd', [...num(1, 2), ...num(chunks.length + 1, 2), ...num(PPQ, 2)]), ...chunk('MTrk', head), ...chunks.flat()]);
}
