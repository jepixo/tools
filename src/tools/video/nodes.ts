import { NUM_DIALS, numOf, type NumKind } from './numbers';
import { uid } from '../media/small';
import { FX_DIALS, effectOf } from './effects';
import type { Dial } from './model';
import { SHADERS, shadeDials, shaderOf } from './shaders';
import type { Group } from './shade';
import type { Baked } from './fire/fires';
import type { Face } from './group';
import type { Bone } from './mesh/bones';
import type { Mesh } from './mesh/mesh';
import { ownDial } from './mesh/nodes';

/** Colour corrections one after the other, as on a colourist's page. Each one works on what the one before it made. */
export type Pt = [number, number];
export type CurveId = 'y' | 'r' | 'g' | 'b' | 'hh' | 'hs' | 'hl' | 'ls' | 'ss' | 'sl';
export type Blend = 'normal' | 'multiply' | 'screen' | 'overlay' | 'soft' | 'add' | 'colour' | 'light';
export type WindowKind = 'circle' | 'box' | 'fade' | 'pen' | 'roto' | 'magic';
/** One drawn shape or stroke of a mask. */
export interface RotoShape { id: string; name: string; op: 'add' | 'take' | 'cross'; off?: boolean; /** Shapes: a point, the handle before it and the one after it, over and over. Strokes: just points. */ p: Pt[]; brush?: boolean; /** Width of a stroke. */ size?: number }
/** A mask that was worked out picture by picture. */
export interface Magic { w: number; h: number; frames: { t: number; d: Uint8Array }[]; /** Where it was told what to pick, in shares of the picture. */ marks: { x: number; y: number; out?: boolean }[]; at: number }
/** The graph of a layer is `nodes`, and `nums` holds the nodes that make numbers for it. `comp` is from before there was one graph: it put pictures together and ran first. `merged` makes one of both. */
export type Board = 'nodes' | 'comp' | 'nums';
export interface Lut { name: string; size: number; /** Red moves fastest. */ data: Float32Array; min: number[]; max: number[] }
export interface ColourNode {
  id: string; name?: string; off?: boolean; /** Values that differ from where their dial rests. */ v: Record<string, number>; curves?: Partial<Record<CurveId, Pt[]>>;
  key?: boolean; keyOut?: boolean; /** Came from the gallery, so another look takes its place. */ look?: boolean; window?: WindowKind; windowOut?: boolean; pen?: Pt[]; roto?: RotoShape[]; magic?: Magic; /** The mask of `magic` at this moment. */ matte?: { w: number; h: number; d: Uint8Array }; blend?: Blend; lut?: Lut;
  /** An effect the node puts on the picture before its colours. */ fx?: string; /** The simple adjustment it was added as, so only the dials it is about are shown first. */ as?: string;
  /** A merge joins several pictures into one, and `masks` joins several masks. A `source` brings in another file. A `shade` is a shader node. Other nodes change colours. */ kind?: 'merge' | 'masks' | 'source' | 'shade' | 'group'; /** The group it is in. */ within?: string; /** What stands on the outside of a group. */ face?: Face; how?: Join; /** The file of a source. */ asset?: string;
  /** What the picture comes from: ids of nodes, or `in`. A merge can have several. Without it, the node before it in the list. */ from?: string[]; /** A node whose mask this one works in too. */ mask?: string; maskOut?: boolean;
  /** The seconds of its layer it works in, from and to. Without it, always. */ when?: [number, number];
  /** What a number node does, and the graph it is drawn in. */ num?: NumKind; /** Only in old projects. */ home?: Board; /** Shows its settings on itself. */ open?: boolean; /** Which of its tiles are unfolded. Without it, those that matter for it. */ tiles?: string[]; /** The one colour tool it was added for. Its other tools stay out of sight until they are used. */ tool?: string; /** Only a bend in a wire. */ dot?: boolean; /** The name of the frame it is in. */ frame?: string;
  /** The finished picture leaves from here. */ out?: boolean; /** What its mask leaves out of the finished picture is see-through, or the other way round. */ alpha?: boolean; alphaOut?: boolean; /** A colour to tell it by. */ hue?: string; pos?: [number, number]; /** Curves and outlines that change over time. */ shapes?: Partial<Record<FormId, Shape[]>>;
}
/** What only shader nodes have. */
export interface ColourNode {
  /** A shader node shows its picture. */ seen?: boolean; /** Which shader node it is. */ op?: string; /** What is wired into its inputs: `node` or `node:output`. */ ins?: Record<string, string>; /** Its own words: names, texts, code. */ say?: Record<string, string>; /** The output the finished picture leaves from, and the one that cuts it. */ port?: string; cutPort?: string; /** Shader nodes that were put together to be worked out at once. Never saved. */ group?: Group; /** The pictures of a fire that were made ahead. */ baked?: Baked; /** A mesh that was changed by hand. */ mesh?: Mesh; /** The bones of a skeleton. */ bones?: Bone[];
}
export interface Shape { t: number; p: Pt[] }
/** What can change its form over time: curves, the simple outline, and shapes of a drawn mask. */
export type FormId = CurveId | 'pen' | `r:${string}`;
export type Join = 'parallel' | 'layers' | 'channels' | 'add' | 'cross' | 'take' | Op;
/** Ways to put a second picture with a first one. */
export const OPS = [
  ['Cover', [['over', 'Over', 'The next picture lies on top'], ['under', 'Under', 'The next picture lies behind'], ['atop', 'Atop', 'On top, but only where there is a picture already'], ['in', 'In', 'The next picture, only where there is one already'], ['outof', 'Out', 'The next picture, only where there is none yet'], ['xor', 'Either', 'Both, but not where they meet']]],
  ['Mix', [['plus', 'Add', 'Adds the light of both'], ['minus', 'Subtract', 'Takes the next one away'], ['times', 'Multiply', ''], ['screen', 'Screen', ''], ['overlay', 'Overlay', ''], ['softly', 'Soft light', ''], ['lighten', 'Lighten', ''], ['darken', 'Darken', ''], ['differ', 'Difference', ''], ['exclude', 'Exclusion', ''], ['divide', 'Divide', ''], ['dodge', 'Colour dodge', ''], ['burn', 'Colour burn', ''], ['mean', 'Average', '']]],
  ['Matte', [['matte', 'Cut out with its alpha', 'Keeps the first picture where the next one is'], ['stencil', 'Cut away its alpha', 'Keeps the first picture where the next one is not'], ['lumamatte', 'Cut out with its light', 'Bright parts of the next picture keep the first one'], ['copyalpha', 'Take over its alpha', ''], ['hold', 'Cut out with its mask', 'Uses the mask that the next node picks'], ['diffkey', 'Difference key', 'Removes what is the same as in a picture of the empty scene']]],
  ['Choose', [['dissolve', 'Dissolve', 'Goes from one picture to the next with a slider'], ['switch', 'Switch', 'Shows one of the pictures'], ['displace', 'Displace', 'The next picture pushes the first one around']]],
] as const;
/** The same as a plain list. */
export const OPLIST = OPS as unknown as [string, [Op, string, string][]][];
export type Op = (typeof OPS)[number][1][number][0];
/** Stands for the chosen node while none is chosen. */
export const NONE = '-';
export const newNode = (): ColourNode => ({ id: uid(), v: {} });

const d = (id: string, name: string, min: number, max: number, reset: number, more: Partial<Dial> = {}): Dial => ({ id, name, min, max, reset, digits: 2, step: 0.005, ...more }), pct = { scale: 100, digits: 0 };
export const WHEELS = [['lift', 'Lift'], ['gamma', 'Gamma'], ['gain', 'Gain'], ['offset', 'Offset']] as const, LOGS = [['low', 'Shadows'], ['mid', 'Midtones'], ['high', 'Highlights']] as const;
const wheel = (id: string, name: string, far: number, rest = 0, y = far): Dial[] => [d(`${id}.y`, name, rest - y, rest + y, rest), ...(['r', 'g', 'b'] as const).map((c, i) => d(`${id}.${c}`, `${name} ${['red', 'green', 'blue'][i]}`, -far, far, 0))];
export const PRIMARY: Dial[] = [
  d('temp', 'Temperature', -1, 1, 0, pct), d('tint', 'Tint', -1, 1, 0, pct), d('con', 'Contrast', 0, 2, 1), d('pivot', 'Pivot', 0, 1, 0.435, { digits: 3 }), d('detail', 'Midtone detail', -1, 1, 0, pct), d('boost', 'Colour boost', -1, 1, 0, pct),
  d('shadow', 'Shadows', -1, 1, 0, pct), d('light', 'Highlights', -1, 1, 0, pct), d('sat', 'Saturation', 0, 2, 1, pct), d('hue', 'Hue', -180, 180, 0, { step: 1, digits: 0, unit: '°' }),
];
export const RANGES: Dial[] = [d('split.a', 'Low range', 0, 1, 0.33), d('split.b', 'High range', 0, 1, 0.66)];
export const MIXER: Dial[] = (['r', 'g', 'b'] as const).flatMap((o, i) => (['r', 'g', 'b'] as const).map((c, j) => d(`mix.${o}${c}`, `${['Red', 'Green', 'Blue'][i]} from ${['red', 'green', 'blue'][j]}`, -2, 2, i === j ? 1 : 0, { step: 0.01 })));
export const KEYER: Dial[] = [
  d('q.hue', 'Hue', 0, 360, 0, { step: 1, digits: 0, unit: '°' }), d('q.wide', 'Hue width', 0, 360, 360, { step: 1, digits: 0, unit: '°' }), d('q.soft', 'Hue softness', 0, 120, 12, { step: 1, digits: 0, unit: '°' }),
  d('q.s0', 'Saturation low', 0, 1, 0, pct), d('q.s1', 'Saturation high', 0, 1, 1, pct), d('q.ss', 'Saturation softness', 0, 0.5, 0.08, pct), d('q.l0', 'Light low', 0, 1, 0, pct), d('q.l1', 'Light high', 0, 1, 1, pct), d('q.ls', 'Light softness', 0, 0.5, 0.08, pct),
  d('q.clean', 'Smooth edges', 0, 1, 0.15, pct),
];
export const WINDOW: Dial[] = [d('w.x', 'Position X', -1, 1, 0, pct), d('w.y', 'Position Y', -1, 1, 0, pct), d('w.w', 'Width', 0.01, 2, 0.5, pct), d('w.h', 'Height', 0.01, 2, 0.5, pct), d('w.turn', 'Turn', -180, 180, 0, { step: 1, digits: 0, unit: '°' }), d('w.soft', 'Softness', 0, 1, 0.15, pct)];
export const DETAIL: Dial[] = [d('blur', 'Blur', 0, 1, 0, pct), d('sharp', 'Sharpen', 0, 2, 0, pct), d('noise', 'Remove noise', 0, 1, 0, pct), d('glow', 'Glow', 0, 1, 0, pct), d('grain', 'Film grain', 0, 1, 0, pct)];
/** The dials that a group can have on its outside. Each rests where it changes nothing. */
const amount = (id: string, name: string, max = 2) => d(`g.${id}`, name, 0, max, 1, { ...pct, step: 0.01 }), either = (id: string, name: string) => d(`g.${id}`, name, -1, 1, 0, { ...pct, step: 0.01 }), little = (id: string, name: string) => d(`g.${id}`, name, 0, 1, 0, { ...pct, step: 0.01 });
export const KNOBS: Dial[] = [amount('size', 'Size'), amount('strength', 'Strength'), either('wind', 'Wind'), little('gust', 'Gusts'), amount('sparks', 'Sparks'), amount('much', 'How many'), amount('big', 'Size of each'), amount('speed', 'Speed'), amount('smoke', 'Smoke'), amount('spread', 'Spread'), amount('trails', 'Trails'), amount('spin', 'Spin'), amount('width', 'Width'), amount('height', 'Height'), either('lean', 'Lean'), amount('rage', 'Wildness'), amount('climb', 'Sea climbs'), amount('dust', 'Dust'), amount('fire', 'Fire'), amount('around', 'Light around', 4), amount('soft', 'Softness'), amount('amount', 'Amount'), amount('air', 'Air'), amount('wild', 'Unsteady'), amount('clear', 'Clearness'), amount('waves', 'Waves'), amount('foam', 'Foam'), little('thick', 'Thickness'), amount('gale', 'Wind'), amount('light', 'Light'), amount('hang', 'Hangs through'), amount('girth', 'Thickness'), amount('fit', 'Fit'), amount('long', 'Length'), amount('sleeve', 'Sleeves'), amount('waist', 'Waist'), amount('legs', 'Legs'), amount('puff', 'Filling'), d('g.snap', 'Snaps after', 0, 10, 0, { step: 0.1, digits: 1, unit: ' s' }), amount('caustics', 'Gathered light'), amount('rainbow', 'Rainbow'), d('g.turn', 'Turn', -180, 180, 0, { step: 1, digits: 0, unit: '°' }), d('g.look', 'Look', 0, 4, 0, { step: 1, digits: 0, names: ['Realistic', 'Ray traced', 'Toon', 'Anime', 'Painted'] }), d('g.detail', 'Detail', 0, 4, 2, { step: 1, digits: 0, names: ['Quick', 'Low', 'Normal', 'High', 'Best'] })];
/** Wheels for zones of light, counted in stops from middle grey. Zones that say `-1` reach from their edge down into the dark, the others up into the light. */
export const ZONES: [id: string, name: string, at: number, way: -1 | 0 | 1][] = [['hz.all', 'Global', 0, 0], ['hz.black', 'Black', -4, -1], ['hz.dark', 'Dark', -1.5, -1], ['hz.shade', 'Shadow', 1, -1], ['hz.lit', 'Light', -1, 1], ['hz.high', 'Highlight', 1.2, 1], ['hz.spec', 'Specular', 2, 1]];
export const HDR: Dial[] = ZONES.flatMap(([id, name, at]) => [...wheel(id, name, 0.5, 0, 5), d(`${id}.sat`, `${name} saturation`, 0, 2, 1, pct), ...(id === 'hz.all' ? [] : [d(`${id}.at`, `${name} edge`, -8, 4, at, { step: 0.05 }), d(`${id}.fall`, `${name} softness`, 0.05, 4, 1, { step: 0.05 })])]);
/** How strongly a zone works at a brightness. */
export const zoneShare = (n: ColourNode, id: string, stops: number) => { const way = ZONES.find((z) => z[0] === id)![3]; if (!way) return 1; const at = nodeValue(n, `${id}.at`), f = nodeValue(n, `${id}.fall`), k = Math.min(1, Math.max(0, (stops - at + f) / (2 * f))), s = k * k * (3 - 2 * k); return way < 0 ? 1 - s : s; };
/** A net over all colours: hue goes round, saturation goes outwards. Each point can be pulled to another colour. */
export const WARP_HUES = 12, WARP_RINGS = 4;
export const WARP: Dial[] = Array.from({ length: WARP_HUES }, (_, i) => Array.from({ length: WARP_RINGS }, (_, r) => ([['x', 'sideways', -1, 1], ['y', 'up and down', -1, 1], ['l', 'light', -1, 1]] as const).map(([c, word, a, b]) => d(`wp.${i}.${r + 1}.${c}`, `${['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Sky blue', 'Blue', 'Violet', 'Pink', 'Rose'][i]} ${r + 1} ${word}`, a, b, 0, pct)))).flat(2);
export const MIX = d('mix', 'Mix', 0, 1, 1, { ...pct, unit: '%' }), LUTMIX = d('lut', 'LUT strength', 0, 1, 1, { ...pct, unit: '%' });
export const NODE_DIALS: Dial[] = [...wheel('lift', 'Lift', 0.25), ...wheel('gamma', 'Gamma', 1), ...wheel('gain', 'Gain', 1, 1), ...wheel('offset', 'Offset', 0.5), ...wheel('low', 'Log shadows', 0.5), ...wheel('mid', 'Log midtones', 0.5), ...wheel('high', 'Log highlights', 0.5), ...RANGES, ...PRIMARY, ...MIXER, ...KEYER, ...WINDOW, ...DETAIL, MIX, LUTMIX];
const ROTO: Record<string, Dial> = { soft: d('soft', 'Softness', 0, 1, 0, pct), alpha: d('alpha', 'Opacity', 0, 1, 1, { ...pct, unit: '%' }), grow: d('grow', 'Grow or shrink', -0.2, 0.2, 0, { scale: 1000, digits: 0, step: 0.001 }) };
export const ROTO_IDS = Object.keys(ROTO);
let BY: Map<string, Dial>;
/** The slider behind an id. Shapes of a drawn mask have theirs under `r.<shape>.`. */
export const dialBy = (id: string): Dial => (/^[bk]\./.test(id) ? ownDial(id) : id.startsWith('r.') ? ROTO[id.slice(id.lastIndexOf('.') + 1)] : (BY ??= new Map([...NODE_DIALS, ...HDR, ...WARP, ...FX_DIALS, ...Object.values(OP_DIALS).flat(), ...SOURCE_DIALS, ...NUM_DIALS, ...KNOBS, ...SHADERS.flatMap((x) => shadeDials(x.id))].map((x) => [x.id, x]))).get(id)!);
/** Joins what comes in, instead of changing a picture. */
/** A dot that was given something to do is drawn as a full node again. */
export const isDot = (n: ColourNode) => !!n.dot && !n.kind && !n.fx && !n.window && !n.key && !n.lut && !n.mask && !n.curves && !Object.keys(n.v).length;
export const joins = (n: ColourNode) => n.kind === 'merge' || n.kind === 'masks';
/** Colour values share the keyframes of their clip under names like `n:node:gain.y`. */
export const named = (node: string, id: string) => `n:${node}:${id}`;
export const isNamed = (id: string) => id.startsWith('n:');
export const partsOf = (id: string): [string, string] => { const i = id.indexOf(':', 2); return [id.slice(2, i), id.slice(i + 1)]; };
const cache = new Map<string, Dial>();
export const nodeDial = (id: string): Dial => { let x = cache.get(id); if (!x) { x = { ...dialBy(partsOf(id)[1]), id }; cache.set(id, x); } return x; };
const FEW: Dial[] = [];
/** The dials a node has, those of a plain colour node marked as `few`: only what is in use is worth a word. */
export const dialsIn = (n: ColourNode): (Dial & { few?: boolean })[] => { if (n.num) return numOf(n).dials; if (n.kind === 'source') return SOURCE_DIALS; if (n.kind === 'shade') return shadeDials(n.op); if (n.kind === 'masks') return FEW; if (n.kind === 'group') return KNOBS.filter((k) => n.face?.knobs?.some((x) => x.id === k.id)); const own = [...(effectOf(n.fx)?.dials ?? []), ...(OP_DIALS[n.how!] ?? []), ...(n.lut ? [LUTMIX] : []), MIX]; return n.kind ? own : [...own, ...[...NODE_DIALS, ...HDR, ...WARP].filter((x) => x !== MIX && x !== LUTMIX).map((x) => ({ ...x, few: true }))]; };
export const nodeValue = (n: ColourNode | undefined, id: string) => n?.v[id] ?? dialBy(id)?.reset ?? 0;
/** What a node is called where it has no name of its own. `files` knows the names of the media. */
export const labelOf = (n: ColourNode, l: ColourNode[], files?: Map<string, { name: string }>) => n.name ?? (n.kind === 'shade' ? shaderOf(n.op).name : undefined) ?? n.lut?.name ?? effectOf(n.fx)?.name ?? (n.kind === 'merge' ? opOf(n.how)?.[1] ?? 'Merge' : n.kind === 'masks' ? 'Mask mixer' : n.kind === 'group' ? 'Group' : n.kind === 'source' ? files?.get(n.asset ?? '')?.name ?? 'Another file' : isDot(n) ? 'Bend in a wire' : `Node ${l.filter((x) => !joins(x) && !isDot(x)).findIndex((x) => x.id === n.id) + 1}`);
export const opOf = (how?: Join) => OPS.flatMap(([, l]) => l as readonly (readonly [Op, string, string])[]).find(([id]) => id === how);
export const HUES = ['#E03131', '#F2AA00', '#3FC557', '#3FC8FF', '#8B5CF6', '#F472B6'];
/** The sliders that belong to a way of joining. */
export const OP_DIALS: Partial<Record<Join, Dial[]>> = {
  diffkey: [d('m.near', 'Difference', 0, 1, 0.08, { scale: 100, digits: 0 }), d('m.soft', 'Softness', 0, 1, 0.1, { scale: 100, digits: 0 })], dissolve: [d('m.at', 'From one to the next', 1, 8, 1.5)], switch: [d('m.pick', 'Which picture', 1, 8, 1, { step: 1, digits: 0 })], displace: [d('m.x', 'Sideways', -1, 1, 0.1, { scale: 100, digits: 0 }), d('m.y', 'Up and down', -1, 1, 0.1, { scale: 100, digits: 0 })],
};
/** The sliders of another file in the graph. */
export const SOURCE_DIALS: Dial[] = [d('s.late', 'Starts later', -30, 30, 0, { unit: ' s', step: 0.05 }), d('s.at', 'Picture at', 0, 36000, 0, { unit: ' s', step: 0.04 }), d('s.speed', 'Speed', 0, 4, 1, { ...pct, unit: '%' }), d('s.hold', 'Stands still at', 0, 1, 0, { step: 1, digits: 0, names: ['Runs along', 'Stands still'] }), d('s.fit', 'Fits', 0, 2, 0, { step: 1, digits: 0, names: ['Fills the picture', 'Whole', 'Stretched'] })];
/** A clip starts with one untouched node. It is only kept once something in it is changed. */
export const FIRST: ColourNode[] = [{ id: 'first', v: {} }];
export const START: Record<Board, ColourNode[]> = { nodes: FIRST, comp: [{ id: 'fx1', v: {} }], nums: [] };
export const setNode = (nodes: ColourNode[], id: string, value: number) => { const [node, prop] = partsOf(id); return nodes.map((n) => (n.id === node ? { ...n, v: { ...n.v, [prop]: value } } : n)); };

/** Places for a colour on a wheel: red to the right, green and blue a third of the way round each. */
const DIR = [0, 120, 240].map((a) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]);
export const toWheel = (r: number, g: number, b: number): Pt => { const v = [r, g, b]; return [DIR.reduce((s, q, i) => s + q[0] * v[i], 0) * (2 / 3), DIR.reduce((s, q, i) => s + q[1] * v[i], 0) * (2 / 3)]; };
export const fromWheel = (x: number, y: number) => DIR.map((q) => q[0] * x + q[1] * y);

export const ROUND: CurveId[] = ['hh', 'hs', 'hl'];
export const restOf = (id: CurveId): Pt[] => (['y', 'r', 'g', 'b'].includes(id) ? [[0, 0], [1, 1]] : ROUND.includes(id) ? [] : [[0, 0.5], [1, 0.5]]);
/** A smooth way through points that never swings past them. Hue curves meet themselves at the ends. */
export function smooth(points: Pt[], round: boolean): (x: number) => number {
  if (!points.length) return () => 0.5; let p = [...points].sort((a, b) => a[0] - b[0]); if (round) p = [...p.map(([x, y]): Pt => [x - 1, y]), ...p, ...p.map(([x, y]): Pt => [x + 1, y])];
  const n = p.length; if (n === 1) return () => p[0][1]; const m: number[] = [], s: number[] = []; for (let i = 0; i < n - 1; i++) s.push((p[i + 1][1] - p[i][1]) / Math.max(1e-5, p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : (2 * s[i - 1] * s[i]) / (s[i - 1] + s[i]));
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (p[i + 1][0] < x) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}

/** Reads a .cube file, with one curve or a whole cube of colours in it. */
export function readCube(text: string, name: string): Lut {
  let size = 0, flat = 0; const min = [0, 0, 0], max = [1, 1, 1], nums: number[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim(); if (!l || l[0] === '#') continue; const p = l.split(/\s+/);
    if (p[0] === 'LUT_3D_SIZE') size = Number(p[1]); else if (p[0] === 'LUT_1D_SIZE') flat = Number(p[1]); else if (p[0] === 'DOMAIN_MIN') p.slice(1, 4).forEach((x, i) => (min[i] = Number(x))); else if (p[0] === 'DOMAIN_MAX') p.slice(1, 4).forEach((x, i) => (max[i] = Number(x)));
    else if (/^[-+.\d]/.test(l)) for (let i = 0; i < 3; i++) nums.push(Number(p[i]));
  }
  if (flat && !size) { // one curve for each colour: spread out into a cube
    if (nums.length !== flat * 3) throw new Error('This LUT is not complete'); const S = 33, at = (x: number, c: number) => { const q = x * (flat - 1), i = Math.min(flat - 2, Math.floor(q)); return nums[i * 3 + c] + (nums[(i + 1) * 3 + c] - nums[i * 3 + c]) * (q - i); }, data = new Float32Array(S ** 3 * 3); let o = 0;
    for (let b = 0; b < S; b++) for (let g = 0; g < S; g++) for (let r = 0; r < S; r++) { data[o++] = at(r / (S - 1), 0); data[o++] = at(g / (S - 1), 1); data[o++] = at(b / (S - 1), 2); } return { name, size: S, data, min, max };
  }
  if (!(size >= 2 && size <= 129)) throw new Error('This is not a .cube LUT'); if (nums.length !== size ** 3 * 3 || nums.some((x) => !Number.isFinite(x))) throw new Error('This LUT is not complete'); return { name, size, data: new Float32Array(nums), min, max };
}
export const writeCube = (name: string, size: number, at: (i: number) => [number, number, number]) => { const out = [`TITLE "${name.replaceAll('"', '')}"`, `LUT_3D_SIZE ${size}`]; for (let i = 0; i < size ** 3; i++) out.push(at(i).map((x) => x.toFixed(6)).join(' ')); return `${out.join('\n')}\n`; };

const look = (name: string, v: Record<string, number>, curves?: ColourNode['curves']) => ({ name, nodes: [{ id: name, name, v, curves }] as ColourNode[] });
export const LOOKS: { name: string; nodes: ColourNode[] }[] = [
  look('Teal and orange', { 'low.r': -0.07, 'low.g': 0.015, 'low.b': 0.055, 'high.r': 0.055, 'high.g': 0.01, 'high.b': -0.065, con: 1.12, sat: 1.08 }),
  look('Film print', { con: 1.08, sat: 0.92, 'lift.b': 0.012, 'gain.r': 0.03, 'gain.b': -0.05, grain: 0.18 }, { y: [[0, 0.035], [0.25, 0.21], [0.7, 0.76], [1, 0.965]] }),
  look('Bleach bypass', { con: 1.32, sat: 0.42, detail: 0.3, 'gain.y': 1.04 }),
  look('Golden hour', { temp: 0.34, 'gain.r': 0.05, 'high.g': 0.02, 'low.b': 0.02, sat: 1.12, glow: 0.18 }),
  look('Day for night', { 'gain.y': 0.55, temp: -0.55, sat: 0.55, con: 1.12, 'low.b': 0.04 }),
  look('Matte', { sat: 0.86 }, { y: [[0, 0.09], [0.3, 0.32], [1, 0.94]] }),
  look('Cross process', { sat: 1.2 }, { r: [[0, 0], [0.3, 0.22], [0.7, 0.8], [1, 1]], g: [[0, 0], [0.35, 0.33], [0.7, 0.78], [1, 1]], b: [[0, 0.12], [1, 0.86]] }),
  look('Cold steel', { temp: -0.28, tint: -0.06, sat: 0.72, con: 1.15, detail: 0.15 }),
  look('Vintage', { sat: 0.8, temp: 0.16, grain: 0.3, 'low.r': 0.03, 'low.b': 0.05 }, { y: [[0, 0.06], [1, 0.93]] }),
  look('Black and white', { sat: 0, con: 1.18, detail: 0.15, 'mix.rr': 1.1 }),
  look('Only red', {}, { hs: [[0.0, 0.62], [0.05, 0.4], [0.1, 0], [0.5, 0], [0.9, 0], [0.95, 0.4]] }),
  look('Neon', { boost: 0.7, con: 1.2, 'low.b': 0.07, 'low.r': 0.03, glow: 0.35, 'high.g': -0.02 }),
];

/* Curves and outlines that change over time */
/** A curve or an outline at one moment between two of its keyframes. */
export function shapeAt(l: Shape[], t: number, id: FormId): Pt[] {
  if (t <= l[0].t) return l[0].p; const i = l.findIndex((x) => x.t > t); if (i < 0) return l.at(-1)!.p; const a = l[i - 1], b = l[i], k = (t - a.t) / (b.t - a.t || 1);
  if (id === 'pen' || id.startsWith('r:')) return a.p.length === b.p.length ? a.p.map((p, j): Pt => [p[0] + (b.p[j][0] - p[0]) * k, p[1] + (b.p[j][1] - p[1]) * k]) : a.p;
  const e = k * k * (3 - 2 * k); if (a.p.length === b.p.length && a.p.length) return a.p.map((p, j): Pt => [p[0] + (b.p[j][0] - p[0]) * e, p[1] + (b.p[j][1] - p[1]) * e]);
  const round = ROUND.includes(id as CurveId), f = smooth(a.p, round), g = smooth(b.p, round), xs = [...new Set([...a.p, ...b.p].map((p) => p[0]))].sort((x, y) => x - y); return xs.map((x): Pt => [x, f(x) + (g(x) - f(x)) * e]);
}
export const putShape = (l: Shape[] | undefined, t: number, p: Pt[]): Shape[] => [...(l ?? []).filter((x) => Math.abs(x.t - t) > 0.012), { t, p }].sort((a, b) => a.t - b.t);
/** Nodes with their curves and outlines as they are at one moment. */
export const formed = (nodes: ColourNode[], t: number): ColourNode[] => (nodes.some((n) => n.shapes || n.magic || n.when) ? nodes.map((n) => { if (n.when && !n.off && (t < n.when[0] - 1e-3 || t > n.when[1] + 1e-3)) n = { ...n, off: true }; if (n.magic) { const f = n.magic.frames; let i = f.findIndex((x) => x.t > t + 1e-3); i = i < 0 ? f.length - 1 : Math.max(0, i - 1); if (f[i + 1] && f[i + 1].t - t < t - f[i].t) i++; n = { ...n, matte: f[i] && { w: n.magic.w, h: n.magic.h, d: f[i].d } }; } if (!n.shapes) return n; const { shapes, ...rest } = n, out: ColourNode = { ...rest, curves: { ...n.curves } }; for (const [id, l] of Object.entries(shapes)) if (l?.length) { const p = shapeAt(l, t, id as FormId); if (id === 'pen') out.pen = p; else if (id.startsWith('r:')) out.roto = out.roto?.map((x) => (x.id === id.slice(2) ? { ...x, p } : x)); else out.curves![id as CurveId] = p; } return out; }) : nodes);
