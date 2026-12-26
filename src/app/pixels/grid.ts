/**
 * The word TOOLs as a picture of 116 by 40 pixels, and what the animations draw on it with. Micro 5 is a pixel font: one of its squares is
 * 1/11 em, so at 8 by 8 of these pixels to a square, and with the word's own letter spacing, every edge of the letters falls on the grid.
 * Nothing is ever drawn outside of it, so an animation cannot reach the text and the lights around the word.
 */
export const W = 116, H = 40, FPS = 24;
/** The size of the grid in em of the word: 14.48 squares wide and 5 high. */
export const BOX = { width: 14.48 / 11, height: 5 / 11 };

/** A colour as 0xRRGGBB, or -1 for none: the page shows through. */
export type Ink = number;
export const NONE = -1;
/** The four lamp colours of the page, and what goes with them. */
export const C = {
  blue: 0x3fc8ff, yellow: 0xf2aa00, red: 0xe03131, green: 0x3fc557,
  deep: 0x1769c2, orange: 0xf26b1d, pink: 0xff6fae, violet: 0x9a6bff, gold: 0xffcf33, brown: 0x8a5a2b, tan: 0xe0b07a, skin: 0xf0b48a, leaf: 0x1f8f3f, sky: 0xa8e4ff, white: 0xffffff, black: 0x151515, grey: 0x8c8c8c, wine: 0x8f1d1d,
};
export const LAMPS = [C.blue, C.red, C.green, C.yellow];

/** `x` is where a letter starts and `w` how wide it is. `rows` are its squares. */
export interface Letter { x: number; w: number; rows: string[] }
export const WORD: Letter[] = [
  { x: 0, w: 24, rows: ['###', '.#.', '.#.', '.#.', '.#.'] },
  { x: 25, w: 24, rows: ['###', '#.#', '#.#', '#.#', '###'] },
  { x: 50, w: 24, rows: ['###', '#.#', '#.#', '#.#', '###'] },
  { x: 75, w: 16, rows: ['#.', '#.', '#.', '#.', '##'] },
  { x: 92, w: 24, rows: ['...', '###', '#..', '..#', '###'] },
];
const FACES: Record<string, string[]> = {
  0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['##.', '.#.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '.##', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'],
  5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'],
  '+': ['...', '.#.', '###', '.#.', '...'], '=': ['...', '###', '...', '###', '...'], '%': ['#.#', '..#', '.#.', '#..', '#.#'],
};
/** A digit or sign in the hand of the word, three squares by five. */
export const face = (c: string): Letter => ({ x: 0, w: 24, rows: FACES[c] });

const on = (l: Letter, x: number, y: number) => x >= 0 && y >= 0 && x < l.w && y < H && l.rows[y >> 3][x >> 3] === '#';
/** Which letter has this pixel, or -1. */
const AT = new Int8Array(W * H).fill(-1);
WORD.forEach((l, i) => { for (let y = 0; y < H; y++) for (let x = 0; x < l.w; x++) if (on(l, x, y)) AT[y * W + l.x + x] = i; });
export const letterAt = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : AT[y * W + x]);

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** How far `t` is between `a` and `b`, 0 to 1. */
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (p: number) => p * p * (3 - 2 * p);
export const out = (p: number) => 1 - (1 - p) ** 3;
export const into = (p: number) => p ** 3;
export const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
/** Falls and bounces twice. */
export const bounce = (p: number) => { const n = 7.5625, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + .75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + .9375 : n * (p -= 2.625 / d) * p + .984375; };
/** In over the first `n` seconds, out over the last `n`. */
export const hold = (t: number, a: number, b: number, n = .4) => ease(Math.min(span(t, a, a + n), 1 - span(t, b - n, b)));
export const mix = (a: Ink, b: Ink, p: number): Ink => { const k = clamp(p), m = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s; return m(16) | m(8) | m(0); };
/** Hue in turns, 0 to 1. */
export const hue = (h: number, s = .85, l = .56): Ink => { const f = (n: number) => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; h = ((h % 1) + 1) % 1; return f(0) << 16 | f(8) << 8 | f(4); };
/** The same number for the same input, 0 to 1. */
export const rnd = (a: number, b = 0) => { let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered dither: is this pixel on when `p` of all pixels are? */
export const dither = (x: number, y: number, p: number) => p >= 1 || p > (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;

export type Paint = Ink | ((x: number, y: number) => Ink);
/** Rows of characters. Each stands for a colour; a dot or a space is none. */
export type Sprite = string[];
export type Hues = Record<string, Ink>;
interface Put { dx?: number; dy?: number; sx?: number; sy?: number; /** Where it is squashed towards, 0 to 1 of its height. */ foot?: number }

export class Grid {
  readonly px = new Int32Array(W * H).fill(NONE);
  /** The colour of the word, a step towards the page from there, two steps, and a colour that stands out from the page for things like snow. */
  ink: Ink = 0x1f1f1f; soft: Ink = 0x777777; faint: Ink = 0xbfbfbf; pale: Ink = C.sky; dark = false;

  theme(ink: Ink, dark: boolean) {
    const page = dark ? 0x252525 : 0xffffff;
    this.ink = ink; this.dark = dark; this.soft = mix(ink, page, .4); this.faint = mix(ink, page, .7); this.pale = dark ? 0xf4fbff : 0x9bd9f5;
  }
  wipe() { this.px.fill(NONE); }
  dot(x: number, y: number, c: Paint) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) this.px[y * W + x] = typeof c === 'number' ? c : c(x, y); }
  get(x: number, y: number) { return x >= 0 && y >= 0 && x < W && y < H ? this.px[y * W + x] : NONE; }
  rect(x: number, y: number, w: number, h: number, c: Paint) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c); }
  frame(x: number, y: number, w: number, h: number, c: Paint) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }
  disc(cx: number, cy: number, r: number, c: Paint, hole = 0) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, y - cy); if (d <= r && d >= hole) this.dot(x, y, c); } }
  line(x0: number, y0: number, x1: number, y1: number, c: Paint, thick = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (thick > 1) this.rect(x - (thick - 1) / 2, y - (thick - 1) / 2, thick, thick, c); else this.dot(x, y, c); } }
  /** A sprite with its top left corner at x, y. `edge` clears the pixels around it, so that it stands out from the letters behind. */
  sprite(s: Sprite, x: number, y: number, hues: Hues, { flip = false, edge = false, scale = 1 } = {}) {
    x = Math.round(x); y = Math.round(y);
    const each = (f: (x: number, y: number, c: Ink) => void) => s.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = hues[row[i]]; if (c !== undefined) for (let v = 0; v < scale; v++) for (let u = 0; u < scale; u++) f(x + (flip ? row.length - 1 - i : i) * scale + u, y + j * scale + v, c); } });
    if (edge) each((i, j) => { for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) this.dot(i + u, j + v, NONE); });
    each((i, j, c) => this.dot(i, j, c));
  }
  /** One letter, moved and squashed. Without `put` it is where it belongs. */
  letter(l: Letter | number, c: Paint = this.ink, { dx = 0, dy = 0, sx = 1, sy = 1, foot = 1 }: Put = {}) {
    if (typeof l === 'number') l = WORD[l];
    const w = l.w * Math.abs(sx), h = H * Math.abs(sy), x0 = l.x + dx + (l.w - w) / 2, y0 = dy + (H - h) * foot;
    if (w < .5 || h < .5) return;
    for (let y = Math.round(y0); y < Math.round(y0 + h); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      let u = Math.floor((x + .5 - Math.round(x0)) / Math.max(1, Math.round(x0 + w) - Math.round(x0)) * l.w), v = Math.floor((y + .5 - Math.round(y0)) / Math.max(1, Math.round(y0 + h) - Math.round(y0)) * H);
      if (sx < 0) u = l.w - 1 - u; if (sy < 0) v = H - 1 - v;
      if (on(l, u, v)) this.dot(x, y, c);
    }
  }
  /** The word where it belongs, or without some of its letters. */
  word(c: Paint = this.ink, not: number[] = []) { for (let i = 0; i < W * H; i++) if (AT[i] >= 0 && !not.includes(AT[i])) this.px[i] = typeof c === 'number' ? c : c(i % W, i / W | 0); }
}

/** Common ones each show a tool at work. The others are there for fun: memes, famous things, and the ones that go all out. */
export type Tier = 'common' | 'meme' | 'uncommon' | 'rare' | 'legendary';
/** What the animation has to do with. The splash screen picks by it for the address it opens at. */
export type About = 'pdf' | 'image' | 'audio' | 'video' | 'vector' | 'text' | 'dev' | 'number';
export interface Act {
  id: string; title: string; tier: Tier; about?: About[];
  /** The tools it shows at work, by the last part of their address. */
  tools?: string[];
  /** Only at this time of the year. */
  season?: Season;
  /** Not played from this day on, YYYY-MM-DD: for a joke that will be old by then. */
  until?: string;
  seconds: number;
  /** The moment that shows best what it is, as a part of its length. For a still of it. */
  best?: number;
  /** Called once a run, with a number that differs from run to run. Returns what draws the picture at `t` seconds. It begins and ends as the plain word. */
  start: (seed: number) => (g: Grid, t: number) => void;
}
export type Season = 'christmas' | 'newyear' | 'valentine' | 'holi' | 'halloween' | 'diwali';
