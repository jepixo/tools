import { HUE } from '../../app/ToolIcon';
import { getAudioContext } from '../../utils/audioCore';
import { varied } from '../audio/auto';
import { freshOf, newDevice, type Device } from '../audio/devices';
import { ampOf, leveled, mixdown, ring, type Piece, type Project as Desk, type Track } from '../audio/mixer';
import { fileOf } from '../audio/keep';
import { meter, slice, wav } from '../audio/dsp';
import { tapOf, type Tap } from '../media/listen';
import { peaksOf, uid } from '../media/kit';
import { moveKeys, type Fn, type Key } from '../media/keys';
import { RATE, paced, speaks } from './film';
import { within } from '../media/links';
import { videoBook } from './book';
import { PEAKS, endOf, placeOf, placesOf, stackOf, type Asset, type AudioItem, type Clip, type Place, type Project } from './model';

/* The audio studio works on tracks of sounds. Here the clips and songs of a video are shown to it that way, and what it changes is carried back.
   It never touches the picture: once the sound of a clip is moved, cut or replaced, it becomes a sound of its own that still goes where the clip goes. */

/** What the audio studio keeps with a video: its tracks without their sounds, and the master. */
export interface Sounds { tracks: Omit<Track, 'clips'>[]; master: Desk['master'] }
const FLAT: Desk['master'] = { gain: 1, fx: [] };
/** A file longer than this, in seconds or bytes, stays on the disk and plays from there. */
const LONG = 900, HEAVY = 6e8;

const used = (p: Project) => new Set([...p.clips.map((c) => c.asset), ...p.audios.flatMap((a) => (a.voice ? [a.asset, a.voice.asset] : [a.asset]))]);
/** Whether a timeline has files in it that stay on the disk. */
const heavyIn = (p: Project, assets: Map<string, Asset>): boolean => [...used(p)].some((id) => { const a = assets.get(id); return !!a && a.kind !== 'image' && (a.duration > LONG || (a.file?.size ?? 0) >= HEAVY || (!!a.line && heavyIn(a.line, assets))); });
const signs = new WeakMap<Project, string>();
/** All of a timeline that can be heard, in one line of text. */
function signOf(p: Project, assets: Map<string, Asset>): string {
  let own = signs.get(p); if (!own) signs.set(p, (own = JSON.stringify([endOf(p), p.quiet, p.sound, p.clips.map((c) => [c.id, c.asset, c.from, c.to, c.speed, c.over, c.enter, c.volume, c.muted, c.gone, c.fadeIn, c.fadeOut, c.sfx, c.keys?.volume, c.fns?.volume]), p.audios])));
  return own + [...used(p)].map((id) => { const l = assets.get(id)?.line; return l ? signOf(l, assets) : assets.has(id) ? '' : '-'; }).join('|');
}

/** Files read into memory, so that they start to the sample and can go through the plugins. */
export class Reels {
  private all = new Map<string, AudioBuffer | null | Promise<void>>(); private names = new WeakMap<AudioBuffer, string>(); private made = new Map<string, AudioBuffer>(); private subs = new Set<() => void>(); private n = 0;
  /** Hears of a new sound that came out of the audio studio. */ onMade: (a: Asset) => void = () => undefined;
  /** Hears what a file looks like once it was read. */ onPeaks: (id: string, peaks: Float32Array) => void = () => undefined; private big = new Set<string>();
  sub = (on: () => void) => { this.subs.add(on); return () => { this.subs.delete(on); }; };
  count = () => this.n;
  private put(key: string, b: AudioBuffer | null) { this.all.set(key, b); this.n++; this.subs.forEach((f) => f()); }
  /** The sound of a file, null if it has none or is too long, undefined while it is read. */
  get(asset: string, speed = 1): AudioBuffer | null | undefined { const b = this.made.get(asset); if (b && speed === 1) return b; const x = this.all.get(`${asset}@${speed}`); return x instanceof Promise ? undefined : x; }
  /** Reads what a project needs and lets go of the rest. `every` leaves nothing out, however long it is. */
  async want(p: Project, assets: Map<string, Asset>, every = false, /** Projects that are not on the table now. What was read for them stays. */ rest: Project[] = []) {
    const need = new Map<string, [Asset, number]>(), add = (id: string | undefined, speed: number) => { const a = id && assets.get(id); if (a && a.kind !== 'image') { if (speed !== 1) need.set(`${a.id}@1`, [a, 1]); need.set(`${a.id}@${speed}`, [a, speed]); if (a.line) all(a.line); } }, seen = new Set<Project>(), all = (q: Project) => { if (seen.has(q)) return; seen.add(q); for (const c of q.clips) add(c.asset, c.speed); for (const x of q.audios) { add(x.asset, 1); add(x.voice?.asset, 1); } };
    assets.forEach((a) => { if (a.kind === 'audio' && !a.hidden) add(a.id, 1); }); all(p); const own = new Map(need); rest.forEach(all);
    if (!every) for (const k of this.all.keys()) if (!need.has(k)) this.all.delete(k);
    // A timeline is mixed anew once something in it sounds different.
    for (const [a] of own.values()) if (a.line) { const sign = signOf(a.line, assets); if (this.signs.get(a.id) !== sign) { this.signs.set(a.id, sign); this.far.delete(a.id); for (const k of this.all.keys()) if (k.startsWith(`${a.id}@`)) this.all.delete(k); } }
    const jobs: Promise<void>[] = []; for (const [k, [a, speed]] of own) { const had = this.all.get(k); if (had instanceof Promise) jobs.push(had); else if (had === undefined || (every && had === null)) { if (every) this.big.add(k); const job = this.read(k, a, speed, every, assets); if (job) { this.all.set(k, job); jobs.push(job); } } }
    await Promise.all(jobs);
  }
  /** What a timeline sounded like when it was mixed. */ private signs = new Map<string, string>();
  /** Starts over with the sounds of another project. */
  reset(made: [string, AudioBuffer][]) { this.all.clear(); this.signs.clear(); this.big.clear(); this.made = new Map(made); made.forEach(([id, b]) => this.names.set(b, id)); this.n++; this.subs.forEach((f) => f()); }
  /** A sound that somebody else made. */
  learn(id: string, b: AudioBuffer) { this.made.set(id, b); this.names.set(b, id); this.n++; this.subs.forEach((f) => f()); }
  /** Long files, from which only the stretches that are needed are read. */ private far = new Map<string, Tap>();
  /** Whether any of the long files can be heard. */
  farHeard(p: Project) { return p.clips.some((c) => !c.muted && this.far.has(c.asset)) || p.audios.some((a) => !a.muted && this.far.has(a.asset)); }
  /** What the clips on long files sound like between two times, at their own speed. `most` leaves out clips that are longer. */
  async parts(p: Project, from: number, to: number, most = Infinity): Promise<Parts> {
    const out: Parts = new Map(), one = async (id: string, asset: string, start: number, a: number, b: number, speed: number) => {
      const tap = this.far.get(asset), lo = Math.max(from - start, 0), hi = Math.min(to - start, (b - a) / speed); if (!tap || hi <= lo || hi - lo > most) return; const got = await tap.read(Math.max(0, a + lo * speed - 0.05), a + hi * speed + 0.05); if (!got) return;
      const own = await atRate(got.buffer); if (speed === 1) { out.set(id, { buffer: own, at: got.at }); return; } const l = await paced(Array.from({ length: Math.min(2, own.numberOfChannels) }, (_, i) => own.getChannelData(i)), speed), n = new AudioBuffer({ length: Math.max(1, l[0].length), numberOfChannels: l.length, sampleRate: own.sampleRate }); l.forEach((d, i) => n.copyToChannel(d as Float32Array<ArrayBuffer>, i)); out.set(id, { buffer: n, at: got.at / speed });
    };
    for (const [, places] of filmsOf(p)) for (const { clip: c, start } of places) if (!c.muted) await one(c.id, c.asset, start, c.from, c.to, c.speed); for (const a of p.audios) if (!a.muted) await one(a.id, a.asset, a.start, a.from, a.to, 1); return out;
  }
  /** Lets go of what was only read for an export. */
  trim() { this.far.clear(); this.big.forEach((k) => { if (this.all.has(k)) this.put(k, null); }); this.big.clear(); }
  /** Mixes a timeline down to one sound. A long one, or one with long files in it, is mixed stretch by stretch where it is needed. */
  private async mix(a: Asset, every: boolean, assets: Map<string, Asset>, fresh: () => boolean): Promise<AudioBuffer | null> {
    const p = a.line!, long = a.duration > LONG || heavyIn(p, assets); if (!a.duration || (long && !every)) return null;
    await Promise.all([...used(p)].flatMap((id) => [...this.all].flatMap(([k, x]) => (k.startsWith(`${id}@`) && x instanceof Promise ? [x] : [])))); if (!fresh()) return null;
    const make = async (from: number, to: number, parts?: Parts) => { const desk = deskOf(p, this, assets, parts); return desk.tracks.some((t) => t.clips.some((c) => !c.off)) ? within(videoBook(p, assets, from), () => mixdown(desk, from, to, RATE)) : null; };
    if (long) { this.far.set(a.id, { read: async (from, to) => { const end = Math.min(to, a.duration); if (end <= from) return null; const b = await make(from, end, await this.parts(p, from, end)); return b && { buffer: b, at: from }; } }); return null; }
    const b = await make(0, a.duration); if (b) this.names.set(b, a.id); return b;
  }
  private read(key: string, a: Asset, speed: number, every: boolean, assets: Map<string, Asset>): Promise<void> | undefined {
    const sign = this.signs.get(a.id), fresh = () => this.all.has(key) && this.signs.get(a.id) === sign, keep = (b: AudioBuffer | null) => { if (fresh()) this.put(key, b); };
    if (this.made.has(a.id) && speed === 1) return undefined;
    if (speed !== 1) return (async () => { const had = this.all.get(`${a.id}@1`); await (had instanceof Promise ? had : undefined); const b = this.get(a.id); if (!b) { keep(null); return; } const l = await paced(Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), speed), n = getAudioContext().createBuffer(l.length, Math.max(1, l[0].length), b.sampleRate); l.forEach((d, i) => n.copyToChannel(d as Float32Array<ArrayBuffer>, i)); keep(n); })();
    if (a.line) return (async () => { await null; let b: AudioBuffer | null = null; try { b = await this.mix(a, every, assets, fresh); } catch (e) { if (every) { keep(null); throw e; } console.warn(e); } if (b && fresh()) this.onPeaks(a.id, peaksOf(b, PEAKS)); keep(b); })();
    if (!every && a.duration > LONG) return Promise.resolve().then(() => keep(null));
    return (async () => {
      await null; let b: AudioBuffer | null = null; // The one who asked has to note it down first.
      try { const file = a.file ?? (await (await fetch(a.url)).blob()); if (every && (a.duration > LONG || file.size >= HEAVY)) { const tap = await tapOf(file); if (tap) { if (!tap.silent) this.far.set(a.id, tap); keep(null); return; } } if (every || file.size < HEAVY) { b = await getAudioContext().decodeAudioData(await file.arrayBuffer()); this.names.set(b, a.id); } }
      catch { if (every && (a.kind === 'audio' || (await speaks(a.url)))) { keep(null); throw new Error('The sound could not be read'); } }
      if (b && !a.peaks) this.onPeaks(a.id, peaksOf(b, PEAKS)); keep(b);
    })();
  }
  /** The file a sound belongs to. A sound that is new becomes one. */
  home(b: AudioBuffer, name: string, hidden: boolean): string {
    const had = this.names.get(b); if (had) return had; const id = uid(), file = fileOf(b); this.names.set(b, id); this.made.set(id, b);
    queueMicrotask(() => this.onMade({ id, kind: 'audio', name, url: file ? URL.createObjectURL(file) : '', ...(file && { file }), duration: b.duration, w: 0, h: 0, peaks: peaksOf(b, PEAKS), hidden })); return id;
  }
}

/** Sounds of single clips, each with the second of its file it begins at. */
type Parts = Map<string, { buffer: AudioBuffer; at: number }>;
/** Brings a sound to the rate everything is mixed at. A browser does that well when it reads a file, and poorly while it plays one. */
async function atRate(b: AudioBuffer): Promise<AudioBuffer> {
  if (b.sampleRate === RATE) return b; const ctx = new OfflineAudioContext(1, 1, RATE), got: AudioBuffer[] = [];
  for (let c = 0; c < b.numberOfChannels; c++) { const one = new AudioBuffer({ length: b.length, sampleRate: b.sampleRate }); one.copyToChannel(b.getChannelData(c), 0); got.push(await ctx.decodeAudioData(await wav(one, 32).arrayBuffer())); }
  const out = new AudioBuffer({ length: got[0].length, numberOfChannels: got.length, sampleRate: RATE }); got.forEach((x, c) => out.copyToChannel(x.getChannelData(0), c)); return out;
}

/* ---------- Tracks ---------- */
export const isFilm = (id: string) => id === 'video' || /^over\d+$/.test(id);
const HUES = [HUE.green, HUE.blue, HUE.red];
const trackOf = (id: string, name: string, hue: string): Sounds['tracks'][number] => ({ id, name, hue, gain: 1, pan: 0, muted: false, solo: false, fx: [], sends: {} });
/** The clips of the video, each with the track its sound is on. */
const filmsOf = (p: Project): [string, Place[]][] => [['video', placesOf(p.clips)], ...stackOf(p.clips).map((row, i): [string, Place[]] => [`over${i}`, row])];
/** All tracks of a video. The picture has one for each of its rows, in front of the others. */
function tracksOf(p: Project): Sounds['tracks'] {
  const had = p.sound?.tracks ?? [], out = [...had], rows = Math.max(0, filmsOf(p).length - 1); let after = -1;
  for (let i = -1; i < rows; i++) { const id = i < 0 ? 'video' : `over${i}`, at = out.findIndex((t) => t.id === id); if (at >= 0) { after = at; continue; } out.splice(++after, 0, trackOf(id, i < 0 ? 'Video' : `Overlay ${i + 1}`, i % 2 ? HUE.blue : HUE.red)); }
  return out;
}
const OWN = /~s\d*$/;
/** The sound that was taken off a clip goes by the name of the clip, as long as the clip itself is silent. */
const nameIn = (p: Project, a: AudioItem) => { if (!OWN.test(a.id)) return a.id; const id = a.id.replace(OWN, ''), c = p.clips.find((x) => x.id === id); return c?.muted && p.audios.find((x) => x.id.replace(OWN, '') === id && OWN.test(x.id)) === a ? id : a.id; };
/** What the audio studio calls something from the video, and the way back. */
export const pieceOf = (p: Project, kind: 'clip' | 'audio', id: string) => { const a = kind === 'audio' && p.audios.find((x) => x.id === id); return a ? nameIn(p, a) : id; };
export function itemOf(p: Project, piece: string): { kind: 'clip' | 'audio'; id: string } | null { const a = p.audios.find((x) => nameIn(p, x) === piece); return a ? { kind: 'audio', id: a.id } : p.clips.some((x) => x.id === piece) ? { kind: 'clip', id: piece } : null; }

const slowed = (l: Device[] | undefined, by: number) => (!l ? [] : by === 1 ? l : l.map((d) => (varied(d) ? { ...d, ...moveKeys(d, 0, by) } : d)));
/** The volume of an item over time, under the name the audio studio has for it. */
function gainFrom(x: Clip | AudioItem, long: number): Pick<Piece, 'keys' | 'fns'> { const k = x.keys?.volume, f = x.fns?.volume; if (!k && !f) return {}; const all = { ...(k && { keys: { gain: k } }), ...(f && { fns: { gain: f } }) }; return long === 1 ? all : moveKeys(all, 0, long); }
/** Tracks from the audio studio, made ready for a video. Decibels that move, or go past what a volume here reaches, are handed to a plugin that counts in them. */
export const filmed = (d: Desk): Desk => ({ ...d, tracks: d.tracks.map((t) => ({ ...t, clips: t.clips.map((c): Piece => {
  if (c.plain || (!varied(c) && ampOf(c) <= 2)) return c; const dev = newDevice('gain', { gain: c.gain }); return { ...c, gain: 1, plain: true, keys: undefined, fns: undefined, fx: [{ ...dev, ...(c.keys && { keys: c.keys }), ...(c.fns && { fns: c.fns }) }, ...c.fx] };
}) })) });
/** Everything that can be heard in a video, as the audio studio sees it. */
export function deskOf(p: Project, reels: Reels, assets: Map<string, Asset>, parts?: Parts): Desk {
  const on = new Map<string, Piece[]>(), empty = new Set<string>(), add = (track: string, c: Piece) => { const l = on.get(track); if (l) l.push(c); else on.set(track, [c]); }, rows = filmsOf(p), its = tracksOf(p), torn = new Set(p.audios.filter((a) => OWN.test(a.id)).map((a) => a.id.replace(OWN, '')));
  for (const [track, places] of rows) for (const { clip: c, start } of places) {
    if (c.muted && (c.gone || torn.has(c.id))) continue; const a = assets.get(c.asset), part = parts?.get(c.id), buffer = a?.kind === 'video' && (part?.buffer ?? reels.get(a.id, c.speed)); if (!buffer) { if (a?.kind === 'video' && !c.muted) empty.add(track); continue; } const from = c.from / c.speed;
    add(track, { id: c.id, name: c.name ?? a.name, buffer, ...(part && { zero: part.at }), start, from, to: Math.max(from + 0.01, part ? c.to / c.speed : Math.min(c.to / c.speed, buffer.duration)), fadeIn: c.fadeIn, fadeOut: c.fadeOut, gain: c.volume, plain: true, off: c.muted, fx: slowed(c.sfx, 1 / c.speed), ...gainFrom(c, 1 / c.speed) });
  }
  for (const a of p.audios) { const f = assets.get(a.asset), part = parts?.get(a.id), buffer = part?.buffer ?? reels.get(a.asset); if (!buffer) continue; const dry = a.voice && reels.get(a.voice.asset); add(its.some((t) => t.id === a.track) ? a.track! : its.find((t) => !isFilm(t.id) && !t.bus)?.id ?? 'video', { id: nameIn(p, a), name: a.name ?? f?.name ?? 'Sound', buffer, ...(part && { zero: part.at }), start: a.start, from: a.from, to: Math.max(a.from + 0.01, part ? a.to : Math.min(a.to, buffer.duration)), fadeIn: a.fadeIn, fadeOut: a.fadeOut, gain: a.volume, plain: true, off: a.muted, fx: a.sfx ?? [], ...gainFrom(a, 1), ...(a.voice && dry && { voice: { id: a.voice.id, buffer: dry, from: a.voice.from, to: a.voice.to } }) }); }
  return { master: p.sound?.master ?? FLAT, tracks: its.filter((t) => !isFilm(t.id) || on.has(t.id) || empty.has(t.id)).map((t) => ({ ...t, muted: t.muted || (p.quiet && isFilm(t.id)), clips: on.get(t.id) ?? [] })) };
}
/** Seconds of sound that are made in one go. */
const PART = 300;
/** All that can be heard between two times, brought to a loudness. A long stretch comes in parts, or hours of sound would have to fit into memory at once. */
export async function* mixed(p: Project, reels: Reels, assets: Map<string, Asset>, from: number, to: number, loud: number, off: () => boolean): AsyncGenerator<AudioBuffer> {
  const total = Math.max(1, Math.ceil((to - from) * RATE)), long = to - from > PART * 2, step = long ? PART * RATE : total, join = long ? 960 : 0, lead = long ? Math.max(2, ring(deskOf(p, reels, assets))) : 0;
  // Every part starts a little early, so that echoes and compressors are where they would be, and fades over into the next.
  const make = async (at: number, n: number, now?: number) => { const x = from + at / RATE, pre = Math.min(lead, x), y = x + n / RATE, mix = await mixdown(deskOf(p, reels, assets, await reels.parts(p, x - pre, y + 1)), x - pre, y, RATE), even = long && now === undefined ? mix : await leveled(mix, loud, now), skip = Math.round(pre * RATE) / RATE; return slice(even, skip, Math.min(even.duration, skip + n / RATE)); };
  let now: number | undefined; if (long && loud) { const m = meter(RATE); for (let at = 0; at < total; at += step) { if (off()) return; m.add(await make(at, Math.min(step, total - at))); } now = m.value(); }
  let tail: Float32Array[] | undefined;
  for (let at = 0; at < total; at += step) {
    if (off()) return; const n = Math.min(step, total - at), more = at + n < total ? join : 0, b = await make(at, n + more, now), out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE }), next: Float32Array[] = [];
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), o = out.getChannelData(c); o.set(d.subarray(0, n)); if (tail) for (let i = 0; i < Math.min(join, n); i++) { const w = (i + 0.5) / join; o[i] = o[i] * w + tail[c][i] * (1 - w); } next.push(d.slice(n, n + more)); }
    tail = more ? next : undefined; yield out;
  }
}
/** What of the video plays through the mixer. The rest plays from its file. */
export const voicedOf = (p: Project, d: Desk) => new Set(d.tracks.flatMap((t) => t.clips.map((c) => itemOf(p, c.id)?.id ?? c.id)));
/** Which track the sound of an item goes to. */
export const routeOf = (p: Project): Map<string, string> => new Map([...filmsOf(p).flatMap(([t, l]) => l.map((x): [string, string] => [x.clip.id, t])), ...p.audios.map((a): [string, string] => [a.id, a.track ?? 'video'])]);

const clean = <T extends Record<string, unknown>>(all: T | undefined, id: string, v: unknown): T | undefined => { const { [id]: _, ...rest } = (all ?? {}) as Record<string, unknown>, next = v ? { ...rest, [id]: v } : rest; return Object.keys(next).length ? (next as T) : undefined; };
/** What is turned on a sound, without what moves it. */
function turned<T extends Clip | AudioItem>(x: T, was: Piece | undefined, c: Piece, long: number): Partial<T> {
  const out: Partial<Clip & AudioItem> = {}, back = long === 1 ? c : { ...c, ...moveKeys(c, 0, long) };
  if (!was || was.gain !== c.gain || was.plain !== c.plain) out.volume = Math.min(2, ampOf(c)); if (!was || was.fadeIn !== c.fadeIn) out.fadeIn = c.fadeIn; if (!was || was.fadeOut !== c.fadeOut) out.fadeOut = c.fadeOut;
  if (!was || !!was.off !== !!c.off) out.muted = !!c.off; if (was ? was.name !== c.name : true) out.name = c.name; if (!was || was.fx !== c.fx) out.sfx = c.fx.length ? slowed(c.fx, long) : undefined;
  if (was?.keys !== c.keys) out.keys = clean(x.keys, 'volume', back.keys?.gain as Key[] | undefined); if (was?.fns !== c.fns) out.fns = clean(x.fns, 'volume', back.fns?.gain as Fn[] | undefined);
  return out as Partial<T>;
}
/** Carries what the audio studio made of `a` back into the video. */
export function carried(p: Project, a: Desk, b: Desk, reels: Reels): Project {
  const flat = (d: Desk) => new Map(d.tracks.flatMap((t) => t.clips.map((c): [string, { c: Piece; track: string }] => [c.id, { c, track: t.id }]))), was = flat(a), now = flat(b), films = new Set(p.clips.map((c) => c.id)), fresh: AudioItem[] = [], known = new Set<string>();
  const moved = (x: { c: Piece; track: string }, y: { c: Piece; track: string }) => x.track !== y.track || (['start', 'from', 'to', 'buffer', 'voice'] as const).some((k) => x.c[k] !== y.c[k]);
  const item = (id: string, { c, track }: { c: Piece; track: string }, of?: string, hidden = false): AudioItem => { const base: AudioItem = { id, asset: reels.home(c.buffer, c.name, hidden), start: c.start, from: c.from, to: c.to, volume: 1, muted: false, fadeIn: 0, fadeOut: 0, track, ...(of && { of }), ...(c.voice && { voice: { id: c.voice.id, asset: reels.home(c.voice.buffer, c.name, true), from: c.voice.from, to: c.voice.to } }) }; return { ...base, ...turned(base, undefined, c, 1) }; };
  const mine = new Map(p.audios.map((x) => [nameIn(p, x), x]));
  const clips = p.clips.map((c) => {
    const x = was.get(c.id); if (!x || mine.has(c.id)) return c; const y = now.get(c.id); known.add(c.id); if (!y) return { ...c, muted: true, gone: true }; if (x.c === y.c && x.track === y.track) return c;
    if (!moved(x, y)) return { ...c, ...turned(c, x.c, y.c, c.speed) };
    let id = `${c.id}~s`; for (let n = 2; p.audios.some((k) => k.id === id); n++) id = `${c.id}~s${n}`; fresh.push(item(id, y, c.id, true)); return { ...c, muted: true };
  });
  const audios = p.audios.flatMap((k) => {
    const name = nameIn(p, k), x = was.get(name), y = now.get(name); if (!x) return [k]; known.add(name); if (!y) return []; if (x.c === y.c && x.track === y.track) return [k]; const n = y.c;
    return [{ ...k, ...turned(k, x.c, n, 1), track: y.track, start: n.start, from: n.from, to: n.to, ...(x.c.buffer !== n.buffer && { asset: reels.home(n.buffer, n.name, true) }), ...(x.c.voice !== n.voice && { voice: n.voice && { id: n.voice.id, asset: reels.home(n.voice.buffer, n.name, true), from: n.voice.from, to: n.voice.to } }) }];
  });
  // The other half of a cut sound still belongs to the same clip.
  for (const [id, y] of now) if (!known.has(id) && !was.has(id)) { const kin = [...was.values()].find((x) => x.c.buffer === y.c.buffer && Math.abs(x.c.start - x.c.from - y.c.start + y.c.from) < 1e-4), of = kin && (films.has(kin.c.id) ? kin.c.id : mine.get(kin.c.id)?.of); fresh.push(item(id, y, of)); }
  const had = tracksOf(p), seen = new Set(a.tracks.map((t) => t.id)), lift = p.quiet && b.tracks.some((t) => isFilm(t.id) && !t.muted && a.tracks.find((x) => x.id === t.id)?.muted);
  const tracks = [...had.filter((t) => !seen.has(t.id)), ...b.tracks.map(({ clips: _, ...t }) => { const x = had.find((k) => k.id === t.id), same = a.tracks.find((k) => k.id === t.id)?.muted === t.muted; return p.quiet && x && isFilm(t.id) && same && !lift ? { ...t, muted: x.muted } : t; })];
  return { ...p, clips, audios: fresh.length ? [...audios, ...fresh] : audios, quiet: p.quiet && !lift, sound: { tracks, master: b.master } };
}

/** Where the first moment of a clip's file would stand on the timeline. */
const zeroOf = (p: Project, id: string) => { const x = placeOf(p.clips, id); return x && { c: x.clip, t: x.start - x.clip.from / x.clip.speed, start: x.start }; };
/** Puts a project in order after any change: sounds taken off a clip follow it, every sound has a track, and no two plugins share a name. `far` tells a change made in the audio studio, where an empty track is left alone. */
export function tidy(old: Project, p: Project, far = false): Project {
  if (old.clips === p.clips && old.audios === p.audios) return p; let audios = p.audios, clips = p.clips;
  if (clips.some((c) => c.gone && !c.muted)) clips = clips.map((c) => (c.gone && !c.muted ? { ...c, gone: undefined } : c));
  if (!far && audios.some((a) => a.of) && old.clips !== p.clips) {
    const more: AudioItem[] = [], known = new Set(old.clips.map((c) => c.id)), added = p.clips.filter((c) => !known.has(c.id));
    audios = audios.flatMap((a) => {
      if (!a.of) return [a]; const x = zeroOf(old, a.of), before = old.audios.find((k) => k.id === a.id); let y = zeroOf(p, a.of), of = a.of;
      // Of a clip cut in two, only the second half was kept.
      if (!y && x) { const heir = added.find((c) => c.asset === x.c.asset && c.speed === x.c.speed && c.from < x.c.to && c.to > x.c.from); if (heir) { of = heir.id; y = zeroOf(p, of); } }
      if (!y) return x ? [] : [a]; if (!x || !before) return [a];
      let n = of === a.of ? a : { ...a, of }; const by = x.c.speed === y.c.speed ? y.t - x.t : y.start - x.start; if (Math.abs(by) > 1e-6 && before.start === a.start) { const start = a.start + by, over = Math.max(0, -start); if (over >= a.to - a.from) return []; n = { ...n, start: start + over, from: a.from + over }; }
      for (const c of added) {
        if (c.id === of || c.asset !== y.c.asset || c.speed !== x.c.speed) continue; const z = zeroOf(p, c.id)!, own = (k: AudioItem) => ({ ...k, id: OWN.test(k.id) ? `${c.id}~s` : uid(), of: c.id });
        // The clip was cut in two, or a copy of it was made.
        if (Math.abs(c.from - y.c.to) < 1e-6 && Math.abs(c.to - x.c.to) < 1e-6 && c.from > x.c.from) { const cut = z.start - n.start; if (cut > 0.02 && cut < n.to - n.from - 0.02) { more.push({ ...own(n), start: z.start, from: n.from + cut, fadeIn: 0, voice: undefined }); n = { ...n, to: n.from + cut, fadeOut: 0, voice: undefined }; } else if (cut <= 0.02) n = { ...n, of: c.id }; }
        else if (c.from === x.c.from && c.to === x.c.to) more.push({ ...own(n), start: Math.max(0, n.start + z.t - y.t) });
      }
      return [n];
    });
    if (more.length) audios = [...audios, ...more];
  }
  let list = tracksOf(p); const ends = (a: AudioItem) => a.start + a.to - a.from;
  if (audios.some((a) => !list.some((t) => t.id === a.track))) for (const a of audios) if (!list.some((t) => t.id === a.track)) {
    let to = list.find((t) => !isFilm(t.id) && !t.bus && !audios.some((x) => x.id !== a.id && x.track === t.id && x.start < ends(a) - 0.001 && ends(x) > a.start + 0.001))?.id;
    if (!to) { const n = list.filter((t) => !isFilm(t.id) && !t.bus).length; to = `t-${a.id}`; const at = list.findIndex((t) => t.bus), t = trackOf(to, `Audio ${n + 1}`, HUES[n % HUES.length]); list = at < 0 ? [...list, t] : [...list.slice(0, at), t, ...list.slice(at)]; }
    audios = audios.map((x) => (x.id === a.id ? { ...x, track: to } : x));
  }
  // A track that was only made for a sound goes with it, unless something was set on it.
  if (!far) list = list.filter((t) => !t.id.startsWith('t-') || t.fx.length || t.gain !== 1 || t.pan || t.keys || t.fns || Object.keys(t.sends).length || audios.some((a) => a.track === t.id) || !old.audios.some((a) => a.track === t.id));
  const ids = new Set<string>(), one = <T extends { sfx?: Device[] }>(x: T): T => { if (!x.sfx) return x; if (x.sfx.some((d) => ids.has(d.id))) return { ...x, sfx: freshOf(x.sfx) }; x.sfx.forEach((d) => ids.add(d.id)); return x; };
  if ([...clips, ...audios].filter((x) => x.sfx).length > 1) { clips = clips.map(one); audios = audios.map(one); }
  const sound = p.sound || audios.length ? { tracks: list, master: p.sound?.master ?? FLAT } : undefined; return { ...p, clips, audios, sound };
}
/** Whether the sound of all clips is off, and the way to turn it off or on. */
export const isQuiet = (p: Project) => p.quiet || !!p.sound?.tracks.find((t) => t.id === 'video')?.muted;
export const hushed = (p: Project): Partial<Project> => (isQuiet(p) ? { quiet: false, sound: p.sound && { ...p.sound, tracks: p.sound.tracks.map((t) => (isFilm(t.id) && t.muted ? { ...t, muted: false } : t)) } } : { quiet: true });
