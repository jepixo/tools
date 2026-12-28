import type { Param } from '../devices';
import { PLAY, type Brick, type Cable, type Graph, type Play, type Sound } from './graph';
import { BENDS, BODIES, FILTERS, Hz, NOISES, OPS, P, PARTS, TIMES, WARPS, WAVES, cent, dB, knobsOf, ms, onOff, pct, pick, secs, semi } from './parts';

/** The studio's instruments. Each is a list of knobs and a way to turn them into a graph, so any of them can be opened up and wired differently. */
export interface Mod { id: string; from: string; to: string; amt: number }
export interface Zone { id: string; name: string; buffer: AudioBuffer; lo: number; hi: number; vl: number; vh: number; root: number; ls?: number; le?: number; gain?: number; tune?: number }
/** What an instrument holds besides its knobs. */
export interface Own { mods?: Mod[]; /** Drawn swings and step rows, by the brick they belong to. */ rows?: Record<string, number[]>; graph?: Graph; zones?: Zone[]; /** A set of recordings from the library, by name. */ set?: string; /** What the knobs on the front are called. */ names?: Record<string, string>; /** The preset it came from. */ from?: string; /** Knobs that move by themselves. Only there while a sound is put together. */ moving?: string[]; /** Parts of the graph that are switched off, and keep their settings. */ off?: string[]; /** Parts that stay on the graph although they do nothing yet. */ kept?: string[] }
export interface Section { name: string; /** A picture over the knobs. */ face?: 'wave' | 'filter' | 'env' | 'lfo' | 'steps' | 'mods' | 'pads' | 'bars' | 'graph' | 'zones' | 'ops'; /** Which one of several alike. */ of?: string; ids: string[]; /** A knob that switches it on. */ on?: string }
export interface Inst { name: string; hue: 'green' | 'blue' | 'red' | 'yellow'; about: string; params: Param[]; sections: Section[]; /** Where movements can come from, and which knobs they reach. */ from?: Record<string, string>; reach?: Record<string, [string, string][]>; sound: (p: Record<string, number>, own?: Own) => Sound; /** The name of each key, where keys are not notes. */ keys?: (p: Record<string, number>, own?: Own) => Record<number, string> }

const b = (id: string, k: string, p: Record<string, number> = {}, more: Partial<Brick> = {}): Brick => ({ id, k, p: knobsOf(k, p), ...more });
let serial = 0;
/** Joins two parts. A knob's name as the goal makes a movement of it. */
export const join = (a: string, z: string, to: number | string = 0, amt = 1, o = 0): Cable => ({ id: `${a}${o || ''}>${z}.${to}#${serial++ % 1e6}`, a, b: z, to, amt, o });

/* ---------- What every instrument has ---------- */
export const CHORDS: [string, number[]][] = [['Off', []], ['Octave', [0, 12]], ['Fifth', [0, 7]], ['Fifth and octave', [0, 7, 12]], ['Major', [0, 4, 7]], ['Minor', [0, 3, 7]], ['Sus 2', [0, 2, 7]], ['Sus 4', [0, 5, 7]], ['Major 7', [0, 4, 7, 11]], ['Minor 7', [0, 3, 7, 10]], ['Seventh', [0, 4, 7, 10]], ['Add 9', [0, 4, 7, 14]], ['Minor add 9', [0, 3, 7, 14]], ['Major 9', [0, 4, 7, 11, 14]], ['Minor 9', [0, 3, 7, 10, 14]], ['Sixth', [0, 4, 7, 9]], ['Diminished', [0, 3, 6, 9]], ['Augmented', [0, 4, 8]], ['Stacked fourths', [0, 5, 10, 15]], ['Wide major', [0, 7, 16]], ['Wide minor', [0, 7, 15]]];
export const ARPS = ['Off', 'Up', 'Down', 'Up and down', 'As played', 'By chance', 'Whole chord'];
export const PLAYING: Param[] = [
  P('level', 'Volume', 0, 1.5, 0.8, pct), P('tune', 'Transpose', -36, 36, 0, semi), P('fine', 'Fine', -100, 100, 0, cent), pick('mode', 'Plays', ['Chords', 'One note', 'One note, sliding']), P('poly', 'Most notes', 1, 24, 12, { digits: 0, still: true }), P('glide', 'Glide', 0, 1.5, 0, { unit: ' s', digits: 2 }), P('bend', 'Wheel bends', 0, 24, 2, semi),
  pick('chord', 'One key plays', CHORDS.map(([n]) => n)), P('strum', 'Strum', 0, 120, 0, { unit: ' ms', digits: 0 }),
  pick('arp', 'Arpeggio', ARPS), pick('arp_rate', 'Each note', TIMES.slice(1), 12), P('arp_oct', 'Octaves', 1, 4, 1, { digits: 0 }), P('arp_gate', 'Length', 0.05, 1.5, 0.6, pct), P('arp_swing', 'Swing', 0, 1, 0, pct),
];
export const FINISH: Param[] = [
  P('drive', 'Drive', 0, 1, 0, pct), pick('drive_type', 'Kind', BENDS), P('eq_low', 'Lows', -18, 18, 0, dB), P('eq_mid', 'Mids', -18, 18, 0, dB), P('eq_midf', 'Mids at', 150, 8000, 1000, Hz), P('eq_high', 'Highs', -18, 18, 0, dB),
  P('cho', 'Chorus', 0, 1, 0, pct), P('cho_rate', 'Speed', 0.02, 10, 0.5, { unit: ' Hz', log: true, digits: 2 }), P('cho_depth', 'Depth', 0, 1, 0.3, pct), P('cho_time', 'Time', 0.5, 40, 12, { ...ms, digits: 1 }), P('cho_back', 'Feedback', 0, 0.95, 0, pct),
  P('pha', 'Phaser', 0, 1, 0, pct), P('pha_rate', 'Speed', 0.02, 10, 0.3, { unit: ' Hz', log: true, digits: 2 }), P('pha_back', 'Feedback', 0, 0.95, 0.4, pct),
  P('echo', 'Echo', 0, 1, 0, pct), pick('echo_sync', 'In time', TIMES, 11), P('echo_time', 'Time', 10, 2000, 320, ms), P('echo_back', 'Feedback', 0, 0.98, 0.4, pct), P('echo_ping', 'Ping-pong', 0, 1, 0.7, pct), P('echo_tone', 'Tone', 400, 20000, 6000, Hz),
  P('room', 'Room', 0, 1, 0, pct), P('room_time', 'Decay', 0.1, 20, 2.2, { unit: ' s', log: true, digits: 1 }), P('room_size', 'Size', 0, 1, 0.55, pct), P('room_damp', 'Damping', 0, 1, 0.4, pct), P('press', 'Press', 0, 1, 0, pct),
];
const SHARED: Section[] = [
  { name: 'Play', ids: ['tune', 'fine', 'mode', 'poly', 'glide', 'bend', 'chord', 'strum'] }, { name: 'Arpeggio', ids: ['arp', 'arp_rate', 'arp_oct', 'arp_gate', 'arp_swing'] },
  { name: 'Drive and tone', ids: ['drive', 'drive_type', 'eq_low', 'eq_mid', 'eq_midf', 'eq_high', 'press'] }, { name: 'Chorus and phaser', ids: ['cho', 'cho_rate', 'cho_depth', 'cho_time', 'cho_back', 'pha', 'pha_rate', 'pha_back'] }, { name: 'Echo', ids: ['echo', 'echo_sync', 'echo_time', 'echo_back', 'echo_ping', 'echo_tone'] }, { name: 'Room', ids: ['room', 'room_time', 'room_size', 'room_damp', 'level'] },
];
export function playOf(p: Record<string, number>): Play {
  const chord = CHORDS[Math.round(p.chord ?? 0)]?.[1] ?? [], how = Math.round(p.arp ?? 0);
  return { ...PLAY, poly: Math.round(p.poly ?? 12), mono: Math.round(p.mode ?? 0) as 0 | 1 | 2, glide: p.glide ?? 0, bend: p.bend ?? 2, tune: (p.tune ?? 0) + (p.fine ?? 0) / 100, chord: chord.length ? chord : undefined, strum: p.strum ?? 0, arp: how ? { how: how - 1, rate: Math.round(p.arp_rate) + 1, octaves: Math.round(p.arp_oct), gate: p.arp_gate, swing: p.arp_swing } : null };
}
/** The effects at the end, in a row. Whatever is turned all the way down is not there. A moved one always is. */
function finish(p: Record<string, number>, from: string, moved: (id: string) => boolean = () => false): Graph {
  const l: Brick[] = [], on = (id: string) => p[id] > 0 || moved(id);
  if (on('drive')) l.push(b('drv', 'shape', { type: p.drive_type, drive: p.drive * 36, out: -p.drive * 16, mix: 1 }));
  if (p.eq_low || p.eq_mid || p.eq_high || ['eq_low', 'eq_mid', 'eq_high'].some(moved)) l.push(b('eq', 'eq', { low: p.eq_low, mid: p.eq_mid, midf: p.eq_midf, high: p.eq_high }));
  if (on('cho')) l.push(b('cho', 'chorus', { mix: p.cho, rate: p.cho_rate, depth: p.cho_depth, time: p.cho_time, back: p.cho_back })); if (on('pha')) l.push(b('pha', 'phaser', { mix: p.pha, rate: p.pha_rate, back: p.pha_back }));
  if (on('echo')) l.push(b('echo', 'delay', { mix: p.echo, sync: p.echo_sync, time: p.echo_time, back: p.echo_back, ping: p.echo_ping, high: p.echo_tone })); if (on('room')) l.push(b('room', 'reverb', { mix: p.room, decay: p.room_time, size: p.room_size, damp: p.room_damp }));
  if (on('press')) l.push(b('press', 'comp', { threshold: -8 - p.press * 26, ratio: 2 + p.press * 6, attack: 12, release: 140, makeup: p.press * 11 }));
  l.push(b('out', 'out', { level: p.level })); return { bricks: l, cables: l.map((x, i) => join(i ? l[i - 1].id : from, x.id)) };
}
const FINISH_REACH: Record<string, [string, string][]> = { drive: [['drv', 'drive']], cho: [['cho', 'mix']], cho_rate: [['cho', 'rate']], pha: [['pha', 'mix']], echo: [['echo', 'mix']], echo_back: [['echo', 'back']], room: [['room', 'mix']], level: [['out', 'level']] };
const envKnobs = (id: string, def: [number, number, number, number]): Param[] => [P(`${id}_a`, 'Attack', 0.001, 12, def[0], secs), P(`${id}_d`, 'Decay', 0.002, 20, def[1], secs), P(`${id}_s`, 'Sustain', 0, 1, def[2], pct), P(`${id}_r`, 'Release', 0.002, 20, def[3], secs), P(`${id}_c`, 'Curve', 0, 1, 0.5, pct)];
const envIds = (id: string) => ['a', 'd', 's', 'r', 'c'].map((x) => `${id}_${x}`);
const env = (id: string, p: Record<string, number>, from = id) => b(id, 'env', { a: p[`${from}_a`], d: p[`${from}_d`], s: p[`${from}_s`], r: p[`${from}_r`], curve: p[`${from}_c`] });
/** The loudness envelope with the touch of the key in it. */
const loud = (p: Record<string, number>, id = 'e1'): { brick: Brick; cables: Cable[] } => { const e = env(id, p); e.p.amount = 1 - (p.touch ?? 0.6); return { brick: e, cables: [join('note', id, 'amount', p.touch ?? 0.6, 1)] }; };
const TOUCH = P('touch', 'Touch', 0, 1, 0.6, pct);

/* ---------- Wave synth ---------- */
const oscKnobs = (x: string, on: number): Param[] => [onOff(`${x}_on`, 'On', on), P(`${x}_table`, 'Table', 0, 999, 0, { digits: 0, still: true }), P(`${x}_pos`, 'Position', 0, 1, 0.66, pct), P(`${x}_semi`, 'Pitch', -36, 36, 0, semi), P(`${x}_fine`, 'Fine', -100, 100, 0, cent), pick(`${x}_warp`, 'Warp', WARPS), P(`${x}_amt`, 'Amount', 0, 1, 0, pct), P(`${x}_uni`, 'Voices', 1, 16, 1, { digits: 0, still: true }), P(`${x}_det`, 'Detune', 0, 1, 0.25, pct), P(`${x}_wide`, 'Width', 0, 1, 0.7, pct), P(`${x}_level`, 'Level', 0, 1, 0.7, pct), P(`${x}_pan`, 'Pan', -1, 1, 0, { scale: 100 }), P(`${x}_rand`, 'Random', 0, 1, 1, pct), P(`${x}_fm`, x === 'a' ? 'Bend by B' : 'Bend by sub', 0, 1, 0, pct)];
const filterKnobs = (x: string, type: number): Param[] => [pick(`${x}_type`, 'Kind', ['Off', ...FILTERS], type), P(`${x}_freq`, 'Cutoff', 20, 20000, 8000, Hz), P(`${x}_res`, 'Resonance', 0, 1, 0.1, pct), P(`${x}_drive`, 'Drive', 0, 1, 0, pct), P(`${x}_key`, 'Follow keys', 0, 1, 0.3, pct), P(`${x}_shape`, 'Shape', 0, 1, 0.3, pct), P(`${x}_mix`, 'Mix', 0, 1, 1, pct)];
const lfoKnobs = (x: string, rate: number): Param[] => [pick(`${x}_shape`, 'Wave', WAVES), P(`${x}_rate`, 'Rate', 0.01, 60, rate, { unit: ' Hz', log: true, digits: 2 }), pick(`${x}_sync`, 'In time', TIMES), pick(`${x}_mode`, 'Starts', ['Always runs', 'With each note', 'Once']), P(`${x}_fade`, 'Fade in', 0, 8, 0, { unit: ' s', digits: 2 }), P(`${x}_phase`, 'Phase', 0, 1, 0, pct), pick(`${x}_way`, 'Goes', ['Both ways', 'Up only'])];
const lfo = (id: string, p: Record<string, number>, own?: Own) => b(id, 'lfo', { shape: p[`${id}_shape`], rate: p[`${id}_rate`], sync: p[`${id}_sync`], mode: p[`${id}_mode`], fade: p[`${id}_fade`], phase: p[`${id}_phase`], way: p[`${id}_way`] }, { row: own?.rows?.[id] });
export const FROM: Record<string, string> = { e2: 'Envelope 2', e3: 'Envelope 3', l1: 'Swing 1', l2: 'Swing 2', l3: 'Swing 3', row: 'Step row', touch: 'Touch', key: 'Key', chance: 'By chance', wheel: 'Mod wheel', m1: 'Knob 1', m2: 'Knob 2', m3: 'Knob 3', m4: 'Knob 4' };
const FROM_BRICK: Record<string, [string, number]> = { e2: ['e2', 0], e3: ['e3', 0], l1: ['l1', 0], l2: ['l2', 0], l3: ['l3', 0], row: ['row', 0], key: ['note', 0], touch: ['note', 1], chance: ['note', 3], wheel: ['note', 4], m1: ['m1', 0], m2: ['m2', 0], m3: ['m3', 0], m4: ['m4', 0] };
const KNOBS4 = [1, 2, 3, 4].map((i) => P(`m${i}`, `Knob ${i}`, 0, 1, 0, pct));
const straight = (brick: string, x: string, ids: string[]): Record<string, [string, string][]> => Object.fromEntries(ids.map((id) => [`${x}_${id}`, [[brick, id]]]));
const WAVE_REACH: Record<string, [string, string][]> = {
  pitch: [['a', 'semi'], ['b', 'semi'], ['sub', 'semi']], ...straight('a', 'a', ['pos', 'semi', 'fine', 'amt', 'det', 'wide', 'level', 'pan', 'fm']), ...straight('b', 'b', ['pos', 'semi', 'fine', 'amt', 'det', 'wide', 'level', 'pan', 'fm']), sub_level: [['sub', 'level']], nz_level: [['nz', 'level']], nz_tone: [['nz', 'tone']],
  ...straight('f1', 'f1', ['freq', 'res', 'drive', 'shape', 'mix']), ...straight('f2', 'f2', ['freq', 'res', 'drive', 'shape', 'mix']), amp: [['amp', 'gain']], pan: [['amp', 'pan']], l1_rate: [['l1', 'rate']], l2_rate: [['l2', 'rate']], l3_rate: [['l3', 'rate']], e2_d: [['e2', 'd']], e1_a: [['e1', 'a']], e1_d: [['e1', 'd']], e1_r: [['e1', 'r']], ...FINISH_REACH,
};
/** Puts the movements of a list onto a graph. */
export function wired(g: Graph, own: Own | undefined, reach: Record<string, [string, string][]>): Graph {
  const has = new Set(g.bricks.map((x) => x.id)); return { ...g, cables: [...g.cables, ...(own?.mods ?? []).flatMap((m) => { const s = FROM_BRICK[m.from]; return !s || !has.has(s[0]) ? [] : (reach[m.to] ?? []).filter(([z]) => has.has(z)).map(([z, knob]) => ({ ...join(s[0], z, knob, m.amt, s[1]), id: `${m.id}:${z}.${knob}` })); })] };
}
const used = (own: Own | undefined) => new Set([...(own?.mods ?? []).flatMap((m) => [m.from, m.to]), ...(own?.moving ?? []), ...(own?.kept ?? [])]);
const wave: Inst = {
  name: 'Wave synth', hue: 'green', about: 'Two rows of waves, two filters, and everything can move everything',
  params: [...oscKnobs('a', 1), ...oscKnobs('b', 0), pick('sub_shape', 'Wave', ['Sine', 'Triangle', 'Ramp', 'Square']), P('sub_oct', 'Octave', -3, 1, -1, { digits: 0 }), P('sub_level', 'Level', 0, 1, 0, pct), pick('nz_type', 'Kind', NOISES), P('nz_level', 'Level', 0, 1, 0, pct), P('nz_tone', 'Tone', 60, 20000, 20000, Hz), P('nz_rate', 'Density', 1, 12000, 200, { unit: '/s', log: true, digits: 0 }),
    ...filterKnobs('f1', 2), ...filterKnobs('f2', 0), pick('route', 'Sound goes', ['Through both filters', 'A to 1, B to 2', 'Through each alone', 'B past the filters']), ...envKnobs('e1', [0.005, 0.4, 0.8, 0.25]), TOUCH, ...envKnobs('e2', [0.005, 0.5, 0, 0.3]), ...envKnobs('e3', [0.5, 0.8, 0.5, 0.5]), ...lfoKnobs('l1', 0.5), ...lfoKnobs('l2', 5), ...lfoKnobs('l3', 0.1),
    pick('row_rate', 'Each step', TIMES.slice(1), 12), P('row_count', 'Steps', 1, 32, 16, { digits: 0 }), P('row_glide', 'Glide', 0, 1, 0, pct), ...KNOBS4, ...PLAYING, ...FINISH],
  sections: [{ name: 'Wave A', face: 'wave', of: 'a', on: 'a_on', ids: ['a_table', 'a_pos', 'a_warp', 'a_amt', 'a_semi', 'a_fine', 'a_uni', 'a_det', 'a_wide', 'a_level', 'a_pan', 'a_rand', 'a_fm'] }, { name: 'Wave B', face: 'wave', of: 'b', on: 'b_on', ids: ['b_table', 'b_pos', 'b_warp', 'b_amt', 'b_semi', 'b_fine', 'b_uni', 'b_det', 'b_wide', 'b_level', 'b_pan', 'b_rand', 'b_fm'] }, { name: 'Sub and noise', ids: ['sub_shape', 'sub_oct', 'sub_level', 'nz_type', 'nz_level', 'nz_tone', 'nz_rate'] },
    { name: 'Filter 1', face: 'filter', of: 'f1', ids: ['f1_type', 'f1_freq', 'f1_res', 'f1_drive', 'f1_key', 'f1_shape', 'f1_mix', 'route'] }, { name: 'Filter 2', face: 'filter', of: 'f2', ids: ['f2_type', 'f2_freq', 'f2_res', 'f2_drive', 'f2_key', 'f2_shape', 'f2_mix'] }, { name: 'Loudness', face: 'env', of: 'e1', ids: [...envIds('e1'), 'touch'] }, { name: 'Envelope 2', face: 'env', of: 'e2', ids: envIds('e2') }, { name: 'Envelope 3', face: 'env', of: 'e3', ids: envIds('e3') },
    ...['l1', 'l2', 'l3'].map((x, i): Section => ({ name: `Swing ${i + 1}`, face: 'lfo', of: x, ids: ['shape', 'rate', 'sync', 'mode', 'fade', 'phase', 'way'].map((k) => `${x}_${k}`) })), { name: 'Step row', face: 'steps', of: 'row', ids: ['row_rate', 'row_count', 'row_glide'] }, { name: 'Movements', face: 'mods', ids: ['m1', 'm2', 'm3', 'm4'] }, ...SHARED],
  from: FROM, reach: WAVE_REACH,
  sound: (p, own) => {
    const on = used(own), bricks: Brick[] = [b('note', 'note')], cables: Cable[] = [], osc = (x: string): Brick => b(x, 'wave', { table: p[`${x}_table`], pos: p[`${x}_pos`], semi: p[`${x}_semi`], fine: p[`${x}_fine`], warp: p[`${x}_warp`], amt: p[`${x}_amt`], uni: p[`${x}_uni`], det: p[`${x}_det`], wide: p[`${x}_wide`], rand: p[`${x}_rand`], level: p[`${x}_level`], pan: p[`${x}_pan`], fm: p[`${x}_fm`] });
    const A = p.a_on > 0.5, Bee = p.b_on > 0.5, S = p.sub_level > 0 || on.has('sub_level') || p.b_fm > 0, N = p.nz_level > 0 || on.has('nz_level');
    if (A) bricks.push(osc('a')); if (Bee) bricks.push(osc('b')); if (S) bricks.push(b('sub', 'wave', { table: 0, pos: p.sub_shape / 3, semi: p.sub_oct * 12, uni: 1, rand: 0, level: p.sub_level })); if (N) bricks.push(b('nz', 'noise', { type: p.nz_type, level: p.nz_level, tone: p.nz_tone, rate: p.nz_rate }));
    if (A && Bee && (p.a_fm > 0 || on.has('a_fm'))) cables.push(join('b', 'a')); if (Bee && S && (p.b_fm > 0 || on.has('b_fm'))) cables.push(join('sub', 'b'));
    const F = (x: string) => p[`${x}_type`] > 0.5, filter = (x: string) => bricks.push(b(x, 'filter', { type: p[`${x}_type`] - 1, freq: p[`${x}_freq`], res: p[`${x}_res`], drive: p[`${x}_drive`], key: p[`${x}_key`], shape: p[`${x}_shape`], mix: p[`${x}_mix`] })); if (F('f1')) filter('f1'); if (F('f2')) filter('f2'); bricks.push(b('amp', 'amp', { gain: 0 }));
    /* A wave that only bends another is not heard itself, so its level has no say in that. */ const only = (x: string, lv: string, fm: string) => { if (p[lv] || on.has(lv) || !(p[fm] > 0 || on.has(fm))) return false; const w = bricks.find((q) => q.id === x); if (w) w.p.level = 1; return true; }, src = { a: A, b: Bee && !only('b', 'b_level', 'a_fm'), sub: S && !only('sub', 'sub_level', 'b_fm'), nz: N }, way = Math.round(p.route), one = F('f1') ? 'f1' : F('f2') ? 'f2' : 'amp', two = F('f2') ? 'f2' : 'amp';
    for (const [x, there] of Object.entries(src)) { if (!there) continue; if (way === 0) cables.push(join(x, one)); else if (way === 1) cables.push(join(x, x === 'b' || x === 'nz' ? two : F('f1') ? 'f1' : 'amp')); else if (way === 2) { if (F('f1')) cables.push(join(x, 'f1')); if (F('f2')) cables.push(join(x, 'f2')); if (!F('f1') && !F('f2')) cables.push(join(x, 'amp')); } else cables.push(join(x, x === 'b' ? 'amp' : one)); }
    if (F('f1')) cables.push(join('f1', (way === 0 || way === 3) && F('f2') ? 'f2' : 'amp')); if (F('f2')) cables.push(join('f2', 'amp'));
    const e = loud(p); bricks.push(e.brick); cables.push(...e.cables, join('e1', 'amp', 'gain')); for (const x of ['e2', 'e3']) if (on.has(x)) bricks.push(env(x, p)); for (const x of ['l1', 'l2', 'l3']) if (on.has(x)) bricks.push(lfo(x, p, own)); if (on.has('row')) bricks.push(b('row', 'steps', { rate: p.row_rate, count: p.row_count, glide: p.row_glide }, { row: own?.rows?.row })); for (const x of ['m1', 'm2', 'm3', 'm4']) if (on.has(x)) bricks.push(b(x, 'macro', { value: p[x] }));
    const end = finish(p, 'amp', (id) => on.has(id)); return { graph: wired({ bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, own, WAVE_REACH), play: playOf(p) };
  },
};

/* ---------- FM synth ---------- */
/** Which sine bends which, from 4 down to 1, and which ones are heard. */
export const WAYS: { name: string; bends: [number, number][]; heard: number[] }[] = [
  { name: '4 into 3 into 2 into 1', bends: [[4, 3], [3, 2], [2, 1]], heard: [1] }, { name: '3 and 4 into 2 into 1', bends: [[4, 2], [3, 2], [2, 1]], heard: [1] }, { name: '4 into 3, and 2, into 1', bends: [[4, 3], [3, 1], [2, 1]], heard: [1] }, { name: '4 into 2 and 3, into 1', bends: [[4, 3], [4, 2], [3, 1], [2, 1]], heard: [1] },
  { name: 'Two pairs', bends: [[4, 3], [2, 1]], heard: [1, 3] }, { name: '4 into all three', bends: [[4, 3], [4, 2], [4, 1]], heard: [1, 2, 3] }, { name: 'One pair, two alone', bends: [[4, 3]], heard: [1, 2, 3] }, { name: 'All alone', bends: [], heard: [1, 2, 3, 4] }, { name: 'All into 1', bends: [[4, 1], [3, 1], [2, 1]], heard: [1] },
];
const opKnobs = (i: number, d: [number, number]): Param[] => [P(`o${i}_ratio`, 'Ratio', 0.125, 24, d[0], { log: true, digits: 3 }), P(`o${i}_fine`, 'Fine', -100, 100, 0, cent), P(`o${i}_level`, 'Level', 0, 1, d[1], pct), pick(`o${i}_shape`, 'Wave', OPS), ...envKnobs(`o${i}`, [0.002, 0.8, 0.6, 0.3]), P(`o${i}_touch`, 'Touch', 0, 1, 0.3, pct), onOff(`o${i}_fixed`, 'Fixed pitch'), P(`o${i}_hz`, 'Fixed at', 0.1, 12000, 200, Hz)];
const FM_REACH: Record<string, [string, string][]> = { ...Object.fromEntries([1, 2, 3, 4].flatMap((i) => [[`o${i}_level`, [[`v${i}`, 'gain']]], [`o${i}_ratio`, [[`o${i}`, 'ratio']]], [`o${i}_fine`, [[`o${i}`, 'fine']]]])) as Record<string, [string, string][]>, bright: [1, 2, 3, 4].map((i) => [`o${i}`, 'depth'] as [string, string]), back: [['o4', 'back']], f1_freq: [['f1', 'freq']], f1_res: [['f1', 'res']], pan: [['amp', 'pan']], amp: [['amp', 'gain']], ...FINISH_REACH };
const fm: Inst = {
  name: 'FM synth', hue: 'blue', about: 'Four sines that bend each other: electric pianos, bells and hard basses',
  params: [pick('algo', 'Wiring', WAYS.map((w) => w.name), 4), P('bright', 'Bend', 0, 1, 0.4, pct), P('back', 'Feedback', 0, 1, 0, pct), ...opKnobs(1, [1, 0.8]), ...opKnobs(2, [1, 0.5]), ...opKnobs(3, [1, 0]), ...opKnobs(4, [1, 0]), ...filterKnobs('f1', 0), ...envKnobs('e2', [0.005, 0.5, 0, 0.3]), P('f_env', 'Filter by envelope', -1, 1, 0, pct), P('vib', 'Vibrato', 0, 1, 0, pct), ...lfoKnobs('l1', 5), ...lfoKnobs('l2', 0.3), ...KNOBS4, ...PLAYING, ...FINISH],
  sections: [{ name: 'Wiring', face: 'ops', ids: ['algo', 'bright', 'back', 'vib'] }, ...[1, 2, 3, 4].map((i): Section => ({ name: `Sine ${i}`, face: 'env', of: `o${i}`, ids: ['ratio', 'fine', 'level', 'shape', 'a', 'd', 's', 'r', 'c', 'touch', 'fixed', 'hz'].map((k) => `o${i}_${k}`) })), { name: 'Filter', face: 'filter', of: 'f1', ids: ['f1_type', 'f1_freq', 'f1_res', 'f1_drive', 'f1_key', 'f1_shape', 'f1_mix', 'f_env'] }, { name: 'Envelope 2', face: 'env', of: 'e2', ids: envIds('e2') }, ...['l1', 'l2'].map((x, i): Section => ({ name: `Swing ${i + 1}`, face: 'lfo', of: x, ids: ['shape', 'rate', 'sync', 'mode', 'fade', 'phase', 'way'].map((k) => `${x}_${k}`) })), { name: 'Movements', face: 'mods', ids: ['m1', 'm2', 'm3', 'm4'] }, ...SHARED],
  from: Object.fromEntries(Object.entries(FROM).filter(([k]) => !['e3', 'l3', 'row'].includes(k))), reach: FM_REACH,
  sound: (p, own) => {
    const on = used(own), V = p.vib > 0 || on.has('vib'), E = !!p.f_env || on.has('f_env'), w = WAYS[Math.round(p.algo)] ?? WAYS[4], need = new Set([...w.heard, ...w.bends.flat()]), bricks: Brick[] = [b('note', 'note'), b('amp', 'amp', { gain: 1 })], cables: Cable[] = [];
    for (const i of [1, 2, 3, 4]) { if (!need.has(i)) continue; const t = p[`o${i}_touch`], e = env(`e_${i}`, p, `o${i}`); e.p.amount = 1 - t; bricks.push(b(`o${i}`, 'op', { ratio: p[`o${i}_ratio`], fine: p[`o${i}_fine`], level: 1, shape: p[`o${i}_shape`], depth: p.bright, back: i === 4 ? p.back : 0, fixed: p[`o${i}_fixed`], hz: p[`o${i}_hz`] }), b(`v${i}`, 'amp', { gain: 0 }), e); cables.push(join('note', `e_${i}`, 'amount', t, 1), join(`o${i}`, `v${i}`), join(`e_${i}`, `v${i}`, 'gain', p[`o${i}_level`])); if (V) cables.push(join('l1', `o${i}`, 'fine', p.vib * 0.5)); }
    for (const [from, to] of w.bends) cables.push(join(`v${from}`, `o${to}`)); const F = p.f1_type > 0.5; if (F) bricks.push(b('f1', 'filter', { type: p.f1_type - 1, freq: p.f1_freq, res: p.f1_res, drive: p.f1_drive, key: p.f1_key, shape: p.f1_shape, mix: p.f1_mix })); for (const i of w.heard) cables.push(join(`v${i}`, F ? 'f1' : 'amp', 0, 0.9 / Math.sqrt(w.heard.length))); if (F) cables.push(join('f1', 'amp'));
    if (E && F) cables.push(join('e2', 'f1', 'freq', p.f_env)); if (on.has('e2') || (E && F)) bricks.push(env('e2', p)); if (on.has('l1') || V) bricks.push(lfo('l1', p, own)); if (on.has('l2')) bricks.push(lfo('l2', p, own)); for (const x of ['m1', 'm2', 'm3', 'm4']) if (on.has(x)) bricks.push(b(x, 'macro', { value: p[x] }));
    const end = finish(p, 'amp', (id) => on.has(id)); return { graph: wired({ bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, own, FM_REACH), play: playOf(p) };
  },
};

/* ---------- Strings that are plucked, things that are struck ---------- */
const string: Inst = {
  name: 'Strings', hue: 'yellow', about: 'Guitars, harps, basses and bows, worked out from the string itself',
  params: [P('ring', 'Ring', 0.05, 20, 4, { unit: ' s', log: true, digits: 2 }), P('bright', 'Bright', 0, 1, 0.65, pct), P('pick', 'Pluck place', 0.02, 0.5, 0.18, pct), P('hard', 'Pick', 0, 1, 0.6, pct), P('stiff', 'Stiffness', 0, 1, 0, pct), P('hold', 'Bow', 0, 1, 0, pct), P('body', 'Body', 0, 1, 0.35, pct), P('two', 'Second string', 0, 1, 0, pct), P('two_semi', 'Tuned', -24, 24, 0, semi), P('two_fine', 'Apart', 0, 40, 6, cent), P('wide', 'Width', 0, 1, 0.5, pct), P('damp', 'Muted', 0, 1, 0, pct), P('vib', 'Vibrato', 0, 1, 0, pct), P('vib_rate', 'Speed', 0.5, 12, 5, { unit: ' Hz', digits: 1 }), ...filterKnobs('f1', 0), ...envKnobs('e1', [0.001, 4, 1, 0.4]), TOUCH, ...PLAYING, ...FINISH],
  sections: [{ name: 'String', ids: ['ring', 'bright', 'pick', 'hard', 'stiff', 'hold', 'body', 'damp'] }, { name: 'Second string', ids: ['two', 'two_semi', 'two_fine', 'wide', 'vib', 'vib_rate'] }, { name: 'Filter', face: 'filter', of: 'f1', ids: ['f1_type', 'f1_freq', 'f1_res', 'f1_drive', 'f1_key', 'f1_shape', 'f1_mix'] }, { name: 'Loudness', face: 'env', of: 'e1', ids: [...envIds('e1'), 'touch'] }, ...SHARED],
  sound: (p, own) => {
    const on = used(own), two = p.two > 0 || on.has('two'), vib = p.vib > 0 || on.has('vib'), knobs = { decay: p.ring * (1 - p.damp * 0.96), bright: p.bright * (1 - p.damp * 0.6), pick: p.pick, hard: p.hard, stiff: p.stiff, hold: p.hold, body: p.body }, e = loud(p), F = p.f1_type > 0.5, goal = F ? 'f1' : 'amp', bricks: Brick[] = [b('note', 'note'), b('s1', 'string', { ...knobs, level: 0.85 }), b('amp', 'amp', { gain: 0 }), e.brick], cables = [...e.cables, join('e1', 'amp', 'gain')];
    if (two) { bricks.push(b('s2', 'string', { ...knobs, level: p.two * 0.85 }), b('p1', 'amp', { pan: -p.wide * 0.7 }), b('p2', 'amp', { pan: p.wide * 0.7 })); cables.push(join('s1', 'p1'), join('s2', 'p2'), join('p1', goal), join('p2', goal)); } else cables.push(join('s1', goal));
    if (F) { bricks.push(b('f1', 'filter', { type: p.f1_type - 1, freq: p.f1_freq, res: p.f1_res, drive: p.f1_drive, key: p.f1_key, shape: p.f1_shape, mix: p.f1_mix })); cables.push(join('f1', 'amp')); }
    if (two || vib) { bricks.forEach((x) => { if (x.k === 'string') Object.assign(x.p, x.id === 's2' ? { semi: p.two_semi, fine: p.two_fine } : { semi: 0, fine: 0 }); }); if (vib) { bricks.push(b('l1', 'lfo', { rate: p.vib_rate, mode: 1, fade: 0.35 })); cables.push(join('l1', 's1', 'fine', p.vib * 0.35)); if (two) cables.push(join('l1', 's2', 'fine', p.vib * 0.35)); } }
    const end = finish(p, 'amp', (id) => on.has(id)); return { graph: { bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, play: playOf(p) };
  },
};
const bell: Inst = {
  name: 'Mallets and bells', hue: 'yellow', about: 'Wood, metal, glass and skin, struck by a mallet',
  params: [pick('body', 'Body', BODIES), P('ring', 'Ring', 0.03, 20, 2, { unit: ' s', log: true, digits: 2 }), P('bright', 'Bright', 0, 1, 0.5, pct), P('hard', 'Mallet', 0, 1, 0.55, pct), P('spread', 'Tones', 0, 1, 0.5, pct), P('wide', 'Width', 0, 1, 0.4, pct), P('after', 'Rings on', 0, 1, 1, pct), P('stick', 'Stick noise', 0, 1, 0.1, pct), P('two', 'Second body', 0, 1, 0, pct), pick('two_body', 'Body', BODIES, 7), P('two_semi', 'Tuned', -24, 36, 12, semi), P('trem', 'Tremolo', 0, 1, 0, pct), P('trem_rate', 'Speed', 0.5, 12, 5, { unit: ' Hz', digits: 1 }), ...filterKnobs('f1', 0), ...envKnobs('e1', [0.001, 4, 1, 4]), TOUCH, ...PLAYING, ...FINISH],
  sections: [{ name: 'Body', ids: ['body', 'ring', 'bright', 'hard', 'spread', 'wide', 'after', 'stick'] }, { name: 'Second body', ids: ['two', 'two_body', 'two_semi', 'trem', 'trem_rate'] }, { name: 'Filter', face: 'filter', of: 'f1', ids: ['f1_type', 'f1_freq', 'f1_res', 'f1_drive', 'f1_key', 'f1_shape', 'f1_mix'] }, { name: 'Loudness', face: 'env', of: 'e1', ids: [...envIds('e1'), 'touch'] }, ...SHARED],
  sound: (p, own) => {
    const on = used(own), is = (id: string) => p[id] > 0 || on.has(id), knobs = { decay: p.ring, bright: p.bright, hard: p.hard, spread: p.spread, wide: p.wide, ring: p.after }, e = loud(p), F = p.f1_type > 0.5, goal = F ? 'f1' : 'amp', bricks: Brick[] = [b('note', 'note'), b('b1', 'bell', { ...knobs, body: p.body, level: 0.85 }), b('amp', 'amp', { gain: 0 }), e.brick], cables = [...e.cables, join('e1', 'amp', 'gain'), join('b1', goal)];
    if (is('two')) { bricks.push(b('b2', 'bell', { ...knobs, body: p.two_body, semi: p.two_semi, level: p.two * 0.8 })); cables.push(join('b2', goal)); } if (is('stick')) { bricks.push(b('nz', 'noise', { type: 1, level: 0, tone: 2500 + p.hard * 9000 }), b('e_n', 'env', { a: 0.001, d: 0.025, s: 0, r: 0.02 })); cables.push(join('e_n', 'nz', 'level', p.stick * 0.5), join('nz', goal)); }
    if (F) { bricks.push(b('f1', 'filter', { type: p.f1_type - 1, freq: p.f1_freq, res: p.f1_res, drive: p.f1_drive, key: p.f1_key, shape: p.f1_shape, mix: p.f1_mix })); cables.push(join('f1', 'amp')); } let last = 'amp'; if (is('trem')) { bricks.push(b('trm', 'amp', { gain: 1 - p.trem / 2 }), b('l1', 'lfo', { rate: p.trem_rate })); cables.push(join('amp', 'trm'), join('l1', 'trm', 'gain', p.trem / 2)); last = 'trm'; }
    const end = finish(p, last, (id) => on.has(id)); return { graph: { bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, play: playOf(p) };
  },
};
const organ: Inst = {
  name: 'Organ', hue: 'red', about: 'Nine drawbars and a turning speaker',
  params: [...PARTS.bars.params.map((q) => ({ ...q, id: q.id === 'click' ? 'click' : q.id })), P('perc', 'Percussion', 0, 1, 0, pct), pick('perc_tone', 'Percussion on', ['Second', 'Third']), P('perc_d', 'Its length', 0.05, 2, 0.35, secs), pick('spin', 'Speaker', ['Still', 'Slow', 'Fast'], 1), P('spin_depth', 'Turning', 0, 1, 0.6, pct), ...envKnobs('e1', [0.003, 0.2, 1, 0.05]), P('touch', 'Touch', 0, 1, 0, pct), ...PLAYING, ...FINISH],
  sections: [{ name: 'Drawbars', face: 'bars', ids: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'] }, { name: 'Percussion and speaker', ids: ['click', 'perc', 'perc_tone', 'perc_d', 'spin', 'spin_depth'] }, { name: 'Loudness', face: 'env', of: 'e1', ids: [...envIds('e1'), 'touch'] }, ...SHARED],
  sound: (p, own) => {
    const on = used(own), e = loud(p), bricks: Brick[] = [b('note', 'note'), b('bars', 'bars', Object.fromEntries([...Array(9)].map((_, i) => [`b${i}`, p[`b${i}`] ** 1.5]).concat([['click', p.click]]))), b('amp', 'amp', { gain: 0 }), e.brick], cables = [...e.cables, join('e1', 'amp', 'gain'), join('bars', 'amp')];
    if (p.perc > 0 || on.has('perc')) { bricks.push(b('pc', 'op', { ratio: p.perc_tone > 0.5 ? 3 : 2, level: 0 }), b('e_p', 'env', { a: 0.001, d: p.perc_d, s: 0, r: 0.05 })); cables.push(join('e_p', 'pc', 'level', p.perc * 0.5), join('pc', 'amp')); }
    let last = 'amp'; const spin = Math.round(p.spin); if (spin) { const rate = spin > 1 ? 6.7 : 0.8; bricks.push(b('horn', 'chorus', { rate, depth: 0.28 * p.spin_depth, time: 2.2, wide: 1, mix: 0.45 }), b('l1', 'lfo', { rate }), b('spk', 'amp', { gain: 1 - 0.25 * p.spin_depth })); cables.push(join('amp', 'horn'), join('horn', 'spk'), join('l1', 'spk', 'gain', 0.22 * p.spin_depth), join('l1', 'spk', 'pan', 0.3 * p.spin_depth)); last = 'spk'; }
    const end = finish(p, last, (id) => on.has(id)); return { graph: { bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, play: playOf(p) };
  },
};

/* ---------- Sampler ---------- */
const sampler: Inst = {
  name: 'Sampler', hue: 'red', about: 'Any sound across the keys, whole or in grains',
  params: [pick('how', 'Plays it', ['Whole', 'In grains']), P('start', 'Start', 0, 0.99, 0, pct), pick('loop', 'Loop', ['As recorded', 'Off', 'On']), onOff('back', 'Backwards'), onOff('keys', 'Follow keys', 1), P('pos', 'Place', 0, 1, 0.2, pct), P('spray', 'Scatter', 0, 1, 0.08, pct), P('size', 'Size', 8, 600, 110, ms), P('rate', 'Density', 1, 120, 30, { unit: '/s', log: true, digits: 0 }), P('loose', 'Pitch spread', 0, 1, 0, pct), P('wide', 'Width', 0, 1, 0.8, pct), P('drift', 'Travel', -2, 2, 0, pct), ...filterKnobs('f1', 0), P('f_env', 'Filter by envelope', -1, 1, 0, pct), ...envKnobs('e1', [0.002, 0.5, 1, 0.2]), TOUCH, ...envKnobs('e2', [0.005, 0.5, 0, 0.3]), P('vib', 'Vibrato', 0, 1, 0, pct), P('vib_rate', 'Speed', 0.5, 12, 5, { unit: ' Hz', digits: 1 }), ...PLAYING, ...FINISH],
  sections: [{ name: 'Sound', face: 'zones', ids: ['how', 'start', 'loop', 'back', 'keys', 'vib', 'vib_rate'] }, { name: 'Grains', ids: ['pos', 'spray', 'size', 'rate', 'loose', 'wide', 'drift'] }, { name: 'Filter', face: 'filter', of: 'f1', ids: ['f1_type', 'f1_freq', 'f1_res', 'f1_drive', 'f1_key', 'f1_shape', 'f1_mix', 'f_env'] }, { name: 'Loudness', face: 'env', of: 'e1', ids: [...envIds('e1'), 'touch'] }, { name: 'Envelope 2', face: 'env', of: 'e2', ids: envIds('e2') }, ...SHARED],
  sound: (p, own) => {
    const on = used(own), e = loud(p), F = p.f1_type > 0.5, grains = p.how > 0.5, bricks: Brick[] = [b('note', 'note'), grains ? b('smp', 'grain', { pos: p.pos, spray: p.spray, size: p.size, rate: p.rate, loose: p.loose, wide: p.wide, back: p.back, drift: p.drift, key: p.keys }) : b('smp', 'sample', { start: p.start, loop: p.loop, back: p.back, key: p.keys, vel: 0 }), b('amp', 'amp', { gain: 0 }), e.brick], cables = [...e.cables, join('e1', 'amp', 'gain'), join('smp', F ? 'f1' : 'amp')];
    if (F) { bricks.push(b('f1', 'filter', { type: p.f1_type - 1, freq: p.f1_freq, res: p.f1_res, drive: p.f1_drive, key: p.f1_key, shape: p.f1_shape, mix: p.f1_mix })); cables.push(join('f1', 'amp')); if (p.f_env || on.has('f_env')) { bricks.push(env('e2', p)); cables.push(join('e2', 'f1', 'freq', p.f_env)); } } if (p.vib > 0 || on.has('vib')) { bricks.push(b('l1', 'lfo', { rate: p.vib_rate, mode: 1, fade: 0.3 })); cables.push(join('l1', 'smp', 'semi', p.vib * 0.01)); }
    const end = finish(p, 'amp', (id) => on.has(id)); return { graph: { bricks: [...bricks, ...end.bricks], cables: [...cables, ...end.cables] }, play: playOf(p) };
  },
};

/* ---------- Drums ---------- */
export const DRUMS = ['Kick', 'Deep kick', 'Hard kick', 'Snare', 'Tight snare', 'Side stick', 'Clap', 'Closed hat', 'Open hat', 'Ride', 'Crash', 'Tom', 'Conga', 'Cowbell', 'Claves', 'Shaker', 'Tambourine', 'Snap', 'Zap', 'Hiss', 'Triangle', 'Wood block', 'Tabla, high', 'Tabla, low', 'Dhol', 'Hand cymbals', 'Own sound'];
/** What sits on the sixteen pads to begin with, on the keys that drum files use. */
const KIT = [0, 5, 3, 6, 4, 11, 7, 11, 7, 11, 8, 11, 11, 10, 11, 9], KIT_TUNE = [0, 0, 0, 0, 0, -9, 0, -6, 0, -3, 0, 0, 3, 0, 7, 0];
export const PADS = 16, FIRST = 36;
/** What the sixteen pads are called. Several of one kind are told apart by how high they are. */
export function padNames(p: Record<string, number>, own?: { names?: Record<string, string>; zones?: { id: string; name: string }[] }): string[] {
  const kind = (i: number) => Math.round(p[`p${i}_kind`]), tune = (i: number) => p[`p${i}_tune`] ?? 0, all = Array.from({ length: PADS }, (_, i) => i), given = (i: number) => own?.names?.[`p${i}`] ?? own?.zones?.find((z) => z.id === `p${i}` && kind(i) === DRUMS.length - 1)?.name;
  return all.map((i) => { const g = given(i), n = DRUMS[kind(i)]; if (g) return g; const same = all.filter((k) => kind(k) === kind(i) && !given(k)).sort((a, c) => tune(a) - tune(c) || a - c), at = same.indexOf(i), low = n.toLowerCase(); if (same.length < 2) return n; if (tune(same[0]) === tune(same[same.length - 1])) return at ? `${n} ${at + 1}` : n; return same.length === 2 ? `${['Low', 'High'][at]} ${low}` : same.length === 3 ? `${['Low', 'Mid', 'High'][at]} ${low}` : `${n} ${at + 1}`; });
}
const padKnobs = (i: number): Param[] => [pick(`p${i}_kind`, 'Sound', DRUMS, KIT[i]), P(`p${i}_tune`, 'Tune', -24, 24, KIT_TUNE[i], semi), P(`p${i}_decay`, 'Length', 0, 1, 0.5, pct), P(`p${i}_tone`, 'Tone', 0, 1, 0.5, pct), P(`p${i}_snap`, 'Snap', 0, 1, 0.5, pct), P(`p${i}_level`, 'Level', 0, 1, 0.8, pct), P(`p${i}_pan`, 'Pan', -1, 1, 0, { scale: 100 })];
/** One octave up or down on a fixed pitch, as a share of its knob. */
const OCT = 1 / Math.log2(12000 / 0.1), oct = (n: number) => n * OCT;
/** The parts of one drum. Everything ends in `x.end`. */
function drum(x: string, kind: number, o: { tune: number; decay: number; tone: number; snap: number; level: number; pan: number }): Graph {
  const l: Brick[] = [], c: Cable[] = [], id = (s: string) => `${x}.${s}`, long = 4 ** (o.decay * 2 - 1), by = 2 ** (o.tune / 12), T = o.tone, S = o.snap; l.push(b(id('note'), 'note'), b(id('end'), 'amp', { gain: 0, pan: o.pan })); c.push(join(id('note'), id('end'), 'gain', o.level, 1));
  const goal = id('end'), dc = (s: string, d: number, a = 0.001, hold = 0) => { l.push(b(id(s), 'env', { a, d: Math.max(0.004, d), s: 0, r: Math.max(0.004, d), hold, curve: 0.6 })); return id(s); };
  const sine = (s: string, hz: number, lv: number, d: number, drop = 0, dropT = 0.04, shape = 0, to = goal, a = 0.001) => { l.push(b(id(s), 'op', { fixed: 1, hz: hz * by, level: 0, shape })); c.push(join(dc(`${s}e`, d, a), id(s), 'level', lv)); if (drop) c.push(join(dc(`${s}p`, dropT), id(s), 'hz', oct(drop))); if (to) c.push(join(id(s), to)); return id(s); };
  const hiss = (s: string, type: number, lv: number, d: number, f: [number, number, number] | null, to = goal, a = 0.001, hold = 0, rate = 200) => { l.push(b(id(s), 'noise', { type, level: 0, rate, wide: 0.4 })); c.push(join(dc(`${s}e`, d, a, hold), id(s), 'level', lv)); if (f) { l.push(b(id(`${s}f`), 'filter', { type: f[0], freq: Math.min(19000, f[1]), res: f[2] })); c.push(join(id(s), id(`${s}f`)), join(id(`${s}f`), to)); } else c.push(join(id(s), to)); return id(s); };
  const dirt = (drive: number, type = 0) => { l.push(b(id('drv'), 'shape', { type, drive, out: -drive * 0.45 })); c.push(join(id('drv'), goal)); return id('drv'); };
  /** The clang of cymbals: square waves that do not fit together. */
  const clang = (lv: number, d: number, cut: number, base = 1, hold = 0) => { const m = id('mx'); l.push(b(m, 'amp', { gain: 0 }), b(id('hp'), 'filter', { type: 3, freq: Math.min(18000, cut * (0.6 + T * 0.8)), res: 0.12 })); [205.3, 304.4, 369.6, 522.7, 540, 800].forEach((f, i) => { l.push(b(id(`q${i}`), 'op', { fixed: 1, hz: Math.min(11000, f * base * by * (1 + i * 0.7)), level: 0.32, shape: 4, back: 0.9 })); c.push(join(id(`q${i}`), id('hp'))); }); l.push(b(id('air'), 'noise', { type: 0, level: 0.35 + S * 0.3 })); c.push(join(id('air'), id('hp')), join(id('hp'), m), join(dc('me', d, 0.001, hold), m, 'gain', lv), join(m, goal)); };
  switch (DRUMS[kind]) {
    case 'Kick': { const d = dirt(3 + T * 14); sine('a', 52, 0.95, 0.32 * long, 2.2 + S * 1.6, 0.045, 0, d); hiss('n', 0, S * 0.5, 0.008, [0, 5000, 0], d); break; }
    case 'Deep kick': { const d = dirt(T * 16); sine('a', 43, 0.95, 0.95 * long, 1.6 + S * 1.2, 0.06, 0, d); hiss('n', 0, S * 0.2, 0.005, [0, 3000, 0], d); break; }
    case 'Hard kick': { const d = dirt(10 + T * 24, 1); sine('a', 50, 0.95, 0.38 * long, 3.4 + S * 2, 0.07, 0, d); hiss('n', 0, S * 0.6, 0.012, [4, 3200, 0.3], d); break; }
    case 'Snare': { sine('a', 182, 0.55, 0.11 * long, 0.8, 0.03); sine('b', 330, 0.28, 0.07 * long, 0.5, 0.02); hiss('n', 0, 0.35 + S * 0.4, 0.17 * long, [2, 900 + T * 2600, 0.15]); hiss('m', 0, S * 0.4, 0.012, [4, 4200, 0.2]); break; }
    case 'Tight snare': { sine('a', 235, 0.5, 0.06 * long, 1, 0.02); hiss('n', 3, 0.5 + S * 0.4, 0.09 * long, [3, 1600 + T * 3500, 0.2]); hiss('m', 0, S * 0.5, 0.006, null); break; }
    case 'Side stick': { sine('a', 820, 0.5, 0.022 * long, 0.4, 0.01); sine('b', 1720, 0.45, 0.016 * long, 0.2, 0.01, 5); hiss('n', 0, 0.2 + S * 0.4, 0.008, [4, 3000 + T * 3000, 0.4]); break; }
    case 'Clap': { l.push(b(id('n'), 'noise', { type: 0, level: 0, wide: 0.7 }), b(id('f'), 'filter', { type: 4, freq: 900 + T * 1300, res: 0.45 }), b(id('g'), 'filter', { type: 2, freq: 500 })); [0, 0.011, 0.022].forEach((w, i) => { l.push(b(id(`k${i}`), 'env', { delay: w, a: 0.001, d: 0.009, s: 0, r: 0.009 })); c.push(join(id(`k${i}`), id('n'), 'level', 0.5 + S * 0.4)); }); l.push(b(id('k3'), 'env', { delay: 0.031, a: 0.001, d: 0.15 * long, s: 0, r: 0.15 * long, curve: 0.7 })); c.push(join(id('k3'), id('n'), 'level', 0.75), join(id('n'), id('f')), join(id('f'), id('g'), 0, 1), join(id('g'), goal, 0, 1)); break; }
    case 'Closed hat': clang(0.95, 0.045 * long, 7600, 2); break; case 'Open hat': clang(0.85, 0.42 * long, 7200, 2, 0.02); break; case 'Ride': clang(0.5, 1.5 * long, 5200, 2.4); sine('p', 3150, 0.12 + S * 0.15, 0.5 * long, 0, 0, 0); break; case 'Crash': clang(0.85, 1.7 * long, 4200, 1.7, 0.03); hiss('n', 0, 0.3, 1.2 * long, [2, 5000, 0]); break;
    case 'Tom': { const d = dirt(2 + T * 8); sine('a', 98, 0.8, 0.34 * long, 0.7 + S, 0.07, 0, d); sine('b', 158, 0.25, 0.16 * long, 0.5, 0.05, 0, d); hiss('n', 1, S * 0.5, 0.02, [0, 2500, 0], d); break; }
    case 'Conga': sine('a', 215, 0.75, 0.22 * long, 0.35, 0.02); sine('b', 215 * 2.24, 0.16 + T * 0.2, 0.08 * long, 0.2, 0.02); hiss('n', 1, 0.15 + S * 0.5, 0.01, [4, 1800, 0.3]); break;
    case 'Cowbell': { const f = id('f'); l.push(b(f, 'filter', { type: 4, freq: 900 + T * 900, res: 0.4 })); c.push(join(f, goal)); sine('a', 540, 0.5, 0.28 * long, 0, 0, 4, f); sine('b', 800, 0.5, 0.24 * long, 0, 0, 4, f); hiss('n', 0, S * 0.3, 0.005, null); break; }
    case 'Claves': sine('a', 2450, 0.7, 0.05 * long, 0.05, 0.01); sine('b', 4000, T * 0.3, 0.02 * long); hiss('n', 0, S * 0.2, 0.003, null); break;
    case 'Shaker': hiss('n', 3, 0.7 + S * 0.3, 0.06 * long, [4, (4500 + T * 5500) * by, 0.35], goal, 0.018 * (1.2 - S)); break;
    case 'Tambourine': clang(0.45, 0.16 * long, 8500, 3.4); hiss('n', 6, 0.5 + S * 0.5, 0.12 * long, [2, 6000, 0.2], goal, 0.001, 0, 900); break;
    case 'Snap': hiss('n', 0, 0.8, 0.03 * long, [4, (1500 + T * 1600) * by, 0.62]); hiss('m', 0, 0.3 + S * 0.6, 0.004, [2, 3000, 0]); hiss('o', 1, 0.3, 0.12 * long, [4, 2100, 0.3]); break;
    case 'Zap': sine('a', 90, 0.7, 0.24 * long, 3 + S * 3, 0.09 + T * 0.12, 5); break; case 'Hiss': hiss('n', T > 0.5 ? 0 : 1, 0.8, 0.3 * long, [4, (600 + T * 7000) * by, S * 0.8]); break;
    case 'Triangle': [1, 2.41, 3.86, 5.12].forEach((r, i) => sine(`a${i}`, 1980 * r > 11500 ? 11500 : 1980 * r, 0.32 / (1 + i * (1.2 - T)), (1.8 * long) / (1 + i * 0.4))); hiss('n', 0, S * 0.2, 0.003, [2, 6000, 0]); break;
    case 'Wood block': sine('a', 760, 0.6, 0.06 * long, 0.1, 0.01); sine('b', 1190, 0.3 + T * 0.2, 0.035 * long); hiss('n', 1, S * 0.5, 0.006, [4, 2400, 0.4]); break;
    case 'Tabla, high': [[1, 0.6, 1], [2, 0.4, 0.8], [3.01, 0.32, 0.6], [4.02, 0.2, 0.45], [5.03, 0.12, 0.35]].forEach(([r, g, d], i) => sine(`a${i}`, 330 * r, g * (i ? 0.5 + T : 1), 0.42 * long * d, 0.05, 0.01)); hiss('n', 0, 0.15 + S * 0.4, 0.007, [4, 3400, 0.3]); break;
    case 'Tabla, low': { l.push(b(id('a'), 'op', { fixed: 1, hz: 88 * by, level: 0 }), b(id('up'), 'env', { a: 0.05 + T * 0.12, d: 0.5, s: 0.7, r: 0.4 })); c.push(join(dc('ae', 0.55 * long), id('a'), 'level', 0.85), join(id('up'), id('a'), 'hz', oct(0.2 + T * 0.7)), join(id('a'), goal)); hiss('n', 1, 0.2 + S * 0.5, 0.012, [0, 1400, 0.1]); break; }
    case 'Dhol': { const d = dirt(6 + T * 8); sine('a', 74, 0.85, 0.3 * long, 1.1, 0.04, 0, d); sine('b', 148, 0.25, 0.12 * long, 0.6, 0.03, 0, d); hiss('n', 0, 0.15 + S * 0.6, 0.018, [4, 2600, 0.25], d); break; }
    case 'Hand cymbals': [1, 1.52, 2.03, 2.74, 3.41].forEach((r, i) => sine(`a${i}`, 2350 * r > 11500 ? 11400 : 2350 * r, 0.26, (0.9 * long) / (1 + i * 0.35), 0, 0, i % 2 ? 5 : 0)); hiss('n', 0, 0.2 + S * 0.4, 0.03, [2, 5000 + T * 3000, 0]); break;
    default: l.push(b(id('s'), 'sample', { semi: o.tune, key: 0, loop: 1, vel: 0, level: 1 }, { use: x }), b(id('f'), 'filter', { type: 0, freq: 300 * 60 ** T, res: 0 }), b(id('g'), 'amp', { gain: 0 }), b(id('ge'), 'env', { a: 0.001 + (1 - S) ** 2 * 0.04, d: 0.05 * 200 ** o.decay, s: 0, r: 0.05 * 200 ** o.decay, curve: 0.3 })); c.push(join(id('s'), id('f')), join(id('f'), id('g')), join(id('ge'), id('g'), 'gain'), join(id('g'), goal));
  }
  return { bricks: l, cables: c };
}
const HATS = new Set([7, 8]);
const drums: Inst = {
  name: 'Drum machine', hue: 'red', about: 'Sixteen pads, each one a sound of its own', params: [...Array.from({ length: PADS }, (_, i) => padKnobs(i)).flat(), ...PLAYING.filter((q) => ['level', 'tune'].includes(q.id)), ...FINISH],
  sections: [{ name: 'Pads', face: 'pads', ids: [] }, ...SHARED.slice(2)],
  sound: (p, own) => {
    const on = used(own), graphs = Array.from({ length: PADS }, (_, i) => drum(`p${i}`, Math.round(p[`p${i}_kind`]), { tune: p[`p${i}_tune`] + p.tune, decay: p[`p${i}_decay`], tone: p[`p${i}_tone`], snap: p[`p${i}_snap`], level: p[`p${i}_level`], pan: p[`p${i}_pan`] })), end = finish(p, 'sum', (id) => on.has(id));
    return { graph: { bricks: [...graphs.flatMap((g) => g.bricks), b('sum', 'eq'), ...end.bricks], cables: [...graphs.flatMap((g) => g.cables), ...graphs.map((_, i) => join(`p${i}.end`, 'sum')), ...end.cables] }, splits: graphs.map((_, i) => ({ id: `p${i}`, lo: FIRST + i, hi: FIRST + i, root: 60, choke: HATS.has(Math.round(p[`p${i}_kind`])) ? 1 : undefined })), play: { ...PLAY, poly: 24 } };
  },
  keys: (p, own) => Object.fromEntries(padNames(p, own).map((n, i) => [FIRST + i, n])),
};

/* ---------- Own graphs ---------- */
export const FRONT = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => P(`m${i}`, `Knob ${i}`, 0, 1, 0.5, pct));
/** What a new graph starts from: a note that can be heard. */
export const freshGraph = (fx = false): Graph => (fx ? { bricks: [b('in', 'in', {}, { x: 0, y: 60 }), b('f', 'filter', { type: 8, freq: 1800, res: 0.3 }, { x: 220, y: 40 }), b('m', 'macro', {}, { x: 0, y: 220, use: 'm1' }), b('out', 'out', {}, { x: 460, y: 60 })], cables: [join('in', 'f'), join('f', 'out'), join('m', 'f', 'freq', 0.4)] }
  : { bricks: [b('w', 'wave', { pos: 0.66, uni: 3 }, { x: 0, y: 0 }), b('f', 'filter', { type: 8, freq: 900, res: 0.25 }, { x: 240, y: 0 }), b('a', 'amp', { gain: 0 }, { x: 480, y: 0 }), b('e', 'env', {}, { x: 240, y: 330 }), b('m', 'macro', {}, { x: 0, y: 460, use: 'm1' }), b('out', 'out', {}, { x: 700, y: 0 })], cables: [join('w', 'f'), join('f', 'a'), join('a', 'out'), join('e', 'a', 'gain'), join('e', 'f', 'freq', 0.25), join('m', 'f', 'freq', 0.4)] });
/** Puts the knobs on the front where the graph has them. */
export const fronted = (g: Graph, p: Record<string, number>): Graph => ({ ...g, bricks: g.bricks.map((x) => (x.k === 'macro' && x.use ? { ...x, p: { value: p[x.use] ?? 0.5 } } : x)) });
const nodes: Inst = {
  name: 'Node instrument', hue: 'blue', about: 'Wire a sound of your own from thirty kinds of parts', params: [...FRONT, ...PLAYING], sections: [{ name: 'Knobs', face: 'graph', ids: FRONT.map((q) => q.id) }, { name: 'Play', ids: [...SHARED[0].ids, 'level'] }, SHARED[1]],
  sound: (p, own) => { const g = fronted(own?.graph ?? freshGraph(), p); return { graph: { ...g, bricks: g.bricks.map((x) => (x.k === 'out' ? { ...x, p: { level: (x.p.level ?? 1) * p.level } } : x)) }, play: playOf(p) }; },
};

export const INSTRUMENTS: Record<string, Inst> = { wave, fm, string, bell, organ, sampler, drums, nodes };
export const isInst = (kind: string) => kind in INSTRUMENTS;
export const instParams = (kind: string, p: Record<string, number> = {}) => Object.fromEntries(INSTRUMENTS[kind].params.map((q) => [q.id, p[q.id] ?? q.def]));
/** An effect that is a graph. */
export const effectSound = (p: Record<string, number>, own?: Own): Sound => ({ graph: fronted(own?.graph ?? freshGraph(true), p), play: PLAY, fx: true });
