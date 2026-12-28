import { reverseAudioBuffer } from '../../../utils/audioCore';
import { paced } from '../../video/film';
import { BANDS, KINDS, newDevice, type Device, type Param } from '../devices';
import { noisePrint, toDb } from '../dsp';
import { LOUD } from '../mixer';
import { hz } from '../studio';

/** What every knob of a tool is set to. A plugin's own knobs go by `plugin.knob`, those of the tool itself by their name. */
export type Values = Record<string, number>;
export interface Control { id: string; q: Param; /** Which plugin it turns. */ of?: string }
/** A small tool: some of the studio's plugins in a row, with the few knobs people look for in front. Nothing here makes sound itself. */
export interface Recipe {
  /** Goes at the end of the file's name. */ tag: string;
  /** The plugins, by their place in the studio's rack. */ chain?: string[];
  /** Plugins to pick one from, instead of a row of them. */ pick?: string[];
  front?: string[]; more?: string[];
  /** Knobs that belong to the tool and not to a plugin. */ own?: Param[];
  /** Where the knobs start. */ from?: Values;
  styles?: Record<string, Values>;
  /** Another name for a knob than the one in the studio. */ names?: Record<string, string | ((v: Values) => string)>;
  /** Makes another sound of it before the plugins hear it. */ bake?: (b: AudioBuffer, v: Values) => AudioBuffer | Promise<AudioBuffer>;
  /** The loudness the finished file is brought to. */ level?: (v: Values) => number;
  /** Learns the noise of a stretch, for the plugin that takes it away. */ learns?: string;
  /** When the plugins have nothing to do. */ idle?: (v: Values) => boolean;
  /** Shows everything there is to say about the file. */ writes?: boolean;
  /** Needs no player: it only says what it heard. */ tells?: boolean;
  /** Shows every pitch over time instead of the wave. */ heat?: boolean; /** Parts of that picture can be marked and changed. */ marks?: boolean;
  /** Records the microphone. */ records?: boolean;
  /** A long row of plugins of which most have nothing to do: those with their mix at nothing are left out. */ many?: boolean;
}

const own = (id: string, name: string, min: number, max: number, def: number, o: Partial<Param> = {}): Param => ({ id, name, min, max, def, ...o });
const AIMS = LOUD.filter(([n]) => n);
const aim = own('aim', 'Loudness', 0, AIMS.length, 0, { options: ['Streaming, -14 LUFS', 'Podcast, -16 LUFS', 'Broadcast, -23 LUFS', 'My own'] }), lufs = own('lufs', 'My own loudness', -36, -6, -12, { unit: ' LUFS', digits: 1 });
const aimOf = (v: Values) => AIMS[Math.round(v.aim)]?.[0] ?? v.lufs;

async function respeed(b: AudioBuffer, v: Values): Promise<AudioBuffer> {
  if (v.speed === 1) return b;
  if (v.keep > 0.5) { const l = await paced(Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), v.speed), n = new AudioBuffer({ length: Math.max(1, l[0].length), numberOfChannels: l.length, sampleRate: b.sampleRate }); l.forEach((d, i) => n.copyToChannel(d as Float32Array<ArrayBuffer>, i)); return n; }
  const ctx = new OfflineAudioContext(Math.min(2, b.numberOfChannels), Math.max(1, Math.ceil(b.length / v.speed)), b.sampleRate), s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = v.speed; s.connect(ctx.destination); s.start(); return ctx.startRendering();
}

/** Both sides together, as one. */
export const oneSide = (b: AudioBuffer): AudioBuffer => { if (b.numberOfChannels < 2) return b; const n = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: b.sampleRate }), o = n.getChannelData(0), l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < o.length; i++) o[i] = (l[i] + r[i]) / 2; return n; };

/** A voice as it is, and what makes another one of it. The voice never gets faster or slower. */
const VOICE_OFF: Values = { 'pitch.semi': 0, 'ring.mix': 0, 'vocoder.mix': 0, 'drive.mix': 0, 'chorus.mix': 0, 'delay.mix': 0, 'reverb.mix': 0 };
const TIGHT = { 'eq.f0': 420, 'eq.f6': 3200, 'eq.f3': 1600, 'eq.g3': 5 };
const VOICES: Record<string, Values> = Object.fromEntries(Object.entries<Values>({
  Chipmunk: { 'pitch.semi': 8 }, Deep: { 'pitch.semi': -5, 'eq.g1': 4 }, Robot: { 'ring.mix': 1, 'ring.freq': 52, 'drive.mix': 0.5 }, Radio: { ...TIGHT, 'drive.mix': 1, 'drive.drive': 20, 'drive.type': 2, 'drive.out': -12 }, Telephone: TIGHT, Megaphone: { ...TIGHT, 'eq.f0': 500, 'eq.f6': 4500, 'drive.mix': 1, 'drive.drive': 28, 'drive.type': 2, 'drive.out': -13, 'delay.mix': 0.18, 'delay.time': 90, 'delay.back': 0.15 },
  Monster: { 'pitch.semi': -11, 'eq.g1': 6, 'drive.mix': 0.5, 'drive.drive': 14, 'reverb.mix': 0.12 }, Alien: { 'pitch.semi': 4, 'ring.mix': 0.6, 'ring.freq': 430, 'chorus.mix': 0.5 }, Whisper: { 'vocoder.mix': 1, 'vocoder.wave': 2, 'vocoder.breath': 0.5 }, Choir: { 'chorus.mix': 0.5, 'reverb.mix': 0.45, 'reverb.decay': 5 },
  Stadium: { 'delay.mix': 0.3, 'delay.time': 260, 'delay.back': 0.32, 'reverb.mix': 0.35, 'reverb.decay': 3 }, Underwater: { 'eq.f6': 520, 'eq.g1': 5, 'chorus.mix': 0.4, 'reverb.mix': 0.2 },
}).map(([n, v]) => [n, { 'pitch.semi': 0, ...v }]));

const RACK = ['shimmer', 'reson', 'wah', 'freq', 'ring', 'grains', 'rhythm', 'reverse', 'trans', 'excite', 'multi'];
export const RECIPES: Record<string, Recipe> = {
  reverb: { tag: 'reverb', chain: ['reverb'], front: ['decay', 'size', 'mix'], more: ['pre', 'damp', 'low', 'wide'], from: { decay: 2.8, size: 0.6, pre: 24, damp: 0.45, mix: 0.3 } },
  delay: { tag: 'echo', chain: ['delay'], front: ['time', 'back', 'mix'], more: ['ping', 'low', 'high'] },
  flanger: { tag: 'flanger', chain: ['chorus'], front: ['rate', 'depth', 'back', 'mix'], more: ['time'], from: KINDS.chorus.presets.Flanger, styles: { Flanger: {}, 'Jet plane': { 'chorus.rate': 0.08, 'chorus.depth': 1, 'chorus.time': 3.5, 'chorus.back': 0.82 }, Metallic: { 'chorus.rate': 0.5, 'chorus.depth': 0.35, 'chorus.time': 0.8, 'chorus.back': 0.88 } } },
  chorus: { tag: 'chorus', chain: ['chorus'], front: ['rate', 'depth', 'mix'], more: ['time', 'back'], styles: { Gentle: {}, Wide: at('chorus', KINDS.chorus.presets.Wide), Vibrato: at('chorus', KINDS.chorus.presets.Vibrato) } },
  phaser: { tag: 'phaser', chain: ['phaser'], front: ['rate', 'depth', 'back', 'mix'], more: ['freq'] },
  tremolo: { tag: 'tremolo', chain: ['tremolo'], front: ['rate', 'depth', 'pan'], more: ['shape'], styles: { Tremolo: {}, '8D': { 'tremolo.rate': 0.12, 'tremolo.depth': 0, 'tremolo.pan': 1 }, ...styled('tremolo') } },
  autotune: { tag: 'tuned', chain: ['tune'], front: ['key', 'scale', 'speed', 'amount'], more: ['shift'] },
  harmony: { tag: 'harmony', chain: ['harmony'], front: ['a', 'la', 'b', 'lb'], more: ['wide', 'dry'] },
  vocoder: { tag: 'vocoder', chain: ['vocoder'], front: ['note', 'oct', 'chord', 'wave', 'breath', 'mix'], more: ['release'] },
  equaliser: { tag: 'eq', chain: ['eq'], front: ['f0', 'g1', 'g2', 'g3', 'g4', 'g5', 'f6'], more: ['f1', 'f2', 'f3', 'f4', 'f5', 'q2', 'q3', 'q4'], names: { 'eq.f0': 'Low cut', 'eq.f6': 'High cut', ...Object.fromEntries(BANDS.slice(1, 6).flatMap((_, k) => [[`eq.g${k + 1}`, (v: Values) => `${hz(v[`eq.f${k + 1}`])}Hz`], [`eq.f${k + 1}`, `Freq ${k + 1}`], [`eq.q${k + 1}`, `Q ${k + 1}`]])) } },
  bass: { tag: 'bass', chain: ['eq', 'excite', 'limit'], front: ['eq.g1', 'excite.sub'], more: ['eq.f1', 'excite.under', 'limit.ceiling'], from: { 'eq.g1': 7, 'eq.f1': 95, 'excite.air': 0, 'excite.sub': 0.25 }, names: { 'eq.g1': 'Bass', 'excite.sub': 'Deep bass', 'eq.f1': 'Bass up to', 'excite.under': 'Deep bass from' }, styles: { Normal: {}, Light: { 'eq.g1': 4, 'excite.sub': 0 }, Strong: { 'eq.g1': 12, 'excite.sub': 0.5 }, 'Sub bass': { 'eq.g1': 5, 'eq.f1': 60, 'excite.sub': 0.9 } } },
  louder: { tag: 'louder', chain: ['limit'], front: ['drive'], more: ['ceiling', 'release'], from: { drive: 8 }, names: { 'limit.drive': 'Volume', 'limit.ceiling': 'Never louder than' } },
  normalise: { tag: 'normalised', own: [aim, lufs], front: ['aim', 'lufs'], level: aimOf },
  loudness: { tag: 'loudness', tells: true },
  record: { tag: '', records: true, writes: true },
  spectrogram: { tag: 'spectrogram', heat: true },
  unsound: { tag: 'cleaned', heat: true, marks: true, writes: true },
  denoise: { tag: 'clean', chain: ['denoise'], learns: 'denoise', front: ['reduce', 'sense'], more: ['smooth'], from: { reduce: 18, sense: 1.8 }, own: [own('quiet', 'Where only the noise is heard', 0, 1, 0)] },
  hum: { tag: 'no-hum', chain: ['hum'], front: ['freq', 'count'], more: ['q'] },
  deess: { tag: 'de-essed', chain: ['deess'], from: { freq: 3500 }, front: ['threshold', 'range'], more: ['freq'], names: { 'deess.threshold': 'Starts at', 'deess.range': 'Turn down by up to' } },
  gate: { tag: 'gated', chain: ['gate'], front: ['threshold', 'range'], more: ['attack', 'hold', 'release'], names: { 'gate.threshold': 'Silence below' } },
  compressor: { tag: 'compressed', chain: ['comp'], front: ['threshold', 'ratio', 'makeup'], more: ['attack', 'release', 'knee', 'mix'] },
  master: { tag: 'mastered', chain: ['multi', 'wide', 'limit'], own: [aim, lufs], level: aimOf, front: ['aim', 'lufs', 'multi.g1', 'multi.g2', 'multi.g3', 'wide.high'], more: ['multi.t1', 'multi.t2', 'multi.t3', 'multi.ratio', 'multi.attack', 'multi.release'], from: { ...at('multi', KINDS.multi.presets['Master polish']), 'wide.low': 0.8, 'wide.mid': 1, 'wide.high': 1.15 }, names: { 'multi.g1': 'Bass', 'multi.g2': 'Mids', 'multi.g3': 'Treble', 'wide.high': 'Width' }, styles: { 'Master polish': {}, ...styled('multi', ['Everything loud', 'Tame bass', 'Tame harshness']) } },
  pitch: { tag: 'pitch', chain: ['pitch'], front: ['semi', 'fine'], more: ['grain', 'mix'], from: { semi: 3 } },
  speed: { tag: 'speed', own: [own('speed', 'Speed', 0.25, 4, 1.25, { unit: '×', digits: 2, log: true }), own('keep', 'Pitch', 0, 1, 1, { options: ['Changes with the speed', 'Stays the same'] })], front: ['speed', 'keep'], bake: respeed, styles: { Faster: {}, 'Half speed': { speed: 0.5 }, Slowed: { speed: 0.85, keep: 0 }, 'Sped up': { speed: 1.25, keep: 0 } } },
  reversed: { tag: 'reversed', bake: reverseAudioBuffer },
  muffle: { tag: 'muffled', chain: ['filter'], front: ['freq', 'q'], more: ['type', 'rate', 'depth'], from: KINDS.filter.presets.Underwater, styles: { Underwater: {}, 'Next room': { 'filter.freq': 700, 'filter.q': 0.8 }, 'Small speaker': { 'filter.type': 2, 'filter.freq': 1700, 'filter.q': 1.2 }, 'Slow sweep': at('filter', KINDS.filter.presets['Slow sweep']) } },
  distort: { tag: 'distorted', chain: ['drive'], front: ['drive', 'type', 'tone', 'mix'], more: ['out'], from: { drive: 24, out: -10 } },
  crush: { tag: '8bit', chain: ['crush'], front: ['bits', 'rate', 'mix'] },
  lofi: { tag: 'lofi', chain: ['tape'], front: ['wow', 'crackle', 'hiss', 'tone'], more: ['drive', 'flutter', 'mix'], from: KINDS.tape.presets['Dusty record'] },
  tapestop: { tag: 'tape', pick: ['stop', 'stutter'], front: ['bpm', 'every', 'slice', 'long'], more: ['curve', 'gate', 'fall'] },
  amp: { tag: 'amp', chain: ['amp'], front: ['drive', 'bass', 'mids', 'high'], more: ['cab', 'out', 'mix'] },
  widen: { tag: 'wide', chain: ['wide'], front: ['low', 'mid', 'high'], more: ['fill', 'x1', 'x2'] },
  mono: { tag: 'mono', own: [own('to', 'Make it', 0, 1, 0, { options: ['Mono', 'Stereo from mono'] })], chain: ['wide'], bake: oneSide, idle: (v) => v.to < 0.5, front: ['to', 'fill'], from: { 'wide.fill': 0.7, 'wide.low': 0, 'wide.mid': 1, 'wide.high': 1 }, names: { 'wide.fill': 'Width' } },
  convert: { tag: '', writes: true },
  extract: { tag: 'sound', writes: true },
  rack: { tag: 'fx', pick: RACK },
  voice: { tag: 'voice', records: true, many: true, chain: ['pitch', 'ring', 'vocoder', 'eq', 'drive', 'chorus', 'delay', 'reverb'], from: { ...VOICE_OFF, ...VOICES.Chipmunk }, front: ['pitch.semi'], more: ['ring.mix', 'drive.mix', 'chorus.mix', 'delay.mix', 'reverb.mix', 'reverb.decay'], names: { 'ring.mix': 'Ring modulator', 'drive.mix': 'Saturator', 'chorus.mix': 'Chorus', 'delay.mix': 'Delay', 'reverb.mix': 'Reverb', 'reverb.decay': 'Decay' }, styles: VOICES },
  effects: { tag: 'fx', many: true, chain: ['eq', 'delay', 'reverb'], own: [own('speed', 'Speed', 0.4, 2.2, 1, { unit: '×', digits: 2, log: true }), own('keep', 'Pitch', 0, 1, 0, { options: ['Changes with the speed', 'Stays the same'] }), own('back', 'Direction', 0, 1, 0, { options: ['Normal', 'Backwards'] }), own('even', 'Even loudness', 0, 1, 0, { options: ['Off', 'On'] })], level: (v) => (v.even > 0.5 ? -14 : 0), bake: async (b, v) => { const a = await respeed(b, v); return v.back > 0.5 ? reverseAudioBuffer(a) : a; }, from: { 'eq.f1': 110, 'eq.f5': 6000, 'delay.mix': 0, 'reverb.mix': 0 }, front: ['speed', 'reverb.mix', 'delay.mix', 'eq.g1', 'eq.g3', 'eq.g5'], more: ['keep', 'back', 'even', 'reverb.decay', 'reverb.size', 'delay.time', 'delay.back'], names: { 'reverb.mix': 'Reverb', 'delay.mix': 'Echo', 'eq.g1': 'Bass', 'eq.g3': 'Mids', 'eq.g5': 'Treble' }, styles: { Normal: {}, 'Slowed and reverb': { speed: 0.85, 'reverb.mix': 0.35, 'reverb.decay': 3.2 }, 'Sped up': { speed: 1.25 }, 'Bass boost': { 'eq.g1': 9 }, Cathedral: at('reverb', KINDS.reverb.presets.Cathedral), Backwards: { back: 1 } } },
};

/** A studio preset, as the settings of one plugin in a row. */
function at(kind: string, p: Record<string, number>): Values { return Object.fromEntries(Object.entries(p).map(([k, v]) => [`${kind}.${k}`, v])); }
function styled(kind: string, only?: string[]): Record<string, Values> { return Object.fromEntries(Object.entries(KINDS[kind].presets).filter(([n]) => !only || only.includes(n)).map(([n, p]) => [n, at(kind, p)])); }

const full = (r: Recipe, kinds: string[], id: string) => (r.own?.some((q) => q.id === id) || id.includes('.') ? id : `${kinds[0]}.${id}`);
/** The plugins in use: the row of them, or the one that was picked. */
export const kindsOf = (r: Recipe, picked: string): string[] => (r.pick ? [picked] : r.chain ?? []);
function controlOf(r: Recipe, kinds: string[], short: string): Control[] {
  const id = full(r, kinds, short), mine = r.own?.find((q) => q.id === id); if (mine) return [{ id, q: mine }];
  const [of, k] = id.split('.'), q = KINDS[of]?.params.find((x) => x.id === k); return q ? [{ id, q, of }] : [];
}
/** The knobs in front, and those behind "More settings". A picked plugin whose tool names none shows its own first four. */
export function controlsOf(r: Recipe, picked: string): { front: Control[]; more: Control[] } {
  const kinds = kindsOf(r, picked);
  if (r.pick && !r.front) { const all = KINDS[picked].params.filter((q) => !q.slot).map((q): Control => ({ id: `${picked}.${q.id}`, q, of: picked })); return { front: all.slice(0, 6), more: all.slice(6) }; }
  return { front: (r.front ?? []).flatMap((s) => controlOf(r, kinds, s)), more: (r.more ?? []).flatMap((s) => controlOf(r, kinds, s)) };
}
/** Where every knob starts. */
export function startOf(r: Recipe, picked: string): Values {
  const kinds = kindsOf(r, picked), v: Values = Object.fromEntries((r.own ?? []).map((q) => [q.id, q.def]));
  for (const k of kinds) for (const q of KINDS[k].params) v[`${k}.${q.id}`] = q.def;
  for (const [k, x] of Object.entries(r.from ?? {})) v[full(r, kinds, k)] = x; return v;
}
/** The looks to start from: the tool's own, or the studio's presets of its plugin. */
export function stylesOf(r: Recipe, picked: string): Record<string, Values> { const kinds = kindsOf(r, picked); return r.styles ?? (kinds.length === 1 && !r.own ? styled(kinds[0]) : {}); }
/** The plugins with their knobs turned. Going by the same names every time, a running sound follows along. */
export function devicesOf(r: Recipe, picked: string, v: Values, extra: { on: boolean; print?: Float32Array | null }): Device[] {
  return kindsOf(r, picked).map((kind) => ({ ...newDevice(kind, Object.fromEntries(KINDS[kind].params.map((q) => [q.id, v[`${kind}.${q.id}`] ?? q.def]))), id: `small-${kind}`, on: extra.on && !(r.many && v[`${kind}.mix`] === 0), ...(r.learns === kind && extra.print && { data: extra.print }) }));
}
export const nameOf = (r: Recipe, c: Control, v: Values): string => { const n = r.names?.[c.id]; return typeof n === 'function' ? n(v) : n ?? c.q.name; };

/** How long a stretch the noise is learnt from. */
export const QUIET = 0.5;
/** Where a sound is at its quietest without being cut to nothing, as there only the noise is left. */
export function quietest(b: AudioBuffer): number {
  const d = b.getChannelData(0), sr = b.sampleRate, n = Math.floor(sr * QUIET), hop = Math.floor(n / 4); let best = Infinity, from = 0;
  for (let i = 0; i + n <= d.length; i += hop) { let s = 0; for (let k = i; k < i + n; k += 4) s += d[k] * d[k]; const v = Math.sqrt((s * 4) / n); if (toDb(v) > -90 && v < best) { best = v; from = i; } }
  return from / sr;
}
export const learnt = (b: AudioBuffer, from: number) => noisePrint(b, from, Math.min(b.duration, from + QUIET));
