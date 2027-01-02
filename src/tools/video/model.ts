import type { Doc, Gradient, Show, Styles } from '../../studio/model';
import type { Device } from '../audio/devices';
import type { Moving } from '../media/open';
import type { Sounds } from './sound';
import type { Line } from './lines';
import type { Deep } from '../media/raw';
import { counted, type Drives } from './numbers';
import { clamp, uid } from '../media/small';
import { moveKeys, run, type Fns, type Keys } from '../media/keys';
import { chain, firm } from './graph';
import { settled } from './group';
import { follow, tied } from './follow';
import type { Track } from './place';
import { START, formed, isNamed, nodeDial, nodeValue, partsOf, setNode, type Board, type ColourNode } from './nodes';

export const ASPECTS = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1], '4:5': [4, 5], '3:4': [3, 4], '4:3': [4, 3], '21:9': [21, 9] } as const;
/** One of these, or a size of your own. */
export type Aspect = keyof typeof ASPECTS | 'own';
/** What holds for the whole project. */
export interface Settings { fps: number; /** Pixels on the short side. */ short: number; /** Width and height of a shape of your own. */ own: [number, number]; /** Seconds a new picture stays. */ still: number; /** Seconds a new transition takes. */ cut: number; /** Loudness an export is brought to, in LUFS. 0 leaves it as mixed. */ loud: number }
export const SET: Settings = { fps: 30, short: 1080, own: [1920, 1080], still: 4, cut: 0.5, loud: 0 };
export const FPS = [12, 15, 23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60], SHORTS: [number, string][] = [[480, '480p'], [720, '720p'], [1080, '1080p'], [1440, '1440p'], [2160, '4K']];
type Shaped = Pick<Project, 'aspect' | 'set'>;
export const setOf = (p: Shaped): Settings => (p.set ? { ...SET, ...p.set } : SET), ratioOf = (p: Shaped): readonly [number, number] => (p.aspect === 'own' ? setOf(p).own : ASPECTS[p.aspect]), isTall = (p: Shaped) => ratioOf(p)[0] < ratioOf(p)[1];
/** Pixels on the short side of the finished picture. */
export const shortOf = (p: Shaped) => (p.aspect === 'own' ? Math.min(...setOf(p).own) : setOf(p).short);
/** Pixels for a shape whose short side is `short`. Encoders want even numbers. */
export const sizeOf = (p: Shaped, short = shortOf(p), most = 8192) => { const [w, h] = ratioOf(p), k = Math.min(short / Math.min(w, h), most / Math.max(w, h)), even = (n: number) => Math.max(2, Math.round((n * k) / 2) * 2); return { w: even(w), h: even(h) }; };

export interface Grade { brightness: number; contrast: number; saturation: number; warmth: number; blur: number; grayscale: number; sepia: number; vignette: number }
export const PLAIN: Grade = { brightness: 1, contrast: 1, saturation: 1, warmth: 0, blur: 0, grayscale: 0, sepia: 0, vignette: 0 };
export const FILTERS: { name: string; grade: Grade }[] = [
  { name: 'None', grade: PLAIN },
  { name: 'Cinema', grade: { ...PLAIN, brightness: 0.98, contrast: 1.18, saturation: 0.88, sepia: 0.14, vignette: 0.4 } },
  { name: 'Vivid', grade: { ...PLAIN, brightness: 1.06, contrast: 1.12, saturation: 1.45 } },
  { name: 'Sunset', grade: { ...PLAIN, brightness: 1.04, contrast: 1.05, saturation: 1.2, sepia: 0.25, warmth: 0.5, vignette: 0.2 } },
  { name: 'Frost', grade: { ...PLAIN, brightness: 1.05, saturation: 0.85, warmth: -0.55 } },
  { name: 'Noir', grade: { ...PLAIN, brightness: 1.02, contrast: 1.32, grayscale: 1, vignette: 0.5 } },
  { name: 'Silver', grade: { ...PLAIN, brightness: 1.12, contrast: 0.92, grayscale: 1 } },
  { name: 'Faded', grade: { ...PLAIN, brightness: 1.1, contrast: 0.8, saturation: 0.75, sepia: 0.12 } },
  { name: 'Retro', grade: { ...PLAIN, contrast: 1.08, saturation: 0.9, sepia: 0.55, vignette: 0.35 } },
  { name: 'Night', grade: { ...PLAIN, brightness: 0.8, contrast: 1.2, saturation: 0.8, warmth: -0.4, vignette: 0.55 } },
  { name: 'Punch', grade: { ...PLAIN, contrast: 1.4, saturation: 1.3 } },
  { name: 'Dream', grade: { ...PLAIN, brightness: 1.14, contrast: 0.9, saturation: 1.1, warmth: 0.2, blur: 1.2 } },
];
export const cssFilter = (g: Grade, px = 1) => `brightness(${g.brightness}) contrast(${g.contrast}) saturate(${g.saturation}) grayscale(${g.grayscale}) sepia(${g.sepia})${g.blur ? ` blur(${(g.blur * px).toFixed(2)}px)` : ''}`;
export const sameGrade = (a: Grade, b: Grade) => (Object.keys(PLAIN) as (keyof Grade)[]).every((k) => a[k] === b[k]);

export const TRANSITIONS = [['dissolve', 'Dissolve'], ['black', 'Fade to black'], ['white', 'Flash'], ['slide', 'Slide'], ['push', 'Push up'], ['wipe', 'Wipe'], ['zoom', 'Zoom']] as const;
export type TransitionKind = (typeof TRANSITIONS)[number][0];

export interface Asset {
  id: string; /** A `mesh` is a dense form of the 3D studio. It is always hidden: it stands in a scene and not on a timeline. */ kind: 'video' | 'image' | 'audio' | 'mesh'; name: string; url: string; duration: number; w: number; h: number;
  /** It has no file: it is a camera or a screen, and is there once somebody turns it on. */ live?: 'camera' | 'screen' | 'sound'; /** Which camera it was. */ from?: string; thumb?: string; /** Small frames side by side, spread evenly over the length. */ strip?: { image: HTMLCanvasElement; count: number; w: number; h: number }; /** What it was read from, to keep with the project. */ file?: File;
  peaks?: Float32Array; hidden?: boolean; /** More bits than the picture shows, from a RAW photo. */ deep?: Deep; /** The frames of a moving picture. */ moving?: Moving;
  /** A page of the Image Studio, drawn anew for every frame. It has no file. */ design?: Design; /** Seconds a moving design runs before it is over or begins anew. */ run?: number;
  /** A timeline of this project, played like a film. It has no file either. */ line?: Project;
}
export interface Design { doc: Doc; page: string }
/** What draws designs. It is empty until `design.ts` is loaded, which only happens once there is one. */
export const easel: { draw?: (d: Design, t: number, px: number, paper: boolean) => HTMLCanvasElement | undefined; warm?: (d: Design, px: number) => Promise<void>; watch?: (on: () => void) => () => void; clear?: () => void; pictures?: (doc: Doc) => { id: string; name: string; kind: string; get: () => Promise<Blob> }[] } = {};
export const PEAKS = 60; // loudness values kept for each second of sound

export interface Clip {
  id: string; asset: string; from: number; to: number; speed: number; volume: number; muted: boolean; fadeIn: number; fadeOut: number;
  fill: boolean; scale: number; x: number; y: number; rotation: number; opacity: number; flipX: boolean; flipY: boolean; grade: Grade; nodes?: ColourNode[]; comp?: ColourNode[]; nums?: ColourNode[]; /** Which number node feeds a slider. */ drives?: Drives;
  /** Values that change over time, by the file's own seconds, so a cut or a trim leaves them where they were. */ keys?: Keys; fns?: Fns;
  /** Plugins on its sound, and what the audio studio calls it. */ sfx?: Device[]; name?: string; /** Its sound was deleted in the audio studio. */ gone?: boolean;
  /** Lies over the main track from this second on, instead of standing in it. */ over?: number; /** How it mixes with what is under it. */ mix?: Mix; /** Whether a design shows the colour of its page. Left out, it does on the main track only. */ paper?: boolean;
  /** How far it stands in front of the picture, or behind it. Only a stage makes use of it. */ deep?: number;
  /** How this clip comes in after the one before it. */ enter?: { kind: TransitionKind; duration: number };
}
export const MIXES = [['source-over', 'Normal'], ['screen', 'Screen'], ['multiply', 'Multiply'], ['overlay', 'Overlay'], ['soft-light', 'Soft light'], ['lighten', 'Lighten'], ['darken', 'Darken'], ['lighter', 'Add'], ['difference', 'Difference']] as const;
export type Mix = (typeof MIXES)[number][0];
export interface TextItem {
  id: string; text: string; sticker?: boolean; start: number; duration: number; x: number; y: number; size: number; rotation: number;
  font: string; color: string; box: string; outline: string; align: 'left' | 'center' | 'right'; motion: 'none' | 'fade' | 'pop' | 'rise' | 'type';
  /** A time that runs by itself in the live studio: down from what is written, up from it, or the time of day. */ runs?: 'down' | 'up' | 'now'; /** The side of it that stays where it is when its words get longer. */ hold?: 'left' | 'right';
  /** The rest of a look from the image studio. Sizes count in letter heights. */ weight?: number; italic?: boolean; grad?: Gradient; letter?: number; line?: number; styles?: Styles; shadow?: { x: number; y: number; blur: number; color: string }; /** How it comes in, leaves and keeps moving. */ show?: Show;
  opacity?: number; /** How far it stands in front of the picture. */ deep?: number; nodes?: ColourNode[]; comp?: ColourNode[]; nums?: ColourNode[]; drives?: Drives; /** By seconds since its start. */ keys?: Keys; fns?: Fns;
}
/** The finished picture with every layer in it. Its nodes work on all of them at once, by the time of the project. */
export interface Whole { id: 'whole'; nodes?: ColourNode[]; comp?: ColourNode[]; nums?: ColourNode[]; drives?: Drives; keys?: Keys; fns?: Fns }
export const WHOLE: Whole = { id: 'whole' };
export const wholeOf = (p: Project): Whole => p.whole ?? WHOLE;
/** Anything with a picture of its own: it takes effects and colours. */
export type Layer = Clip | TextItem | Whole;
export interface AudioItem { id: string; asset: string; start: number; from: number; to: number; volume: number; muted: boolean; fadeIn: number; fadeOut: number; /** By the file's own seconds. */ keys?: Keys; fns?: Fns;
  sfx?: Device[]; name?: string; /** The track of the audio studio it is on. */ track?: string; /** The clip whose sound it was. It follows that clip. */ of?: string; /** The voice it wears, and how it sounded before. */ voice?: { id: string; asset: string; from: number; to: number } }
/** Depth without 3D: layers at different distances shift against each other when the camera moves, and those in front throw a shadow. */
export interface Stand { /** Where the camera is, as a share of the picture. */ x: number; y: number; /** How much larger things in front are. */ near: number; /** How far the camera drifts by itself, and how often. */ sway: number; pace: number; /** How dark the shadows are. */ shade: number }
export const STAND: Stand = { x: 0, y: 0, near: 0.25, sway: 0.4, pace: 0.25, shade: 0.5 };
/** How one shot turns into the next, over how many seconds. */
export interface Way { kind: string; long: number }
export interface Live { /** Lines that lie over every shot, such as names and logos. */ over: string[]; way: Way; /** How a shot comes in, where it has a way of its own. */ ways?: Record<string, Way> }
export interface Project { clips: Clip[]; texts: TextItem[]; audios: AudioItem[]; aspect: Aspect; back: string; quiet: boolean; whole?: Whole; set?: Partial<Settings>; /** The tracks, plugins and master of the audio studio. */ sound?: Sounds; /** The other timelines of a project. Only the main one has them. */ lines?: Line[]; /** What was tracked in its films. */ tracks?: Track[]; /** Its layers stand at different depths, and a camera looks at them. */ stage?: Stand; /** What the live studio keeps with a show. */ live?: Live }
export const BLANK: Project = { clips: [], texts: [], audios: [], aspect: '16:9', back: '#000000', quiet: false };
export type Selection = { kind: 'clip' | 'text' | 'audio' | 'cut' | 'whole'; id: string } | null;

const text = { font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 } as const;
export const TEXT_STYLES: { name: string; style: Omit<TextItem, 'id' | 'start' | 'duration'> }[] = [
  { name: 'Default', style: { ...text, text: 'Your text', size: 56 } },
  { name: 'Title', style: { ...text, text: 'BIG TITLE', font: 'Bungee', size: 96, motion: 'pop' } },
  { name: 'Caption', style: { ...text, text: 'Your caption here', size: 42, box: '#1f1f1f', y: 0.36 } },
  { name: 'Outline', style: { ...text, text: 'Outlined', size: 64, outline: '#1f1f1f', y: 0.34 } },
  { name: 'Yellow tag', style: { ...text, text: 'New drop', size: 48, color: '#1f1f1f', box: '#F2AA00', motion: 'rise' } },
  { name: 'Elegant', style: { ...text, text: 'Once upon a time', font: 'Abril Fatface', size: 72, motion: 'fade' } },
  { name: 'Pixel', style: { ...text, text: 'GAME ON', font: 'PressStart2P', size: 48, color: '#3FC8FF', outline: '#1f1f1f' } },
  { name: 'Typing', style: { ...text, text: 'Typing it out...', font: 'JetBrains Mono', size: 44, motion: 'type' } },
];
export const STICKERS = [...'😂😍🥳😎🤯😭😡👀🔥✨💯❤️👍👏🙌🎉🚀⭐⚡💥🎬🎵📍✅❌❓💡🏆🌈🍕'.matchAll(/\p{Extended_Pictographic}\uFE0F?/gu)].map((m) => m[0]);

export const newClip = (a: Asset, still = SET.still): Clip => ({
  id: uid(), asset: a.id, from: 0, to: a.kind === 'image' ? a.run || still : a.duration, speed: 1, volume: 1, muted: false, fadeIn: 0, fadeOut: 0,
  fill: false, scale: 1, x: 0, y: 0, rotation: 0, opacity: 1, flipX: false, flipY: false, grade: PLAIN,
});
export const newAudio = (a: Asset, start: number): AudioItem => ({ id: uid(), asset: a.id, start, from: 0, to: a.duration, volume: 0.8, muted: false, fadeIn: 0, fadeOut: 0 });

/** A slider: what it turns and how far. */
export interface Dial { /** What the whole numbers from its lowest one on stand for. */ names?: string[]; id: string; name: string; min: number; max: number; step?: number; scale?: number; unit?: string; digits?: number; reset: number }
const pct = { scale: 100, unit: '%' }, whole = { scale: 100 };
/** Only where there is a stage. */
export const DEEP: Dial = { id: 'deep', name: 'Depth', min: -1, max: 1, ...whole, reset: 0 };
export const CLIP_DIALS: Dial[] = [
  { id: 'scale', name: 'Scale', min: 0.1, max: 4, ...pct, reset: 1 }, { id: 'x', name: 'Position X', min: -1, max: 1, ...whole, reset: 0 }, { id: 'y', name: 'Position Y', min: -1, max: 1, ...whole, reset: 0 },
  { id: 'rotation', name: 'Rotate', min: -180, max: 180, step: 1, unit: '°', reset: 0 }, { id: 'opacity', name: 'Opacity', min: 0, max: 1, ...pct, reset: 1 }, { id: 'volume', name: 'Volume', min: 0, max: 2, ...pct, reset: 1 },
];
export const GRADE_DIALS: Dial[] = [
  { id: 'brightness', name: 'Brightness', min: 0.3, max: 1.8, ...whole, reset: 1 }, { id: 'contrast', name: 'Contrast', min: 0.3, max: 1.8, ...whole, reset: 1 }, { id: 'saturation', name: 'Saturation', min: 0, max: 2, ...whole, reset: 1 }, { id: 'warmth', name: 'Warmth', min: -1, max: 1, ...whole, reset: 0 },
  { id: 'grayscale', name: 'Black and white', min: 0, max: 1, ...whole, reset: 0 }, { id: 'sepia', name: 'Sepia', min: 0, max: 1, ...whole, reset: 0 }, { id: 'vignette', name: 'Vignette', min: 0, max: 1, ...whole, reset: 0 }, { id: 'blur', name: 'Blur', min: 0, max: 20, step: 0.5, digits: 1, reset: 0 },
];
export const TEXT_DIALS: Dial[] = [
  { id: 'size', name: 'Size', min: 12, max: 400, step: 1, reset: 56 }, { id: 'x', name: 'Position X', min: -0.6, max: 0.6, step: 0.005, ...whole, reset: 0 }, { id: 'y', name: 'Position Y', min: -0.6, max: 0.6, step: 0.005, ...whole, reset: 0 }, { id: 'rotation', name: 'Rotate', min: -180, max: 180, step: 1, unit: '°', reset: 0 }, { id: 'opacity', name: 'Opacity', min: 0, max: 1, ...pct, reset: 1 },
  { id: 'letter', name: 'Letter spacing', min: -0.2, max: 1, step: 0.005, ...pct, reset: 0 }, { id: 'line', name: 'Line spacing', min: 0.6, max: 3, step: 0.01, digits: 2, reset: 1.25 },
];
export const AUDIO_DIALS: Dial[] = [{ id: 'volume', name: 'Volume', min: 0, max: 2, ...pct, reset: 0.8 }];
export const said = (d: Dial, v: number) => `${(v * (d.scale ?? 1)).toFixed(d.digits ?? 0)}${d.unit ?? ''}`;
export type Item = Clip | TextItem | AudioItem | Whole;
interface Graphs { nodes?: ColourNode[]; comp?: ColourNode[]; nums?: ColourNode[] }
/** The graph of a layer, or its number nodes. */
export const listOf = (c: Graphs, b: Board) => c[b] ?? START[b];
export const nodesOf = (c: Graphs) => c.nodes ?? START.nodes;
/** Everything that is done to a layer's picture, in one list. */
export const fullOf = (c: Graphs) => settled(chain(c.comp, nodesOf(c)));
const TRACE = new Set(['id', 'v', 'from', 'pos', 'open', 'tiles', 'out', 'hue', 'name', 'frame']), idle = (n: ColourNode) => !Object.keys(n.v).length && Object.entries(n).every(([k, v]) => v === undefined || TRACE.has(k));
/** An old layer had two graphs, one that put pictures together and one for colours. This gives it one that makes the same picture. A layer that has one already comes back as it is. */
export const merged = <T extends Graphs & { drives?: Drives; keys?: Keys; fns?: Fns }>(x: T): T => {
  if (!x.comp) return x; const { comp, ...rest } = x, nums = x.nums?.map((n) => ({ ...n, home: undefined, pos: undefined })), used = (id: string) => [x.keys, x.fns, x.drives].some((l) => Object.keys(l ?? {}).some((k) => isNamed(k) && partsOf(k)[0] === id));
  if (!comp.length) return rest as T; if (!x.nodes?.length || (x.nodes.length === 1 && idle(x.nodes[0]) && !used(x.nodes[0].id))) return { ...rest, nodes: comp, nums: x.nums?.map((n) => ({ ...n, home: undefined })) } as unknown as T;
  // Values that change over time belong to the node of the first graph when both have one of that name.
  const took = new Set(comp.map((n) => n.id)), to = new Map(x.nodes.filter((n) => took.has(n.id)).map((n) => [n.id, uid()])), of = (id: string) => to.get(id) ?? id, late = to.size ? firm(x.nodes).map((n) => ({ ...n, id: of(n.id), from: n.from.map(of), mask: n.mask && of(n.mask) })) : x.nodes;
  const hold = uid(), say = (id: string) => (id === '~cut' ? hold : id); return { ...rest, nodes: chain(comp, late).map((n) => ({ ...n, id: say(n.id), from: n.from?.map(say), pos: undefined })), nums } as unknown as T;
};
export const mergedAll = (p: Project): Project => ({ ...p, clips: p.clips.map(merged), texts: p.texts.map(merged), whole: p.whole && merged(p.whole), ...(p.lines && { lines: p.lines.map((l) => ({ ...l, project: mergedAll(l.project) })) }) });
/** What belongs to some nodes of a layer besides the nodes: the numbers wired into their sliders, their keyframes and their functions. */
export interface Bag { at: number; nums: ColourNode[]; drives: Drives; keys: Keys; fns: Fns }
const startOf = (x: Layer) => ('asset' in x ? x.from : 0);
export const bagOf = (x: Layer, ids: string[]): Bag => {
  const all = new Set(ids), nums: ColourNode[] = [], drives: Drives = {}, todo = [...ids];
  for (let id = todo.pop(); id; id = todo.pop()) for (const [k, from] of Object.entries(x.drives ?? {})) { if (!isNamed(k) || partsOf(k)[0] !== id) continue; const n = x.nums?.find((y) => y.id === from); if (!n) continue; drives[k] = from; if (!all.has(from)) { all.add(from); nums.push(n); todo.push(from); } }
  const mine = <V,>(l?: Record<string, V>) => Object.fromEntries(Object.entries(l ?? {}).filter(([k]) => isNamed(k) && all.has(partsOf(k)[0]))); return { at: startOf(x), nums, drives, keys: mine(x.keys), fns: mine(x.fns) };
};
/** Gives copied nodes what the first ones had. Numbers that this layer has already are shared, others come along. `ids` tells the new name of each node. */
export const unbag = <T extends Layer>(x: T, b: Bag, ids: Map<string, string>): T => {
  const to = new Map(ids), extra: ColourNode[] = [], had = new Set<string>(); for (const n of b.nums) { const same = x.nums?.find((y) => y.id === n.id); if (same) { had.add(n.id); continue; } to.set(n.id, n.id); extra.push(n); }
  const over = new Set(ids.values()), put = <V,>(now: Record<string, V> | undefined, more: Record<string, V>, on: (v: V) => V): Record<string, V> | undefined => { const out = Object.fromEntries(Object.entries(now ?? {}).filter(([k]) => !isNamed(k) || !over.has(partsOf(k)[0]))); for (const [k, v] of Object.entries(more)) { const [n, d] = partsOf(k); if (!had.has(n) && to.has(n)) out[`n:${to.get(n)}:${d}`] = on(v); } return Object.keys(out).length ? out : undefined; };
  const late = moveKeys({ keys: b.keys, fns: b.fns }, startOf(x) - b.at); return { ...x, nums: extra.length ? [...(x.nums ?? []), ...extra] : x.nums, drives: put(x.drives, b.drives, (id) => to.get(id) ?? id), keys: put(x.keys, late.keys ?? {}, (l) => l), fns: put(x.fns, late.fns ?? {}, (l) => l) };
};
/** Which graph a node is in. */
export const boardOf = (c: Graphs, node: string): Board => (c.nums?.some((n) => n.id === node) ? 'nums' : c.comp?.some((n) => n.id === node) ? 'comp' : 'nodes');
const nodeIn = (c: Graphs, node: string) => nodesOf(c).find((n) => n.id === node) ?? c.comp?.find((n) => n.id === node) ?? c.nums?.find((n) => n.id === node);
/** Sets a value of a node, wherever it is. */
export const withNode = <T extends object>(c: T, id: string, v: number): T => { const b = boardOf(c as Graphs, partsOf(id)[0]); return { ...c, [b]: setNode(listOf(c as Graphs, b), id, v) }; };
export const kindOf = (x: Layer) => ('text' in x ? 'text' as const : 'asset' in x ? 'clip' as const : 'whole' as const);
export const selOf = (x: Layer) => ({ kind: kindOf(x), id: x.id });
export const layerOf = (p: Project, id: string): Layer | undefined => id === 'whole' ? wholeOf(p) : p.clips.find((c) => c.id === id) ?? p.texts.find((x) => x.id === id);
/** The file a layer shows, if it shows one. */
export const assetOf = (x?: Layer) => (x && 'asset' in x ? x.asset : undefined);
export const valueOf = (x: Item, id: string): number => (isNamed(id) ? nodeValue(nodeIn(x as Clip, partsOf(id)[0]), partsOf(id)[1]) : 'grade' in x && id in x.grade ? x.grade[id as keyof Grade] : (x as unknown as Record<string, number>)[id] ?? ('text' in x ? WORDS : DIALS).get(id)?.reset ?? 1);
const DIALS = new Map([...CLIP_DIALS, ...GRADE_DIALS, DEEP].map((d) => [d.id, d])), WORDS = new Map([...TEXT_DIALS, DEEP].map((d) => [d.id, d]));
export const dialOf = (x: Item, id: string) => isNamed(id) ? nodeDial(id) : ('text' in x ? WORDS : DIALS).get(id)!;
/** An item as it is at one moment, with every changing value filled in. `bare` leaves its functions out, and what it hangs on: that is what the sliders show and change. */
export function still<T extends Item>(x: T, t: number, bare = false): T {
  const raw = x; for (const b of ['nodes', 'comp'] as const) { const l = (x as unknown as Clip)[b], now = l && formed(l, t); if (now !== l) x = { ...x, [b]: now }; }
  const fed = !bare && 'drives' in x && x.drives; const goes = (l: T): T => (bare || !tied(l) ? l : follow(l, raw, t)); if (!x.keys && !fed && (bare || !x.fns)) return goes(x); let out = { ...x } as Record<string, unknown>;
  for (const id of new Set([...Object.keys(x.keys ?? {}), ...(bare ? [] : Object.keys(x.fns ?? {}))])) { const v = run(x.keys?.[id], bare ? undefined : x.fns?.[id], valueOf(x, id), t, dialOf(x, id)); if (isNamed(id)) out = withNode(out, id, v); else if ('grade' in x && id in PLAIN) out.grade = { ...(out.grade as Grade), [id]: v }; else out[id] = v; }
  if (fed) { const nums = (out.nums as ColourNode[] | undefined) ?? [], get = counted(nums, fed, t, nodeValue); for (const [id, from] of Object.entries(fed)) { const v = get(from); if (v === undefined || (isNamed(id) && (nums.some((n) => n.id === partsOf(id)[0]) || !nodeIn(out as Graphs, partsOf(id)[0])))) continue; const d = dialOf(x, id); if (!d) continue; const w = Math.min(d.max, Math.max(d.min, v / (d.scale ?? 1))); if (isNamed(id)) out = withNode(out, id, w); else if ('grade' in x && id in PLAIN) out.grade = { ...(out.grade as Grade), [id]: w }; else out[id] = w; } }
  return goes(out as unknown as T);
}
/** What a number node gives at a moment. */
export const numberAt = (x: Layer, id: string, t: number) => { const y = still(x, t); return counted(y.nums ?? [], y.drives ?? {}, t, nodeValue)(id) ?? 0; };

export const lengthOf = (c: Clip) => (c.to - c.from) / c.speed;
export interface Place { clip: Clip; start: number; end: number }
/** The clips of the main track, one after the other. */
export function placesOf(clips: Clip[]): Place[] { let at = 0; return clips.filter((c) => c.over === undefined).map((clip) => { const start = at; at += lengthOf(clip); return { clip, start, end: at }; }); }
/** The clips that lie over the main track, the lowest first. */
export const oversOf = (clips: Clip[]): Place[] => clips.flatMap((clip) => (clip.over === undefined ? [] : [{ clip, start: clip.over, end: clip.over + lengthOf(clip) }]));
export const placeOf = (clips: Clip[], id: string) => [...placesOf(clips), ...oversOf(clips)].find((x) => x.clip.id === id);
/** Rows for them: a clip goes above every one it covers. */
export function stackOf(clips: Clip[]): Place[][] { const rows: Place[][] = []; for (const x of oversOf(clips)) { let r = 0; rows.forEach((row, i) => { if (row.some((y) => y.start < x.end - 0.001 && y.end > x.start + 0.001)) r = i + 1; }); (rows[r] ??= []).push(x); } return rows; }
/** Moves a clip off the main track to lie over it, or back into it at the cut closest to where it is. */
export function lifted(p: Project, id: string, at?: number): Project {
  const x = placeOf(p.clips, id); if (!x) return p; const rest = p.clips.filter((c) => c !== x.clip), start = Math.max(0, at ?? x.start); if (x.clip.over === undefined) return { ...p, clips: [...rest, { ...x.clip, over: start, enter: undefined }] };
  const spots = placesOf(rest), next = spots.find((s) => (s.start + s.end) / 2 > start), i = next ? rest.indexOf(next.clip) : rest.length; return { ...p, clips: [...rest.slice(0, i), { ...x.clip, over: undefined, mix: undefined }, ...rest.slice(i)] };
}
export const endOf = (p: Project) => Math.max(0, placesOf(p.clips).at(-1)?.end ?? 0, ...oversOf(p.clips).map((x) => x.end), ...p.texts.map((t) => t.start + t.duration), ...p.audios.map((a) => a.start + a.to - a.from));

/** Puts items that overlap in time on separate rows. */
export function rowsOf<T>(items: T[], span: (t: T) => [number, number]): T[][] {
  const rows: T[][] = [], ends: number[] = [];
  for (const it of [...items].sort((a, b) => span(a)[0] - span(b)[0])) {
    const [a, b] = span(it); let r = ends.findIndex((e) => e <= a + 0.001); if (r < 0) { r = rows.length; rows.push([]); }
    rows[r].push(it); ends[r] = b;
  }
  return rows;
}

/** Moves everything that changes over time: points, functions, curves and outlines. */
const moveAll = <T extends { keys?: Keys; fns?: Fns; nodes?: ColourNode[]; comp?: ColourNode[] }>(x: T, by: number) => { const on = (l?: ColourNode[]) => l?.map((n) => (n.shapes || n.magic || n.when ? { ...n, when: n.when && [n.when[0] + by, n.when[1] + by] as [number, number], shapes: n.shapes && Object.fromEntries(Object.entries(n.shapes).map(([k, q]) => [k, q?.map((z) => ({ ...z, t: z.t + by }))])), magic: n.magic && { ...n.magic, at: n.magic.at + by, frames: n.magic.frames.map((f) => ({ ...f, t: f.t + by })) } } : n)); return { ...moveKeys(x, by), ...(x.nodes && { nodes: on(x.nodes) }), ...(x.comp && { comp: on(x.comp) }) }; };
const LEAST = 0.1;
export type Grip = 'move' | 'left' | 'right';
/** The project after an item was dragged or trimmed by `d` seconds. The timeline shows it during the drag and keeps it at the end. */
export function dragged(p: Project, sel: NonNullable<Selection>, grip: Grip, d: number, assets: Map<string, Asset>): Project {
  const swap = <T extends { id: string }>(l: T[], fn: (t: T) => T) => l.map((x) => (x.id === sel.id ? fn(x) : x));
  if (sel.kind === 'text') return { ...p, texts: swap(p.texts, (t) => {
    if (grip === 'move') return { ...t, start: Math.max(0, t.start + d) };
    if (grip === 'right') return { ...t, duration: Math.max(LEAST, t.duration + d) };
    const k = clamp(d, -t.start, t.duration - LEAST); return { ...t, start: t.start + k, duration: t.duration - k, ...moveAll(t, -k) };
  }) };
  if (sel.kind === 'audio') return { ...p, audios: swap(p.audios, (a) => {
    if (grip === 'move') return { ...a, start: Math.max(0, a.start + d) };
    if (grip === 'right') return { ...a, to: clamp(a.to + d, a.from + LEAST, assets.get(a.asset)?.duration ?? a.to) };
    const k = clamp(d, -Math.min(a.start, a.from), a.to - a.from - LEAST); return { ...a, start: a.start + k, from: a.from + k };
  }) };
  if (sel.kind !== 'clip') return p;
  if (p.clips.find((c) => c.id === sel.id)?.over !== undefined && grip === 'move') return { ...p, clips: swap(p.clips, (c) => ({ ...c, over: Math.max(0, c.over! + d) })) };
  if (grip === 'move') {
    const places = placesOf(p.clips), mine = places.find((x) => x.clip.id === sel.id); if (!mine) return p;
    const mid = (mine.start + mine.end) / 2 + d, rest = places.filter((x) => x !== mine);
    const at = rest.filter((x) => (x.start + x.end) / 2 < mid).length, clips = rest.map((x) => x.clip); clips.splice(at, 0, mine.clip); clips.push(...oversOf(p.clips).map((x) => x.clip));
    return clips.every((c, i) => c === p.clips[i]) ? p : { ...p, clips };
  }
  return { ...p, clips: swap(p.clips, (c) => {
    const a = assets.get(c.asset); if (c.over !== undefined && grip === 'left') d = Math.max(d, -c.over); const k = d * c.speed, along = (to: Clip): Clip => (c.over !== undefined && grip === 'left' ? { ...to, over: Math.max(0, c.over + lengthOf(c) - lengthOf(to)) } : to);
    if (a?.kind === 'image') { const to = clamp(c.to + (grip === 'left' ? -k : k), c.from + LEAST * c.speed, c.from + 600); return along({ ...c, to, ...(grip === 'left' ? moveAll(c, to - c.to) : {}) }); }
    return grip === 'left' ? along({ ...c, from: clamp(c.from + k, 0, c.to - LEAST * c.speed) }) : { ...c, to: clamp(c.to + k, c.from + LEAST * c.speed, a?.duration ?? c.to) };
  }) };
}

/** Cuts the item in two at `t`. Returns the new second half's id, or nothing when `t` is not inside it. */
const part = (s: Show, less: keyof Show): Show | undefined => { const n = { ...s }; delete n[less]; return Object.keys(n).length ? n : undefined; };
export function split(p: Project, sel: Selection, t: number): { project: Project; sel: Selection } | null {
  const id = uid(), two = <T extends { id: string }>(l: T[], at: T, a: T, b: T) => l.flatMap((x) => (x === at ? [a, b] : [x]));
  const inside = (a: number, b: number) => t > a + LEAST && t < b - LEAST;
  const tx = sel?.kind === 'text' && p.texts.find((x) => x.id === sel.id);
  if (tx && inside(tx.start, tx.start + tx.duration)) return { project: { ...p, texts: two(p.texts, tx, { ...tx, duration: t - tx.start, ...(tx.show && { show: part(tx.show, 'out') }) }, { ...tx, id, ...(tx.show && { show: part(tx.show, 'in') }), start: t, duration: tx.start + tx.duration - t, motion: 'none', ...moveAll(tx, tx.start - t) }) }, sel: { kind: 'text', id } };
  const au = sel?.kind === 'audio' && p.audios.find((x) => x.id === sel.id);
  if (au && inside(au.start, au.start + au.to - au.from)) { const cut = au.from + t - au.start; return { project: { ...p, audios: two(p.audios, au, { ...au, to: cut, fadeOut: 0 }, { ...au, id, start: t, from: cut, fadeIn: 0 }) }, sel: { kind: 'audio', id } }; }
  const own = sel?.kind === 'clip' ? placeOf(p.clips, sel.id) : undefined, at = own?.clip.over !== undefined ? (inside(own.start, own.end) ? own : undefined) : placesOf(p.clips).find((x) => inside(x.start, x.end)); if (!at) return null;
  const c = at.clip, cut = c.from + (t - at.start) * c.speed;
  return { project: { ...p, clips: two(p.clips, c, { ...c, to: cut, fadeOut: 0 }, { ...c, id, from: cut, fadeIn: 0, enter: undefined, ...(c.over !== undefined && { over: t }) }) }, sel: { kind: 'clip', id } };
}

/** Where the time `t` of the timeline falls in an item's own seconds, kept inside it, and the way back. */
export function inside(p: Project, sel: Selection): { item: Item; of: (t: number) => number; at: (k: number) => number; from: number; to: number } | null {
  if (!sel || sel.kind === 'cut') return null;
  if (sel.kind === 'whole') { const to = endOf(p); return { item: wholeOf(p), of: (t) => clamp(t, 0, to), at: (k) => k, from: 0, to }; }
  if (sel.kind === 'text') { const x = p.texts.find((i) => i.id === sel.id); return x ? { item: x, of: (t) => clamp(t - x.start, 0, x.duration), at: (k) => x.start + k, from: x.start, to: x.start + x.duration } : null; }
  if (sel.kind === 'audio') { const x = p.audios.find((i) => i.id === sel.id); return x ? { item: x, of: (t) => clamp(x.from + t - x.start, x.from, x.to), at: (k) => x.start + k - x.from, from: x.start, to: x.start + x.to - x.from } : null; }
  const m = placeOf(p.clips, sel.id); if (!m) return null; const c = m.clip;
  return { item: c, of: (t) => clamp(c.from + (t - m.start) * c.speed, c.from, c.to), at: (k) => m.start + (k - c.from) / c.speed, from: m.start, to: m.end };
}

export function removed(p: Project, sel: Selection): Project {
  if (!sel) return p; const keep = (x: { id: string }) => x.id !== sel.id;
  if (sel.kind === 'text') return { ...p, texts: p.texts.filter(keep) };
  if (sel.kind === 'audio') return { ...p, audios: p.audios.filter(keep) };
  if (sel.kind === 'cut') return { ...p, clips: p.clips.map((c) => (c.id === sel.id ? { ...c, enter: undefined } : c)) };
  return { ...p, clips: p.clips.filter(keep) };
}

/** The marked stretch after its start or end moves to `t`. */
export const marked = (r: { a: number; b: number } | null, side: 'i' | 'o', t: number, total: number) => { const n = side === 'i' ? { a: t, b: r && r.b > t ? r.b : total } : { a: r && r.a < t ? r.a : 0, b: Math.min(t, total) }; return n.b - n.a > 0.01 ? n : r; };
export const timecode = (t: number, fps: number) => { const n = Math.round(fps), f = Math.floor(t * exact(fps) + 0.001), two = (x: number) => String(Math.floor(x)).padStart(2, '0'); const h = Math.floor(f / n / 3600); return `${h ? `${h}:` : ''}${two((f / n / 60) % 60)}:${two((f / n) % 60)}:${two(f % n)}`; };
/** 29.97 and its like stand for a thousand and one parts. */
export const exact = (fps: number) => (Math.abs(fps - Math.round(fps)) < 1e-6 ? fps : (Math.round(fps) * 1000) / 1001);
