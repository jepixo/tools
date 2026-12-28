import { moveKeys, run, type Fns, type Keys, type Span } from '../media/keys';
import { book, within } from '../media/links';
import { KINDS, type Device, type Param } from './devices';
import { MASTER, endOf, totalOf, type Piece, type Project, type Track } from './mixer';

/** Knobs that move by themselves. Points on a clip are kept in its sound's own time, so they stay with the sound when the clip is moved, trimmed or cut. */
export interface Moving { keys?: Keys; fns?: Fns }
/** What a knob belongs to: a track, a clip or the master, or one of their plugins. */
export interface Spot { home: string; dev?: string }
export type Owner = Moving & (Device | Track | Piece | Project['master']);

export const varied = (x: Moving) => !!x.keys || !!x.fns;
export const VOLUME: Param = { id: 'gain', name: 'Volume', min: 0, max: 2, def: 1, scale: 100, unit: '%' };
export const PAN: Param = { id: 'pan', name: 'Pan', min: -1, max: 1, def: 0, scale: 100 };
export const SEND: Param = { id: 'send', name: '', min: 0, max: 1, def: 0, scale: 100, unit: '%' };
export const BOOST: Param = { id: 'gain', name: 'Gain', min: -36, max: 24, def: 0, unit: ' dB', digits: 1 };
/** The loudness knob of a clip. */
export const gainOf = (c: Piece) => (c.plain ? VOLUME : BOOST);
export const spanOf = (q: Param): Span => ({ min: q.min, max: q.max, log: q.log, scale: q.scale, whole: q.digits === 0 && !q.log && !q.scale && !q.unit });
/** Choices and the controls that build a new room cannot glide. */
export const glides = (q: Param) => !q.options && !q.still;

const at = (x: Moving, id: string, base: number, t: number, q: Param) => (x.keys?.[id] || x.fns?.[id] ? run(x.keys?.[id], x.fns?.[id], base, t, spanOf(q)) : base);
/** A thing as it is at one moment of its own time. */
export function deviceAt(d: Device, t: number): Device { if (!varied(d)) return d; const p = { ...d.p }; for (const q of KINDS[d.kind]?.params ?? []) if (glides(q)) p[q.id] = at(d, q.id, d.p[q.id] ?? q.def, t, q); return { ...d, p }; }
export const trackAt = (k: Track, t: number): Track => (varied(k) ? { ...k, gain: at(k, 'gain', k.gain, t, VOLUME), pan: at(k, 'pan', k.pan, t, PAN), sends: Object.fromEntries(Object.entries(k.sends).map(([id, v]) => [id, at(k, id, v, t, SEND)])) } : k);
export const boostAt = (c: Piece, t: number) => at(c, 'gain', c.gain, t, gainOf(c));
export const masterAt = (m: Project['master'], t: number) => at(m, 'gain', m.gain, t, VOLUME);
/** From a clip's own time to the timeline's. */
export const shiftOf = (c: Piece) => c.start - c.from;
/** Anything in the project that changes by itself. */
export const anyMoving = (p: Project) => varied(p.master) || p.master.fx.some(varied) || p.tracks.some((k) => varied(k) || k.fx.some(varied) || !!k.inst?.some(varied) || k.clips.some((c) => varied(c) || c.fx.some(varied)));
export const allAt = (p: Project, t: number): Project => within(book()?.at(t), () => (anyMoving(p) ? { master: { ...p.master, gain: masterAt(p.master, t), fx: p.master.fx.map((d) => deviceAt(d, t)) }, ...(p.set && { set: p.set }), tracks: p.tracks.map((k) => ({ ...trackAt(k, t), fx: k.fx.map((d) => deviceAt(d, t)), ...(k.inst && { inst: k.inst.map((d) => deviceAt(d, t)) }), clips: k.clips.map((c) => { const s = t - shiftOf(c); return { ...c, gain: boostAt(c, s), fx: c.fx.map((d) => deviceAt(d, s)) }; }) })) } : p));

export interface Found { x: Owner; /** Its own time plus this is the timeline's. */ by: number; from: number; to: number; /** Whose plugin it is. */ holder: string }
export function find(p: Project, { home, dev }: Spot): Found | undefined {
  const all = totalOf(p.tracks), own = <T extends { fx: Device[] }>(o: T): Owner | undefined => (dev ? (o as { inst?: Device[] }).inst?.find((d) => d.id === dev) ?? o.fx.find((d) => d.id === dev) : (o as unknown as Owner));
  if (home === MASTER) { const x = own(p.master); return x && { x, by: 0, from: 0, to: all, holder: 'Master' }; }
  for (const k of p.tracks) { if (k.id === home) { const x = own(k); return x && { x, by: 0, from: 0, to: all, holder: k.name }; } for (const c of k.clips) if (c.id === home) { const x = own(c); return x && { x, by: shiftOf(c), from: c.start, to: endOf(c), holder: c.name }; } }
}
export function swap(p: Project, { home, dev }: Spot, fn: (x: Owner) => Owner): Project {
  const own = <T extends { fx: Device[] }>(o: T): T => (dev ? { ...o, fx: o.fx.map((d) => (d.id === dev ? (fn(d) as Device) : d)), ...((o as { inst?: Device[] }).inst && { inst: (o as { inst?: Device[] }).inst!.map((d) => (d.id === dev ? (fn(d) as Device) : d)) }) } : (fn(o as unknown as Owner) as unknown as T));
  if (home === MASTER) return { ...p, master: own(p.master) };
  return { ...p, tracks: p.tracks.map((k) => (k.id === home ? own(k) : k.clips.some((c) => c.id === home) ? { ...k, clips: k.clips.map((c) => (c.id === home ? own(c) : c)) } : k)) };
}
const isDevice = (x: Owner): x is Moving & Device => 'kind' in x;
const isPiece = (x: Owner): x is Moving & Piece => 'buffer' in x;
/** Every knob of a thing that can move. */
export function paramsIn(p: Project, x: Owner): Param[] {
  if (isDevice(x)) return KINDS[x.kind].params.filter(glides); if (isPiece(x)) return [gainOf(x)]; if (!('sends' in x)) return [VOLUME];
  return [VOLUME, PAN, ...(x.bus ? [] : p.tracks.filter((b) => b.bus).map((b) => ({ ...SEND, id: b.id, name: `To ${b.name}` })))];
}
export const baseOf = (x: Owner, id: string): number => (isDevice(x) ? x.p[id] ?? 1 : id === 'gain' ? x.gain : id === 'pan' ? (x as Track).pan : (x as Track).sends[id] ?? 0);
export const withBase = (x: Owner, id: string, v: number): Owner => (isDevice(x) ? { ...x, p: { ...x.p, [id]: v } } : id === 'gain' || id === 'pan' ? { ...x, [id]: v } : { ...x, sends: { ...(x as Track).sends, [id]: v } });
export const nowOf = (x: Owner, q: Param, t: number) => at(x, q.id, baseOf(x, q.id), t, q);
/** Puts away a list, or takes it out when it is empty. */
export const put = <K extends 'keys' | 'fns'>(x: Owner, what: K, id: string, l: NonNullable<Moving[K]>[string] | undefined): Owner => { const { [id]: _, ...rest } = (x[what] ?? {}) as Record<string, unknown>, next = l?.length ? { ...rest, [id]: l } : rest; return { ...x, [what]: Object.keys(next).length ? next : undefined } as Owner; };
/** Moves everything on a clip in time, for when its sound is replaced by one that starts elsewhere or has another length. */
export const reTime = <T extends Moving & { fx: Device[] }>(x: T, by: number, stretch = 1): T => (by || stretch !== 1 ? { ...x, ...moveKeys(x, by, stretch), fx: x.fx.map((d) => (varied(d) ? { ...d, ...moveKeys(d, by, stretch) } : d)) } : x);
