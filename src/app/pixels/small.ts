import { dither, H, letterAt, mix, W, WORD, type Act, type Grid, type Ink } from './grid';
import { small, stay } from './kit';

/* What the animations of the small tools share: the word is the file, and each tool does to the word what it does to a file. */
type Look = [u: number, v: number, c?: Ink] | null;
/** Every pixel asks where in the word it comes from. With `k` at 0 that is the word itself. */
export const bent = (g: Grid, look: (x: number, y: number) => Look) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const at = look(x, y); if (at && letterAt(Math.round(at[0]), Math.round(at[1])) >= 0) g.dot(x, y, at[2] ?? g.ink); } };
/** The whole word once more, a little further on. */
export const over_ = (g: Grid, dx: number, dy: number, c: Ink, p = 1) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x - Math.round(dx), y - Math.round(dy)) >= 0 && (p >= 1 || dither(x, y, p))) g.dot(x, y, c); };
const SECONDS = 6;
/** `k` rises from 0 to 1 and falls again, so that each begins and ends as the plain word. */
export const actsAbout = (...about: Act['about'] & object) => (id: string, title: string, tool: string, best: number, paint: (g: Grid, t: number, k: number, seed: number) => void): Act => ({ id, title, tier: 'common', tools: [tool], about, seconds: SECONDS, best, start: (seed) => (g, t) => { const k = stay(t, .3, 5.7, .8); if (k <= 0) g.word(); else paint(g, t, k, seed); } });
export const page = (g: Grid): Ink => (g.dark ? 0x252525 : 0xffffff), hit = (t: number, n = 1.6) => (1 - ((t * n) % 1)) ** 1.8, sin = Math.sin;
/** The word pressed down towards its foot, so that there is room above it for something to happen. `s` is how tall it stays. */
export const low = (g: Grid, k: number, s = .58, c: Ink | ((x: number, y: number) => Ink) = g.ink, dy: (i: number) => number = () => 0) => WORD.forEach((_, i) => g.letter(i, c, { sy: 1 - (1 - s) * k, foot: 1, dy: dy(i) }));
/** The word stepping back, for what happens in front of it. */
export const back_ = (g: Grid, k: number, q = .8) => g.word(mix(g.ink, g.faint, k * q));
/** The word on its way to another place, `w` wide with its top left at x, y. */
export const away = (g: Grid, k: number, x: number, y: number, w: number, c?: Ink) => small(g, x * k, y * k, W + (w - W) * k, H + (w / W * H - H) * k, c ?? g.ink);
/** There from `a` to `b`, coming and going within `n` seconds. */
export const during = (t: number, a: number, b: number, n = .3) => stay(t, a, b, n);
