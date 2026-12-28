import type { Device } from '../devices';
import type { Cable, Graph, Sound } from './graph';
import { DRUMS, FRONT, INSTRUMENTS, PADS, WAYS, effectSound, padNames, type Own, type Section } from './instruments';
import { FILTERS, PARTS } from './parts';
import { TABLES } from './tables';

/* What an instrument looks like as a graph. The graph that is shown is made from the one that is played, so nothing can be in one and not in the other. */

/** A place on the graph: one part, or a few that only make sense together, with the knobs that belong to them. */
export interface Spot {
  id: string; name: string; /** The parts of the engine it stands for. */ has: string[]; ids: string[]; face?: Section['face']; of?: string;
  /** Turned to this, it leaves the sound. */ ends?: Record<string, number>; /** Turned to this, it comes in. */ into?: Record<string, number>;
  /** What it is called where movements come from. */ from?: string; /** Without it nothing would be heard, or nothing would ever end. */ fixed?: boolean; /** At nothing, this knob keeps the part silent. */ quiet?: string;
}
const env = (x: string) => ['a', 'd', 's', 'r', 'c'].map((k) => `${x}_${k}`), of = (x: string, l: string) => l.split(' ').map((k) => `${x}_${k}`);
const KEYS: Spot = { id: 'note', name: 'Keys', has: ['note'], fixed: true, ids: ['tune', 'fine', 'mode', 'glide', 'poly', 'bend', 'chord', 'strum', 'arp', 'arp_rate', 'arp_oct', 'arp_gate', 'arp_swing'] };
const LOUD: Spot = { id: 'amp', name: 'Loudness', has: ['amp', 'e1'], fixed: true, face: 'env', of: 'e1', ids: [...env('e1'), 'touch'] };
const filter = (x: string, name: string, more: string[] = []): Spot => ({ id: x, name, has: [x], face: 'filter', of: x, ids: [...of(x, 'type freq res drive key shape mix'), ...more], ends: { [`${x}_type`]: 0 }, into: { [`${x}_type`]: 2 } });
const swing = (x: string, name: string, more: Partial<Spot> = {}): Spot => ({ id: x, name, has: [x], face: 'lfo', of: x, from: x, ids: of(x, 'shape rate sync mode fade phase way'), ...more });
const envelope = (x: string, name: string): Spot => ({ id: x, name, has: [x], face: 'env', of: x, from: x, ids: env(x) });
const KNOBS = [1, 2, 3, 4].map((i): Spot => ({ id: `m${i}`, name: `Knob ${i}`, has: [`m${i}`], from: `m${i}`, ids: [`m${i}`] }));
const END: Spot[] = [
  { id: 'drv', name: 'Drive', has: ['drv'], ids: ['drive', 'drive_type'], ends: { drive: 0 }, into: { drive: 0.35 } }, { id: 'eq', name: 'Tone', has: ['eq'], ids: ['eq_low', 'eq_mid', 'eq_midf', 'eq_high'], ends: { eq_low: 0, eq_mid: 0, eq_high: 0 }, into: { eq_high: 3 } },
  { id: 'cho', name: 'Chorus', has: ['cho'], ids: ['cho', 'cho_rate', 'cho_depth', 'cho_time', 'cho_back'], ends: { cho: 0 }, into: { cho: 0.4 } }, { id: 'pha', name: 'Phaser', has: ['pha'], ids: ['pha', 'pha_rate', 'pha_back'], ends: { pha: 0 }, into: { pha: 0.5 } },
  { id: 'echo', name: 'Echo', has: ['echo'], ids: ['echo', 'echo_sync', 'echo_time', 'echo_back', 'echo_ping', 'echo_tone'], ends: { echo: 0 }, into: { echo: 0.3 } }, { id: 'room', name: 'Room', has: ['room'], ids: ['room', 'room_time', 'room_size', 'room_damp'], ends: { room: 0 }, into: { room: 0.3 } },
  { id: 'press', name: 'Press', has: ['press'], ids: ['press'], ends: { press: 0 }, into: { press: 0.4 } }, { id: 'out', name: 'Volume', has: ['out'], ids: ['level'], fixed: true },
];
const wave = (x: string, n: string): Spot => ({ id: x, quiet: `${x}_level`, name: `Wave ${n}`, has: [x], face: 'wave', of: x, ids: of(x, 'table pos warp amt semi fine uni det wide level pan rand fm'), ends: { [`${x}_on`]: 0 }, into: { [`${x}_on`]: 1 } });
export const SPOTS: Record<string, Spot[]> = {
  wave: [KEYS, wave('a', 'A'), wave('b', 'B'), { id: 'sub', name: 'Sub', has: ['sub'], ids: ['sub_shape', 'sub_oct', 'sub_level'], ends: { sub_level: 0, b_fm: 0 }, into: { sub_level: 0.5 } }, { id: 'nz', name: 'Noise', has: ['nz'], ids: ['nz_type', 'nz_level', 'nz_tone', 'nz_rate'], ends: { nz_level: 0 }, into: { nz_level: 0.3 } },
    filter('f1', 'Filter 1', ['route']), filter('f2', 'Filter 2', ['route']), LOUD, envelope('e2', 'Envelope 2'), envelope('e3', 'Envelope 3'), swing('l1', 'Swing 1'), swing('l2', 'Swing 2'), swing('l3', 'Swing 3'), { id: 'row', name: 'Step row', has: ['row'], face: 'steps', of: 'row', from: 'row', ids: ['row_rate', 'row_count', 'row_glide'] }, ...KNOBS, ...END],
  fm: [KEYS, ...[4, 3, 2, 1].map((i): Spot => ({ id: `o${i}`, name: `Sine ${i}`, quiet: `o${i}_level`, has: [`o${i}`, `v${i}`, `e_${i}`], face: 'env', of: `o${i}`, ids: of(`o${i}`, 'ratio fine level shape a d s r c touch fixed hz') })), filter('f1', 'Filter', ['f_env']), { id: 'amp', name: 'Wiring', has: ['amp'], face: 'ops', fixed: true, ids: ['algo', 'bright', 'back'] },
    { ...envelope('e2', 'Envelope 2'), ends: { f_env: 0 } }, swing('l1', 'Swing 1', { ids: ['vib', ...of('l1', 'shape rate sync mode fade phase way')], ends: { vib: 0 } }), swing('l2', 'Swing 2'), ...KNOBS, ...END],
  string: [KEYS, { id: 's1', name: 'String', has: ['s1', 'p1'], ids: ['ring', 'bright', 'pick', 'hard', 'stiff', 'hold', 'body', 'damp'] }, { id: 's2', name: 'Second string', has: ['s2', 'p2'], ids: ['two', 'two_semi', 'two_fine', 'wide'], ends: { two: 0 }, into: { two: 0.7 } }, filter('f1', 'Filter'), LOUD, { id: 'l1', name: 'Vibrato', has: ['l1'], ids: ['vib', 'vib_rate'], ends: { vib: 0 }, into: { vib: 0.3 } }, ...END],
  bell: [KEYS, { id: 'b1', name: 'Body', has: ['b1'], ids: ['body', 'ring', 'bright', 'hard', 'spread', 'wide', 'after'] }, { id: 'b2', name: 'Second body', has: ['b2'], ids: ['two', 'two_body', 'two_semi'], ends: { two: 0 }, into: { two: 0.5 } }, { id: 'nz', name: 'Stick', has: ['nz', 'e_n'], ids: ['stick'], ends: { stick: 0 }, into: { stick: 0.3 } }, filter('f1', 'Filter'), LOUD, { id: 'trm', name: 'Tremolo', has: ['trm', 'l1'], ids: ['trem', 'trem_rate'], ends: { trem: 0 }, into: { trem: 0.4 } }, ...END],
  organ: [KEYS, { id: 'bars', name: 'Drawbars', has: ['bars'], face: 'bars', ids: ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8', 'click'] }, { id: 'pc', name: 'Percussion', has: ['pc', 'e_p'], ids: ['perc', 'perc_tone', 'perc_d'], ends: { perc: 0 }, into: { perc: 0.5 } }, LOUD, { id: 'spk', name: 'Turning speaker', has: ['horn', 'l1', 'spk'], ids: ['spin', 'spin_depth'], ends: { spin: 0 }, into: { spin: 1 } }, ...END],
  sampler: [KEYS, { id: 'smp', name: 'Recording', has: ['smp'], face: 'zones', ids: ['how', 'start', 'loop', 'pos', 'spray', 'size', 'rate', 'loose', 'wide', 'drift', 'back', 'keys'] }, filter('f1', 'Filter', ['f_env']), LOUD, { ...envelope('e2', 'Envelope 2'), from: undefined, ends: { f_env: 0 } }, { id: 'l1', name: 'Vibrato', has: ['l1'], ids: ['vib', 'vib_rate'], ends: { vib: 0 }, into: { vib: 0.3 } }, ...END],
  drums: [...Array.from({ length: PADS }, (_, i): Spot => ({ id: `p${i}`, name: '', has: [], face: 'pads', of: `p${i}`, ids: of(`p${i}`, 'tune decay tone snap level pan') })), { id: 'sum', name: 'All pads', has: ['sum'], fixed: true, ids: ['tune'] }, ...END],
};
const whole = new Map<string, Map<string, Spot>>();
const spotBy = (kind: string) => { let m = whole.get(kind); if (!m) { m = new Map(); for (const s of SPOTS[kind] ?? []) { m.set(`=${s.id}`, s); for (const h of s.has) m.set(h, s); } whole.set(kind, m); } return m; };
export const spotOf = (kind: string, id: string) => spotBy(kind).get(`=${id}`);

/** Knobs that do nothing the way the others stand. They are not shown until they do. */
export function moot(kind: string, id: string, p: Record<string, number>, own?: Own): boolean {
  const n = (k: string) => Math.round(p[k] ?? 0), x = id.split('_')[0], is = (l: string[], v: string) => l.includes(v);
  if (/^arp_/.test(id)) return !n('arp'); if (id === 'strum') return !n('chord') && !n('arp'); if (id === 'glide') return n('mode') !== 2; if (id === 'poly') return n('mode') > 0;
  if (id === 'eq_midf') return !p.eq_mid; if (id === 'echo_time') return n('echo_sync') > 0; if (/^l\d_rate$/.test(id)) return n(`${x}_sync`) > 0; if (/^l\d_fade$/.test(id)) return n(`${x}_mode`) === 0;
  if (kind === 'wave') { if (/^[ab]_amt$/.test(id)) return !n(`${x}_warp`); if (/^[ab]_(det|wide)$/.test(id)) return n(`${x}_uni`) < 2; if (id === 'route') return !(p.a_on > 0.5 && p.b_on > 0.5) && !n('f2_type'); }
  if (kind === 'fm') { if (/^o\d_hz$/.test(id)) return !n(`${x}_fixed`); if (/^o\d_(ratio|fine)$/.test(id)) return n(`${x}_fixed`) > 0; if (id === 'back') return !(WAYS[n('algo')] ?? WAYS[4]).bends.concat((WAYS[n('algo')] ?? WAYS[4]).heard.map((h) => [h, 0])).some(([a]) => a === 4); if (id === 'f_env') return !n('f1_type'); }
  if (kind === 'sampler') { const g = p.how > 0.5; if (is(['start', 'loop'], id)) return g; if (is(['pos', 'spray', 'size', 'rate', 'loose', 'wide', 'drift'], id)) return !g; } void own; return false;
}

/** The sound of an instrument before anything is switched off in it. Knobs that move by themselves keep their parts, even while they are at nothing. */
export function before(d: Device): Sound { const own: Own | undefined = d.keys || d.fns ? { ...d.own, moving: [...Object.keys(d.keys ?? {}), ...Object.keys(d.fns ?? {})] } : d.own, inst = INSTRUMENTS[d.kind]; return inst ? inst.sound(d.p, own) : effectSound(d.p, own); }
/** Takes parts out. What went through them goes straight on, and what they made or moved is gone. */
export function without(g: Graph, off: Set<string>): Graph {
  if (!off.size) return g; let cables = g.cables; const by = new Map(g.bricks.map((x) => [x.id, x])), sound = (c: Cable) => typeof c.to === 'number' && !PARTS[by.get(c.a)?.k ?? 'wave'].move;
  for (const id of off) { const b = by.get(id); if (!b) continue; const goes = PARTS[b.k].family === 'Shaping' || PARTS[b.k].family === 'Effects', to = goes ? cables.filter((c) => c.b === id && c.to === 0 && sound(c)) : [], on = goes ? cables.filter((c) => c.a === id && typeof c.to === 'number') : [];
    cables = [...cables.filter((c) => c.a !== id && c.b !== id), ...to.flatMap((a) => on.map((z) => ({ ...a, id: `${a.id}+${z.id}`, b: z.b, to: z.to, amt: a.amt * z.amt })))]; }
  return { bricks: g.bricks.filter((x) => !off.has(x.id)), cables };
}
/** The parts behind what is switched off. */
const gone = (d: Device) => new Set((d.own?.off ?? []).flatMap((id) => { const s = spotOf(d.kind, id); return s ? s.has : [id]; }));
/** What is played. */
export function played(d: Device): Sound { const s = before(d), off = gone(d); if (!d.own?.off?.length) return s; const pads = (d.own?.off ?? []).filter((x) => /^p\d+$/.test(x)); if (d.kind === 'drums') for (const b of s.graph.bricks) if (pads.some((x) => b.id.startsWith(`${x}.`))) off.add(b.id); return { ...s, graph: without(s.graph, off) }; }

export interface Shown extends Spot { hue: 'green' | 'blue' | 'red' | 'yellow'; move: boolean; off: boolean; /** Nothing goes from it to what is heard. */ idle: boolean; note: string }
/** `mods` are the movements behind a line that can be taken off again. */
export interface Line { id: string; a: string; b: string; move: boolean; off: boolean; mods: { id: string; to: string; amt: number }[] }
/** The graph as it is shown: every part that is there, and every cable between two of them. */
export function shown(d: Device): { nodes: Shown[]; lines: Line[] } {
  const g = before(d).graph, by = spotBy(d.kind), kit = d.kind === 'drums', at = new Map<string, string>(), nodes = new Map<string, Shown>(), off = new Set(d.own?.off), names = kit ? padNames(d.p, d.own) : [];
  for (const b of g.bricks) { const pad = kit && b.id.includes('.') ? b.id.split('.')[0] : '', s = (pad ? by.get(`=${pad}`) : by.get(b.id)) ?? { id: b.id, name: PARTS[b.k].name, has: [b.id], ids: [] }; at.set(b.id, s.id); const had = nodes.get(s.id); if (!had) nodes.set(s.id, { ...s, name: pad ? names[Number(pad.slice(1))] : d.own?.names?.[s.id] || s.name, hue: PARTS[b.k].hue, move: !!PARTS[b.k].move, off: off.has(s.id), idle: false, note: noteOf(d, s) }); else if (!PARTS[b.k].move && had.move) nodes.set(s.id, { ...had, move: false, hue: PARTS[b.k].hue }); }
  const lines = new Map<string, Line>(), mods = new Map((d.own?.mods ?? []).map((m) => [m.id, m]));
  for (const c of g.cables) { const a = at.get(c.a), b = at.get(c.b); if (!a || !b || a === b) continue; const move = typeof c.to === 'string' || !!PARTS[g.bricks.find((x) => x.id === c.a)!.k].move, id = `${a}>${b}${move ? '~' : ''}`, l = lines.get(id) ?? { id, a, b, move, off: off.has(a) || off.has(b), mods: [] }, m = mods.get(c.id.split(':')[0]); if (m && !l.mods.some((x) => x.id === m.id)) l.mods.push({ id: m.id, to: m.to, amt: m.amt }); lines.set(id, l); }
  const moved = new Set([...(d.own?.mods ?? []).map((m) => m.to), ...Object.keys(d.keys ?? {}), ...Object.keys(d.fns ?? {})]), silent = (id: string) => { const q = nodes.get(id)?.quiet; return !!q && !d.p[q] && !moved.has(q) && !(id === 'b' && d.kind === 'wave' && (d.p.a_fm > 0 || moved.has('a_fm'))); };
  const heard = new Set<string>(), up = (id: string) => { if (heard.has(id) || silent(id)) return; heard.add(id); for (const l of lines.values()) if (l.b === id) up(l.a); }; up('out');
  return { nodes: [...nodes.values()].map((n) => ({ ...n, idle: !heard.has(n.id) && n.id !== 'note', note: silent(n.id) ? 'Silent, level is 0' : n.note })), lines: [...lines.values()] };
}
const pc = (v: number) => `${Math.round(v * 100)}%`, hz = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v < 10000 ? 1 : 0)} kHz` : `${Math.round(v)} Hz`), sec = (v: number) => (v < 1 ? `${Math.round(v * 1000)} ms` : `${v.toFixed(1)} s`);
/** One thing worth knowing about a part, in a few letters. */
function noteOf(d: Device, s: Spot): string {
  const p = d.p, v = (k: string) => p[k] ?? 0, opt = (k: string) => INSTRUMENTS[d.kind]?.params.find((q) => q.id === k)?.options?.[Math.round(v(k))] ?? '';
  if (s.face === 'pads') return d.own?.names?.[s.id] ? DRUMS[Math.round(v(`${s.id}_kind`))] : ''; if (s.face === 'wave') return TABLES[Math.round(v(`${s.of}_table`))]?.name ?? ''; if (s.face === 'filter') return `${FILTERS[Math.round(v(`${s.of}_type`)) - 1] ?? ''}, ${hz(v(`${s.of}_freq`))}`;
  if (s.id === 'amp' && s.of) return `In ${sec(v(`${s.of}_a`))}, out ${sec(v(`${s.of}_r`))}`; if (s.face === 'env') return /^o\d$/.test(s.of!) ? pc(v(`${s.of}_level`)) : `Falls in ${sec(v(`${s.of}_d`))}`; if (s.face === 'lfo') return v(`${s.of}_sync`) ? opt(`${s.of}_sync`) : `${v(`${s.of}_rate`).toFixed(v(`${s.of}_rate`) < 1 ? 2 : 1)} Hz`;
  if (s.id === 'note') return v('arp') ? opt('arp') : v('chord') ? opt('chord') : opt('mode'); if (s.id === 'smp') return d.own?.zones?.[0]?.name ?? d.own?.set ?? 'Nothing yet'; if (s.id === 'b1') return opt('body'); if (s.id === 'b2') return opt('two_body'); if (s.id === 'amp') return opt('algo'); if (s.id === 'out') return pc(v('level')); if (s.id === 'nz' && d.kind === 'wave') return opt('nz_type'); if (s.id === 'sub') return opt('sub_shape'); if (s.id === 'spk') return opt('spin'); if (s.id === 's1') return `Rings ${sec(v('ring'))}`;
  const one = s.ends && Object.keys(s.ends)[0]; return /^m\d$/.test(s.id) ? pc(v(s.id)) : one && s.id !== 'eq' ? pc(v(one)) : '';
}
/** Parts that could be added, and aren't there. */
export const missing = (d: Device, there: { id: string }[]): Spot[] => (SPOTS[d.kind] ?? []).filter((s) => (s.into || (s.from && INSTRUMENTS[d.kind].from?.[s.from])) && !there.some((n) => n.id === s.id));
/** The few knobs that change most, for whoever doesn't want to look inside. */
export function quick(d: Device): string[] { const used = new Set((d.own?.mods ?? []).map((m) => m.from)), p = d.p, has = (id: string) => INSTRUMENTS[d.kind].params.some((q) => q.id === id); if (d.kind === 'nodes') return [...FRONT.map((q) => q.id).filter((id) => d.own?.graph?.bricks.some((b) => b.use === id)), 'level']; if (d.kind === 'drums') return ['tune', 'drive', 'room', 'press', 'level']; return [...['m1', 'm2', 'm3', 'm4'].filter((m) => used.has(m)), ...(p.f1_type > 0.5 ? ['f1_freq'] : has('bright') ? ['bright'] : []), ...(has('e1_a') ? ['e1_r'] : []), 'echo', 'room'].slice(0, 4).concat('level'); }
