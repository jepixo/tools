import { back, C, clamp, dither, ease, H, hue, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink } from './grid';
import { frameOf, mid, over, photo, pointer, round, stay, tag, TAU, text, textWidth } from './kit';
import { picture } from './tools-image';

/** What is inside the video editor: its timeline, its nodes and everything it does with colour. */
const grey = (c: Ink) => (c >> 16) * .3 + ((c >> 8) & 255) * .59 + (c & 255) * .11;
const wash = (c: Ink, by: Ink) => { const v = grey(c) / 255; return v < .5 ? mix(0x0a0a12, by, v * 2) : mix(by, 0xffffff, v * 2 - 1); };
const night = (g: Grid): Ink => (g.dark ? 0x33363d : 0xe9ebef);
/** The looks of the library, or near them. */
const LOOKS: [string, (c: Ink) => Ink][] = [['NOIR', (c) => { const v = clamp((grey(c) / 255 - .5) * 1.7 + .5); return mix(0x08080a, 0xf4f4f4, v); }], ['SEPIA', (c) => wash(c, 0xb58a56)], ['SUNSET', (c) => mix(c, wash(c, 0xff7a3d), .7)], ['NIGHT', (c) => mix(mix(c, wash(c, 0x2b56c9), .8), 0x050a20, .3)], ['VIVID', (c) => { const v = grey(c), f = (s: number) => clamp((((c >> s) & 255) - v) * 1.9 + v, 0, 255) << s; return (f(16) | f(8) | f(0)) & 0xffffff; }]];
/** A wire that hangs a little between two sockets. */
const wire = (g: Grid, x0: number, y0: number, x1: number, y1: number, p: number, c: Ink, f?: (k: number) => Ink) => { for (let k = 0; k <= 60 * p; k++) { const q = k / 60, e = ease(q); const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * e; g.rect(x - 1, y - 1, 3, 4, NONE); } for (let k = 0; k <= 60 * p; k++) { const q = k / 60, e = ease(q); g.rect(x0 + (x1 - x0) * q, y0 + (y1 - y0) * e, 2, 2, f ? f(q) : c); } };

export const VIDEO: Act[] = [
  {
    id: 'timeline', title: 'On the timeline', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 7.4, best: .62,
    start: () => {
      // The letters are clips. They come in from all sides, snap to one another, and the playhead runs over them.
      const from = [[-40, 0], [0, -46], [30, 44], [-10, -46], [44, 0]];
      return (g, t) => { const lane = stay(t, .2, 7, .4), head = -6 + span(t, 2.7, 6) * 130; if (lane > .1) for (let x = 0; x < W * lane; x++) { if (x % 4 === 0) g.rect(x, 0, 1, x % 20 === 0 ? 4 : 2, g.soft); }
        WORD.forEach((l, i) => { const a = .5 + i * .36, go = over(t, .25, .45) * (1 - (t > a ? back(span(t, a, a + .3)) : 0)), dx = from[i][0] * go, dy = from[i][1] * go + 5 * lane, snap = t > a + .22 && t < a + .42, k = 1 - .13 * lane, c = LAMPS[i % 4], done = head > l.x + l.w, now = head >= l.x && head < l.x + l.w; if (lane > .1) { g.rect(l.x + dx, 5 * lane + dy - 5 * lane + 0, l.w, H * k, (x, y) => (y < dy + 5 * (1 - 0) - 5 * lane + 4 ? c : mix(c, g.dark ? 0x252525 : 0xffffff, .72))); } g.letter(i, (x) => (lane < .5 ? g.ink : now && x > head ? mix(g.ink, c, .3) : now || done ? (g.dark ? C.white : C.black) : mix(g.ink, c, .3)), { dx, dy: dy * 1, sy: k * (lane > .1 ? .86 : 1), sx: lane > .1 ? .86 : 1, foot: 0 }); if (snap && i) { g.rect(l.x - 1, 0, 1, H, C.gold); for (const y of [8, 20, 32]) g.rect(l.x - 3, y, 5, 1, C.gold); } });
        if (head > -5 && head < W + 3) { g.rect(head - 1, 0, 3, H, NONE); g.rect(head, 0, 1, H, C.red); g.rect(head - 3, 0, 7, 3, C.red); g.rect(head - 2, 3, 5, 1, C.red); g.rect(head - 1, 4, 3, 1, C.red); } };
    },
  },
  {
    id: 'node-graph', title: 'Node graph', tier: 'common', tools: ['video-studio', 'studio'], about: ['video', 'image'], seconds: 7.4, best: .62,
    start: () => {
      // A picture goes in on the left. Wires are pulled from node to node, and what comes out on the right has got its colours.
      const at = [[13, 20], [40, 10], [40, 30], [72, 20], [103, 20]], wires: [number, number, number][] = [[0, 1, 1.3], [0, 2, 1.7], [1, 3, 2.1], [2, 3, 2.5], [3, 4, 2.9]], hues = [C.grey, C.red, C.blue, C.violet, C.green];
      return (g, t) => { const p = over(t, .3, 1.2) * (1 - over(t, 6.2, 7.1)), flow = t > 3.3 && t < 6.2; if (p === 0) { g.word(); return; }
        if (p === 1 || t > 1.2 && t < 6.2) for (const [a, b, s] of wires) { const q = over(t, s, s + .35); if (q > 0) wire(g, at[a][0] + 9, at[a][1], at[b][0] - 10, at[b][1], q, g.soft, (k) => (flow && ((k * 3 - t * 2.4) % 1 + 1) % 1 < .3 ? C.gold : g.soft)); }
        WORD.forEach((l, i) => { const x = mid(i) + (at[i][0] - mid(i)) * p, y = 20 + (at[i][1] - 20) * p, w = l.w + (20 - l.w) * p, h = 40 + ((i === 0 || i === 4 ? 26 : 16) - 40) * p, lit = flow && t > 3.3 + i * .22; if (p > .15) { g.rect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, NONE); g.rect(x - w / 2, y - h / 2, w, h, (u, v) => (v < y - h / 2 + 3 ? hues[i] : (i === 0 || i === 4) && t > 1 && t < 6.3 ? (i === 0 ? mix(0x111111, 0xffffff, grey(photo((u - x + w / 2) / w, (v - y + h / 2) / h)) / 255) : lit ? photo((u - x + w / 2) / w, (v - y + h / 2) / h, t) : night(g)) : night(g))); } const s = 1 - p * (i === 0 || i === 4 ? .72 : .72); if (!((i === 0 || i === 4) && t > 1.1 && t < 6.2)) g.letter(i, mix(g.ink, g.dark ? C.white : C.black, p), { sx: s, sy: s, dx: x - mid(i), dy: y - 20 + 1 * p, foot: .5 }); if (p > .9) for (const d of i === 0 ? [1] : i === 4 ? [-1] : [-1, 1]) g.rect(x + d * 10 - 1 + (d < 0 ? 0 : -1), y - 1, 3, 3, flow ? C.gold : g.ink); });
        const k = wires.findIndex(([, , s]) => t >= s - .05 && t < s + .35); if (k >= 0) { const [a, b, s] = wires[k], q = over(t, s, s + .35); pointer(g, at[a][0] + 9 + (at[b][0] - at[a][0] - 19) * q, at[a][1] + (at[b][1] - at[a][1]) * ease(q), C.red); } };
    },
  },
  {
    id: 'colour-wheels', title: 'Lift, gamma, gain', tier: 'common', tools: ['video-studio'], about: ['video', 'image'], seconds: 7.2, best: .55,
    start: () => (g, t) => {
      // Both O's become colour wheels. Pull the point in the middle, and the grade of the whole word follows.
      const p = over(t, .3, 1.1) * (1 - over(t, 6, 6.9)), a = [t * 1.5, 2.4 - t * 1.15], pull = stay(t, 1.4, 5.9, .6), hold = [hue(a[0] / TAU + .02, .95, .55), hue(a[1] / TAU + .02, .95, .5)]; g.word((x, y) => { const v = 1 - y / H; return mix(g.ink, mix(hold[0], hold[1], v), pull * .85); }, [1, 2]); for (const i of [1, 2]) { if (p === 0) { g.letter(i); continue; } const cx = mid(i) + (i === 1 ? -1.5 : 1.5) * p; round(g, i, p, 13, 0, (x, y) => { const d = Math.hypot(x - cx + .5, y - 19.5), h = Math.atan2(y - 19.5, x - cx + .5); return mix(g.ink, d > 10.4 ? hue(h / TAU, .95, .56) : mix(g.dark ? 0x3a3a3a : 0xd4d4d4, hue(h / TAU, .9, .6), clamp(d / 15) * .75), p); }); if (p === 1) { const r = 7.4 * pull, x = cx + Math.cos(a[i - 1]) * r, y = 20 + Math.sin(a[i - 1]) * r; g.line(cx, 20, x, y, C.white); g.disc(x, y, 2.6, C.black); g.disc(x, y, 1.6, C.white); const v = .5 + .45 * Math.sin(t * 1.7 + i * 2); g.rect(cx - 12, 36, 25, 4, NONE); g.rect(cx - 12, 37, 25, 2, g.faint); g.rect(cx - 12, 37, 25 * v, 2, hold[i - 1]); } }
    },
  },
  {
    id: 'tone-curve', title: 'The S curve', tier: 'common', tools: ['video-studio', 'image-studio', 'studio'], about: ['image', 'video'], seconds: 7, best: .6,
    start: () => (g, t) => {
      // Dark parts down, light parts up: the oldest trick there is, on a landscape in the letters.
      const on = stay(t, .2, 6.7, .6), k = (over(t, 1.6, 2.8) - over(t, 3.6, 4.6) * 1.7 + over(t, 5, 5.8) * .7) * .2, f = (v: number) => clamp(v + k * Math.sin((v - .5) * TAU)); g.word((x, y) => { if (!dither(x, y, on)) return g.ink; const c = picture(x, y, t), m = (s: number) => Math.round(f(((c >> s) & 255) / 255) * 255) << s; return m(16) | m(8) | m(0); }); if (on < .9) return; const X = 40, Y = 2, S = 36; g.rect(X - 1, Y - 1, S + 2, S + 2, NONE); g.rect(X, Y, S, S, (x, y) => ((x - X) % 9 === 0 || (y - Y) % 9 === 0 ? 0x4a4f58 : 0x23262c)); for (let i = 0; i < S; i++) g.dot(X + i, Y + S - 1 - i, 0x6a707a); let last = 0; for (let i = 0; i < S; i++) { const v = f(i / (S - 1)) * (S - 1); const a = Math.min(v, i ? last : v), b = Math.max(v, i ? last : v); g.rect(X + i, Y + S - 1 - b, 1, b - a + 2, C.white); last = v; } for (const q of [.25, .75]) { const x = X + q * (S - 1), y = Y + S - 1 - f(q) * (S - 1); g.rect(x - 2, y - 2, 5, 5, C.black); g.rect(x - 1, y - 1, 3, 3, q < .5 ? C.blue : C.gold); } const q = t < 3.6 ? .75 : .25; if (t > 1.2 && t < 6) pointer(g, X + q * (S - 1) + 1, Y + S - 1 - f(q) * (S - 1), C.red);
    },
  },
  {
    id: 'looks', title: 'One look after the other', tier: 'common', tools: ['video-studio', 'image-studio', 'studio'], about: ['video', 'image'], seconds: 7.4, best: .5,
    start: () => (g, t) => {
      // The filters go across the letters like slides, and each has its name.
      const on = stay(t, .1, 7.1, .5), q = clamp((t - 1) / 1.1, 0, 4.99), n = Math.floor(q), p = ease(clamp((q - n) / .55)), edge = p * (W + 4); g.word((x, y) => { if (!dither(x, y, on)) return g.ink; const c = picture(x, y, t); if (t < 1) return c; const a = LOOKS[n][1](c), b = n ? LOOKS[n - 1][1](c) : c; return Math.abs(x - edge) < 1.5 && p < 1 ? C.white : x < edge ? a : b; }); if (t > 1 && t < 6.6 && on === 1) { if (p < 1) { g.rect(edge - 1, 0, 3, H, NONE); g.rect(edge, 0, 1, H, C.white); } tag(g, LOOKS[n][0], 58, 28, C.black, 1); for (let k = 0; k < 5; k++) g.rect(48 + k * 5, 38, 2, 1, k === n ? C.gold : g.soft); }
    },
  },
  {
    id: 'scopes', title: 'On the scopes', tier: 'common', tools: ['video-studio', 'image-studio'], about: ['video', 'image'], seconds: 7, best: .5,
    start: () => (g, t) => {
      // What the picture is made of, as an engineer sees it: the parade of red, green and blue, and a dot for every colour.
      const p = over(t, .3, 1.3) * (1 - over(t, 5.8, 6.7)), swell = 1 + .2 * Math.sin(t * 2.1); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const q = clamp(p * 1.6 - rnd(x, y) * .6); if (q === 0) { g.dot(x, y, g.ink); continue; } const c = picture(x, y, t), i = Math.floor(rnd(y, x) * 4); let X: number, Y: number, k: Ink; if (i < 3) { const v = clamp(((c >> [16, 8, 0][i]) & 255) / 255 * swell); X = 2 + i * 26 + x / W * 23; Y = 38 - v * 35 + (rnd(x, y + frameOf(t, 9)) - .5) * 2; k = [0xff5a5a, 0x5ae37a, 0x5aa9ff][i]; } else { const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255, V = grey(c); const e = rnd(x + 311, y) * TAU, z = Math.sqrt(rnd(y, x + 97)) * 4; X = 98 + (b - V) * .2 * swell + Math.cos(e) * z; Y = 20 - (r - V) * .24 * swell + Math.sin(e) * z; k = mix(c, C.white, .25); void gg; } g.dot(x + (X - x) * ease(q), y + (Y - y) * ease(q), q > .5 ? k : g.ink); } if (p > .95) { for (let i = 0; i < 3; i++) g.frame(1 + i * 26, 1, 25, 38, g.faint); for (let k = 0; k < 72; k++) { const a = k / 72 * TAU; g.dot(98 + Math.cos(a) * 17, 20 + Math.sin(a) * 17, k % 12 === 0 ? g.ink : g.faint); } for (const [d, c] of [[0, C.red], [1, C.yellow], [2, C.green], [3, C.blue], [4, 0x3b5bff], [5, C.pink]] as const) { const a = -d * TAU / 6 - 1.8; g.rect(98 + Math.cos(a) * 14 - 1, 20 + Math.sin(a) * 14 - 1, 2, 2, c); } }
    },
  },
  {
    id: 'green-screen', title: 'Green screen', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 7, best: .72,
    start: () => (g, t) => {
      // A green wall rolls down behind the word. One touch of the picker, and the word stands in the mountains, then under water, then in space.
      const roll = over(t, .3, 1.1) * 41, key = span(t, 2.2, 3), off = over(t, 6, 6.8), k = t < 3.9 ? 0 : t < 4.9 ? 1 : 2, cut = t < 3.9 ? 9 : t < 4.9 ? t - 3.9 : t - 4.9; const scene = (n: number, x: number, y: number): Ink => (n === 0 ? picture(x, y, t) : n === 1 ? (rnd(x >> 1, (y + Math.floor(t * 14)) >> 1) > .985 ? C.white : mix(0x35b6d6, 0x0b3a74, y / H + Math.sin(x * .15 + t * 3) * .06)) : rnd(x, y) > .97 ? (rnd(y, x + frameOf(t, 4)) > .3 ? C.white : C.gold) : Math.hypot(x - 92, y - 34) < 15 ? mix(0xd9845b, 0x7a3b3f, (Math.sin(y * .9) + 1) / 2) : 0x0d0b22); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (letterAt(x, y) >= 0) { const rim = key > 0 && key < 1 && rnd(x, y) < .08; g.dot(x, y, rim ? 0x34c759 : off < 1 && roll > 40 ? (g.dark ? 0xf2f2f2 : 0x161616) : g.ink); continue; } if (y >= roll || dither(x, y, off)) continue; const d = Math.hypot(x - 37, y - 20) / 82, hit = key > d; const s = dither(x, y, clamp(cut / .3)) ? scene(k, x, y) : scene(Math.max(0, k - 1), x, y); g.dot(x, y, hit ? s : ((x >> 3) + Math.floor(y / 14)) % 9 === 0 ? 0x2bb04e : 0x34c759); } if (roll > 0 && roll < 41) g.rect(0, roll, W, 2, C.grey); if (t > 1.3 && t < 2.8) { const q = over(t, 1.3, 2); g.sprite(['......kk', '.....kkk', '....kkk.', '...wkk..', '..www...', '.www....', 'ww......'], 96 - 60 * q, 28 - 15 * q, { k: C.black, w: C.white }, { edge: true }); } if (off > .6) g.word((x, y) => (dither(x, y, (off - .6) * 2.5) ? g.ink : g.get(x, y)));
    },
  },
  {
    id: 'tracker', title: 'Tracked', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 7, best: .5,
    start: () => (g, t) => {
      // The word moves about; the points on it hold on, and a label sticks to the s wherever it goes.
      const on = stay(t, .2, 6.7, .7), dx = (Math.sin(t * 2.1) * 6 + Math.sin(t * 3.7) * 2.5) * on, dy = (Math.cos(t * 1.7) * 3 + 2) * on, s = 1 - (.16 + .05 * Math.sin(t * 1.3)) * on, a = Math.sin(t * 1.5) * .06 * on, place = (x: number, y: number) => { const u = (x - 58) * s, v = (y - 20) * s; return [58 + u * Math.cos(a) - v * Math.sin(a) + dx, 20 + u * Math.sin(a) + v * Math.cos(a) + dy]; }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5 - 58 - dx), v = (y + .5 - 20 - dy), U = (u * Math.cos(a) + v * Math.sin(a)) / s + 58, V = (v * Math.cos(a) - u * Math.sin(a)) / s + 20; if (letterAt(Math.floor(U), Math.floor(V)) >= 0) g.dot(x, y, g.ink); } if (on < .3) return; const pts = [[0, 0], [23, 8], [8, 39], [25, 0], [48, 39], [50, 39], [73, 0], [75, 0], [91, 39], [92, 8], [115, 8], [115, 39]]; pts.forEach(([x, y], k) => { if (t < .7 + k * .09 || t > 6.1) return; const c = LAMPS[k % 4]; for (let q = 1; q < 7; q++) { const T = t - q * .05, o = stay(T, .2, 6.7, .7), ex = (Math.sin(T * 2.1) * 6 + Math.sin(T * 3.7) * 2.5) * o - dx, ey = (Math.cos(T * 1.7) * 3 + 2) * o - dy, [X, Y] = place(x, y); g.dot(X + ex, Y + ey, c); } const [X, Y] = place(x, y); g.rect(X - 3, Y - 3, 7, 7, (u, v) => (Math.round(X) === u || Math.round(Y) === v ? c : g.get(u, v))); g.rect(X - 1, Y - 1, 3, 3, NONE); g.dot(X, Y, c); }); if (t > 2.2 && t < 6.2) { const [X, Y] = place(37, 20), z = 13 + Math.sin(t * 5); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.rect(X + i * z - (i > 0 ? 5 : 0), Y + j * z * 1.35, 6, 1, C.gold); g.rect(X + i * z, Y + j * z * 1.35 - (j > 0 ? 5 : 0), 1, 6, C.gold); } const [m, n] = place(104, 2); tag(g, 'HI!', m, n - 2, C.red, 1, back(span(t, 2.6, 2.9))); }
    },
  },
  {
    id: 'magic-mask', title: 'Magic mask', tier: 'common', tools: ['video-studio', 'image-studio', 'studio'], about: ['video', 'image'], seconds: 7, best: .52,
    start: () => (g, t) => {
      // One quick stroke over the O, and it knows what is meant. Only that one takes the colour, and the rest falls back.
      const stroke = span(t, .7, 1.4), find = over(t, 1.5, 2.3), end = over(t, 5.9, 6.7), pop = over(t, 2.9, 3.5) * (1 - end), i0 = 1; WORD.forEach((l, i) => { if (i === i0) return; g.letter(i, mix(g.ink, g.faint, pop)); void l; }); const s = 1 + .0 * pop; g.letter(i0, (x, y) => { const d = Math.hypot(x - 37, (y - 20) * .7) / 17; if (pop > 0) return mix(g.ink, hue((x + y) / 70 + t * .25, .85, .58), pop); return find > d && t < 2.9 ? mix(g.ink, C.red, .6) : g.ink; }, { sx: s }); if (t > 1.5 && end < .5) for (let y = 0; y < H; y++) for (let x = 23; x < 51; x++) { const l = letterAt(x, y) === 1; if (l) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => letterAt(x + u, y + v) === 1) && find > Math.hypot(x - 37, (y - 20) * .7) / 17) g.dot(x, y, (x + y + frameOf(t, 14)) % 6 < 3 ? (g.dark ? C.white : C.black) : C.gold); } if (stroke > 0 && t < 1.9) { for (let k = 0; k < 30 * stroke; k++) { const q = k / 30; g.disc(28 + q * 18, 34 - q * 26 + Math.sin(q * 9) * 4, 1.8, C.blue); } g.disc(28 + stroke * 18, 34 - stroke * 26 + Math.sin(stroke * 9) * 4, 4.5, C.white, 3.4); } if (pop === 1) for (let k = 0; k < 7; k++) { const f = (t * .8 + rnd(k)) % 1, a = rnd(k, 3) * TAU, r = 16 + f * 9, q = Math.sin(f * Math.PI) * 2; const x = 37 + Math.cos(a) * r, y = 20 + Math.sin(a) * r; g.rect(x - q, y, q * 2 + 1, 1, C.gold); g.rect(x, y - q, 1, q * 2 + 1, C.gold); }
    },
  },
  {
    id: 'keyframes', title: 'Keyframes', tier: 'common', tools: ['video-studio', 'studio'], about: ['video', 'vector'], seconds: 7.2, best: .45,
    start: () => {
      // Four diamonds on a curve, and the s does what the curve says.
      const keys = [[8, 26], [36, 6], [64, 30], [92, 12]], y = (x: number) => { let k = 0; while (k < 2 && x > keys[k + 1][0]) k++; const p = ease(clamp((x - keys[k][0]) / (keys[k + 1][0] - keys[k][0]))); return keys[k][1] + (keys[k + 1][1] - keys[k][1]) * p; };
      return (g, t) => { const on = stay(t, .2, 6.9, .5), x = 8 + span(t, 2.2, 5.7) * 84, v = t > 2.2 && t < 5.9 ? y(x) - 26 : 0, home = over(t, 5.8, 6.4), draw = span(t, .7, 2) * 86; WORD.forEach((_, i) => { if (i < 4) g.letter(i, mix(g.ink, g.faint, on)); }); g.letter(4, mix(g.ink, C.gold, on), { dy: (t > 2.2 ? (t < 5.7 ? v : -14) * (1 - home) : 0) * .7, sy: 1 - .3 * on, foot: 1 }); if (on < .9) return; let last = y(8); for (let u = 8; u < 8 + draw && u < 92; u++) { const w = y(u); g.rect(u, Math.min(w, last) - 1, 1, Math.abs(w - last) + 4, NONE); g.rect(u, Math.min(w, last), 1, Math.abs(w - last) + 2, u < x && t > 2.2 ? C.gold : C.blue); last = w; } keys.forEach(([a, b], k) => { const p = back(span(t, .6 + k * .4, .85 + k * .4)); if (p < .1) return; if (t > 1.5 && t < 6.2) { g.line(a - 9, b + (k % 2 ? 0 : 0), a + 9, b, g.soft); for (const d of [-9, 9]) g.disc(a + d, b, 1.4, g.ink); } for (let j = -4; j <= 4; j++) { const w = (5 - Math.abs(j)) * p; g.rect(a - w, b + j, w * 2 + 1, 1, NONE); } for (let j = -3; j <= 3; j++) { const w = (3 - Math.abs(j)) * p; g.rect(a - w, b + j, w * 2 + 1, 1, Math.abs(x - a) < 5 && t > 2.2 ? C.white : C.red); } }); if (t > 2.2 && t < 5.8) { g.rect(x, 0, 1, H, g.soft); } };
    },
  },
  {
    id: 'transitions', title: 'From one clip to the next', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 7.4, best: .42,
    start: () => {
      // Dissolve, wipe, slide, push, zoom: five ways to get from one colour to another.
      const c = [C.blue, C.red, C.gold, C.violet, C.green], names = ['DISSOLVE', 'WIPE', 'SLIDE', 'PUSH', 'ZOOM', 'DISSOLVE'], at = (k: number) => .5 + k * 1.12;
      return (g, t) => { const k = clamp(Math.floor((t - .5) / 1.12), 0, 5), p = t < .5 ? 0 : ease(clamp((t - at(k)) / .62)), A = k ? c[k - 1] : g.ink, B = k < 5 ? c[k] : g.ink, L = (x: number, y: number) => letterAt(Math.round(x), Math.round(y)) >= 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v: Ink = NONE; const l = L(x, y); if (k === 0 || k === 5) v = l ? (dither(x, y, p) ? B : A) : NONE; else if (k === 1) v = l ? (x + y * .4 < p * 136 ? B : A) : NONE; else if (k === 2) { const e = (1 - p) * W; v = x >= e ? (L(x - e, y) ? B : NONE) : l ? A : NONE; } else if (k === 3) { const e = Math.round((1 - p) * (H + 4)); v = y >= e ? (L(x, y - e) ? B : NONE) : L(x, y + (H + 4 - e)) ? A : NONE; } else { const s = Math.max(.02, p), u = (x - 57.5) / s + 57.5, w = (y - 19.5) / s + 19.5, inn = u >= 0 && w >= 0 && u < W && w < H; const z = 1 + p * 1.6, a = (x - 57.5) / z + 57.5, b = (y - 19.5) / z + 19.5; v = inn && L(u, w) && u < W - .5 && w < H - .5 ? B : L(a, b) && !(inn && p > .3) ? A : NONE; } if (v !== NONE) g.dot(x, y, v); } if (t > at(k) && t < at(k) + .95 && t < 6.5) tag(g, names[k], 58, 16, C.black, 1); };
    },
  },
  {
    id: 'colour-warper', title: 'Colour warper', tier: 'common', tools: ['video-studio'], about: ['video', 'image'], seconds: 7, best: .55,
    start: () => (g, t) => {
      // A net lies over all colours. Take hold of one knot, and everything close to it comes along.
      const on = stay(t, .2, 6.7, .7), pull = stay(t, 1.7, 5.7, .8), hx = 40 + Math.sin(t * 1.4) * 5, hy = 20, tx = hx + Math.sin(t * 1.9) * 24 * pull, ty = hy + Math.cos(t * 2.4) * 11 * pull, bend = (x: number, y: number) => { const d = Math.hypot(x - hx, (y - hy) * 1.4), k = Math.exp(-d * d / 420); return [x + (tx - hx) * k, y + (ty - hy) * k]; }; g.word((x, y) => { const d = Math.hypot(x - tx, (y - ty) * 1.4), k = Math.exp(-d * d / 420), c = hue(x / W + (k * (tx - hx)) / 90, .85, .38 + (1 - y / H) * .36); return dither(x, y, on) ? c : g.ink; }); if (on < .7) return; const line = g.dark ? 0xf2f2f2 : 0x202020; for (let j = 2; j < H; j += 9) for (let x = 0; x < W; x += 1) { const [u, v] = bend(x, j); g.dot(u, v, line); } for (let i = 4; i < W; i += 12) for (let y = 0; y < H; y++) { const [u, v] = bend(i, y); g.dot(u, v, line); } g.disc(tx, ty, 3.6, C.black); g.disc(tx, ty, 2.4, hue(hx / W + (tx - hx) / 90, .9, .6)); if (t > 1.2 && t < 6) pointer(g, tx + 1, ty + 1, C.red);
    },
  },
  {
    id: 'captions', title: 'Word by word', tier: 'common', tools: ['video-studio'], about: ['video', 'text'], seconds: 6.8, best: .5,
    start: () => (g, t) => {
      // The kind of captions that jump out of the picture, one word at a time.
      const words: [string, Ink][] = [['THIS', C.white], ['WORD', C.white], ['IS', C.white], ['SO', C.gold], ['COOL', C.green]], k = Math.floor((t - .7) / .98), on = stay(t, .2, 6.4, .4), f = ((t - .7) % .98) / .98; g.word(mix(g.ink, g.faint, on * .85)); if (on > .5) { for (let x = 0; x < W; x += 3) { const h = 1 + Math.abs(Math.sin(x * .5 + t * 9) * Math.sin(x * .21 - t * 5)) * 4 * (f < .6 ? 1 : .3); g.rect(x, 39 - h, 2, h, x / W < (t - .7) / 4.9 ? C.blue : g.soft); } } if (t < .7 || k > 4) return; const [s, c] = words[k], pop = back(clamp(f / .22)), sc = s.length > 3 ? 4 : 5, w = textWidth(s, sc), tilt = (k % 2 ? 1 : -1) * .06; const fake: [number, number, number, number][] = []; text({ rect: (x: number, y: number, u: number, v: number) => fake.push([x, y, u, v]) } as unknown as Grid, s, 0, 0, 0, sc); for (const pass of [2, 0]) for (const [x, y, u, v] of fake) for (let j = -pass; j < v + pass; j++) for (let i = -pass; i < u + pass; i++) { const X = (x + i - w / 2) * pop, Y = (y + j - sc * 2.5) * pop; g.rect(58 + X * Math.cos(tilt) - Y * Math.sin(tilt), 17 + X * Math.sin(tilt) + Y * Math.cos(tilt), 1.6, 1.6, pass ? C.black : c); }
    },
  },
  {
    id: 'speed-ramp', title: 'Slow, slower, fast', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 7, best: .5,
    start: () => (g, t) => {
      // The same ball, first at a quarter of the speed, then at four times. The clip gets longer and shorter to match.
      const on = stay(t, .2, 6.8, .4), slow = t < 4, T = t < 1 ? 0 : slow ? (t - 1) * .33 : 1 + (t - 4) * 1.6 , f = (T % 1), hops = f * 2 % 1, x = 6 + f * 104, y = 31 - Math.sin(hops * Math.PI) * 22, k = slow ? 1 : .38; g.word(mix(g.ink, g.faint, on * .7)); if (on < .8) return; if (t > 1 && t < 6.6) { for (let q = 6; q > 0; q--) { const F = f - q * (slow ? .009 : .035); if (F < 0) continue; const h = F * 2 % 1; g.disc(6 + F * 104, 31 - Math.sin(h * Math.PI) * 22, 4 - q * .45, mix(C.red, g.dark ? 0x252525 : 0xffffff, q / 7)); } g.disc(x, y, 5, NONE); g.disc(x, y, 4, C.red); g.rect(x - 2, y - 2, 2, 2, C.white); } const w = 112 * (k + (1 - k) * (t < 4 ? 1 : 1 - over(t, 4, 4.3))); g.rect(1, 35, 114, 5, NONE); g.rect(2, 36, w, 3, slow ? C.blue : C.gold); for (let u = 5; u < w; u += slow ? 9 : 4) g.rect(2 + u, 36, 1, 3, C.black); if (t > 1) tag(g, slow ? '25%' : '400%', 100, 1, slow ? C.blue : C.gold, 1);
    },
  },
];
