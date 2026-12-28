import { toHsva } from '../../../ui/ColorPicker';
import type { Key, Keys } from '../../media/keys';
import { EFFECTS, effectOf } from '../effects';
import { ASPECTS, BLANK, FILTERS, PLAIN, TEXT_STYLES, TRANSITIONS, newAudio, newClip, type Aspect, type Asset, type AudioItem, type Clip, type Dial, type Grade, type Project, type TextItem, type TransitionKind } from '../model';
import { calmed, steadyKeys, type Shake } from '../steady';
import { LOOKS, NODE_DIALS, named, type ColourNode, type Lut } from '../nodes';

/** What every knob of a tool is set to. Those of an effect go by `f.effect.knob`, those of the colour page by their name there, and those of the tool itself begin with `o.`. */
export type Values = Record<string, number>;
export interface Knob extends Dial { /** Every doubling is the same step. */ log?: boolean }
/** A line that is written on the film for a while. */
export interface Said { from: number; to: number; text: string }
/** What a tool works with besides its knobs. */
/** One text on the film and everything set for it. */
export interface Worded { text: string; letters: string; colour: string; v: Values }
export interface Stuff { files: Asset[]; /** The second file: music, a logo, a background. */ other?: Asset; lut?: Lut; text: string; colour: string; lines: Said[]; /** Which look of the letters. */ letters: string; /** How the film shakes. */ shake?: Shake | null; /** Where the marked part goes, by the names of the window it lies in. */ path?: Keys | null; /** Several texts, each with its own place, look and time. */ texts?: Worded[] }
export interface Made { v: Values; picked: string; it: Stuff }
/** What comes out. `parts` are several films, `frame` is the picture that is on the screen. */
export type Kind = 'film' | 'parts' | 'gif' | 'frames' | 'frame';
/** A small tool: a project of the video studio with one film in it and a few knobs in front. Nothing here draws or encodes by itself. */
export interface Recipe {
  /** Goes at the end of the file's name. */ tag: string;
  /** Which files it works on. */ of?: 'film' | 'films' | 'gif' | 'photos' | 'photo-and-sound' | 'slides';
  makes?: Kind;
  /** Effects or looks to pick one from. */ pick?: string[]; /** Shows them as small pictures. */ thumbs?: boolean;
  /** Effects that are always on, one after the other. */ chain?: string[];
  front?: string[]; more?: string[]; own?: Knob[];
  /** Where the knobs start. Some depend on the file. */ from?: Values | ((a: Asset) => Values);
  styles?: Record<string, Values>;
  names?: Record<string, string>;
  /** Knobs that mean nothing as the others stand. */ hides?: (id: string, v: Values) => boolean;
  /** The second file it can take, and whether it needs it. */ other?: 'sound' | 'picture' | 'film'; must?: boolean;
  /** Something else to hand it. */ asks?: 'lut' | 'lines' | 'text'; colour?: string | ((v: Values) => boolean);
  /** A stretch of the film is chosen. */ span?: number;
  /** What a finger on the picture moves. */ drags?: [x: string, y: string] | 'crop' | 'hue' | 'part';
  /** Looks at the whole film first: how it shakes. */ watches?: boolean; /** Shows what is in the picture and writes no film. */ tells?: boolean;
  /** When it makes a moving GIF instead of a film. */ gif?: (v: Values) => boolean;
  /** Whether the film as it was can be looked at. */ before?: boolean;
  /** Leaves out the sound. */ silent?: boolean; clear?: (m: Made) => boolean;
  /** The project. `last` is for the file: only cropping shows something else before. */ build: (m: Made, last: boolean) => Project;
  /** Lets size, pictures a second and quality be set. */ writes?: boolean;
  /** Brings the file down to a size, in megabytes. */ sized?: boolean;
}

const own = (id: string, name: string, min: number, max: number, reset: number, o: Partial<Knob> = {}): Knob => ({ id: `o.${id}`, name, min, max, reset, step: 0.01, ...o });
const pick = (id: string, name: string, names: string[], reset = 0): Knob => own(id, name, 0, names.length - 1, reset, { step: 1, digits: 0, names });
const pct = { scale: 100, unit: '%', digits: 0 }, secs = { unit: ' s', digits: 1, step: 0.1 };
const SHAPES = ['9:16', '1:1', '4:5', '16:9', '3:4', '4:3', '21:9'] as const, FITS = ['Blurred sides', 'Black bars', 'Fill, cut the edges'];
const shapeKnob = (first?: string) => pick('shape', 'Shape', [...(first ? [first] : []), ...SHAPES]);

/* Putting a film into a project. The names of clips stay the same, so that a turned knob does not open the film anew. */
export const lone = (a: Asset, more: Partial<Clip> = {}, id = 'main'): Clip => ({ ...newClip(a), id, ...more });
/** A picture of just this size. */
export const sized = (w: number, h: number): Pick<Project, 'aspect' | 'set'> => ({ aspect: 'own', set: { own: [Math.max(2, Math.round(w)), Math.max(2, Math.round(h))] } });
const like = (a: Asset, more: Partial<Clip> = {}): Project => ({ ...BLANK, ...sized(a.w, a.h), clips: [lone(a, { fill: true, ...more })] });
const lengthIn = (p: Project) => p.clips.filter((c) => c.over === undefined).reduce((s, c) => s + (c.to - c.from) / c.speed, 0);
const fitted = (n: number): { fill: boolean; back: string } => ({ fill: n === 2, back: n === 0 ? 'blur' : '#000000' });
const shaped = (name: string, short: number): Pick<Project, 'aspect' | 'set'> => ({ aspect: name as Aspect, set: { short } });
/** Music from its second `from` on, over and over until `long` seconds are full. */
function music(a: Asset, long: number, o: { from: number; volume: number; again: boolean; out: number }): AudioItem[] {
  const out: AudioItem[] = [], from = Math.min(o.from, Math.max(0, a.duration - 0.1)); let t = 0;
  for (let i = 0; t < long - 0.01 && i < 2000; i++) { const start = i ? 0 : from, len = Math.min(long - t, a.duration - start); if (len < 0.01) break; out.push({ ...newAudio(a, t), id: `music${i}`, from: start, to: start + len, volume: o.volume }); t += len; if (!o.again) break; }
  const last = out.at(-1); if (last) last.fadeOut = Math.min(o.out, last.to - last.from); return out;
}
/** Where something that is `w` by `h` of the picture stands, given from -1 to 1 between the margins. */
const spot = (x: number, y: number, w: number, h: number, ratio: number): Pick<Clip, 'x' | 'y'> => { const m = 0.03; return { x: x * Math.max(0, 0.5 - m - w / 2), y: y * Math.max(0, 0.5 - m * ratio - h / 2) }; };
/** A picture or film over the main one, `size` of its width wide. */
function laid(over: Asset, main: { w: number; h: number }, v: Values, more: Partial<Clip>): Clip {
  const k = Math.min(main.w / over.w, main.h / over.h), size = v['o.size'], w = size, h = (size * main.w * over.h) / over.w / main.h; return lone(over, { over: 0, scale: (size * main.w) / (over.w * k), ...spot(v['o.x'], v['o.y'], w, h, main.w / main.h), ...more }, 'over');
}
const SPOT: Record<string, Values> = { 'Bottom right': { 'o.x': 1, 'o.y': 1 }, 'Bottom left': { 'o.x': -1, 'o.y': 1 }, 'Top right': { 'o.x': 1, 'o.y': -1 }, 'Top left': { 'o.x': -1, 'o.y': -1 }, Middle: { 'o.x': 0, 'o.y': 0 } };
const place = [own('x', 'Position X', -1, 1, 1, { scale: 100, digits: 0 }), own('y', 'Position Y', -1, 1, 1, { scale: 100, digits: 0 })];

/* Effects and colours */
const NODES = new Map(NODE_DIALS.map((d) => [d.id, d]));
const fxNode = (id: string, v: Values): ColourNode => ({ id, fx: id, v: Object.fromEntries(Object.entries(v).filter(([k]) => k.startsWith(`f.${id}.`))) });
const toneNode = (v: Values, more: Partial<ColourNode> = {}): ColourNode => ({ id: 'tone', v: Object.fromEntries(Object.entries(v).filter(([k]) => NODES.has(k))), ...more });
export const nodesOf = (r: Recipe, m: Made): ColourNode[] => [...(r.pick && effectOf(m.picked) ? [m.picked] : []), ...(r.chain ?? [])].map((id) => fxNode(id, m.v));
/** Puts the effects of a tool, and its colours after them, on the film. */
const worn = (r: () => Recipe) => (m: Made): Project => like(m.it.files[0], { nodes: [...nodesOf(r(), m), ...(Object.keys(m.v).some((k) => NODES.has(k)) ? [toneNode(m.v)] : [])] });
const effects = (tag: string, o: Partial<Recipe>): Recipe => { const r: Recipe = { tag, before: true, build: (m) => worn(() => r)(m), ...o }; return r; };

/** The looks of the studio: those of its colour page and its simple filters. */
export const LOOKED = [...LOOKS.map((l) => l.name), ...FILTERS.filter((f) => f.grade !== PLAIN).map((f) => f.name)];
/** One of them, `much` of it. */
export function looked(name: string, much: number): Pick<Clip, 'grade' | 'nodes'> {
  const l = LOOKS.find((x) => x.name === name); if (l) return { grade: PLAIN, nodes: l.nodes.map((n) => ({ ...n, id: 'look', v: { ...n.v, mix: much } })) };
  const g = FILTERS.find((x) => x.name === name)?.grade ?? PLAIN; return { nodes: undefined, grade: Object.fromEntries(Object.entries(PLAIN).map(([k, p]) => [k, p + (g[k as keyof Grade] - p) * much])) as unknown as Grade };
}

let ruler: CanvasRenderingContext2D | null | undefined;
/** Breaks lines that would run out of the picture. `room` is how many letter heights fit side by side. */
export function broken(text: string, font: string, room: number): string {
  ruler ??= document.createElement('canvas').getContext('2d'); if (!ruler) return text; ruler.font = `700 100px "${font}", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Malayalam", sans-serif`; const wide = (s: string) => ruler!.measureText(s).width / 100;
  return text.split('\n').flatMap((line) => {
    const out: string[] = []; let now = '';
    for (const word of line.split(/(?<=\s)/)) { if (now && wide((now + word).trimEnd()) > room) { out.push(now.trimEnd()); now = ''; } now += word; while (wide(now.trimEnd()) > room && [...now].length > 1) { const all = [...now]; let n = all.length - 1; while (n > 1 && wide(all.slice(0, n).join('')) > room) n--; out.push(all.slice(0, n).join('')); now = all.slice(n).join(''); } }
    out.push(now.trimEnd()); return out;
  }).join('\n');
}
export const LETTERS = TEXT_STYLES.map((s) => s.name), MOTIONS: TextItem['motion'][] = ['none', 'fade', 'pop', 'rise', 'type'];
/** A text on the film in one of the studio's styles. A size counts for a picture 720 high. */
function written(id: string, name: string, text: string, a: { w: number; h: number }, o: Partial<TextItem>): TextItem {
  const s = TEXT_STYLES.find((x) => x.name === name)?.style ?? TEXT_STYLES[0].style, size = o.size ?? s.size, room = ((a.w / Math.min(a.w, a.h)) * 720 * 0.9) / size - (s.box ? 0.84 : 0.2);
  return { ...s, ...o, id, size, text: broken(text, s.font, Math.max(1, room)), start: 0, duration: 1, ...(o.start !== undefined && { start: o.start }), ...(o.duration !== undefined && { duration: o.duration }) };
}

const BLURS = ['gauss', 'mosaic', 'motion', 'zoom', 'spin', 'lens', 'tilt', 'frost', 'prism'], OLD = ['film', 'vhs', 'crt', 'grain'], GLITCH = ['glitch', 'rgb', 'jpeg'], DRAWN = ['toon', 'pencil', 'dots', 'oil', 'lines', 'hatch', 'dither', 'emboss'], LIGHT = ['glow', 'halo', 'dream', 'rays', 'star', 'flare', 'leak', 'flick'];
/** Everything that can stand alone. What cuts holes has tools of its own. */
const GROUPS = ['Blur', 'Sharpen and repair', 'Light', 'Colour', 'Style', 'Old film and faults', 'Shape'], ALL = EFFECTS.filter((e) => GROUPS.includes(e.group) && !e.clear && e.dials.length).map((e) => e.id);
const SHORTS = [0, 2160, 1440, 1080, 720, 480, 360, 240]; /** The size a knob called "Size" stands for, as pixels on the short side. Nothing is as it is. */ export const shortBy = (n: number) => SHORTS[Math.round(n)] ?? 0;
const RATES = [0, 60, 50, 30, 25, 24, 15]; export const rateBy = (n: number) => RATES[Math.round(n)] ?? 0;
const PER = [0.1, 0.2, 1, 2, 5, 10, 0]; /** Pictures a second, or nothing for every one there is. */ export const perBy = (n: number) => PER[Math.round(n)] ?? 0;
export const GIFS = [240, 320, 480, 720];

const compress: Recipe = {
  tag: 'small', sized: true, own: [own('mb', 'Size of the file', 1, 1000, 25, { log: true, unit: ' MB', digits: 1 }), pick('short', 'Size', ['Best for the file size', '2160p', '1440p', '1080p', '720p', '480p', '360p', '240p']), pick('fps', 'Pictures a second', ['As it is', '60', '50', '30', '25', '24', '15'])], front: ['o.mb'], more: ['o.short', 'o.fps'],
  from: (a) => ({ 'o.mb': Math.min(1000, Math.max(1, Math.round(((a.file?.size ?? 5e7) / 2e6) * 10) / 10)) }), styles: { '8 MB': { 'o.mb': 8 }, '10 MB': { 'o.mb': 10 }, '16 MB': { 'o.mb': 16 }, '25 MB': { 'o.mb': 25 }, '50 MB': { 'o.mb': 50 }, '100 MB': { 'o.mb': 100 } }, build: ({ it }) => like(it.files[0]),
};
export const RECIPES: Record<string, Recipe> = {
  trim: { tag: 'cut', span: Infinity, build: ({ it }) => like(it.files[0]) },
  split: { tag: 'part', makes: 'parts', own: [pick('by', 'Cut it', ['Every so many seconds', 'Into equal parts']), own('len', 'Seconds in each part', 1, 600, 30, { log: true, unit: ' s', digits: 0, step: 1 }), own('count', 'Parts', 2, 20, 2, { step: 1, digits: 0 })], front: ['o.by', 'o.len', 'o.count'], hides: (id, v) => id === (v['o.by'] ? 'o.len' : 'o.count'), styles: { '30 s': { 'o.by': 0, 'o.len': 30 }, '60 s': { 'o.by': 0, 'o.len': 60 }, '90 s': { 'o.by': 0, 'o.len': 90 }, 'In half': { 'o.by': 1, 'o.count': 2 } }, build: ({ it }) => like(it.files[0]) },
  merge: {
    tag: 'merged', of: 'films', own: [pick('cut', 'From one to the next', ['Straight cut', ...TRANSITIONS.map(([, n]) => n)]), own('long', 'How long it takes', 0.1, 3, 0.6, secs), shapeKnob('Like the first one'), pick('fit', 'If the shape is different', FITS)], front: ['o.cut', 'o.long', 'o.shape', 'o.fit'], hides: (id, v) => id === 'o.long' && !v['o.cut'],
    build: ({ v, it: { files } }) => { const [a] = files, { fill, back } = fitted(v['o.fit']), kind = TRANSITIONS[v['o.cut'] - 1]?.[0] as TransitionKind | undefined, short = Math.min(1080, Math.max(...files.map((f) => Math.min(f.w, f.h)))); return { ...BLANK, ...(v['o.shape'] ? shaped(SHAPES[v['o.shape'] - 1], short) : sized(a.w, a.h)), back, clips: files.map((f, i) => lone(f, { fill, ...(i && kind && { enter: { kind, duration: v['o.long'] } }) }, `part${i}`)) }; },
  },
  crop: {
    tag: 'cropped', drags: 'crop', own: [own('l', 'Left', 0, 0.98, 0.1, pct), own('t', 'Top', 0, 0.98, 0.1, pct), own('w', 'Width', 0.02, 1, 0.8, pct), own('h', 'Height', 0.02, 1, 0.8, pct)], front: ['o.l', 'o.t', 'o.w', 'o.h'],
    build: ({ v, it: { files: [a] } }, last) => { if (!last) return like(a); const { l, t, w, h } = cropOf(v), cw = Math.max(16, w * a.w), ch = Math.max(16, h * a.h); return { ...BLANK, ...sized(cw, ch), clips: [lone(a, { scale: 1 / Math.min(cw / a.w, ch / a.h), x: ((0.5 - l - w / 2) * a.w) / cw, y: ((0.5 - t - h / 2) * a.h) / ch })] }; },
  },
  resize: {
    tag: 'resized', own: [shapeKnob(), pick('fit', 'What does not fit', FITS), pick('short', 'Size', ['1080p', '720p', '2160p']), own('x', 'Move left or right', -1, 1, 0, { scale: 100, digits: 0 }), own('y', 'Move up or down', -1, 1, 0, { scale: 100, digits: 0 }), own('zoom', 'Zoom', 1, 3, 1, pct)], front: ['o.shape', 'o.fit', 'o.short'], more: ['o.zoom', 'o.x', 'o.y'], drags: ['o.x', 'o.y'],
    styles: { 'Reels and Shorts': { 'o.shape': 0 }, 'Square post': { 'o.shape': 1 }, 'Tall post': { 'o.shape': 2 }, YouTube: { 'o.shape': 3 } }, build: (m) => framed(m, [1080, 720, 2160][m.v['o.short']], m.v['o.fit']),
  },
  sides: { tag: 'blurred-sides', own: [shapeKnob(), own('zoom', 'Size of the film', 0.4, 1.6, 1, pct), own('x', 'Move left or right', -1, 1, 0, { scale: 100, digits: 0 }), own('y', 'Move up or down', -1, 1, 0, { scale: 100, digits: 0 })], front: ['o.shape', 'o.zoom'], more: ['o.x', 'o.y'], drags: ['o.x', 'o.y'], build: (m) => framed(m, 1080, 0) },
  rotate: {
    tag: 'rotated', own: [pick('turn', 'Turn', ['As it is', 'To the right', 'Upside down', 'To the left'], 1), own('fine', 'Straighten', -45, 45, 0, { unit: '°', digits: 1, step: 0.1 }), pick('mx', 'Mirror', ['No', 'Yes']), pick('my', 'Flip upside down', ['No', 'Yes'])], front: ['o.turn', 'o.mx', 'o.my'], more: ['o.fine'], styles: { 'To the right': { 'o.turn': 1 }, 'To the left': { 'o.turn': 3 }, 'Upside down': { 'o.turn': 2 }, Mirror: { 'o.turn': 0, 'o.mx': 1 } },
    build: ({ v, it: { files: [a] } }) => {
      const n = Math.round(v['o.turn']), side = n % 2 === 1, W = side ? a.h : a.w, H = side ? a.w : a.h, r = (Math.abs(v['o.fine']) * Math.PI) / 180, zoom = Math.max(Math.cos(r) + (H / W) * Math.sin(r), Math.cos(r) + (W / H) * Math.sin(r)), mx = v['o.mx'] > 0.5, my = v['o.my'] > 0.5;
      // The film is mirrored before it is turned, so on its side the two change places.
      return { ...BLANK, ...sized(W, H), clips: [lone(a, { fill: true, rotation: n * 90 + v['o.fine'], scale: zoom / Math.max(W / a.w, H / a.h), flipX: side ? my : mx, flipY: side ? mx : my })] };
    },
  },
  speed: { tag: 'speed', own: [own('speed', 'Speed', 0.25, 4, 2, { log: true, unit: '×', digits: 2 }), pick('sound', 'Sound', ['Same pitch', 'None'])], front: ['o.speed', 'o.sound'], styles: { '¼×': { 'o.speed': 0.25 }, '½×': { 'o.speed': 0.5 }, '1.5×': { 'o.speed': 1.5 }, '2×': { 'o.speed': 2 }, '4×': { 'o.speed': 4 } }, build: ({ v, it }) => like(it.files[0], { speed: v['o.speed'], muted: v['o.sound'] > 0.5 }) },
  mute: { tag: 'muted', silent: true, build: ({ it }) => ({ ...like(it.files[0], { muted: true }) }) },
  music: {
    tag: 'music', other: 'sound', must: true, own: [own('vid', 'Sound of the video', 0, 2, 0, pct), own('mus', 'Music', 0, 2, 1, pct), own('from', 'Music starts at', 0, 600, 0, secs), pick('again', 'When the music is over', ['Start it again', 'Silence']), own('out', 'Fades out for', 0, 10, 2, secs)], front: ['o.vid', 'o.mus', 'o.from'], more: ['o.again', 'o.out'], styles: { 'Only the music': { 'o.vid': 0, 'o.mus': 1 }, 'Under a voice': { 'o.vid': 1, 'o.mus': 0.2 }, 'Both as loud': { 'o.vid': 1, 'o.mus': 1 } },
    build: ({ v, it: { files: [a], other } }) => ({ ...like(a, { volume: v['o.vid'], muted: !v['o.vid'] }), audios: other ? music(other, a.duration, { from: v['o.from'], volume: v['o.mus'], again: v['o.again'] < 0.5, out: v['o.out'] }) : [] }),
  },
  compress,
  convert: { tag: '', writes: true, build: ({ it }) => like(it.files[0]) },
  old: { tag: '', writes: true, build: ({ it }) => like(it.files[0]) },
  gif: { tag: '', makes: 'gif', span: 6, own: [pick('gif', 'Size', GIFS.map((n) => `${n}p`), 1), own('rate', 'Pictures a second', 5, 30, 12, { step: 1, digits: 0 })], front: ['o.gif', 'o.rate'], build: ({ it }) => like(it.files[0]) },
  ungif: { tag: '', of: 'gif', own: [own('times', 'Plays', 1, 30, 1, { unit: '×', digits: 0, step: 1 }), own('speed', 'Speed', 0.25, 4, 1, { log: true, unit: '×', digits: 2 }), pick('back', 'Behind see-through parts', ['White', 'Black'])], front: ['o.times', 'o.speed', 'o.back'], build: ({ v, it: { files: [a] } }) => ({ ...like(a, { from: 0, to: runOf(a) * v['o.times'], speed: v['o.speed'] }), back: v['o.back'] ? '#000000' : '#ffffff' }) },
  frames: { tag: 'pictures', makes: 'frames', span: Infinity, own: [pick('per', 'How many', ['1 every 10 seconds', '1 every 5 seconds', '1 a second', '2 a second', '5 a second', '10 a second', 'Every single one'], 2), pick('as', 'Save as', ['JPG', 'PNG'])], front: ['o.per', 'o.as'], build: ({ it }) => like(it.files[0]) },
  frame: { tag: 'frame', makes: 'frame', own: [pick('as', 'Save as', ['PNG', 'JPG', 'WebP'])], front: ['o.as'], build: ({ it }) => like(it.files[0]) },
  loop: { tag: 'loop', own: [own('times', 'Plays', 2, 30, 3, { unit: '×', digits: 0, step: 1 })], front: ['o.times'], styles: { '2×': { 'o.times': 2 }, '3×': { 'o.times': 3 }, '5×': { 'o.times': 5 }, '10×': { 'o.times': 10 } }, build: ({ v, it: { files: [a] } }) => ({ ...BLANK, ...sized(a.w, a.h), clips: Array.from({ length: Math.round(v['o.times']) }, (_, i) => lone(a, { fill: true }, `loop${i}`)) }) },
  grade: effects('graded', { front: ['gain.y', 'con', 'temp', 'shadow', 'light', 'sat'], more: ['tint', 'boost', 'hue', 'detail', 'pivot', 'grain', 'glow', 'lift.y', 'gamma.y'], names: { 'gain.y': 'Exposure', 'lift.y': 'Dark parts', 'gamma.y': 'Middle tones' }, styles: { 'As it was': {}, ...Object.fromEntries(['Teal and orange', 'Golden hour', 'Cold steel', 'Bleach bypass', 'Day for night'].map((n) => [n, LOOKS.find((l) => l.name === n)!.nodes[0].v])) }, from: () => Object.fromEntries(['low', 'mid', 'high', 'lift', 'gamma', 'gain'].flatMap((w) => ['r', 'g', 'b'].map((c) => [`${w}.${c}`, 0]))) }),
  lut: { tag: 'lut', before: true, asks: 'lut', must: true, front: ['lut'], more: ['con', 'sat', 'temp'], build: ({ v, it }) => like(it.files[0], { nodes: it.lut ? [{ id: 'lut', lut: it.lut, v: { lut: v.lut } }, toneNode({ con: v.con, sat: v.sat, temp: v.temp })] : [toneNode({ con: v.con, sat: v.sat, temp: v.temp })] }) },
  filters: { tag: 'filter', before: true, pick: LOOKED, thumbs: true, own: [own('much', 'Strength', 0, 1, 1, pct)], front: ['o.much'], build: ({ v, picked, it }) => like(it.files[0], looked(picked, v['o.much'])) },
  brighten: effects('brighter', { front: ['gamma.y', 'shadow', 'con'], more: ['gain.y', 'light', 'lift.y', 'sat', 'temp'], names: { 'gamma.y': 'Brightness', shadow: 'Shadows', 'gain.y': 'Exposure', 'lift.y': 'Dark parts' }, from: { 'gamma.y': 0.25, shadow: 0.2 }, styles: { 'A little': { 'gamma.y': 0.15, shadow: 0.1 }, Normal: {}, 'Dark room': { 'gamma.y': 0.45, shadow: 0.5, sat: 1.1 }, 'Against the light': { 'gamma.y': 0.1, shadow: 0.8, light: -0.3 }, 'Washed out': { 'gamma.y': -0.1, shadow: 0, con: 1.3, sat: 1.15 } } }),
  mono: effects('black-and-white', { chain: ['edge'], front: ['con', 'gamma.y', 'f.edge.size'], more: ['shadow', 'light', 'detail', 'grain'], names: { 'gamma.y': 'Brightness', 'f.edge.size': 'Vignette' }, from: { sat: 0, con: 1.1, 'f.edge.size': 0 }, styles: { Classic: {}, Noir: { con: 1.5, 'gamma.y': -0.1, 'f.edge.size': 0.5 }, Silver: { con: 0.9, 'gamma.y': 0.2 }, Newsreel: { con: 1.25, grain: 0.45, 'f.edge.size': 0.3 } } }),
  blur: effects('blurred', { pick: BLURS }),
  sharpen: effects('sharp', { chain: ['noise', 'sharp', 'clarity'], front: ['f.sharp.size', 'f.noise.size', 'f.clarity.size'], more: ['f.sharp.wide', 'f.sharp.least', 'f.noise.colour'], names: { 'f.sharp.size': 'Sharpen', 'f.noise.size': 'Remove noise', 'f.clarity.size': 'Texture pop' }, from: { 'f.sharp.size': 1, 'f.noise.size': 0, 'f.noise.colour': 0, 'f.clarity.size': 0 }, styles: { Sharper: {}, 'Clean up grain': { 'f.sharp.size': 0, 'f.noise.size': 0.45, 'f.noise.colour': 0.6 }, Both: { 'f.sharp.size': 0.9, 'f.noise.size': 0.3, 'f.noise.colour': 0.5 }, 'Very sharp': { 'f.sharp.size': 2, 'f.clarity.size': 0.5 } } }),
  film: effects('old', { pick: OLD }),
  glitch: effects('glitch', { pick: GLITCH }),
  cartoon: effects('cartoon', { pick: DRAWN }),
  glow: effects('glow', { pick: LIGHT }),
  effects: effects('fx', { pick: ALL }),
  green: {
    tag: 'no-green', before: false, chain: ['green', 'matte'], drags: 'hue', other: 'picture', colour: (v) => v['o.back'] < 0.5, own: [pick('back', 'Put behind it', ['A colour', 'A picture or video', 'Nothing, see-through'])], front: ['o.back', 'f.green.hue', 'f.green.wide'], more: ['f.green.soft', 'f.green.least', 'f.green.spill', 'f.matte.size', 'f.matte.wide'], from: { 'f.matte.size': 0, 'f.matte.wide': 0 }, styles: { Green: { 'f.green.hue': 120 }, Blue: { 'f.green.hue': 220 } }, clear: ({ v }) => v['o.back'] > 1.5,
    build: (m) => {
      const { v, it: { files: [a], other, colour } } = m, main = lone(a, { fill: true, nodes: nodesOf(RECIPES.green, m) }), back = Math.round(v['o.back']); if (back !== 1 || !other) return { ...like(a), back: back === 2 ? 'none' : colour, clips: [main] };
      const under: Clip[] = []; if (other.kind === 'image') under.push(lone(other, { fill: true, to: a.duration }, 'under0')); else for (let t = 0, i = 0; t < a.duration - 0.01 && i < 500; i++) { const len = Math.min(other.duration, a.duration - t); under.push(lone(other, { fill: true, to: len, muted: true }, `under${i}`)); t += len; }
      return { ...like(a), clips: [...under, { ...main, over: 0 }] };
    },
  },
  clear: { tag: 'see-through', pick: ['green', 'luma', 'round'], drags: 'hue', own: [pick('as', 'Save as', ['WebM', 'GIF', 'PNG pictures'])], clear: () => true, build: (m) => ({ ...like(m.it.files[0], { nodes: nodesOf(RECIPES.clear, m) }), back: 'none' }) },
  subtitles: {
    tag: 'subtitles', asks: 'lines', must: true, colour: '#ffffff', own: [own('size', 'Size', 16, 120, 42, { digits: 0, step: 1 }), own('y', 'Height', -0.45, 0.45, 0.36, { scale: 100, digits: 0 }), own('late', 'Later or earlier', -10, 10, 0, secs)], front: ['o.size', 'o.y', 'o.late'],
    build: ({ v, it }) => { const a = it.files[0], texts = it.lines.flatMap((l, i): TextItem[] => { const start = Math.max(0, l.from + v['o.late']), end = Math.min(a.duration, l.to + v['o.late']); return end - start > 0.02 ? [written(`line${i}`, it.letters, l.text, a, { size: v['o.size'], y: v['o.y'], x: 0, color: it.colour, motion: 'none', start, duration: end - start })] : []; }); return { ...like(a), texts }; },
  },
  text: {
    tag: 'text', asks: 'text', must: true, colour: '#ffffff', drags: ['o.x', 'o.y'], own: [own('size', 'Size', 12, 300, 64, { digits: 0, step: 1 }), own('x', 'Position X', -0.5, 0.5, 0, { scale: 100, digits: 0 }), own('y', 'Position Y', -0.5, 0.5, 0, { scale: 100, digits: 0 }), pick('move', 'Movement', ['None', 'Fade', 'Pop', 'Rise', 'Typing']), own('from', 'Appears at', 0, 600, 0, secs), own('long', 'Stays for', 0.5, 600, 600, { log: true, unit: ' s', digits: 1 })], front: ['o.size', 'o.x', 'o.y'], more: ['o.move'],
    build: ({ v, it }) => { const a = it.files[0]; return { ...like(a), texts: (it.texts ?? [{ text: it.text, letters: it.letters, colour: it.colour, v }]).flatMap(({ text, letters, colour, v }, i) => { if (!text.trim()) return []; const start = Math.min(v['o.from'], Math.max(0, a.duration - 0.1)); return [written(`text${i || ''}`, letters, text, a, { size: v['o.size'], x: v['o.x'], y: v['o.y'], color: colour, motion: MOTIONS[Math.round(v['o.move'])], start, duration: Math.min(v['o.long'], a.duration - start) })]; }) }; },
  },
  logo: {
    tag: 'logo', other: 'picture', must: true, drags: ['o.x', 'o.y'], own: [own('size', 'Size', 0.03, 1, 0.18, pct), own('al', 'Opacity', 0.05, 1, 0.85, pct), ...place], front: ['o.size', 'o.al'], more: ['o.x', 'o.y'], styles: SPOT,
    build: ({ v, it: { files: [a], other } }) => ({ ...like(a), clips: [lone(a, { fill: true }), ...(other ? [laid(other, a, v, { to: other.kind === 'image' ? a.duration : Math.min(other.duration, a.duration), opacity: v['o.al'], muted: true })] : [])] }),
  },
  pip: {
    tag: 'pip', other: 'film', must: true, drags: ['o.x', 'o.y'], own: [own('size', 'Size', 0.1, 0.9, 0.3, pct), own('round', 'Round corners', 0, 1, 0.2, pct), pick('sound', 'Sound', ['Both', 'Only the large one', 'Only the small one']), own('from', 'Appears at', 0, 600, 0, secs), ...place], front: ['o.size', 'o.round', 'o.sound'], more: ['o.from', 'o.x', 'o.y'], styles: SPOT,
    build: ({ v, it: { files: [a], other } }) => { const start = Math.min(v['o.from'], Math.max(0, a.duration - 0.1)); return { ...like(a), clips: [lone(a, { fill: true, muted: v['o.sound'] > 1.5 }), ...(other ? [laid(other, a, v, { over: start, to: Math.min(other.kind === 'image' ? Infinity : other.duration, a.duration - start), muted: Math.round(v['o.sound']) === 1, ...(v['o.round'] && { nodes: [{ id: 'round', fx: 'round', v: { 'f.round.size': v['o.round'], 'f.round.gap': 0 } }] }) })] : [])] }; },
  },
  slideshow: {
    tag: 'slideshow', of: 'photos', other: 'sound', own: [own('each', 'Seconds for each', 0.5, 15, 3, secs), pick('cut', 'From one to the next', ['Straight cut', ...TRANSITIONS.map(([, n]) => n)], 1), shapeKnob(), pick('fit', 'What does not fit', FITS), pick('zoom', 'Slow zoom', ['No', 'Yes']), own('long', 'How long it takes', 0.1, 3, 0.6, secs), own('mus', 'Music', 0, 2, 1, pct)], from: { 'o.shape': 3 }, front: ['o.each', 'o.cut', 'o.shape', 'o.fit'], more: ['o.long', 'o.zoom', 'o.mus'], hides: (id, v) => id === 'o.long' && !v['o.cut'],
    build: ({ v, it: { files, other } }) => {
      const { fill, back } = fitted(v['o.fit']), kind = TRANSITIONS[v['o.cut'] - 1]?.[0] as TransitionKind | undefined, each = v['o.each'], keys: Key[] = [{ t: 0, v: 1 }, { t: each, v: 1.12 }];
      const p: Project = { ...BLANK, ...shaped(SHAPES[v['o.shape']], 1080), back, clips: files.map((f, i) => lone(f, { fill, ...(f.kind === 'image' && { to: each, ...(v['o.zoom'] > 0.5 && { keys: { scale: keys } }) }), ...(i && kind && { enter: { kind, duration: v['o.long'] } }) }, `part${i}`)) }; return other ? { ...p, audios: music(other, lengthIn(p), { from: 0, volume: v['o.mus'], again: true, out: 2 }) } : p;
    },
  },
  still: { tag: 'video', of: 'photo-and-sound', other: 'sound', must: true, own: [shapeKnob('Like the picture'), pick('fit', 'What does not fit', FITS)], front: ['o.shape', 'o.fit'], hides: (id, v) => id === 'o.fit' && !v['o.shape'], build: ({ v, it: { files: [a], other } }) => { const { fill, back } = fitted(v['o.fit']), long = other?.duration ?? 4; return { ...BLANK, ...(v['o.shape'] ? shaped(SHAPES[v['o.shape'] - 1], 1080) : sized(a.w, a.h)), back, clips: [lone(a, { fill: v['o.shape'] ? fill : true, to: long })], audios: other ? [{ ...newAudio(other, 0), id: 'music0', volume: 1 }] : [] }; } },
  scopes: { tag: 'scopes', tells: true, build: ({ it }) => like(it.files[0]) },
  steady: {
    tag: 'steady', watches: true, before: true, own: [pick('how', 'How steady', ['A little', 'Smooth', 'Still, as on a tripod'], 1)], front: ['o.how'],
    build: ({ v, it: { files: [a], shake } }) => (shake ? like(a, { nodes: [{ id: 'steady', fx: 'xform', v: { 'f.xform.edge': 1 } }], keys: Object.fromEntries(steadyKeys(calmed(shake, Math.round(v['o.how']) + 1).l).map(([k, l]) => [named('steady', `f.xform.${k}`), l])) }) : like(a)),
  },
  hide: {
    tag: 'blurred', drags: 'part', before: true, colour: (v) => Math.round(v['o.how']) === 2, names: { 'o.l': 'Left', 'o.t': 'Top' },
    own: [pick('how', 'Hide it with', ['Blur', 'Mosaic', 'One colour']), own('much', 'Strength', 0, 1, 0.5, pct), pick('form', 'Shape', ['Oval', 'Box']), pick('where', 'What is hidden', ['What is marked', 'Everything else']), own('soft', 'Soft edge', 0, 1, 0.1, pct), own('l', 'Left', 0, 0.98, 0.35, pct), own('t', 'Top', 0, 0.98, 0.3, pct), own('w', 'Width', 0.02, 1, 0.3, pct), own('h', 'Height', 0.02, 1, 0.4, pct)],
    front: ['o.how', 'o.much', 'o.form', 'o.where'], more: ['o.soft', 'o.l', 'o.t', 'o.w', 'o.h'], hides: (id, v) => id === 'o.much' && Math.round(v['o.how']) === 2,
    build: ({ v, it: { files: [a], colour, path } }) => {
      const how = Math.round(v['o.how']), much = v['o.much'], c = toHsva(colour), fx: Partial<ColourNode> = how === 2 ? { fx: 'solid', v: { 'f.solid.hue': c.h, 'f.solid.sat': c.s, 'f.solid.lit': c.v } } : how ? { fx: 'mosaic', v: { 'f.mosaic.size': 0.015 + much * 0.13 } } : { fx: 'gauss', v: { 'f.gauss.size': 0.12 + much * 0.88 } };
      return like(a, { nodes: [{ id: 'hide', ...fx, window: Math.round(v['o.form']) ? 'box' : 'circle', windowOut: Math.round(v['o.where']) === 1, v: { ...fx.v, ...windowOf(v, a), 'w.soft': v['o.soft'] } }], ...(path && { keys: Object.fromEntries(Object.entries(path).map(([k, l]) => [named('hide', k), l])) }) });
    },
  },
  slides: {
    tag: 'video', of: 'slides', other: 'sound', writes: true, own: [own('each', 'Seconds for each', 0.5, 60, 5, { ...secs, step: 0.5 }), pick('cut', 'From one to the next', ['Straight cut', ...TRANSITIONS.map(([, n]) => n)], 1), pick('as', 'Make a', ['Video', 'GIF']), pick('gif', 'Size of the GIF', ['240p', '320p', '480p', '720p'], 2), own('long', 'How long it takes', 0.1, 3, 0.6, secs), own('mus', 'Music', 0, 2, 1, pct)],
    front: ['o.as', 'o.each', 'o.cut', 'o.gif'], more: ['o.long', 'o.mus'], hides: (id, v) => (id === 'o.long' && !v['o.cut']) || (id === 'o.gif' ? !v['o.as'] : id === 'o.mus' && !!v['o.as']), gif: (v) => Math.round(v['o.as']) === 1,
    build: ({ v, it: { files, other } }) => { const kind = TRANSITIONS[v['o.cut'] - 1]?.[0] as TransitionKind | undefined, long = Math.min(v['o.long'], v['o.each'] * 0.8), p: Project = { ...BLANK, ...sized(files[0].w, files[0].h), back: '#000000', clips: files.map((f, i) => lone(f, { fill: false, to: v['o.each'], ...(i && kind && { enter: { kind, duration: long } }) }, `part${i}`)) }; return other ? { ...p, audios: music(other, lengthIn(p), { from: 0, volume: v['o.mus'], again: true, out: 2 }) } : p; },
  },
  fade: {
    tag: 'faded', own: [own('in', 'Fades in for', 0, 5, 1, secs), own('out', 'Fades out for', 0, 5, 1, secs), pick('to', 'From and to', ['Black', 'White']), pick('what', 'What fades', ['Picture and sound', 'Only the picture', 'Only the sound'])], front: ['o.in', 'o.out', 'o.to', 'o.what'],
    // A clip fades with its sound. To fade only one of them, the sound goes on a track of its own.
    build: ({ v, it: { files: [a] } }) => { const what = Math.round(v['o.what']), long = a.duration / 2, fades = { fadeIn: Math.min(v['o.in'], long), fadeOut: Math.min(v['o.out'], long) }; return { ...like(a, { ...(what !== 2 && fades), muted: what > 0 }), back: v['o.to'] ? '#ffffff' : '#000000', audios: what ? [{ ...newAudio(a, 0), id: 'sound', volume: 1, ...(what === 2 && fades) }] : [] }; },
  },
};

/** The part that is kept, inside the picture whatever the knobs say. */
export function cropOf(v: Values) { const w = Math.min(1, Math.max(0.02, v['o.w'])), h = Math.min(1, Math.max(0.02, v['o.h'])); return { l: Math.min(1 - w, Math.max(0, v['o.l'])), t: Math.min(1 - h, Math.max(0, v['o.t'])), w, h }; }
/** Seconds one round of a moving picture takes. One that stands still gets three. */
export const runOf = (a: Asset) => a.moving?.ends.at(-1) ?? 3;
/** A film in a frame of another shape. It moves only as far as there is something to show, or room beside it. */
function framed({ v, it: { files: [a] } }: Made, short: number, fit: number): Project {
  const name = SHAPES[v['o.shape']], [rw, rh] = ASPECTS[name], { fill, back } = fitted(fit), k = (fill ? Math.max : Math.min)(rw / a.w, rh / a.h) * v['o.zoom'], spare = (r: number, s: number) => Math.abs(s * k - r) / r / 2;
  return { ...BLANK, ...shaped(name, short), back, clips: [lone(a, { fill, scale: v['o.zoom'], x: v['o.x'] * spare(rw, a.w), y: v['o.y'] * spare(rh, a.h) })] };
}
/** The stretches a film is cut into. A rest too short to see goes with the part before it. */
export function partsOf(v: Values, total: number): [number, number][] {
  const len = v['o.by'] > 0.5 ? total / Math.round(v['o.count']) : v['o.len'], out: [number, number][] = []; for (let i = 0; i < 999 && i * len < total - 0.05; i++) out.push([i * len, Math.min(total, (i + 1) * len)]);
  if (out.length > 1 && total - out.at(-1)![0] < 0.1) out.pop(); if (out.length) out.at(-1)![1] = total; return out;
}

const KNOBS = new Map<string, Knob>([...NODE_DIALS, ...EFFECTS.flatMap((e) => e.dials)].map((d) => [d.id, d]));
const knobOf = (r: Recipe, id: string) => r.own?.find((q) => q.id === id) ?? KNOBS.get(id);
export const nameOf = (r: Recipe, q: Knob) => r.names?.[q.id] ?? q.name;
/** The knobs in front, and those behind "More settings". A picked effect whose tool names none shows its own first six. */
export function knobsOf(r: Recipe, picked: string): { front: Knob[]; more: Knob[] } {
  const all = r.pick && !r.thumbs ? (effectOf(picked)?.dials ?? []) : [], of = (l?: string[]) => (l ?? []).flatMap((id) => knobOf(r, id) ?? []);
  return { front: [...(r.pick && !r.thumbs ? r.own ?? [] : []), ...all.slice(0, 6), ...of(r.front)], more: [...all.slice(6), ...of(r.more)] };
}
/** Where every knob starts. */
export function startOf(r: Recipe, picked: string, a?: Asset): Values {
  const v: Values = {}, { front, more } = knobsOf(r, picked); for (const id of r.chain ?? []) for (const d of effectOf(id)!.dials) v[d.id] = d.reset; for (const q of [...(r.own ?? []), ...front, ...more]) v[q.id] = q.reset;
  return { ...v, ...(typeof r.from === 'function' ? a && r.from(a) : r.from) };
}
/** Whether a knob has only words to choose from. */
export const wordsOf = (q: Knob) => q.names;
export const said = (q: Knob, v: number) => `${(v * (q.scale ?? 1)).toFixed(q.digits ?? 0)}${q.unit ?? ''}`;
const at = (q: Knob, v: number) => (q.log ? Math.log(v / q.min) / Math.log(q.max / q.min) : (v - q.min) / (q.max - q.min));
/** Where a value sits on its slider, 0 to 1, and back. */
export const toP = (q: Knob, v: number) => Math.min(1, Math.max(0, at(q, v)));
export const fromP = (q: Knob, p: number) => { const v = q.log ? q.min * (q.max / q.min) ** p : q.min + (q.max - q.min) * p, s = q.log ? (q.digits === 0 ? 1 : 0) : q.step ?? 0; return s ? Math.min(q.max, Math.max(q.min, Number((Math.round(v / s) * s).toFixed(6)))) : v; };
/** The marked part as the window of an effect. Its size is told in heights of the picture. */
export const windowOf = (v: Values, a: { w: number; h: number }): Values => { const c = cropOf(v); return { 'w.x': c.l + c.w / 2 - 0.5, 'w.y': c.t + c.h / 2 - 0.5, 'w.w': Math.min(2, (c.w * a.w) / a.h), 'w.h': c.h, 'w.turn': 0 }; };
/** The other way round: the box around a window, inside the picture. */
export function boxOf(w: Values, a: { w: number; h: number }): Values { const wide = (w['w.w'] * a.h) / a.w, l = Math.min(0.98, Math.max(0, 0.5 + w['w.x'] - wide / 2)), t = Math.min(0.98, Math.max(0, 0.5 + w['w.y'] - w['w.h'] / 2)); return { 'o.l': l, 'o.t': t, 'o.w': Math.max(0.02, Math.min(1, 0.5 + w['w.x'] + wide / 2) - l), 'o.h': Math.max(0.02, Math.min(1, 0.5 + w['w.y'] + w['w.h'] / 2) - t) }; }
