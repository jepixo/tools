import { HUE } from '../ToolIcon';

/** The word TOOLs as Micro 5 draws it, on a grid of 8 small pixels to each pixel of the font. The canvas is larger, so that things can stand on the letters and fall off them. */
export const U = 8, W = 116, H = 40, SIDE = 14, TOP = 24, BASE = 12, GW = W + SIDE * 2, GH = TOP + H + BASE;
/** The site's own colours. The letters are always in theirs. */
export const { yellow: YELLOW, blue: BLUE, red: RED, green: GREEN } = HUE, HUES = [BLUE, YELLOW, RED, GREEN], GREY = '#777777', PALE = '#eeeeee', DARK = '#1f1f1f';

const LETTERS: [number, string[]][] = [
  [0, ['111', '010', '010', '010', '010']], [25, ['111', '101', '101', '101', '111']], [50, ['111', '101', '101', '101', '111']],
  [75, ['10', '10', '10', '10', '11']], [92, ['000', '111', '100', '001', '111']],
];
/** Every pixel of the font that is on: its letter, its place, and its column with the gaps between letters left out. */
export const CELLS = LETTERS.flatMap(([x, rows], n) => rows.flatMap((row, j) => [...row].flatMap((on, i) => (on === '1' ? [{ n, x: x + i * U, y: j * U, col: [0, 3, 6, 9, 11][n] + i, row: j }] : []))));
/** Where each letter is. All of them stand on `H`. */
export const BOX = LETTERS.map(([x, rows], n) => ({ x, w: rows[0].length * U, y: n === 4 ? U : 0 }));
const MASK = new Uint8Array(W * H);
for (const { x, y } of CELLS) for (let j = 0; j < U; j++) MASK.fill(1, (y + j) * W + x, (y + j) * W + x + U);
export const inside = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && MASK[y * W + x] === 1;

const DIGITS: Record<string, string> = { B: '65656', M: '57755', 0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71222', 8: '75757', 9: '75717' };

export const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 0 before `a`, 1 after `b`, and evenly from one to the other between them. */
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (k: number) => k * k * (3 - 2 * k);
/** Swings from 1 to 0, past it and back, in the second after `t` = 0. */
export const boing = (t: number) => (t < 0 || t > 1.4 ? 0 : Math.exp(-4 * t) * Math.cos(15 * t));
/** The same number from 0 to 1 every time for the same `i`. */
export const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

export interface Pose { dx?: number; dy?: number; sx?: number; sy?: number; lean?: number }

export class Draw {
  /** The colour the letters have on the page. */
  ink = DARK;
  constructor(private c: CanvasRenderingContext2D) { c.translate(SIDE, TOP); }
  rect(x: number, y: number, w: number, h: number, ink = this.ink) { this.c.fillStyle = ink; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  dot(x: number, y: number, ink: string) { this.rect(x, y, 1, 1, ink); }
  /** From one edge to another, so that neighbours never come apart. */
  span(x0: number, y0: number, x1: number, y1: number, ink = this.ink) { const x = Math.round(x0), y = Math.round(y0); this.rect(x, y, Math.max(0, Math.round(x1) - x), Math.max(0, Math.round(y1) - y), ink); }
  /** One letter, stretched from the middle of its foot. `lean` is how far its top is pushed over. */
  letter(n: number, { dx = 0, dy = 0, sx = 1, sy = 1, lean = 0 }: Pose = {}) {
    const mid = BOX[n].x + BOX[n].w / 2, X = (v: number) => mid + (v - mid) * sx + dx, Y = (v: number) => H + (v - H) * sy + dy;
    for (const { n: own, x, y } of CELLS) if (own === n) { if (!lean) this.span(X(x), Y(y), X(x + U), Y(y + U)); else for (let j = 0; j < U; j++) { const off = Math.round(lean * (1 - (y + j) / H)); this.span(X(x) + off, Y(y + j), X(x + U) + off, Y(y + j + 1)); } }
  }
  word(pose: (n: number) => Pose = () => ({})) { BOX.forEach((_, n) => this.letter(n, pose(n))); }
  /** The part of the word between two cuts, somewhere else. */
  piece(from: number, to: number, dx: number, dy: number) { for (const { x, y } of CELLS) { const a = Math.max(x, from), b = Math.min(x + U, to); if (b > a) this.span(a + dx, y + dy, b + dx, y + U + dy); } }
  /** A small drawing, a letter of `inks` to a pixel. */
  art(rows: string[], x: number, y: number, inks: Record<string, string>) { rows.forEach((row, j) => [...row].forEach((k, i) => { if (inks[k]) this.rect(Math.round(x) + i, Math.round(y) + j, 1, 1, inks[k]); })); }
  /** Three by five pixels to a character. */
  text(s: string, x: number, y: number, ink: string) { [...s].forEach((ch, n) => [...(DIGITS[ch] ?? '')].forEach((row, j) => { for (let i = 0; i < 3; i++) if (Number(row) & (4 >> i)) this.dot(x + n * 4 + i, y + j, ink); })); }
  /** Bites a piece out of whatever is there. */
  wipe(x: number, y: number, w: number, h: number) { this.c.clearRect(x, y, w, h); }
  clear() { this.c.clearRect(-SIDE, -TOP, GW, GH); }
}

/** Crumbs, sparks and splashes: thrown once, then left to fall. */
export class Bits {
  private all: { x: number; y: number; vx: number; vy: number; ink: string; size: number; life: number }[] = [];
  add(x: number, y: number, vx: number, vy: number, ink: string, size = 1, life = 1.4) { this.all.push({ x, y, vx, vy, ink, size, life }); }
  draw(d: Draw, weight = 70) { const s = 1 / 14; this.all = this.all.filter((b) => { b.x += b.vx * s; b.y += b.vy * s; b.vy += weight * s; b.life -= s; if (b.life > 0.3 || Math.random() < 0.6) d.rect(b.x, b.y, b.size, b.size, b.ink); return b.life > 0; }); }
}
