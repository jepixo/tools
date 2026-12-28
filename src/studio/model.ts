import { soften } from './line';
import { T } from './strings';
import type { ColourNode } from '../tools/video/nodes';
import type { Drives } from '../tools/video/numbers';
import type { Fns, Keys } from '../tools/media/keys';
import type { Reel, Time } from './time';
import type { Brush } from './store';
import { graphsAlong, type States } from './states';
/** One layered, multi-page document shared by PDF, image and vector work. Units are PDF points (or px for images). */
export type Mode = 'pdf' | 'image' | 'vector';
export type Blend = 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity' | 'dissolve' | 'linear-burn' | 'linear-dodge' | 'vivid-light' | 'linear-light' | 'pin-light' | 'hard-mix' | 'subtract' | 'divide' | 'darker-color' | 'lighter-color';
export const BLENDS: Blend[] = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];

/** Every way of blending, by what it does. */
export const BLEND_SETS: [string, Blend[]][] = [['Plain', ['normal', 'dissolve']], ['Darker', ['darken', 'multiply', 'color-burn', 'linear-burn', 'darker-color']], ['Lighter', ['lighten', 'screen', 'color-dodge', 'linear-dodge', 'lighter-color']], ['Contrast', ['overlay', 'soft-light', 'hard-light', 'vivid-light', 'linear-light', 'pin-light', 'hard-mix']], ['Difference', ['difference', 'exclusion', 'subtract', 'divide']], ['Colour', ['hue', 'saturation', 'color', 'luminosity']]];
export const blendName = (b: Blend) => (b === 'color' ? 'Colour' : b === 'linear-dodge' ? 'Add' : (b[0].toUpperCase() + b.slice(1).replace('-', ' ')).replace('color', 'colour').replace('Color', 'Colour'));

export interface Gradient { kind: 'linear' | 'radial'; angle: number; stops: { at: number; color: string }[] }
export interface Shadow { x: number; y: number; blur: number; color: string }
export interface Adjust { brightness: number; contrast: number; saturate: number; hue: number; blur: number; grayscale: number; sepia: number; invert: number }
export const NO_ADJUST: Adjust = { brightness: 100, contrast: 100, saturate: 100, hue: 0, blur: 0, grayscale: 0, sepia: 0, invert: 0 };

/** Extra looks around and on a layer, drawn from its outline. */
export interface Styles {
  glow?: { color: string; size: number; strength: number }; outline?: { color: string; size: number }; inner?: { color: string; x: number; y: number; blur: number };
  tint?: { color: string; amount: number }; blendGrad?: { grad: Gradient; amount: number }; bevel?: { size: number; amount: number; angle: number };
  /** Another edge around the first one. */ outer?: { color: string; size: number }; /** Depth: the shape pulled out towards `x`, `y`. */ deep?: { color: string; x: number; y: number };
  /** Coloured ghosts to both sides. */ split?: { a: string; b: string; x: number; y: number }; /** Only what lies around the shape stays, not the shape. */ hollow?: boolean;
  /** Stripes, dots or squares across the shape. */ pattern?: { kind: 'stripes' | 'dots' | 'squares' | 'half'; color: string; size: number; angle: number; amount: number };
  /** A plate behind the layer, larger than its box by `x` and `y`. */ plate?: { color: string; to?: string; x: number; y: number; round: number; skew?: number; line?: string; lineW?: number };
}
/** How far looks reach past a layer. */
export const styleReach = (s?: Styles) => (!s ? 0 : Math.max((s.glow?.size ?? 0) * 2.5, (s.outline?.size ?? 0) + (s.outer?.size ?? 0) + Math.max(Math.abs(s.deep?.x ?? 0), Math.abs(s.deep?.y ?? 0)), Math.abs(s.split?.x ?? 0), Math.abs(s.split?.y ?? 0), s.plate ? Math.max(s.plate.x + Math.abs(s.plate.skew ?? 0), s.plate.y) + (s.plate.lineW ?? 0) : 0));
/** One movement of a layer that is worked out while it is drawn, for each letter, word or line on its own. Layers without words fall into tiles, columns or bands. */
export interface Play { id: string; long: number; by: 'letter' | 'word' | 'line' | 'whole'; /** How much the pieces follow one another, 0 to 0.95. */ gap: number; order?: 'first' | 'last' | 'middle' | 'edges' | 'mixed'; /** How strong it is, 1 as made. */ much?: number; /** What sets it off while the pages are shown. Without one it follows the timeline. */ on?: Cue; /** The layer that is clicked or pointed at. */ of?: string; /** Seconds it waits. */ wait?: number; /** Its place in the order of the page. */ turn?: number; /** How many times it runs, where it repeats. Without it, on and on. */ times?: number; /** The paragraphs of a text come one after another: all of a level below this one begin a step of their own. */ apart?: number }
export type Cue = 'click' | 'with' | 'after' | 'layer' | 'over';
/** Where a click on a layer leads while the pages are shown. */
export interface Tap { do: 'next' | 'back' | 'first' | 'last' | 'page' | 'link' | 'again' | 'end' | 'clip'; /** The page, address or clip it leads to. */ to?: string; /** Clips: takes layers out of what they are doing, instead of waiting for it. */ over?: boolean; /** Brings the layers back to where they began first, in so many seconds. */ again?: number; /** Runs the way back to where the clip last started. */ rev?: boolean; /** The layer a clip with a single track moves, if not its own. */ on?: string }
/** The points of one layer in a clip. `id` is the layer it was made with, `name` finds one like it on another page. */
export interface Track { id: string; name: string; keys: Keys; span?: [number, number] }
/** A movement with a name, kept in the document and used by pages and clicks. While a page has it open, its points are on the layers. */
export interface Clip extends Time { id: string; name: string; tracks: Track[] }
/** How a stretch of a text differs from the rest of it. Size is a share of the text's own, so that it scales along. */
export interface Mark { a: number; b: number; font?: string; weight?: TextStyle['weight']; italic?: boolean; underline?: boolean; strike?: boolean; fill?: string; back?: string; link?: string; k?: number; /** Raised or lowered, as a share of the size. */ up?: number; /** How the paragraphs it touches are set, where they differ from the others. */ par?: Par }
/** One paragraph inside a text: its list, its level, and the space it keeps. */
export interface Par { list?: TextNode['list']; mark?: string; first?: number; /** Its level, 0 at the top. */ deep?: number; /** Where its words begin, and how far its sign or its first line stands before them. */ in?: number; hang?: number; align?: TextStyle['align']; line?: number; before?: number; after?: number; /** The colour and the size of its sign. */ ink?: string; k?: number }
/** A block of a written document: what it is, and the space it keeps. Those on a page stand under each other. */
export interface Block { is: 'p' | 'title' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'quote' | 'code' | 'list' | 'table' | 'image' | 'rule'; before: number; after: number; /** How far it is set in. */ in?: number; right?: number; /** Begins on a new page. */ fresh?: boolean; /** Ticked, for lists of things to do. */ done?: boolean; /** The block this one carries on, where a long one runs over several pages. */ run?: string; /** A numbered list that begins again, and with what. */ start?: number; /** Where a picture or a table stands between the edges. */ align?: 'center' | 'right'; /** Its level in a list, 0 at the top. */ deep?: number; /** How its number is written with those of the levels above it: “%1.%2a)”. */ num?: string; /** Behind its words. */ bg?: string; /** A line along its left side. */ bar?: string }
/** A place the words jump to at a tab. */
export interface TabStop { x: number; to?: 'right' | 'center'; /** Fills the gap, as the dots do in a table of contents. */ lead?: string }
export interface Show { in?: Play; out?: Play; loop?: Play }
/** What hides parts of a layer: opaque pixels show it. */
export interface Mask { asset: string; off?: boolean; invert?: boolean; /** How much it hides, 0 to 1. */ density?: number; /** Softens its edges, in units of the layer. */ feather?: number }
/** A shape that cuts a layer. Its points lie in a box of `w` by `h`, which follows the box of the layer. */
export interface Cut { subs: Sub[]; w: number; h: number; evenodd?: boolean; off?: boolean; invert?: boolean; feather?: number }
/** Shows a layer only where it, or what lies beneath, has a certain brightness. All from 0 to 1. */
export interface Fade { of: 'light' | 'red' | 'green' | 'blue'; own: [number, number]; under: [number, number]; soft: number }
interface Base {
  /** Effects as graphs, in the same form as on a clip of the video studio. */ nodes?: ColourNode[]; /** Only in older files: opening one or changing the layer joins it to `nodes`. */ comp?: ColourNode[]; nums?: ColourNode[]; drives?: Drives;
  /** Points over time, by what they change. */ keys?: Keys; /** Functions and formulas that drive its dials. */ fns?: Fns; /** What a driven dial holds without them. The layer itself always has the value that is seen. */ rest?: Record<string, number>; /** The stretch of time it is there for. */ span?: [number, number]; /** Where it rests while a clip that does not run by itself is open on it. */ home?: Record<string, number>;
  /** What an empty place asks for. It shows while working, never in what is handed out. */ hint?: string; mask?: Mask; cut?: Cut; fade?: Fade; /** Only shows where the layer beneath it has something. */ clip?: boolean; styles?: Styles; show?: Show; /** What a click does while the pages are shown. */ tap?: Tap; /** What it does by itself while the pages are shown: its own states and what leads from one to the next. */ states?: States; /** Its place in the flow of a written document. */ block?: Block; /** Stands on every page of a written document, as a header does. Copies share this name. */ every?: string;
  id: string; name: string; x: number; y: number; w: number; h: number; rot: number;
  opacity: number; hidden?: boolean; locked?: boolean; blend: Blend; shadow?: Shadow; adjust?: Partial<Adjust>;
  fill: string | null; grad?: Gradient; stroke: string | null; strokeW: number; dash?: number[]; /** How the outline is drawn. */ edge?: LineLook; /** The outline is painted by a brush, and stays a line. */ ink?: Ink;
}
export type Head = 'none' | 'arrow' | 'sharp' | 'open' | 'dot' | 'ring' | 'square' | 'diamond' | 'bar';
/** `wide` holds how wide the line is along its way, spread evenly, where 1 is its set width. */
export interface LineLook { cap?: CanvasLineCap; join?: CanvasLineJoin; side?: 'in' | 'mid' | 'out'; start?: Head; end?: Head; size?: number; wide?: number[]; shift?: number }
/** One thing that happens to a line before the brush follows it. */
export interface Step { id: string; kind: string; off?: boolean; v: Record<string, number> }
/** A brush on an outline. Its colour and size are those of the outline, its pressure is `edge.wide`. */
export interface Ink { brush: Brush; color2?: string; seed: number; /** How the pen was held. */ lean?: number; tilt?: number; /** The part that is drawn, 0 to 1. */ from?: number; to?: number; steps?: Step[] }
export interface Pt { x: number; y: number; ix?: number; iy?: number; ox?: number; oy?: number; /** A name for it, once something holds on to it. It stays with the point when the line around it changes. */ id?: string }
/** The name of a point, to be put on what takes its place. */
export const named = (p: Pt) => (p.id ? { id: p.id } : undefined);
/** A stretch of a line of a layer, walked from one of its points to another: the way the line was drawn, or `back` against it. */
export interface Edge { n: string; from: string; to: string; back?: boolean }
/** Two edges that are sewn to each other, beginning to beginning. */
export interface Seam { id: string; a: Edge; b: Edge }
export interface Sub { pts: Pt[]; closed: boolean }
export interface RectNode extends Base { type: 'rect'; radius: number }
export interface EllipseNode extends Base { type: 'ellipse' }
export interface PolyNode extends Base { type: 'polygon' | 'star'; sides: number; inner: number; round?: number }
/** Path points sit in the node's own box: 0..w, 0..h. */
export interface PathNode extends Base { type: 'path'; subs: Sub[]; arrow?: boolean; evenodd?: boolean; round?: number; /** The layer that has the same form in the mirror. Each of the two names the other, and a change to one is made to both. */ twin?: string; /** What a piece of a sewing pattern is besides its outline. */ cloth?: { /** The edge that lies on the fold, by the names of its ends: the cloth goes on behind it, mirrored. */ fold?: [string, string]; /** Edges that are pulled together by a band, by the names of their ends: 0.7 is seven tenths of how long they are cut. */ elastic?: { from: string; to: string; share: number }[]; /** Lines drawn on it, by the names of their ends: it is folded over there, or stitched through. */ lines?: { from: string; to: string; as: 'fold' | 'stitch' }[]; /** The piece it lies on. It is sewn onto that along its outline, but for the edges that stay open. */ on?: string; open?: [string, string][]; /** It has a lining that keeps it stiff, as a collar has. */ lined?: boolean } }
export interface TextStyle { font: string; size: number; weight: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900; italic: boolean; underline: boolean; strike: boolean; align: 'left' | 'center' | 'right' | 'justify'; line: number; letter: number; word: number }
export interface TextNode extends Base, TextStyle { type: 'text'; text: string; auto: boolean; valign: 'top' | 'middle' | 'bottom'; list: 'none' | 'bullet' | 'number'; /** The number a list begins with. */ first?: number; /** What stands before an item: a sign, or a number written like the first one, as in “a)” or “IV.”. */ mark?: string; /** How far the first line is set in. Below zero, all the others are. */ indent?: number; tabs?: TabStop[]; /** Its last line goes on elsewhere, so it is as wide as the others when both edges are straight. */ more?: boolean; marks?: Mark[]; /** A line the letters stand on, in a box of its own size. */ along?: { subs: Sub[]; w: number; h: number; from?: number; lift?: number; flip?: boolean } }
export interface ImageNode extends Base { type: 'image'; asset: string; crop?: { x: number; y: number; w: number; h: number }; flipX?: boolean; flipY?: boolean; radius: number }
export interface Cell { t: string; align?: TextStyle['align']; bold?: boolean; italic?: boolean; fill?: string | null; color?: string; /** How a number is written, as spreadsheets say it. */ num?: string; font?: string; size?: number; underline?: boolean; strike?: boolean; valign?: 'top' | 'middle' | 'bottom'; wrap?: boolean; /** How many steps its words stand in. */ indent?: number; /** Lines at the top, right, bottom and left. */ edge?: (string | null)[]; /** Stretches of its words that look different. */ marks?: Mark[] }
/** A stretch of cells: row, column, rows, columns. */
export type Span = [number, number, number, number];
export type RuleKind = '>' | '<' | '>=' | '<=' | '=' | '<>' | 'between' | 'outside' | 'has' | 'lacks' | 'starts' | 'ends' | 'empty' | 'full' | 'twice' | 'once' | 'most' | 'least' | 'above' | 'below' | 'formula' | 'scale' | 'bar';
/** A look that cells take on while something is true of them. `a` and `b` are what they are held against and may be formulas; a scale and bars have colours in `inks` and where each one lies in `stops`: min, max, a number, or a share as 50%. */
export interface Rule { id: string; at: Span[]; is: RuleKind; a?: string; b?: string; look?: Pick<Cell, 'fill' | 'color' | 'bold' | 'italic' | 'underline' | 'strike'>; inks?: string[]; stops?: string[]; /** Later rules are not asked once this one is true. */ stop?: boolean }
export interface TableNode extends Base, TextStyle { type: 'table'; cols: number[]; rows: number[]; cells: Cell[][]; head: boolean; headFill: string; headColor: string; pad: number; /** The room above and below the words. With it the rows grow with what is written in them. */ up?: number; /** Cells joined into one: row, column, rows, columns. */ joins?: [number, number, number, number][]; /** Works as a spreadsheet: numbers stand right, long words run over empty neighbours. */ sheet?: boolean; /** Rows and columns that stay in view. */ hold?: { r: number; c: number }; /** Columns that show only what matches: words from a list, or what is true of a rule. */ sift?: { c: number; has?: string[]; is?: RuleKind; a?: string; b?: string }[]; /** Where the filter stands, its first row being the headings. */ band?: Span; /** How high the rows are that are hidden now. */ tall?: number[]; rules?: Rule[] }
/** Black box in the editor. On export the page beneath is flattened to pixels so nothing survives under it. */
export interface RedactNode extends Base { type: 'redact' }
/** An AcroForm field. `origin` marks one that came with the opened PDF. */
export interface FieldNode extends Base { type: 'field'; kind: 'text' | 'check' | 'radio' | 'select'; key: string; value: string; options?: string[]; option?: string; origin?: boolean; multiline?: boolean; size: number }
/** Changes the look of everything beneath it on its level. */
export interface AdjustNode extends Base { type: 'adjust' }
/** Children keep page coordinates, so a group only organises and blends. */
export interface GroupNode extends Base { type: 'group'; kids: Node[]; open?: boolean; /** Its layers take turns, one at a time. */ reel?: Reel }
export type Node = RectNode | EllipseNode | PolyNode | PathNode | TextNode | ImageNode | TableNode | RedactNode | FieldNode | GroupNode | AdjustNode;

export type GuideKind = 'square' | 'iso' | 'tri' | 'diagonal' | 'one' | 'two' | 'three' | 'circle' | 'ellipse' | 'ruler';
/** Lines on a page that help with drawing. Points are vanishing points, a middle, or the ends of a ruler. */
export interface DrawGuide { kind: GuideKind; off?: boolean; /** Strokes follow the lines. */ snap?: boolean; size: number; parts: number; angle: number; color: string; alpha: number; pts: { x: number; y: number }[] }
export interface Mirror { kind: 'x' | 'y' | 'both' | 'turn' | 'kaleido'; n: number; x: number; y: number; angle: number; off?: boolean }
export type Unit = 'px' | 'mm' | 'cm' | 'in' | 'pt';
export interface Page { id: string; name: string; /** The colour of its tab. */ tint?: string; w: number; h: number; bg: string | null; margin: number; /** Its margins, where they differ: top, right, bottom and left. */ room?: [number, number, number, number]; /** What the speaker reads. */ notes?: string; /** How it comes in when the pages are shown. */ enter?: Play; /** Seconds after which the next page comes by itself. */ stay?: number; /** Left out when the pages are shown. */ skip?: boolean; /** The clip whose points are on the layers now. */ open?: string; /** The clip that plays when the page appears. */ arrive?: string; /** Which layer takes which track of a clip, where names do not say it. An empty one is left out. */ fit?: Record<string, Record<string, string>>; src?: { asset: string; index: number; rot: number }; nodes: Node[]; guides?: { x: number[]; y: number[] }; cols?: { n: number; gap: number }; bleed?: number; /** Lines to draw along, and what repeats every stroke. */ draw?: DrawGuide; mirror?: Mirror;
  /** Set once something on it moves. */ time?: Time; /** What happens on it while the pages are shown, and in what order. */ states?: States; /** The canvas it lies on, and where. */ board?: string; at?: { x: number; y: number }; /** The endless room around the pages of a canvas. */ loose?: boolean; /** What is sewn to what, on a sewing pattern. */ seams?: Seam[] }
export interface Board { id: string; name: string; /** How its pages lie: freely, or lined up. */ flow?: 'free' | 'column' | 'row' | 'spread'; /** What it was made for: running text, spreadsheets, slides or a sewing pattern. It only decides which tools come first. */ kind?: BoardKind; /** What it is measured in and its dots per inch, where they differ from the file. */ unit?: Unit; dpi?: number }
export type BoardKind = 'text' | 'sheet' | 'slides' | 'pattern'
/** Variables. Text and cells use them as {{name}}; unset required ones show red. */
export interface Field { name: string; type: 'text' | 'number' | 'date' | 'time' | 'tel' | /** `yes`, or empty. */ 'bool'; value: string; optional?: boolean }
export interface Doc { id: string; name: string; pages: Page[]; fields: Field[]; clips?: Clip[]; boards?: Board[]; /** Saved colours. */ swatches?: string[]; /** What rulers count in, dots per inch, and how much larger the real thing is. */ unit?: Unit; dpi?: number; ratio?: number }

let n = 0;
export const uid = (p = 'n') => `${p}${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
/** The margins of a page: top, right, bottom and left. */
export const roomOf = (p: Page): [number, number, number, number] => p.room ?? [p.margin, p.margin, p.margin, p.margin];
export const nodeName = (t: Node['type']): string => ({ rect: T.t_rect, ellipse: T.t_ellipse, polygon: T.t_polygon, star: T.t_star, path: T.path, text: T.text, image: T.picture, table: T.table, redact: T.t_redact, field: T.t_field, group: T.group, adjust: 'Adjustment' })[t];

const base = (type: Node['type'], x: number, y: number, w: number, h: number) => ({ id: uid(), name: nodeName(type), x, y, w, h, rot: 0, opacity: 1, blend: 'normal' as Blend, fill: null as string | null, stroke: null as string | null, strokeW: 1 });
export const TEXT: TextStyle = { font: 'Lexend', size: 16, weight: 400, italic: false, underline: false, strike: false, align: 'left', line: 1.3, letter: 0, word: 0 };
export type Rect = { x: number; y: number; w: number; h: number };
export const make = {
  rect: (r: Rect, p: Partial<RectNode> = {}): RectNode => ({ ...base('rect', r.x, r.y, r.w, r.h), type: 'rect', radius: 0, fill: '#4caf50', ...p }),
  ellipse: (r: Rect, p: Partial<EllipseNode> = {}): EllipseNode => ({ ...base('ellipse', r.x, r.y, r.w, r.h), type: 'ellipse', fill: '#f9dc5c', ...p }),
  poly: (type: 'polygon' | 'star', r: Rect, p: Partial<PolyNode> = {}): PolyNode => ({ ...base(type, r.x, r.y, r.w, r.h), type, sides: type === 'star' ? 5 : 6, inner: 0.45, fill: type === 'star' ? '#f6ae2d' : '#a594f9', ...p }),
  path: (r: Rect, subs: Sub[], p: Partial<PathNode> = {}): PathNode => ({ ...base('path', r.x, r.y, r.w, r.h), type: 'path', subs, stroke: '#293132', strokeW: 2, ...p }),
  text: (r: Rect, text: string, p: Partial<TextNode> = {}): TextNode => ({ ...base('text', r.x, r.y, r.w, r.h), type: 'text', ...TEXT, text, auto: true, valign: 'top', list: 'none', fill: '#293132', ...p }),
  image: (r: Rect, asset: string, p: Partial<ImageNode> = {}): ImageNode => ({ ...base('image', r.x, r.y, r.w, r.h), type: 'image', asset, radius: 0, ...p }),
  table: (x: number, y: number, w: number, rows = 4, cols = 3): TableNode => ({
    ...base('table', x, y, w, rows * 28), type: 'table', ...TEXT, size: 11, cols: Array(cols).fill(w / cols), rows: Array(rows).fill(28),
    cells: Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ t: '' }))), head: true, headFill: '#293132', headColor: '#ffffff', pad: 7, fill: '#ffffff', stroke: '#293132', strokeW: 1,
  }),
  redact: (r: Rect): RedactNode => ({ ...base('redact', r.x, r.y, r.w, r.h), type: 'redact', fill: '#000000' }),
  field: (r: Rect, kind: FieldNode['kind'], key: string, p: Partial<FieldNode> = {}): FieldNode => ({ ...base('field', r.x, r.y, r.w, r.h), type: 'field', kind, key, value: '', size: 11, fill: '#ffffff', stroke: '#293132', ...p, name: key }),
  adjust: (r: Rect, p: Partial<AdjustNode> = {}): AdjustNode => ({ ...base('adjust', r.x, r.y, r.w, r.h), type: 'adjust', ...p }),
  group: (kids: Node[], name = 'Group'): GroupNode => ({ ...base('group', 0, 0, 0, 0), ...unionBox(kids), type: 'group', name, kids, open: true }),
  page: (w = 595.28, h = 841.89, name: string = T.page, p: Partial<Page> = {}): Page => ({ id: uid('p'), name, w, h, bg: '#ffffff', margin: 24, nodes: [], ...p }),
};

/* ---------- tree ---------- */
/** Path-copying map: untouched branches keep their identity, so undo is cheap and React can skip them. */
export function mapNodes(nodes: Node[], fn: (n: Node) => Node | null): Node[] {
  let changed = false; const out: Node[] = [];
  for (const node of nodes) {
    let next = fn(node);
    if (next && next === node && node.type === 'group') { const kids = mapNodes(node.kids, fn); if (kids !== node.kids) next = kids.length ? { ...node, kids, ...unionBox(kids) } : null; }
    if (next !== node) changed = true;
    if (next) out.push(next);
  }
  return changed ? out : nodes;
}
export function walk(nodes: Node[], fn: (n: Node, parent: GroupNode | null) => void, parent: GroupNode | null = null) { for (const x of nodes) { fn(x, parent); if (x.type === 'group') walk(x.kids, fn, x); } }
export function find(nodes: Node[], id: string): Node | undefined { for (const x of nodes) { if (x.id === id) return x; if (x.type === 'group') { const k = find(x.kids, id); if (k) return k; } } return undefined; }
/** Every bitmap a layer needs, without those of its children. */
export const assetsOf = (n: Node): string[] => [...(n.type === 'image' ? [n.asset] : []), ...(n.mask ? [n.mask.asset] : []), ...[...(n.nodes ?? []), ...(n.comp ?? [])].flatMap((x) => (x.kind === 'source' && x.asset ? [x.asset] : []))];
/** Copies with ids of their own. What their states say about each other goes along. */
export function reIds(nodes: Node[]): Node[] { const to = new Map<string, string>(), go = (n: Node): Node => { const id = uid(); to.set(n.id, id); return n.type === 'group' ? { ...n, id, kids: n.kids.map(go) } : { ...n, id }; }, l = nodes.map(go); let two = false; walk(l, (n) => { if (n.type === 'path' && (n.twin || n.cloth?.on)) two = true; }); return graphsAlong(two ? mapNodes(l, (n) => { if (n.type !== 'path') return n; const twin = n.twin && to.get(n.twin), on = n.cloth?.on && to.get(n.cloth.on); return twin || on ? { ...n, ...(twin && { twin }), ...(on && { cloth: { ...n.cloth, on } }) } : n; }) : l, to); }
export const reId = (node: Node): Node => reIds([node])[0];

/* ---------- geometry ---------- */
export const rad = (d: number) => (d * Math.PI) / 180;
export function spin(x: number, y: number, cx: number, cy: number, deg: number): [number, number] {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}
export function boxOf(n: Node): Rect {
  if (n.type === 'group') return unionBox(n.kids);
  if (!n.rot) return { x: n.x, y: n.y, w: n.w, h: n.h };
  const cx = n.x + n.w / 2, cy = n.y + n.h / 2;
  const p = [[n.x, n.y], [n.x + n.w, n.y], [n.x, n.y + n.h], [n.x + n.w, n.y + n.h]].map(([x, y]) => spin(x, y, cx, cy, n.rot));
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
export function unionBox(nodes: Node[]): Rect {
  if (!nodes.length) return { x: 0, y: 0, w: 0, h: 0 };
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const node of nodes) { const r = boxOf(node); a = Math.min(a, r.x); b = Math.min(b, r.y); c = Math.max(c, r.x + r.w); d = Math.max(d, r.y + r.h); }
  return { x: a, y: b, w: c - a, h: d - b };
}
export function moveBy(n: Node, dx: number, dy: number): Node {
  return n.type === 'group' ? { ...n, x: n.x + dx, y: n.y + dy, kids: n.kids.map((k) => moveBy(k, dx, dy)) } : { ...n, x: n.x + dx, y: n.y + dy };
}
export function rotateBy(n: Node, deg: number, cx: number, cy: number): Node {
  if (n.type === 'group') { const kids = n.kids.map((k) => rotateBy(k, deg, cx, cy)); return { ...n, kids, ...unionBox(kids) }; }
  const [x, y] = spin(n.x + n.w / 2, n.y + n.h / 2, cx, cy, deg);
  return { ...n, x: x - n.w / 2, y: y - n.h / 2, rot: (((n.rot + deg) % 360) + 360) % 360 };
}
/** The same line, walked the other way. */
export const turned = (s: Sub): Sub => ({ ...s, pts: [...s.pts].reverse().map((p) => ({ x: p.x, y: p.y, ...(p.ox !== undefined && { ix: p.ox, iy: p.oy }), ...(p.ix !== undefined && { ox: p.ix, oy: p.iy }), ...named(p) })) });
export const scaleSubs = (subs: Sub[], sx: number, sy: number): Sub[] => subs.map((s) => ({ ...s, pts: s.pts.map((p) => ({ x: p.x * sx, y: p.y * sy, ...(p.ix !== undefined && { ix: p.ix * sx, iy: p.iy! * sy }), ...(p.ox !== undefined && { ox: p.ox * sx, oy: p.oy! * sy }), ...named(p) })) }));
/** Refit an unrotated box, carrying path points and table tracks along. `font` also scales type (group resize). */
export function setBox(n: Node, r: Rect, font = false): Node {
  const sx = n.w ? r.w / n.w : 1, sy = n.h ? r.h / n.h : 1;
  if (n.type === 'group') { const o = unionBox(n.kids); const kx = o.w ? r.w / o.w : 1, ky = o.h ? r.h / o.h : 1; return { ...n, ...r, kids: n.kids.map((k) => scaleIn(k, o, r, kx, ky)) }; }
  if (n.type === 'path') return { ...n, ...r, subs: scaleSubs(n.subs, sx, sy) };
  if (n.type === 'table') return { ...n, ...r, cols: n.cols.map((c) => c * sx), rows: n.rows.map((c) => c * sy), ...(font && { size: n.size * Math.min(sx, sy) }) };
  if (n.type === 'text') return { ...n, ...r, ...(font && { size: n.size * Math.min(sx, sy) }) };
  return { ...n, ...r } as Node;
}
export function scaleIn(n: Node, from: Rect, to: Rect, kx: number, ky: number): Node {
  if (n.type === 'group') { const kids = n.kids.map((k) => scaleIn(k, from, to, kx, ky)); return { ...n, kids, ...unionBox(kids) }; }
  const cx = to.x + (n.x + n.w / 2 - from.x) * kx, cy = to.y + (n.y + n.h / 2 - from.y) * ky;
  const quarter = Math.abs((n.rot % 180) - 90) < 45; const w = n.w * (quarter ? ky : kx), h = n.h * (quarter ? kx : ky);
  return setBox(n, { x: cx - w / 2, y: cy - h / 2, w, h }, true);
}
/** Absolute page-space points to a path node with a tight box. */
export function pathFrom(subs: Sub[], p: Partial<PathNode> = {}): PathNode {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  const add = (x: number, y: number) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); };
  for (const s of subs) for (let i = 0; i < s.pts.length; i++) {
    const p0 = s.pts[i], p1 = s.pts[(i + 1) % s.pts.length]; add(p0.x, p0.y);
    if ((i + 1 < s.pts.length || s.closed) && (p0.ox !== undefined || p1.ix !== undefined)) for (let t = 0.1; t < 1; t += 0.1) add(...bez(p0, p1, t));
  }
  if (a === Infinity) a = b = c = d = 0;
  return make.path({ x: a, y: b, w: Math.max(0.01, c - a), h: Math.max(0.01, d - b) }, shift(subs, -a, -b), p);
}
export const shift = (subs: Sub[], dx: number, dy: number): Sub[] => subs.map((s) => ({ ...s, pts: s.pts.map((p) => ({ x: p.x + dx, y: p.y + dy, ...(p.ix !== undefined && { ix: p.ix + dx, iy: p.iy! + dy }), ...(p.ox !== undefined && { ox: p.ox + dx, oy: p.oy! + dy }), ...named(p) })) }));
export function bez(p: Pt, q: Pt, t: number): [number, number] {
  const u = 1 - t, ax = p.ox ?? p.x, ay = p.oy ?? p.y, bx = q.ix ?? q.x, by = q.iy ?? q.y;
  return [u ** 3 * p.x + 3 * u * u * t * ax + 3 * u * t * t * bx + t ** 3 * q.x, u ** 3 * p.y + 3 * u * u * t * ay + 3 * u * t * t * by + t ** 3 * q.y];
}
export function polyPoints(n: PolyNode): [number, number][] {
  const k = n.type === 'star' ? n.sides * 2 : n.sides;
  return Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2 - Math.PI / 2, r = n.type === 'star' && i % 2 ? n.inner : 1; return [n.w / 2 + (Math.cos(a) * r * n.w) / 2, n.h / 2 + (Math.sin(a) * r * n.h) / 2]; });
}
const K = 0.5522847498;
/** Any shape as editable path points in its own box. */
export function outline(n: Node): Sub[] {
  const { w, h } = n;
  if (n.type === 'path') return n.round ? soften(n.subs, n.round) : n.subs;
  if (n.type === 'polygon' || n.type === 'star') return soften([{ closed: true, pts: polyPoints(n).map(([x, y]) => ({ x, y })) }], n.round ?? 0);
  if (n.type === 'ellipse') { const a = w / 2, b = h / 2, kx = a * K, ky = b * K; return [{ closed: true, pts: [{ x: a, y: 0, ix: a - kx, iy: 0, ox: a + kx, oy: 0 }, { x: w, y: b, ix: w, iy: b - ky, ox: w, oy: b + ky }, { x: a, y: h, ix: a + kx, iy: h, ox: a - kx, oy: h }, { x: 0, y: b, ix: 0, iy: b + ky, ox: 0, oy: b - ky }] }]; }
  const r = 'radius' in n ? Math.min(n.radius, w / 2, h / 2) : 0;
  if (!r) return [{ closed: true, pts: [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }] }];
  const k = r * (1 - K);
  return [{ closed: true, pts: [{ x: r, y: 0, ix: k, iy: 0 }, { x: w - r, y: 0, ox: w - k, oy: 0 }, { x: w, y: r, ix: w, iy: k }, { x: w, y: h - r, ox: w, oy: h - k }, { x: w - r, y: h, ix: w - k, iy: h }, { x: r, y: h, ox: k, oy: h }, { x: 0, y: h - r, ix: 0, iy: h - k }, { x: 0, y: r, ox: 0, oy: k }] }];
}
export function toD(subs: Sub[]): string {
  const f = (v: number) => +v.toFixed(3);
  return subs.map((s) => {
    if (!s.pts.length) return '';
    let d = `M${f(s.pts[0].x)} ${f(s.pts[0].y)}`; const m = s.closed ? s.pts.length : s.pts.length - 1;
    for (let i = 0; i < m; i++) { const p = s.pts[i], q = s.pts[(i + 1) % s.pts.length]; d += p.ox !== undefined || q.ix !== undefined ? `C${f(p.ox ?? p.x)} ${f(p.oy ?? p.y)} ${f(q.ix ?? q.x)} ${f(q.iy ?? q.y)} ${f(q.x)} ${f(q.y)}` : `L${f(q.x)} ${f(q.y)}`; }
    return d + (s.closed ? 'Z' : '');
  }).join('');
}
/** Ramer-Douglas-Peucker, then Catmull-Rom handles: turns a scribble into a clean, editable curve. */
export function smooth(pts: [number, number][], eps: number): Sub {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st: [number, number][] = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop()!; let best = eps, at = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay);
    for (let i = a + 1; i < b; i++) { const [x, y] = pts[i]; const d = L ? Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / L : Math.hypot(x - ax, y - ay); if (d > best) { best = d; at = i; } }
    if (at > 0) { keep[at] = 1; st.push([a, at], [at, b]); }
  }
  const p = pts.filter((_, i) => keep[i]);
  return { closed: false, pts: p.map(([x, y], i) => { const a = p[i - 1] ?? p[i], b = p[i + 1] ?? p[i], tx = (b[0] - a[0]) / 6, ty = (b[1] - a[1]) / 6; return { x, y, ...(i > 0 && { ix: x - tx, iy: y - ty }), ...(i < p.length - 1 && { ox: x + tx, oy: y + ty }) }; }) };
}
export const FORMATS = [
  { k: 'A3', w: 841.89, h: 1190.55 }, { k: 'A4', w: 595.28, h: 841.89 }, { k: 'A5', w: 419.53, h: 595.28 }, { k: 'B5', w: 498.9, h: 708.66 }, { k: 'LTR', name: 'f_letter', w: 612, h: 792 }, { k: 'LGL', name: 'f_legal', w: 612, h: 1008 }, { k: '80', name: 'f_receipt', w: 226.77, h: 600 },
];
export const FORMATS_PX = [{ k: '1:1', name: 'f_square', w: 1080, h: 1080 }, { k: '9:16', name: 'f_story', w: 1080, h: 1920 }, { k: '4:5', name: 'f_portrait', w: 1080, h: 1350 }, { k: '16:9', name: 'HD 1920', w: 1920, h: 1080 }, { k: 'OG', name: 'f_preview', w: 1200, h: 630 }, { k: '4K', name: '4K', w: 3840, h: 2160 }];
