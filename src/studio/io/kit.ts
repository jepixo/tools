import { FAMILIES } from '../fonts';
import { GOOGLE } from '../google';
const GOOGLES = new Map(GOOGLE.split('\n').map((l) => { const n = l.split('|')[0]; return [n.toLowerCase().replace(/[^a-z0-9]/g, ''), n]; }));
import { make, mapNodes, moveBy, rotateBy, scaleSubs, shift, uid, unionBox, type Blend, type Board, type Cut, type Doc, type Node, type Page, type Pt, type Sub, type TextNode } from '../model';
import { mapSubs } from './svg';

/** What could not be brought over as it was, told to the person once the file is open. */
export const notes = new Set<string>();
/** a b c d e f, as in a PDF or on a canvas. */
export type M = [number, number, number, number, number, number];
export const ONE: M = [1, 0, 0, 1, 0, 0];
/** First `n`, then `m`. */
export const mul = (m: M, n: M): M => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const dot = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const bend = (subs: Sub[], m: M) => mapSubs(subs, { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] });
/** How much a matrix enlarges, and how far it turns. */
export const grows = (m: M) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
export const turns = (m: M) => (Math.atan2(m[1], m[0]) * 180) / Math.PI;
/** The box a `w` by `h` thing gets, unturned about its middle, and its turn. */
export function seat(m: M, w: number, h: number) { const W = Math.hypot(m[0], m[1]) * w, H = Math.hypot(m[2], m[3]) * h, [x, y] = dot(m, w / 2, h / 2); return { box: { x: x - W / 2, y: y - H / 2, w: W, h: H }, rot: ((turns(m) % 360) + 360) % 360, flip: m[0] * m[3] - m[1] * m[2] < 0 }; }

const near = (n: string) => (/courier|mono|code|consol|menlo/i.test(n) ? 'Courier' : /times|serif|georgia|garamond|playfair|minion|caslon|baskerville|bodoni|merriweather|didot/i.test(n) && !/sans/i.test(n) ? 'Times' : /helvetica|arial|inter|roboto|sf pro|myriad|univers|segoe|open ?sans|noto/i.test(n) ? 'Helvetica' : 'Lexend');
/** The font of that name if there is one here, or else the closest. */
export function nearest(name: string): string { const k = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), n = name.replace(/^[A-Z]{6}\+/, ''), w = k(n), f = FAMILIES.find((x) => k(x.name) === w) ?? FAMILIES.find((x) => w.startsWith(k(x.name))); if (f) return f.name; const g = GOOGLES.get(w) ?? GOOGLES.get(k(n.split('-')[0])) ?? GOOGLES.get(k(n.split('-')[0].replace(/(VF|Variable|MT|PS|Pro)$/, ''))); if (g) return g; const to = near(n); if (w && !/^(arial|timesnewroman|couriernew)/.test(w)) notes.add(`font:${n.split('-')[0].replace(/(PSMT|MT|PS)$/, '')}`); return to; }
export const weight = (v: number) => Math.min(900, Math.max(100, Math.round((v || 400) / 100) * 100)) as TextNode['weight'];
/** How heavy a style is, by its name. */
export const heavy = (s: string) => weight(/black|heavy/i.test(s) ? 900 : /(extra|ultra) ?light/i.test(s) ? 200 : /extra ?bold|ultra/i.test(s) ? 800 : /thin|hairline/i.test(s) ? 100 : /light/i.test(s) ? 300 : /semi|demi/i.test(s) ? 600 : /bold/i.test(s) ? 700 : /medium/i.test(s) ? 500 : 400);
export const leans = (s: string) => /italic|oblique/i.test(s);
const h2 = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
/** Red, green and blue from 0 to 1. */
export const hexOf = (r: number, g: number, b: number, a = 1) => `#${h2(r)}${h2(g)}${h2(b)}${a < 0.999 ? h2(a) : ''}`;
export const inkOf = (c: number, m: number, y: number, k: number, a = 1) => hexOf((1 - c) * (1 - k), (1 - m) * (1 - k), (1 - y) * (1 - k), a);
const BLENDS = ['normal', 'dissolve', 'darken', 'multiply', 'color-burn', 'linear-burn', 'darker-color', 'lighten', 'screen', 'color-dodge', 'linear-dodge', 'lighter-color', 'overlay', 'soft-light', 'hard-light', 'vivid-light', 'linear-light', 'pin-light', 'hard-mix', 'difference', 'exclusion', 'subtract', 'divide', 'hue', 'saturation', 'color', 'luminosity'];
/** Blend modes, however they are written. */
export const blendOf = (b?: string): Blend => { const n = (b ?? '').replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().replace(/[_ ]+/g, '-'); return (BLENDS.includes(n) ? n : 'normal') as Blend; };

/** Shows only what lies inside a shape, given in the space of the page. */
export function cutTo<N extends Node>(n: N, subs: Sub[], p: Partial<Cut> = {}): N { return n.w > 0 && n.h > 0 ? { ...n, cut: { subs: shift(subs, -n.x, -n.y), w: n.w, h: n.h, ...p } } : n; }
export const pack = (kids: Node[], name: string, p: Partial<Node> = {}): Node => ({ ...make.group(kids, name), open: false, ...p }) as Node;
/** Cuts a run of layers to a shape, as one group. */
export const cutAll = (kids: Node[], subs: Sub[], name: string, p: Partial<Cut> = {}): Node => cutTo(pack(kids, name), subs, p);
/** Changes a layer by a matrix that turns or mirrors, with everything in it and the shape that cuts it. */
function whole(n: Node, m: M, one: (n: Node) => Node): Node {
  const old = n.cut, abs = old && shift(scaleSubs(old.subs, n.w / old.w, n.h / old.h), n.x, n.y);
  if (n.type !== 'group') return one(n); const kids = n.kids.map((k) => whole(k, m, one)), g = { ...n, cut: undefined, kids, ...unionBox(kids) }; return abs ? cutTo(g, bend(abs, m), { evenodd: old.evenodd, invert: old.invert, feather: old.feather }) : g;
}
export function turn(n: Node, deg: number, cx: number, cy: number): Node { if (!deg) return n; const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return whole(n, [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy], (k) => rotateBy(k, deg, cx, cy)); }
/** Mirrors left to right, or top to bottom, about a line. */
export function mirror(n: Node, across: boolean, at: number): Node {
  const m: M = across ? [-1, 0, 0, 1, 2 * at, 0] : [1, 0, 0, -1, 0, 2 * at];
  return whole(n, m, (k) => { const o = { ...k, ...(across ? { x: 2 * at - k.x - k.w } : { y: 2 * at - k.y - k.h }), rot: (360 - k.rot) % 360 } as Node; if (o.type === 'path') return { ...o, subs: bend(o.subs, across ? [-1, 0, 0, 1, o.w, 0] : [1, 0, 0, -1, 0, o.h]) }; if (o.type === 'image') return across ? { ...o, flipX: !o.flipX } : { ...o, flipY: !o.flipY }; if (o.grad) return { ...o, grad: { ...o.grad, angle: across ? 180 - o.grad.angle : -o.grad.angle } }; return o; });
}
export const every = (nodes: Node[], fn: (n: Node) => Node) => mapNodes(nodes, fn);
export const away = (ns: Node[], dx: number, dy: number) => (dx || dy ? ns.map((n) => moveBy(n, dx, dy)) : ns);
/** Corners of their own, going round from the top left. */
export function rounded(x: number, y: number, w: number, h: number, r: number[]): Sub[] {
  const k = 0.4477152502, t = Math.min(w, h) / 2, [a, b, c, d] = r.map((v) => Math.max(0, Math.min(v, t))), P: Pt[] = [];
  if (a) P.push({ x, y: y + a, ox: x, oy: y + a * k }, { x: x + a, y, ix: x + a * k, iy: y }); else P.push({ x, y });
  if (b) P.push({ x: x + w - b, y, ox: x + w - b * k, oy: y }, { x: x + w, y: y + b, ix: x + w, iy: y + b * k }); else P.push({ x: x + w, y });
  if (c) P.push({ x: x + w, y: y + h - c, ox: x + w, oy: y + h - c * k }, { x: x + w - c, y: y + h, ix: x + w - c * k, iy: y + h }); else P.push({ x: x + w, y: y + h });
  if (d) P.push({ x: x + d, y: y + h, ox: x + d * k, oy: y + h }, { x, y: y + h - d, ix: x, iy: y + h - d * k }); else P.push({ x, y: y + h });
  return [{ closed: true, pts: P }];
}
/** A document of canvases, each with its pages and what lies loose around them. */
export function docOf(name: string, canvases: { name: string; flow?: Board['flow']; kind?: Board['kind']; pages: Page[]; loose?: Node[] }[], extra: Partial<Doc> = {}): Doc {
  const boards: Board[] = [], pages: Page[] = [];
  for (const c of canvases) { const id = uid('b'); boards.push({ id, name: c.name, flow: c.flow ?? 'free', ...(c.kind && { kind: c.kind }) }); pages.push(...c.pages.map((p) => ({ ...p, board: id })), make.page(1600, 1000, 'Canvas', { board: id, loose: true, bg: null, margin: 0, nodes: c.loose ?? [] })); }
  return { id: uid('d'), name: name.replace(/\.[^.]+$/, ''), pages, fields: [], boards, ...extra };
}
/** What to tell once a file is open. */
export function told(): string { const l = [...notes]; notes.clear(); const f = l.filter((x) => x.startsWith('font:')).map((x) => x.slice(5)), r = l.filter((x) => !x.startsWith('font:')); if (f.length) r.unshift(`${f.length > 1 ? 'Some fonts are' : `The font ${f[0]} is`} not on this device, so a similar one is used${f.length > 1 ? `: ${f.slice(0, 3).join(', ')}${f.length > 3 ? ' and more' : ''}` : ''}.`); return r.join(' '); }
