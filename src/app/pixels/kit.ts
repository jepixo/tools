import { C, clamp, ease, H, mix, NONE, W, WORD, type Grid, type Ink, type Letter, type Paint, type Sprite } from './grid';

/** Parts that more than one animation is made of. */
export const TAU = Math.PI * 2;
/** The middle of a letter. */
export const mid = (i: number) => WORD[i].x + WORD[i].w / 2;
export const frameOf = (t: number, n = 12) => Math.floor(t * n);

/** Capitals and digits, three pixels by five; M, N and W need more. */
const GLYPHS: Record<string, string[]> = Object.fromEntries((`
A ###/#.#/###/#.#/#.#|B ##./#.#/##./#.#/##.|C ###/#../#../#../###|D ##./#.#/#.#/#.#/##.|E ###/#../##./#../###|F ###/#../##./#../#..|G ###/#../#.#/#.#/###|H #.#/#.#/###/#.#/#.#|I #/#/#/#/#|J ..#/..#/..#/#.#/###
K #.#/#.#/##./#.#/#.#|L #../#../#../#../###|M #...#/##.##/#.#.#/#...#/#...#|N #..#/##.#/#.##/#..#/#..#|O ###/#.#/#.#/#.#/###|P ###/#.#/###/#../#..|Q ###/#.#/#.#/###/..#|R ###/#.#/##./#.#/#.#|S ###/#../###/..#/###|T ###/.#./.#./.#./.#.
U #.#/#.#/#.#/#.#/###|V #.#/#.#/#.#/#.#/.#.|W #...#/#...#/#.#.#/##.##/#...#|X #.#/#.#/.#./#.#/#.#|Y #.#/#.#/.#./.#./.#.|Z ###/..#/.#./#../###
0 ###/#.#/#.#/#.#/###|1 ##./.#./.#./.#./###|2 ###/..#/###/#../###|3 ###/..#/.##/..#/###|4 #.#/#.#/###/..#/..#|5 ###/#../###/..#/###|6 ###/#../###/#.#/###|7 ###/..#/..#/.#./.#.|8 ###/#.#/###/#.#/###|9 ###/#.#/###/..#/###
. ././././#|, ././././#|: ./#/./#/.|- .../.../###/.../...|+ .../.#./###/.#./...|= .../###/.../###/...|% #.#/..#/.#./#../#.#|/ ..#/..#/.#./#../#..|# .#.#./#####/.#.#./#####/.#.#.|! #/#/#/./#|? ###/..#/.##/.../.#.|< ..#/.#./#../.#./..#|> #../.#./..#/.#./#..|" #.#/#.#/.../.../...|* #.#/.#./#.#/.../...|_ .../.../.../.../###|@ ####/#..#/#.##/#.../####|( .#/#./#./#./.#|) #./.#/.#/.#/#.|{ .##/.#./##./.#./.##|} ##./.#./.##/.#./##.|₹ ###/.##/###/.#./..#|$ .##/##./.#./.##/##.`)
  .trim().split(/[|\n]/).map((s) => [s[0], s.slice(2).split('/')]));
export const textWidth = (s: string, scale = 1) => ([...s].reduce((n, c) => n + (c === ' ' ? 3 : GLYPHS[c][0].length + 1), 0) - 1) * scale;
/** Small lettering, its top left at x, y. `edge` clears the pixels around it. */
export function text(g: Grid, s: string, x: number, y: number, c: Paint, scale = 1, edge = false) {
  x = Math.round(x); y = Math.round(y);
  for (const pass of edge ? [1, 0] : [0]) { let at = x; for (const ch of s) { if (ch === ' ') { at += 3 * scale; continue; } const rows = GLYPHS[ch]; rows.forEach((r, j) => [...r].forEach((p, i) => { if (p === '#') g.rect(at + i * scale - pass, y + j * scale - pass, scale + pass * 2, scale + pass * 2, pass ? NONE : c); })); at += (rows[0].length + 1) * scale; } }
}
/** Lettering on a plate of its colour, such as the name of a file type. Its middle is at cx. */
export function tag(g: Grid, s: string, cx: number, y: number, c: Ink, scale = 2, pop = 1) {
  if (pop <= .05) return; const w = textWidth(s, scale) + 4 * scale, h = 9 * scale, k = Math.min(1, pop), x = Math.round(cx - w / 2), top = Math.round(y + h * (1 - k) / 2);
  g.rect(x - 1, top - 1, w + 2, h * k + 2, NONE); g.rect(x, top, w, h * k, c); if (k === 1) text(g, s, x + 2 * scale, y + 2 * scale, bright(c) ? C.black : C.white, scale);
}
export const bright = (c: Ink) => ((c >> 16) * .3 + ((c >> 8) & 255) * .59 + (c & 255) * .11) > 150;

/** The colours of paper and of what is printed on it. */
export const paper = (g: Grid): Ink => (g.dark ? 0xf2f2f2 : 0xffffff);
/** A sheet with a folded corner and lines on it. */
export function sheet(g: Grid, x: number, y: number, w: number, h: number, c: Ink = C.blue, lines = true, fold = true) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); if (w < 3 || h < 3) return;
  g.rect(x - 1, y - 1, w + 2, h + 2, NONE); g.rect(x, y, w, h, paper(g)); g.frame(x, y, w, h, g.dark ? 0x9a9a9a : 0x4a4a4a);
  if (fold && w > 9) for (let k = 0; k < 4; k++) { g.rect(x + w - 4 + k, y, 4 - k, 1, NONE); for (let j = 0; j < 4 - k; j++) g.dot(x + w - 1 - j, y + k, NONE); g.dot(x + w - 4 + k, y + k, 0x8a8a8a); }
  if (lines) for (let j = y + 5, k = 0; j < y + h - 3; j += 3, k++) g.rect(x + 3, j, Math.max(1, (w - 6) * [1, .8, .95, .6][k % 4]), 1, c);
}

/** A frame with round corners around cx, cy: half sizes and corner radius outside, then the same for the hole. From this an O can turn into anything round, without a jump. */
export function ring(g: Grid, cx: number, cy: number, [w, h, r]: number[], [iw, ih, ir]: number[], c: Paint) {
  const inside = (x: number, y: number, a: number, b: number, q: number) => { if (a <= 0 || b <= 0) return false; q = Math.min(q, a, b); const u = Math.abs(x) - (a - q), v = Math.abs(y) - (b - q); return u <= q && v <= q && (u <= 0 || v <= 0 || u * u + v * v <= q * q); };
  for (let y = Math.floor(cy - h); y <= cy + h; y++) for (let x = Math.floor(cx - w); x <= cx + w; x++) { const u = x + .5 - cx, v = y + .5 - cy; if (inside(u, v, w, h, r) && !inside(u, v, iw, ih, ir)) g.dot(x, y, c); }
}
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
/** The O number `i` on its way, `p` of it, to a disc of radius `r` with a hole of radius `hole` around `cy`. */
export function round(g: Grid, i: number, p: number, r: number, hole: number, c: Paint = g.ink, cy = 20) {
  ring(g, mid(i), lerp(20, cy, p), [lerp(12, r, p), lerp(20, r, p), lerp(0, r, p)], [lerp(4, hole, p), lerp(12, hole, p), lerp(0, hole, p)], c);
}

/** A letter turned by `a` around its middle, and scaled. */
export function turned(g: Grid, i: number, a: number, c: Paint = g.ink, { dx = 0, dy = 0, s = 1, sx = 1 } = {}) {
  const l = WORD[i], cx = mid(i) + dx, cy = 20 + dy, cos = Math.cos(a), sin = Math.sin(a), R = 24 * s;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) { const u = x + .5 - cx, v = y + .5 - cy, lx = (u * cos + v * sin) / (s * sx) + l.w / 2, ly = (v * cos - u * sin) / s + 20; if (has(l, lx, ly)) g.dot(x, y, c); }
}
export const has = (l: Letter, x: number, y: number) => x >= 0 && y >= 0 && x < l.w && y < H && l.rows[Math.floor(y / 8)][Math.floor(x / 8)] === '#';
/** The whole word in another place and size. */
export function small(g: Grid, x: number, y: number, w: number, h: number, c: Paint = g.ink) {
  for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) { const u = (i + .5) / w * W, v = (j + .5) / h * H; if (WORD.some((l) => has(l, u - l.x, v))) g.dot(Math.round(x) + i, Math.round(y) + j, c); }
}

export const POINTER: Sprite = ['o......', 'oo.....', 'ooo....', 'oooo...', 'ooooo..', 'oooooo.', 'ooooooo', 'oooo...', 'oo.oo..', 'o..oo..', '....oo.'];
export const pointer = (g: Grid, x: number, y: number, c: Ink = C.red) => g.sprite(POINTER, x, y, { o: c }, { edge: true });
export const TICK: Sprite = ['.......o', '......oo', 'o....oo.', 'oo..oo..', '.oooo...', '..oo....'];
export const CROSS: Sprite = ['oo..oo', '.oooo.', '..oo..', '..oo..', '.oooo.', 'oo..oo'];
export const tick = (g: Grid, x: number, y: number, c: Ink = C.green, scale = 1) => g.sprite(TICK, x, y, { o: c }, { edge: true, scale });
export const cross = (g: Grid, x: number, y: number, c: Ink = C.red, scale = 1) => g.sprite(CROSS, x, y, { o: c }, { edge: true, scale });
export const COIN: Sprite = ['..yyyy..', '.yggggy.', 'yggwwggy', 'yggwgggy', 'yggwwggy', 'yggggwgy', '.yggggy.', '..yyyy..'];
export const coin = (g: Grid, x: number, y: number, turn = 0) => { const k = Math.abs(Math.cos(turn)), w = Math.max(1, Math.round(4 * k)); g.rect(x - w - 1, y - 5, w * 2 + 2, 10, NONE); for (let j = -4; j < 4; j++) { const r = Math.round(Math.sqrt(Math.max(0, 16 - (j + .5) ** 2)) * k); g.rect(x - r, y + j, Math.max(1, r * 2), 1, C.gold); } if (w > 1) g.rect(x - Math.max(1, w / 3), y - 2, Math.max(1, w / 1.6), 4, C.yellow); };
/** A landscape in the colours of a photograph, for whatever stands for a picture. `u`, `v` go from 0 to 1. */
export const photo = (u: number, v: number, t = 0): Ink => {
  if (Math.hypot((u - .72) * 2.4, v - .26) < .13) return C.gold;
  const far = .58 + Math.sin(u * 9 + 1) * .09, near = .78 + Math.sin(u * 7 + 4) * .07;
  return v > near ? (v > near + .1 ? C.leaf : C.green) : v > far ? (v < far + .05 ? 0xdfeaf5 : 0x5f7fb8) : mix(0x3fa9f5, 0xbfe6ff, v * 1.5 + Math.sin(t) * .02);
};
export const over = (t: number, a: number, b: number) => ease(clamp((t - a) / (b - a)));
/** There between `a` and `b`, with `n` seconds to come in and to go out again. */
export const stay = (t: number, a: number, b: number, n = .35) => Math.min(over(t, a, a + n), 1 - over(t, b - n, b));
