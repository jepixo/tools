import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react';
import type { Fn, Key } from '../media/keys';
import { shiftOf, type Spot } from './auto';
import type { Device, Param } from './devices';
import type { Cell, Loudness, Piece, Player, Project, Rig, Settings, Ear, Track } from './mixer';
import type { Own } from './synth/instruments';
import type { Note } from './time';
import { clamp } from '../media/small';
import type { Clock } from '../media/kit';
import type { Midi, useLive } from './live';
import { MASTER } from './mixer';
import { moveKeys } from '../media/keys';

/** A stretch of the timeline and, when it was drawn on the spectrum, the pitches it covers. */
export interface Range { a: number; b: number; lo?: number; hi?: number }
export type Aim = 'clip' | 'track' | 'master';
export interface Sound { id: string; name: string; buffer: AudioBuffer }

/** What plays the project: the player here, or that of the video studio. */
export interface Deck { clock: Clock; readonly playing: boolean; seek(t: number): void; stop(): void; rig?: Rig; loud?: Loudness; resetLoud(): void; ear?: (id?: string) => Ear | undefined }
/** What a track, or everything, sounds like right now. */
export const earOf = (d: Deck, id?: string): Ear | undefined => (d.ear ? d.ear(id) : id ? d.rig?.strips.get(id)?.tap : d.rig?.tap);
/** What every panel shares. A panel keeps only its own view, such as its zoom, so two of the same kind can look at different things. */
export interface Studio {
  project: Project; player: Deck; playing: boolean; theme: string; compact: boolean; busy: boolean; snap: boolean; setSnap: (v: boolean) => void;
  track?: Track; clip?: Piece; range: Range | null; setRange: (r: Range | null) => void; pick: (track: string, clip: string) => void;
  edit: (fn: (l: Track[]) => Track[], tag?: string) => void; patchTrack: (id: string, p: Partial<Track>, tag?: string) => void; patchClip: (id: string, p: Partial<Piece>, tag?: string) => void; setMaster: (gain: number) => void;
  /** Turns a knob: at the playhead when it has points, or else for good. */
  turn: (at: Spot, all: Record<string, number>, tag?: string) => void;
  putKeys: (list: { at: Spot; id: string; keys?: Key[]; /** What the knob stays at when no points are left. */ last?: number }[], tag?: string) => void; setFns: (at: Spot, id: string, fns: Fn[] | undefined, tag?: string) => void;
  /** Brings the automation panel up. */ graph: () => void; /** Brings the plugins up, at one of them. */ rack: (home: string, dev: string) => void;
  setFx: (home: string, fn: (l: Device[]) => Device[], tag?: string) => void; addDevice: (d: Device, home?: string, at?: number) => void;
  sounds: Sound[]; browse: () => void; open: (f: File[], into?: string, at?: number) => void; lay: (p: Piece[], into?: string) => void; addBus: () => void;
  /** Changes the sound of a clip itself. */
  bake: (c: Piece, how: (b: AudioBuffer) => AudioBuffer | Promise<AudioBuffer>, voice?: string) => Promise<void>;
  split: () => void; remove: () => void; copy: () => void; keep: () => void; merge: (cross: number) => Promise<void>;
  board: { current: AudioBuffer | null };
  /** Opens a file as a sound. Says so itself when it cannot. */ decode: (f: File) => Promise<Sound | null>;
  /** What only a studio with instruments has. The video studio has none. */
  band?: Band;
}
type Live = ReturnType<typeof useLive>;
/** An instrument with its knobs set: a preset. */
export interface Ready { kind: string; name: string; p?: Record<string, number>; own?: Own; /** Effects that come with it. */ fx?: Device[] }
/** Notes that are open in the note editor: those of a clip, or of a pattern on a track. */
export interface Sheet { key: string; track: string; name: string; notes: Note[]; /** Beats. */ span: number; clip?: Piece; scene?: string }
export interface Band {
  /** Tempo, bars, key and scale. */ tune: (p: Partial<Settings>, tag?: string) => void;
  /** Gives a track an instrument, a new one if there is none to give it to. Returns the track. */ cast: (r: Ready, into?: string) => string;
  /** A track with nothing on it, for whatever comes. Returns it. */ newTrack: (name?: string) => string; /** Whether a track plays drums. */ isKit: (track: string) => boolean;
  /** A recording as an instrument on a track of its own. */ sampled: (x: Sound) => void; /** Lets an idea be heard. */ tryIdea: (name: string) => void;
  /** Puts an idea into a pattern, on a track that suits it or a new one. */ idea: (name: string, track?: string, scene?: string) => void;
  setInst: (track: string, fn: (l: Device[]) => Device[], tag?: string) => void;
  /** Puts notes on a track. Returns the clip. */ write: (track: string, name: string, notes: Note[], span: number, at?: number, long?: number) => string;
  /** Changes the open notes, and with them every clip that shares them. */ setNotes: (at: Pick<Sheet, 'track' | 'clip' | 'scene'>, fn: (l: Note[]) => Note[], tag?: string, span?: number) => void;
  /** The pattern that is worked on. It comes into being with its first note. */ scene: string; setScene: (id: string) => void; addScene: (from?: string) => string; dropScene: (id: string) => void; nameScene: (id: string, name: string) => void;
  setCell: (track: string, scene: string, cell: Cell | undefined, tag?: string) => void; /** Lays a pattern on the timeline, on every track that plays in it. */ place: (scene: string, at: number, times?: number) => void; /** Gives a clip notes of its own. */ part: (clip: string) => void;
  /** Plays patterns, as they are or each track its own. */ player: Player; /** Lays what was started by hand on the timeline. */ capture: () => void;
  /** The part of a recording that a clip plays. */ piece: (c: Piece) => AudioBuffer;
  /** Plays a note with a key of the computer, if that is on and it is one. */ typing: Live['typing']; typingOn: boolean; setTyping: (v: boolean) => void; midi: Midi;
  /** Makes sound out of notes. */ bounce: (track: string, clip?: string) => Promise<void>;
  /** Keys held down by hand, whether on the screen, the computer or a MIDI keyboard. */ strike: (p: number, v?: number, track?: string, /** Its end is seen to, whatever the fingers on the glass do. */ own?: boolean) => void; release: (p: number) => void; /** A short note that ends by itself. */ ping: (p: number, v?: number, track?: string, ms?: number) => void; wheel: (w: { mod?: number; bend?: number; press?: number }) => void;
  /** Lets a preset be heard without putting it anywhere. */ audition: (r: Ready, notes?: number[]) => void; hush: () => void;
  down: Set<number>; hear: (f: () => void) => () => void; tick: boolean; setTick: (v: boolean) => void; show: (panel: string, opt?: Record<string, unknown>) => void;
  sheet?: Sheet; /** Opens a finished song as a project of its own. The one that is open is stored first. */ openSong: (name: string) => Promise<void>;
}
/** Called when everything is silenced, for what plays past the song. */
export const still = new Set<() => void>();
export const StudioContext = createContext<Studio>(null as unknown as Studio);
export const useStudio = () => useContext(StudioContext);

/** What the rack last used points at, so the browser adds plugins where they can be seen. */
let last: Aim = 'track'; const hear = new Set<() => void>();
export const setLastAim = (a: Aim) => { if (a !== last) { last = a; hear.forEach((f) => f()); } };
export const useLastAim = () => useSyncExternalStore((f) => { hear.add(f); return () => hear.delete(f); }, () => last);
/** Whose plugins a rack shows. Its home is the id of a clip or a track, or the master. */
export function aimed(s: Studio, aim: Aim): { home: string; name: string; hue?: string; fx: Device[]; tap?: Ear } | null {
  if (aim === 'master') return { home: MASTER, name: 'Master', fx: s.project.master.fx, tap: earOf(s.player) };
  if (aim === 'clip') return s.clip && !s.clip.notes ? { home: s.clip.id, name: s.clip.name, hue: s.track?.hue, fx: s.clip.fx, tap: s.track && earOf(s.player, s.track.id) } : null;
  return s.track ? { home: s.track.id, name: s.track.name, hue: s.track.hue, fx: s.track.fx, tap: earOf(s.player, s.track.id) } : null;
}

/** One plugin that a rack should show. A rack that opens because of it still hears it. */
type Shown = { aim: Aim; dev: string; when: number }; let shown: Shown | null = null; const racks = new Set<(x: Shown) => void>();
export const showIn = (aim: Aim, dev: string) => { shown = { aim, dev, when: performance.now() }; racks.forEach((f) => f(shown!)); };
export const hearRack = (f: (x: Shown) => void) => { racks.add(f); if (shown && performance.now() - shown.when < 600) f(shown); return () => { racks.delete(f); }; };

/** What is being dragged from one panel to another. */
export type Cargo = { type: 'new'; device: () => Device } | { type: 'move'; home: string; id: string } | { type: 'sound'; sound: Sound } | { type: 'made'; name: string; /** Makes or fetches it once it is wanted. */ get: () => Promise<Sound> } | { type: 'preset'; ready: Ready } | { type: 'idea'; name: string } | { type: 'scene'; id: string } | { type: 'mod'; from: string };
export const cargo: { now: Cargo | null } = { now: null };
export const carry = (c: Cargo, label: string) => ({ draggable: true, onDragStart: (e: React.DragEvent) => { e.stopPropagation(); cargo.now = c; e.dataTransfer.setData('text/plain', label); e.dataTransfer.effectAllowed = 'copyMove'; }, onDragEnd: () => { cargo.now = null; } });
/** Takes a dragged plugin, new or from another rack. */
export function receive(s: Studio, home: string, at?: number, copy = false) {
  const c = cargo.now; cargo.now = null; if (!c || (c.type !== 'new' && c.type !== 'move')) return false;
  if (c.type === 'new') { s.addDevice(c.device(), home, at); return true; }
  const p = s.project, from = c.home === MASTER ? p.master.fx : p.tracks.find((t) => t.id === c.home)?.fx ?? p.tracks.flatMap((t) => t.clips).find((x) => x.id === c.home)?.fx, d = from?.find((x) => x.id === c.id); if (!d) return false;
  if (c.home === home) { s.setFx(home, (l) => { const i = l.findIndex((x) => x.id === d.id), rest = l.filter((x) => x.id !== d.id), to = at ?? rest.length; return [...rest.slice(0, to > i ? to - 1 : to), d, ...rest.slice(to > i ? to - 1 : to)]; }); return true; }
  const by = (id: string) => { const x = p.tracks.flatMap((t) => t.clips).find((k) => k.id === id); return x ? shiftOf(x) : 0; };
  if (!copy) s.setFx(c.home, (l) => l.filter((x) => x.id !== d.id)); s.addDevice({ ...d, ...moveKeys(d, by(c.home) - by(home)), id: Math.random().toString(36).slice(2, 10) }, home, at); return true;
}

/** Runs on every frame while the panel is there. */
export function useFrame(fn: () => void) { const f = useRef(fn); f.current = fn; useEffect(() => { let id = 0; const go = () => { f.current(); id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id); }, []); }
/** Makes a canvas as sharp as the screen and clears it. */
export function sheet(c: HTMLCanvasElement | null) { if (!c) return null; const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(d, 0, 0, d, 0, 0); return { g, w, h }; }
export const tint = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();
export const freqAt = (p: number) => 20 * 1000 ** p, freqTo = (f: number) => Math.log(Math.max(f, 1) / 20) / Math.log(1000);
export const hz = (f: number) => (f >= 1000 ? `${(f / 1000).toFixed(f >= 10000 ? 1 : 2).replace(/\.?0+$/, '')}k` : `${Math.round(f)}`);
/** A knob's value in words. */
export const say = (q: Param, v: number) => { const x = v * (q.scale ?? 1); return q.unit === ' Hz' && q.log && q.max > 100 ? `${hz(x)}${x >= 1000 ? 'Hz' : ' Hz'}` : `${x.toFixed(q.digits ?? 0)}${q.unit ?? ''}`; };
/** Where a value sits on its knob or slider, 0 to 1, and back. */
export const toP = (q: Param, v: number) => clamp(q.log ? Math.log(v / q.min) / Math.log(q.max / q.min) : (v - q.min) / (q.max - q.min), 0, 1);
export const fromP = (q: Param, p: number) => { const v = q.log ? q.min * (q.max / q.min) ** p : q.min + (q.max - q.min) * p; return q.digits === 0 && !q.log ? Math.round(v) : v; };
