import type { ColourNode } from '../nodes';
import type { Choice, Shader, Sock, SockKind } from '../shaders';
import { opt, reader } from '../fire/nodes';
import type { Mesh } from './mesh';

/** Flat things for games and drawings: a 2D Sprite is a picture that stands in the scene, a 2D Tile Map is a level that is laid out of small ones. Both go into the Mesh of a 3D Object like any mesh. So bodies, scripts, rules, keys and parents hold for them as for everything else, and they can stand among 3D things. What they are to the solver is a mesh, and it is made here. */
const f = (id: string, name: string, def: number, min: number, max: number, more: Partial<Sock> = {}): Sock => ({ id, name, t: 'f', def: [def], min, max, ...more }), c = (id: string, name: string, def: number[], more: Partial<Sock> = {}): Sock => ({ id, name, t: 'c', def, min: 0, max: 1, ...more }), o = (id: string, name: string, names: string[], reset = 0): Choice => ({ id, name, names, reset }), G: Sock[] = [{ id: 'g', name: 'Mesh', t: 'G' as SockKind, def: [], min: 0, max: 1 }], whole = { step: 1 }, m = { unit: ' m', step: 0.05 };
const node = (id: string, name: string, ins: Sock[], opts: Shader['opts'], help: string, keys: string): Shader => ({ id, name, group: '3D mesh', keys: `2d two dimensional flat ${keys}`, ins, outs: G, opts, help, code: () => ({ g: '0.' }) });
const SHEET = [f('cols', 'Pictures across', 1, 1, 64, { ...whole, fold: 'The picture' }), f('rows', 'Pictures down', 1, 1, 64, { ...whole, fold: 'The picture' })], LOOKS = [f('order', 'In front', 0, -100, 100, whole), f('lit', 'Takes the light', 0, 0, 1), f('fade', 'See-through', 0, 0, 1), c('tint', 'Colour', [1, 1, 1])], CRISP = o('crisp', 'Drawn', ['With hard dots', 'Smooth']);
export const FLAT_NODES: Shader[] = [
  node('sprite3d', '2D Sprite', [f('high', 'Height', 1, 0.01, 1000, m), f('frame', 'Shows picture', 0, 0, 4095, { ...whole, when: (q) => q.plays === 0 }), ...LOOKS, ...SHEET, f('away', 'Stays with the camera', 0, 0, 1, { fold: 'Backdrop' }), f('across', 'Repeats across', 1, 1, 200, { ...whole, fold: 'Backdrop' }), f('slim', 'Body as wide as', 0.6, 0.05, 1, { fold: 'Body' }), f('tall', 'Body as high as', 1, 0.05, 1, { fold: 'Body' })],
    [o('plays', 'Moves', ['One picture', 'As it walks and jumps', 'All the time']), o('face', 'Faces', ['The camera', 'The camera, upright', 'As it stands']), o('flip', 'Mirrored', ['As it goes', 'Never', 'Always']), o('foot', 'Stands on', ['Its foot', 'Its middle']), CRISP], 'A flat picture that stands in a 3D scene: a character, a coin, a tree, a backdrop. Draw it dot by dot, or take a picture from your files. A sheet holds many pictures in rows, and each of its movements is some of them in a row.', 'sprite billboard pixel character animated sheet picture backdrop parallax'),
  node('tiles3d', '2D Tile Map', [f('cell', 'A tile is', 1, 0.01, 100, m), f('thick', 'How deep', 1, 0.01, 100, m), ...LOOKS, ...SHEET], [o('lay', 'Lies', ['Upright', 'On the ground']), o('shown', 'Shown', ['As pictures', 'As blocks']), CRISP], 'A level made of tiles. Paint it in the Tiles panel. Solid tiles are walls and floors for bodies and characters. Shown as blocks it is a 3D level with the materials of its object, the second one on top.', 'tilemap tileset level platform ground wall grid'),
];
export const FLAT_OPS = new Set(FLAT_NODES.map((x) => x.id));

/* ---------- pictures that are drawn dot by dot ---------- */
/** A drawing in words: a line of colours, each a sign and six digits, and then its rows. What has no colour is see-through. */
export interface Art { w: number; h: number; hues: Record<string, string>; rows: string[] }
const arts = new Map<string, Art>();
export const artOf = (s: string): Art => { let a = arts.get(s); if (a) return a; const [top = '', ...rows] = s.split('\n'), hues = Object.fromEntries([...top.matchAll(/(\S)([0-9a-f]{6})/gi)].map((x) => [x[1], x[2].toLowerCase()])), l = rows.filter((x) => x.length); a = { w: Math.max(1, ...l.map((x) => x.length)), h: Math.max(1, l.length), hues, rows: l }; if (arts.size > 400) arts.clear(); arts.set(s, a); return a; };
export const artWords = (a: Art) => [Object.entries(a.hues).map(([k, x]) => k + x).join(' '), ...a.rows.map((r) => r.padEnd(a.w, '.'))].join('\n');
/** Four numbers a dot, from the top left. */
export const dotsOf = (a: Art): Uint8Array => { const d = new Uint8Array(a.w * a.h * 4), c = new Map(Object.entries(a.hues).map(([k, x]) => [k, [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16))])); a.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const q = c.get(r[x]); if (q) d.set([...q, 255], (y * a.w + x) * 4); } }); return d; };
/** Until there is a picture. */ export const NO_ART = 'a5b8def b2f4f80\nabab\nbaba\nabab\nbaba';

/* ---------- movements ---------- */
/** Some pictures of a sheet, one after the other. */ export interface Play { n: string; a: number; b: number; /** How many a second. */ f: number; once?: boolean }
const read = <T>(made: Map<string, T>, s: string | undefined, or: T, of: (x: unknown) => T): T => { if (!s) return or; let v = made.get(s); if (v === undefined) { try { v = of(JSON.parse(s)); } catch { v = or; } if (made.size > 400) made.clear(); made.set(s, v); } return v; };
const plays = new Map<string, Play[]>(), NONE: Play[] = []; export const playsOf = (n: ColourNode): Play[] => read(plays, n.say?.plays, NONE, (x) => (Array.isArray(x) ? (x as Play[]).filter((p) => p && typeof p.n === 'string') : NONE));
/** Which picture a sprite shows. `goes` is how quickly its object moves, `way` whether it does so up or down the picture or to a side. */
export function frameOf(n: ColourNode, F: (k: string) => number, at: { t: number; goes: ArrayLike<number>; air: boolean; way: string; asked?: string; since?: number }): number {
  const l = playsOf(n), how = opt(n, 'plays'), named = (names: string[]) => { for (const x of names) { const p = l.find((q) => q.n.toLowerCase() === `${x} ${at.way}`) ?? l.find((q) => q.n.toLowerCase() === x); if (p) return p; } return undefined; }; let p: Play | undefined, from = 0;
  if (at.asked) { p = l.find((x) => x.n === at.asked); from = at.since ?? 0; } if (!p && how === 0) return Math.round(F('frame'));
  if (!p && how === 2) p = l[0] ?? { n: '', a: 0, b: Math.round(F('cols')) * Math.round(F('rows')) - 1, f: 8 };
  if (!p) { const fast = Math.hypot(at.goes[0], at.goes[2]), up = at.goes[1]; p = (at.air ? named(up > 0.3 ? ['jump', 'fall'] : ['fall', 'jump']) : undefined) ?? (fast > 0.2 ? (fast > 5.4 ? named(['run', 'walk']) : named(['walk', 'run'])) : undefined) ?? named(['stand', 'idle']) ?? l[0]; }
  if (!p) return Math.round(F('frame')); const many = Math.max(1, p.b - p.a + 1), i = Math.floor(Math.max(0, at.t - from) * p.f + 1e-4); return p.a + (p.once ? Math.min(i, many - 1) : i % many);
}

/* ---------- levels ---------- */
/** One kind of tile: the sign it has in the map, which picture, which one where nothing solid lies on top of it or below it, and whether it is solid. */ export interface Tile { c: string; n: string; t: number; top?: number; low?: number; solid?: boolean }
/** Rows from the top down. `x` and `y` are the tile that the first sign of the last row is. A full stop is nothing. */ export interface Plan { x: number; y: number; rows: string[] }
const tiles = new Map<string, Tile[]>(), plans = new Map<string, Plan>(), NO_TILES: Tile[] = [{ c: '#', n: 'Ground', t: 0, solid: true }], NO_PLAN: Plan = { x: -8, y: -1, rows: ['#'.repeat(16)] };
export const tilesOf = (n: ColourNode): Tile[] => read(tiles, n.say?.tiles, NO_TILES, (x) => (Array.isArray(x) && x.length ? (x as Tile[]) : NO_TILES)); export const planOf = (n: ColourNode): Plan => read(plans, n.say?.map, NO_PLAN, (x) => (x && Array.isArray((x as Plan).rows) ? (x as Plan) : NO_PLAN));
/** The same map with other tiles in it. It grows where that is needed and is cut where it is empty. */
export function planned(p: Plan, put: { x: number; y: number; c: string }[]): Plan {
  const all = new Map<string, string>(), h = p.rows.length; p.rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.' && r[i] !== ' ') all.set(`${p.x + i},${p.y + h - 1 - j}`, r[i]); }); for (const q of put) if (q.c === '.') all.delete(`${q.x},${q.y}`); else if (Math.abs(q.x) < 2000 && Math.abs(q.y) < 2000) all.set(`${q.x},${q.y}`, q.c); if (!all.size) return { x: 0, y: 0, rows: [] };
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const l = [...all].map(([k, v]) => { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); return { x, y, v }; }), rows = Array.from({ length: y1 - y0 + 1 }, () => new Array<string>(x1 - x0 + 1).fill('.')); for (const q of l) rows[y1 - q.y][q.x - x0] = q.v; return { x: x0, y: y0, rows: rows.map((r) => r.join('')) };
}
export const tileAt = (p: Plan, x: number, y: number) => { const q = p.rows[p.y + p.rows.length - 1 - y]?.[x - p.x]; return q === undefined || q === ' ' ? '.' : q; };

/** The solid tiles as one closed mesh without walls inside of it, so that nothing that slides over it can catch on a seam. Faces on top come second as a material. */
export function hull(p: Plan, l: Tile[], size: number, thick: number, flat: boolean): Mesh {
  const W = Math.max(0, ...p.rows.map((r) => r.length)), H = p.rows.length, solid = new Set(l.filter((x) => x.solid).map((x) => x.c)), is = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && solid.has(p.rows[H - 1 - j][i] ?? '.'), v: number[] = [], faces: number[][] = [], slot: number[] = [], at = new Map<string, number>();
  /* Across, up, and out of the map. */ const point = (i: number, j: number, k: number) => { const key = `${i},${j},${k}`; let q = at.get(key); if (q === undefined) { at.set(key, (q = v.length / 3)); const a = (p.x + i) * size, b = (p.y + j) * size, c_ = k * thick; if (flat) v.push(a, c_, -b); else v.push(a, b, c_ - thick / 2); } return q; }, face = (q: [number, number, number][], top: boolean) => { faces.push(q.map((x) => point(...x))); slot.push(top ? 1 : 0); };
  const runs = (many: number, on: (i: number) => boolean, put: (a: number, b: number) => void) => { for (let i = 0; i < many; i++) if (on(i)) { const a = i; while (i + 1 < many && on(i + 1)) i++; put(a, i + 1); } };
  for (let j = 0; j < H; j++) { runs(W, (i) => is(i, j) && !is(i, j + 1), (a, b) => face([[a, j + 1, 1], [b, j + 1, 1], [b, j + 1, 0], [a, j + 1, 0]], !flat)); runs(W, (i) => is(i, j) && !is(i, j - 1), (a, b) => face([[a, j, 0], [b, j, 0], [b, j, 1], [a, j, 1]], false)); }
  for (let i = 0; i < W; i++) { runs(H, (j) => is(i, j) && !is(i + 1, j), (a, b) => face([[i + 1, a, 1], [i + 1, a, 0], [i + 1, b, 0], [i + 1, b, 1]], false)); runs(H, (j) => is(i, j) && !is(i - 1, j), (a, b) => face([[i, a, 0], [i, a, 1], [i, b, 1], [i, b, 0]], false)); }
  const had = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!is(i, j) || had[j * W + i]) continue; let b = i + 1; while (b < W && is(b, j) && !had[j * W + b]) b++; let e = j + 1; const row = (y: number) => { for (let x = i; x < b; x++) if (!is(x, y) || had[y * W + x]) return false; return true; }; while (e < H && row(e)) e++; for (let y = j; y < e; y++) had.fill(1, y * W + i, y * W + b); face([[i, j, 1], [b, j, 1], [b, e, 1], [i, e, 1]], flat); face([[i, j, 0], [i, e, 0], [b, e, 0], [b, j, 0]], false); }
  return { v, f: faces, slot };
}
/** The box that a sprite is to the solver, to clicks and to outlines. */
const bodyBox = (w: number, h: number, mid: boolean): Mesh => { const a = w / 2, y0 = mid ? -h / 2 : 0, y1 = y0 + h, v = [-a, y0, -a, a, y0, -a, a, y0, a, -a, y0, a, -a, y1, -a, a, y1, -a, a, y1, a, -a, y1, a]; return { v, f: [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]] }; };
let wide_: (n: ColourNode) => number = () => 1; /** How wide the picture of a sprite is against its height. Whoever draws them knows. */ export const wideBy = (x: typeof wide_) => { wide_ = x; }; export const wideOf = (n: ColourNode, r: ReturnType<typeof reader>) => (wide_(n) * Math.max(1, Math.round(r.f(n, 'rows')))) / Math.max(1, Math.round(r.f(n, 'cols')));
/** What either of them is as a mesh, and a word for it. */
export function flatMesh(n: ColourNode, r: ReturnType<typeof reader>): { key: string; make: () => Mesh } {
  const F = (k: string) => r.f(n, k); if (n.op === 'sprite3d') { const h = F('high'), w = Math.max(0.01, h * wideOf(n, r) * F('slim')), t = h * F('tall'), mid = opt(n, 'foot') === 1; return { key: `sprite${w.toFixed(4)},${t.toFixed(4)},${mid}`, make: () => bodyBox(w, t, mid) }; }
  const s = F('cell'), t = F('thick'), flat = opt(n, 'lay') === 1; return { key: `tiles${s},${t},${flat}/${n.say?.map ?? ''}/${n.say?.tiles ?? ''}`, make: () => hull(planOf(n), tilesOf(n), s, t, flat) };
}
