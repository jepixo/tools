import { back, C, clamp, dither, ease, H, hue, LAMPS, letterAt, mix, NONE, rnd, span, W, WORD, type Act, type Grid, type Ink } from './grid';
import { frameOf, mid, over, pointer, ring, stay, tag, TAU, text, textWidth, turned } from './kit';
import { picture } from './tools-image';

/** What is inside the studios for pictures, drawings and pages: brushes, layers, shapes, guides and fields. */
const inWord = (x: number, y: number) => letterAt(Math.round(x), Math.round(y)) >= 0;
const BRUSH = ['.....rr', '....rrr', '...rrr.', '..grr..', '.kgg...', 'kkkg...', 'kkk....', 'kk.....'];
/** A brush with its tip at x, y. */
const brush = (g: Grid, x: number, y: number, c: Ink) => g.sprite(BRUSH, x, y - 7, { r: 0xc9955c, g: C.grey, k: c }, { edge: true, scale: 1 });
const grey = (c: Ink) => ((c >> 16) * .3 + ((c >> 8) & 255) * .59 + (c & 255) * .11) / 255;
const each = (f: (s: number) => number): Ink => (Math.round(clamp(f(16)) * 255) << 16) | (Math.round(clamp(f(8)) * 255) << 8) | Math.round(clamp(f(0)) * 255);
const part = (c: Ink) => (s: number) => ((c >> s) & 255) / 255;
const edgeOf = (x: number, y: number) => inWord(x, y) && (!inWord(x - 1, y) || !inWord(x + 1, y) || !inWord(x, y - 1) || !inWord(x, y + 1));

export const STUDIO: Act[] = [
  {
    id: 'paintbrush', title: 'Wet paint', tier: 'common', tools: ['image-studio', 'studio'], about: ['image'], seconds: 7.2, best: .42,
    start: (seed) => {
      // One wide brush goes to and fro. You can see its bristles, and where the paint was thick it runs down.
      const tint = rnd(seed), row = (y: number) => Math.min(3, Math.floor(y / 10)), at = (t: number, r: number) => { const p = ease(clamp((t - .4 - r * .75) / .7)); return r % 2 ? W + 8 - p * (W + 18) : -8 + p * (W + 18); }, done = (t: number, x: number, r: number) => (r % 2 ? x > at(t, r) : x < at(t, r));
      return (g, t) => { const wash = span(t, 5, 6.7); g.word((x, y) => { const r = row(y); let q = r, run = false; if (!done(t, x, r)) { if (r && rnd(x, 9) > .72 && y % 10 < (t - .8 - r * .75) * 7 * rnd(x, 4) && done(t, x, r - 1)) { q = r - 1; run = true; } else return g.ink; } if (wash * 1.25 > 1 - y / H * .3 + rnd(x >> 1, y >> 1) * .25 - .2 * (1 - x / W)) return g.ink; const c = hue(tint + q * .13 + x / 700, .85, .56), streak = rnd(y, r * 7 + 3); return run ? mix(c, C.black, .12) : mix(c, streak > .6 ? C.white : C.black, streak > .6 ? .22 : streak < .25 ? .16 : 0); }); for (let r = 0; r < 4; r++) { const x = at(t, r); if (x > -7 && x < W + 7 && t > .4 + r * .75 && t < 1.15 + r * .75) { const c = hue(tint + r * .13, .85, .56); g.rect(x - 2, r * 10 - 1, 5, 11, NONE); for (let y = 0; y < 9; y++) g.rect(x - 1 + (rnd(y, frameOf(t)) > .5 ? 1 : 0), r * 10 + y, 3, 1, mix(c, C.black, (y % 2) * .2)); brush(g, x + 1, r * 10 + 7, c); } } };
    },
  },
  {
    id: 'brush-tips', title: 'Two hundred brushes', tier: 'common', tools: ['image-studio', 'studio'], about: ['image'], seconds: 7.6, best: .62,
    start: () => {
      // Neon, fire, gold, watercolour, hearts: every letter gets another brush from the box.
      const HEART = ['.#.#.', '#####', '#####', '.###.', '..#..'], ink = (i: number, x: number, y: number, t: number, g: Grid): Ink => { const l = WORD[i]; if (i === 0) return edgeOf(x, y) ? 0xffe3fb : mix(0xff2bd6, 0x7a0f8f, .5 + .4 * Math.sin(t * 7 + y * .2)); if (i === 1) { const f = y / H + (rnd(x >> 1, (y + frameOf(t, 14) * 2) >> 1) - .5) * .4; return f > .78 ? 0xfff3a0 : f > .55 ? C.gold : f > .3 ? 0xff7a1a : f > .12 ? C.red : 0x7a1420; } if (i === 2) return rnd(x + frameOf(t, 7), y) > .93 ? C.white : mix(0xb9791a, 0xffd866, (Math.sin((x + y) * .28 - t * 4) + 1) / 2); if (i === 3) { const v = rnd(x >> 2, y >> 2) * .25 + Math.sin(x * .3) * .1 + y / H * .7; return mix(mix(0x8fd8ff, 0x2f6fde, v), g.dark ? 0x252525 : 0xffffff, edgeOf(x, y) ? 0 : .22 * (1 - y / H)); } const u = (x - l.x) % 6, v = (y + ((Math.floor((x - l.x) / 6) % 2) * 3)) % 6; return HEART[v]?.[u] === '#' ? C.red : 0xffd6e4; };
      return (g, t) => { const wipe = over(t, 6.1, 7.2); WORD.forEach((l, i) => { const p = span(t, .4 + i * .82, 1.3 + i * .82), tip = p * (H + 10) - 5; g.letter(i, (x, y) => { const reached = y + Math.sin(x * .8) * 3 < tip; return reached && !dither(x, y, wipe) ? ink(i, x, y, t, g) : g.ink; }); if (p > 0 && p < 1) brush(g, mid(i) + Math.sin(p * 26) * l.w * .36, tip, [0xff2bd6, 0xff7a1a, C.gold, C.blue, C.red][i]); if (i === 0 && p === 1 && wipe === 0) for (let k = 0; k < 3; k++) { const x = rnd(k, frameOf(t, 5)) * 24, y = rnd(frameOf(t, 5), k) * H; if (letterAt(Math.round(x), Math.round(y)) < 0) g.dot(x, y, 0xff2bd6); } if (i === 1 && p === 1 && wipe === 0) for (let k = 0; k < 5; k++) { const f = (t * .9 + rnd(k)) % 1; g.dot(l.x + 8 + rnd(k, 5) * 8 + Math.sin(t * 5 + k) * 1.5, 31 - f * 24, f < .5 ? C.gold : C.red); } }); };
    },
  },
  {
    id: 'smudge', title: 'Smudge', tier: 'common', tools: ['image-studio', 'studio'], about: ['image'], seconds: 7.2, best: .6,
    start: () => {
      // Stripes of wet colour, and one finger that can't leave them alone.
      const cols = [C.red, 0xff922b, C.gold, C.green, C.blue, C.violet, C.pink], pulls = [[1.1, 6, 1], [1.9, 17, -1], [2.7, 28, 1], [3.5, 36, -1]];
      return (g, t) => { const on = stay(t, .2, 7, .7), heal = over(t, 4.9, 6), shift = (x: number, y: number) => { let s = 0; for (const [a, r, d] of pulls) { const p = ease(clamp((t - a) / .7)) * W, X = d > 0 ? x : W - x, near = Math.exp(-(((y - r) / 4.6) ** 2)); if (X < p) s += d * near * Math.min(22, p - X, 22) * (.8 + .2 * Math.sin(X * .35)); } return s * (1 - heal); }; g.word((x, y) => { if (!dither(x, y, on)) return g.ink; const u = ((x - shift(x, y) + W * 2) / 8.3) % cols.length, k = Math.floor(u), f = u - k; return f > .8 ? mix(cols[k], cols[(k + 1) % cols.length], (f - .8) * 5) : cols[k]; }); for (const [a, r, d] of pulls) if (t > a && t < a + .75) { const p = ease(clamp((t - a) / .7)) * W, x = d > 0 ? p : W - p; g.sprite(['..kk....', '.kffk...', '.kffk...', '.kffkkk.', '.kffkffk', 'kkffffff', 'kfffffff', '.kffffff'], x - 3, r - 1, { k: C.black, f: 0xf0b48a }, { edge: true, flip: d < 0 }); } };
    },
  },
  {
    id: 'clone-stamp', title: 'Clone stamp', tier: 'common', tools: ['image-studio', 'studio'], about: ['image'], seconds: 7, best: .52,
    start: () => {
      // Take aim at the first O, then paint the second: whatever is on the one appears on the other.
      const way = (p: number): [number, number] => [62.5 + Math.sin(p * Math.PI * 7) * 9.5, 1 + p * 38];
      return (g, t) => { const show = stay(t, .2, 6.6, .5), end = over(t, 5.9, 6.6), p = span(t, 2, 4.6), look = (x: number, y: number) => { const u = x - 37, v = y - 20; return Math.abs(Math.hypot(u, v * .62) - 9) < 1.6 ? hue(Math.atan2(v, u) / TAU + t * .15, .9, .58) : (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? C.gold : 0xff7a1a; }; for (const i of [0, 3, 4]) g.letter(i); g.letter(1, (x, y) => (dither(x, y, show) ? look(x, y) : g.ink)); const painted = (x: number, y: number) => { for (let k = 0; k <= p * 60; k++) { const [a, b] = way(k / 60); if (Math.hypot(x - a, y - b) < 4.6) return true; } return false; }; g.letter(2, (x, y) => (end > 0 ? (dither(x, y, 1 - end) ? look(x - 25, y) : g.ink) : p > 0 && painted(x, y) ? look(x - 25, y) : mix(g.ink, g.faint, over(t, .6, 1.2)))); if (t > .8 && t < 5) { const [x, y] = p > 0 ? way(p) : [62 - 25 * (1 - over(t, 1.6, 2)), 20 - 19 * over(t, 1.6, 2)], sx = p > 0 ? x - 25 : 37, sy = p > 0 ? y : 20, c = g.dark ? C.white : C.black; const aim = (a: number, b: number) => { g.rect(a - 5, b - 1, 11, 3, NONE); g.rect(a - 1, b - 5, 3, 11, NONE); g.rect(a - 4, b, 9, 1, c); g.rect(a, b - 4, 1, 9, c); }; aim(sx, sy); if (t > 1.5) { ring(g, x + .5, y + .5, [6, 6, 6], [5, 5, 5], NONE); ring(g, x + .5, y + .5, [5, 5, 5], [4, 4, 4], C.red); } } };
    },
  },
  {
    id: 'blend-modes', title: 'Multiply, screen, difference', tier: 'common', tools: ['image-studio', 'studio', 'vector-studio'], about: ['image', 'vector'], seconds: 7.4, best: .5,
    start: () => {
      // Three spots of colour float over the word, and what they do to one another depends on the mode.
      const modes: [string, (a: number, b: number) => number][] = [['MULTIPLY', (a, b) => a * b], ['SCREEN', (a, b) => 1 - (1 - a) * (1 - b)], ['DIFFERENCE', (a, b) => Math.abs(a - b)]], spots = [[0x00b7eb, 0xff2d92, 0xffe600], [0xff3030, 0x30ff4a, 0x3550ff], [0xffd43b, 0x2ee6c9, 0xff5fa2]];
      return (g, t) => { const k = clamp(Math.floor((t - .5) / 2.05), 0, 2), f = clamp((t - .5 - k * 2.05) / 2.05), size = Math.min(1, stay(t, .3, 6.9, .6) * 1.02) * 18 * ease(Math.min(1, Math.sin(f * Math.PI) * 2.6)), pos = [0, 1, 2].map((i) => [58 + Math.cos(t * .9 + i * TAU / 3) * 24, 20 + Math.sin(t * 1.3 + i * TAU / 3) * 9]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = letterAt(x, y) >= 0; let c = 0, n = 0; pos.forEach(([a, b], i) => { if (Math.hypot(x - a, y - b) < size) { const s = part(spots[k][i]); c = n ? each((q) => modes[k][1](part(c)(q), s(q))) : spots[k][i]; n++; } }); if (n === 0) { if (l) g.dot(x, y, g.ink); continue; } g.dot(x, y, l ? c : mix(c, g.dark ? 0x252525 : 0xffffff, .68)); } if (t > .8 && t < 6.6 && f > .12 && f < .92) tag(g, modes[k][0], 58, 30, C.black, 1); };
    },
  },
  {
    id: 'mirror-guides', title: 'Eight at once', tier: 'common', tools: ['image-studio', 'studio', 'vector-studio'], about: ['image', 'vector'], seconds: 7.4, best: .62,
    start: (seed) => {
      // With the mirror guides on, one line becomes eight, and a scribble becomes a flower.
      const a = 2 + Math.floor(rnd(seed) * 3), pt = (q: number) => { const r = 5 + 34 * Math.abs(Math.sin(q * a * Math.PI * .5 + .3)) * (.45 + .55 * q), th = q * 2.6 + Math.sin(q * 14) * .28; return [r, th]; };
      return (g, t) => { const on = stay(t, .2, 7.1, .5), p = span(t, .9, 5), gone = over(t, 5.7, 6.7); g.word(mix(g.ink, g.faint, on)); if (on > .6) for (let k = 0; k < 8; k++) { const th = k * TAU / 8; for (let r = 3; r < 62; r += 3) g.dot(58 + Math.cos(th) * r, 20 + Math.sin(th) * r, g.soft); } const n = 420; for (let i = 0; i < n * p; i++) { const q = i / n; if (q < gone) continue; const [r, th] = pt(q); for (let k = 0; k < 4; k++) for (const m of [-1, 1]) { const A = k * TAU / 4 + m * th, x = 58 + Math.cos(A) * r * 1.35, y = 20 + Math.sin(A) * r * .62; g.rect(x, y, 2, 2, hue(q * .8 + .5, .9, .56)); } } if (p > 0 && p < 1) { const [r, th] = pt(p); brush(g, 58 + Math.cos(th) * r * 1.35, 20 + Math.sin(th) * r * .62, C.red); } };
    },
  },
  {
    id: 'adjustments', title: 'Adjustment layers', tier: 'common', tools: ['image-studio', 'studio'], about: ['image'], seconds: 7.4, best: .3,
    start: () => {
      // Posterise, threshold, gradient map, invert. The picture underneath stays as it was.
      const sets: [string, (c: Ink) => Ink][] = [['POSTERISE', (c) => each((s) => Math.round(part(c)(s) * 2) / 2)], ['THRESHOLD', (c) => (grey(c) > .56 ? 0xf5f5f5 : 0x101010)], ['GRADIENT MAP', (c) => { const v = clamp((grey(c) - .25) * 1.7); return v < .5 ? mix(0x2b0a5e, 0xff2e88, v * 2) : mix(0xff2e88, 0xffe66d, v * 2 - 1); }], ['INVERT', (c) => 0xffffff - c]];
      return (g, t) => { const on = stay(t, .1, 7.2, .6), k = clamp(Math.floor((t - .9) / 1.4), 0, 3), f = (t - .9 - k * 1.4) / 1.4, inn = t < .9 ? 0 : ease(clamp(f / .4)), off = k === 3 ? ease(clamp((f - .9) / .3)) : 0; g.word((x, y) => { if (!dither(x, y, on)) return g.ink; const c = picture(x, y, t), v = H - y; return v < inn * (H + 2) && !(v < off * (H + 2)) ? sets[k][1](c) : k && v >= inn * (H + 2) ? sets[k - 1][1](c) : c; }); if (inn > 0 && inn < 1) { const y = H - inn * (H + 2); g.rect(0, y - 1, W, 3, NONE); g.rect(0, y, W, 1, C.blue); } if (t > 1.2 && t < 6.3) tag(g, sets[k][0], 58, 1, C.black, 1); };
    },
  },
  {
    id: 'layer-styles', title: 'Outline, shadow, glow', tier: 'common', tools: ['image-studio', 'studio', 'vector-studio'], about: ['image', 'vector'], seconds: 7.4, best: .7,
    start: () => {
      // The word gets one effect after the other until it looks like the title of a game from 1999.
      const s = .82, near = (x: number, y: number, r: number, f: (x: number, y: number) => boolean) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && f(x + i, y + j)) return true; return false; };
      return (g, t) => { const z = 1 - (1 - s) * stay(t, .2, 7.2, .6), f = (x: number, y: number) => inWord(Math.floor((x + .5 - 58) / z + 58), Math.floor((y + .5 - 19) / z + 20 - (z < 1 ? 0 : 1) * 0 - (1 - z) * 5)), at = z === 1 ? inWord : f, out = 1 - over(t, 6, 6.7), stroke = over(t, .9, 1.2) * out, shade = over(t, 1.9, 2.4) * out, grad = over(t, 2.9, 3.6) * out, bevel = over(t, 3.9, 4.3) * out, glow = over(t, 4.8, 5.2) * out; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (at(x, y)) { const base = mix(g.ink, mix(0xffe45c, 0xff4d2e, clamp(y / 34)), dither(x, y, grad) ? 1 : 0), top = !at(x, y - 1) || !at(x - 1, y), low = !at(x, y + 1) || !at(x + 1, y); g.dot(x, y, bevel > 0 && top ? mix(base, C.white, .75 * bevel) : bevel > 0 && low ? mix(base, 0x5a0f00, .6 * bevel) : base); continue; } if (stroke > .5 && near(x, y, 1, at)) { g.dot(x, y, 0x2a1466); continue; } if (shade > .2) { const d = Math.round(3 * shade); let hit = false; for (let k = 1; k <= d + 1; k++) if (near(x - k, y - k, stroke > .5 ? 1 : 0, at)) hit = true; if (hit) { g.dot(x, y, 0x6b2bd9); continue; } } if (glow > .2 && near(x, y, 4, at) && dither(x, y, glow * (.45 + .2 * Math.sin(t * 9)))) g.dot(x, y, 0x3fe0ff); } if (bevel > .9) { const q = ((t * .9) % 1.6) * 130 - 10; for (let y = 0; y < H; y++) for (let k = 0; k < 4; k++) { const x = Math.round(q + k - y * .5); if (at(x, y)) g.dot(x, y, C.white); } } };
    },
  },
  {
    id: 'isometric', title: 'On the isometric grid', tier: 'common', tools: ['vector-studio', 'studio', 'image-studio'], about: ['vector', 'image'], seconds: 7.2, best: .5,
    start: () => (g, t) => {
      // Flat letters stand up as blocks, one after another, and the light falls on them from the left.
      const on = stay(t, .2, 7, .6), z = 1 - .22 * on; if (on > .5) for (let k = -10; k < 34; k++) for (let x = 0; x < W; x += 2) { const y = k * 6 + x * .5, w = k * 6 + 58 - x * .5; g.dot(x, y, g.faint); g.dot(x, w, g.faint); } const tall = (i: number) => Math.round((back(clamp((t - .8 - i * .3) / .5)) * (t > .8 + i * .3 ? 1 : 0) + .12 * Math.sin(t * 4 - i) * (t > 2.6 && t < 5.4 ? 1 : 0)) * 8 * (1 - over(t, 5.3 + i * .12, 5.8 + i * .12))); const at = (x: number, y: number) => letterAt(Math.floor((x + .5 - 54 * on - 58 * (1 - on)) / z + 58), Math.floor((y + .5 - 24 * on - 20 * (1 - on)) / z + 20)); for (let y = 0; y < H + 10; y++) for (let x = 0; x < W; x++) { const i = at(x, y); if (i < 0) continue; const h = tall(i), c = LAMPS[i % 4], right = at(x + 1, y) !== i, low = at(x, y + 1) !== i; if (on > .5) for (const [u, v] of [[-1, 0], [0, 1], [1, 0]]) if (at(x + u, y + v) !== i) g.dot(x + u, y + v, NONE); for (let k = 0; k < h; k++) if (right || low) g.dot(x + k, y - Math.round(k * .5), right ? mix(c, C.black, .45) : mix(c, C.black, .18)); } for (let y = 0; y < H + 10; y++) for (let x = 0; x < W; x++) { const i = at(x, y); if (i < 0) continue; const h = tall(i); g.dot(x + h, y - Math.round(h * .5), h > 0 && (at(x - 1, y) !== i || at(x, y - 1) !== i) ? mix(LAMPS[i % 4], C.white, .55) : g.ink); }
    },
  },
  {
    id: 'combine-shapes', title: 'Unite, subtract, intersect', tier: 'common', tools: ['vector-studio', 'studio', 'svg-editor'], about: ['vector'], seconds: 7.6, best: .5,
    start: () => {
      // The two O's slide over each other. One time they become one, one time the one bites into the other, one time only the middle is left.
      const ways: [string, Ink, (a: boolean, b: boolean) => boolean][] = [['UNITE', C.blue, (a, b) => a || b], ['SUBTRACT', C.red, (a, b) => a && !b], ['INTERSECT', C.gold, (a, b) => a && b], ['EXCLUDE', C.violet, (a, b) => a !== b]];
      return (g, t) => { const p = over(t, .3, 1) * (1 - over(t, 6.5, 7.3)), s = t - 1.1, k = clamp(Math.floor(s / 1.35), 0, 3), f = s < 0 ? 0 : clamp(s / 1.35 - k), meet = s < 0 || s > 5.4 ? 0 : Math.min(1, Math.sin(f * Math.PI) * 1.5), cut = s < 0 || s > 5.4 ? 0 : span(meet, .7, 1); for (const i of [0, 3, 4]) g.letter(i, mix(g.ink, g.faint, p)); const w = 12 + 5 * p, r = 12 * 0 + 17 * p, h = 20 - 3 * p, hole = 1 - p, inside = (x: number, y: number, cx: number) => { const u = Math.abs(x + .5 - cx), v = Math.abs(y + .5 - 20), q = Math.min(r, w, h), a = u - (w - q), b = v - (h - q); if (!(a <= q && b <= q && (a <= 0 || b <= 0 || a * a + b * b <= q * q))) return false; return !(u < 4 * hole && v < 12 * hole); }, gap = 12.5 + 8 * p - meet * 11; const [name, c, fn] = ways[k]; for (let y = 0; y < H; y++) for (let x = 8; x < 100; x++) { const a = inside(x, y, 49.5 - gap), b = inside(x, y, 49.5 + gap); if (!a && !b) continue; if (p > 0 && p < 1 || meet > 0 || p === 1) g.dot(x, y, NONE); const hit = fn(a, b); if (p < 1) { g.dot(x, y, g.ink); continue; } const base = mix(g.ink, c, a && b ? .85 : meet * .5); if (hit) g.dot(x, y, mix(base, c, cut)); else if ((x + y) % 3 === 0) g.dot(x, y, mix(base, g.soft, cut)); else if (!dither(x, y, cut)) g.dot(x, y, base); } if (cut > .6) tag(g, name, 49.5, 30, C.black, 1); };
    },
  },
  {
    id: 'smart-guides', title: 'Lined up', tier: 'common', tools: ['studio', 'vector-studio', 'image-studio', 'pdf-studio'], about: ['vector', 'image'], seconds: 7, best: .52,
    start: (seed) => {
      // Somebody left the letters lying about. One by one they are put back, and the guides light up when they are right.
      const off = WORD.map((_, i) => [(rnd(seed % 99, i) - .5) * 16, (rnd(i, seed % 99) - .5) * 14, (rnd(i + 5, seed % 99) - .5) * .7]);
      return (g, t) => { const mess = over(t, .2, .9), lit: number[] = []; let hand: [number, number] | null = null; WORD.forEach((_, i) => { const a = 1.3 + i * .85, p = over(t, a, a + .5), k = mess * (1 - p), [dx, dy, r] = off[i]; if (k < .004) g.letter(i, t > a && t < a + .75 ? mix(g.ink, C.blue, 1 - span(t, a + .5, a + .75)) : g.ink); else turned(g, i, r * k, p > 0 ? C.blue : g.ink, { dx: dx * k, dy: dy * k, s: 1 - .16 * k }); if (p > .85 && t < a + .8) lit.push(i); if (t > a - .15 && t < a + .7) hand = [mid(i) + dx * k + 2, 20 + dy * k + 2]; }); for (const i of lit) { const l = WORD[i]; for (let x = 0; x < W; x++) if (x % 4 < 3) for (const y of [i === 4 ? 8 : 0, 39]) g.dot(x, y, C.pink); for (let y = 0; y < H; y++) if (y % 4 < 3) for (const x of [l.x - 1, l.x + l.w]) g.dot(x, y, C.pink); } if (hand) pointer(g, hand[0], hand[1], C.red); if (t > 5.6 && t < 6.5) { const q = span(t, 5.6, 6.4); g.word((x, y) => (Math.abs(x + y * .4 - q * 140) < 4 ? mix(g.ink, C.blue, .8) : g.ink)); } };
    },
  },
  {
    id: 'gradient-stops', title: 'Pull a gradient', tier: 'common', tools: ['vector-studio', 'studio', 'image-studio'], about: ['vector', 'image'], seconds: 7, best: .5,
    start: (seed) => {
      // Two ends and a stop in the middle. Swing the line round, and the colour turns with it.
      const h = rnd(seed), cs = [hue(h, .9, .55), hue(h + .18, .95, .6), hue(h + .45, .85, .5)];
      return (g, t) => { const pull = over(t, .6, 1.5), turn = over(t, 1.9, 4.6) * Math.PI, end = over(t, 5.6, 6.5), a = turn - .25, len = 46 - 14 * Math.abs(Math.sin(a)), m = .5 + .28 * Math.sin(t * 1.6) * span(t, 1.9, 2.6) * (1 - span(t, 4.4, 5)), ux = Math.cos(a), uy = Math.sin(a), ax = 58 - ux * len, ay = 20 - uy * len * .36, bx = ax + ux * len * 2 * pull, by = ay + uy * len * .72 * pull; g.word((x, y) => { if (t < .6 || !dither(x, y, Math.min(over(t, .6, 1.3), 1 - end))) return g.ink; const X = bx - ax, Y = by - ay, L = X * X + Y * Y || 1, v = clamp(((x - ax) * X + (y - ay) * Y) / L); return v < m ? mix(cs[0], cs[1], v / m) : mix(cs[1], cs[2], (v - m) / (1 - m)); }); if (t < .55 || t > 6.1) return; g.line(ax, ay, bx, by, C.black, 3); g.line(ax, ay, bx, by, C.white); const dot = (x: number, y: number, c: Ink) => { g.disc(x, y, 4, C.black); g.disc(x, y, 3, C.white); g.disc(x, y, 2, c); }; dot(ax, ay, cs[0]); if (pull > .6) dot(ax + (bx - ax) * m, ay + (by - ay) * m, cs[1]); dot(bx, by, cs[2]); };
    },
  },
  {
    id: 'fields', title: 'Fill in the name', tier: 'common', tools: ['studio', 'pdf-studio'], about: ['pdf', 'text'], seconds: 7.2, best: .62,
    start: (seed) => {
      // Write it once with a field in it, and everybody gets a letter of their own.
      const all = ['MIRA', 'JONAS', 'ZOYA', 'ARJUN', 'LENA', 'OMAR', 'PRIYA', 'THEO'], from = seed % all.length, names = [0, 1, 2, 3].map((k) => all[(from + k * 3) % all.length]), brace = (g: Grid, x: number, y: number, c: Ink, d: 1 | -1) => { g.rect(x, y, 1, 4, c); g.rect(x, y + 6, 1, 4, c); g.rect(x - d, y + 4, 1, 2, c); g.rect(x + (d > 0 ? 1 : -1), y - 1, 1, 1, c); g.rect(x + (d > 0 ? 1 : -1), y + 10, 1, 1, c); };
      return (g, t) => { const on = stay(t, .2, 7, .5), k = Math.floor((t - 2) / 1.05), f = clamp((t - 2 - k * 1.05) / 1.05), ink = g.dark ? C.white : C.black; g.word(mix(g.ink, g.faint, on)); if (on < .3) return; const h = 36 * ease(clamp((on - .3) / .7)); g.rect(9, 20 - h / 2 - 1, 98, h + 2, NONE); g.rect(10, 20 - h / 2, 96, h, g.dark ? 0x34373d : 0xf1f3f5); if (on < 1) return; g.rect(10, 2, 96, 3, C.violet); text(g, 'HI', 16, 15, ink, 2); const name = t < 2 || k > 3 ? 'NAME' : names[k], token = t < 2 || k > 3, flip = token ? 1 : f < .16 ? f / .16 : f > .88 ? (1 - f) / .12 : 1, w = textWidth(name, 2), c = token ? C.violet : LAMPS[k % 4], x0 = 36; if (token) { for (const e of [0, 4]) { brace(g, x0 + e, 15, c, 1); brace(g, x0 + w + 12 + e, 15, c, -1); } text(g, name, x0 + 8, 15, c, 2); } else { const y = 15 + (1 - ease(flip)) * (f < .5 ? 7 : -7); if (flip > .25) { text(g, name, x0, y, c, 2); g.rect(x0, 27, w * ease(flip), 1, c); text(g, ',', x0 + w + 2, y, ink, 2); } } if (!token) for (let q = 0; q <= k; q++) { g.rect(70 + q * 8, 30, 6, 6, C.white); g.frame(70 + q * 8, 30, 6, 6, 0x8a8f98); g.rect(71 + q * 8, 32, 4, 1, LAMPS[q % 4]); g.rect(71 + q * 8, 34, 3, 1, C.grey); } };
    },
  },
  {
    id: 'sum-of-it', title: 'A sum in a table', tier: 'common', tools: ['studio', 'pdf-studio', 'image-studio'], about: ['number', 'pdf'], seconds: 7, best: .72,
    start: (seed) => {
      // Tables can count. Change one number, and the sum at the bottom follows.
      const a = 10 + seed % 30, b = 12 + (seed >> 3) % 40, c = 11 + (seed >> 6) % 30, d = c + 25;
      return (g, t) => { const on = stay(t, .2, 6.8, .5), ink = g.dark ? C.white : C.black; g.word(mix(g.ink, g.faint, on)); if (on < .2) return; const w = 100 * ease(clamp((on - .2) / .8)); g.rect(57 - w / 2, 0, w + 2, H, NONE); g.rect(58 - w / 2, 0, w, H, g.dark ? 0x2b2e33 : 0xffffff); if (on < 1) return; for (let k = 0; k <= 4; k++) g.rect(8, k * 10 - (k === 4 ? 1 : 0), 100, 1, g.soft); for (const x of [8, 20, 62, 107]) g.rect(x, 0, 1, H, g.soft); g.rect(9, 1, 11, 38, (x, y) => (y % 10 === 0 ? g.soft : g.dark ? 0x3a3e45 : 0xe9ecef)); for (let k = 0; k < 4; k++) text(g, String(k + 1), 13, 3 + k * 10, g.soft); const third = t < 4 ? c : t < 4.5 ? (Math.floor(t * 8) % 2 ? d : c) : d, vals = [a, b, third]; vals.forEach((v, k) => { const p = t > .9 + k * .3; g.rect(24, 4 + k * 10, 20 + (k * 7) % 11, 3, LAMPS[k]); if (p) text(g, String(v), 90, 3 + k * 10, k === 2 && t > 4 ? C.red : ink); }); const box = t > 4 && t < 4.6 ? 2 : 3; g.frame(62, box * 10, 46, 10, C.green); g.frame(63, box * 10 + 1, 44, 8, C.green); const f = '=SUM(B1:B3)'.slice(0, Math.max(0, Math.floor((t - 2) * 13))); text(g, 'SUM', 24, 33, ink); if (t < 3.1) { let x = 66; for (const ch of f) { if (ch === '(' || ch === ')') { g.rect(x + (ch === '(' ? 0 : 1), 33, 1, 5, C.green); g.dot(x + (ch === '(' ? 1 : 0), 32, C.green); g.dot(x + (ch === '(' ? 1 : 0), 38, C.green); x += 3; } else { text(g, ch, x, 33, C.green); x += textWidth(ch) + (ch === ':' ? 0 : 1); } } } else { const goal = a + b + third, p = t < 4.5 ? span(t, 3.1, 3.7) : 1, prev = a + b + c; const v = t < 4 ? goal * p : prev + (goal - prev) * span(t, 4.5, 5); text(g, String(Math.round(v)), 90, 33, C.green); if (t < 4 || t > 4.5 && t < 5) for (let k = 0; k < 3; k++) { const q = (t * 2.4 + k / 3) % 1; g.dot(104, 5 + k * 10 + (28 - k * 10) * q, C.gold); } } };
    },
  },
  {
    id: 'code-and-picture', title: 'Code on the left, picture on the right', tier: 'common', tools: ['svg-editor'], about: ['vector', 'dev'], seconds: 7.4, best: .66,
    start: () => {
      // Every line of code that is typed shows up as a shape at once.
      const lines: [string, Ink][] = [['<SUN R="6"/>', C.gold], ['<HILL/>', C.green], ['<HOUSE/>', C.red], ['<TREE X="9"/>', C.leaf]];
      return (g, t) => { const on = stay(t, .2, 7.2, .5), ink = g.dark ? C.white : C.black; g.word(mix(g.ink, g.faint, on)); if (on < .2) return; const h = H * ease(clamp((on - .2) / .8)); g.rect(0, 20 - h / 2, W, h, NONE); g.rect(0, 20 - h / 2, 60, h, 0x1c1f26); g.rect(62, 20 - h / 2, 54, h, mix(0x9bdcff, 0xe8f8ff, .3)); if (on < 1) return; lines.forEach(([s, c], k) => { const n = Math.floor((t - .9 - k * 1.05) * 18); if (n <= 0) return; const z = s.slice(0, n); let x = 4; for (const ch of z) { const w = textWidth(ch); text(g, ch, x, 3 + k * 9, '<>/="'.includes(ch) ? C.grey : c); x += w + (ch === ' ' ? 0 : 1); } if (n < s.length + 3 && frameOf(t, 5) % 2) g.rect(x, 3 + k * 9, 1, 5, C.white); }); const pop = (k: number) => { const a = 1.55 + k * 1.05; return t > a ? back(span(t, a, a + .3)) : 0; }; const clip = (x: number, y: number, c: Ink) => { if (x >= 62) g.dot(x, y, c); }; const s0 = pop(0), s1 = pop(1), s2 = pop(2), s3 = pop(3); if (s0) { g.disc(102, 10, 6 * s0, C.gold); for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + t; g.line(102 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, 102 + Math.cos(a) * 9.5, 10 + Math.sin(a) * 9.5, C.gold); } } if (s1) for (let x = 62; x < W; x++) { const y = 40 - (12 + Math.sin(x * .09) * 3) * s1; for (let j = Math.round(y); j < H; j++) clip(x, j, j < y + 1.5 ? C.leaf : C.green); } if (s2) { const w = 14 * s2, b = 31; g.rect(82 - w / 2, b - 11 * s2, w, 11 * s2, 0xfff1d6); for (let j = 0; j < 7 * s2; j++) g.rect(82 - j * 1.35 - 1, b - 11 * s2 - 7 * s2 + j, j * 2.7 + 2, 1, C.red); if (s2 === 1) { g.rect(80, b - 6, 4, 6, 0x7a4a2b); g.rect(76, b - 9, 3, 3, C.blue); g.rect(85, b - 9, 3, 3, C.blue); } } if (s3) { g.rect(69, 32 - 7 * s3, 2, 7 * s3, 0x7a4a2b); for (let j = 0; j < 13 * s3; j++) g.rect(70 - j * .4 - .5, 27 - 13 * s3 + j, j * .8 + 1.5, 1, C.leaf); } void ink; };
    },
  },
];
