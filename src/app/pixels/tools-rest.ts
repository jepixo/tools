import { back, bounce, C, clamp, dither, H, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Sprite } from './grid';
import { bright, coin, cross, frameOf, mid, over, paper, ring, round, small, stay, tag, TAU, text, textWidth, tick } from './kit';

/** One for every text, developer, calculator, student and everyday tool. */
const CAKE: Sprite = ['..................', '.wwwwwwwwwwwwwwww.', 'wwpwwwpwwwpwwwpwww', 'pppppppppppppppppp', 'bbbbbbbbbbbbbbbbbb', 'pppppppppppppppppp', 'bbbbbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbbbbb'];
const leafy = (g: Grid, x: number, y: number, d: number, s: number) => { for (let k = 0; k < 7 * s; k++) { const w = Math.round(Math.sin((k + 1) / (7 * s + 1) * Math.PI) * 3 * s); g.rect(x + d * k, y - k * .35 - w / 2, 1, w, k % 3 ? C.green : C.leaf); } };

export const REST: Act[] = [
  // Text.
  {
    id: 'shift-key', title: 'tOOlS', tier: 'common', tools: ['case-converter'], about: ['text'], seconds: 5.4,
    start: () => (g, t) => {
      // Large letters turn small and the small one large, and back.
      const press = (a: number) => (t > a && t < a + .22 ? 1 : 0), k = over(t, .9, 1.3) - over(t, 2.2, 2.6) + over(t, 3.1, 3.5) - over(t, 4.2, 4.6), down = press(.8) || press(2.1) || press(3) || press(4.1), on = stay(t, .2, 5.1, .3); WORD.forEach((_, i) => { const s = i === 4 ? 1 + .25 * k : 1 - .36 * k; if (i === 4) { g.letter(4, mix(g.ink, C.red, k), { sy: s, foot: 1 }); } else g.letter(i, mix(g.ink, C.blue, k), { sx: 1 - .2 * k, sy: s, foot: 1 }); });
      const y = 41 - 14 * on + down * 2; if (on > 0) { g.rect(40, y - 1, 37, 16, NONE); g.rect(41, y, 35, 12, g.dark ? C.white : 0xe8e8e8); g.rect(41, y + 10, 35, 3 - down * 2, 0x9a9a9a); text(g, 'SHIFT', 52, y + 3, C.black); for (let j = 0; j < 4; j++) g.rect(47 - j, y + 3 + j, j * 2 + 1, 1, C.red); g.rect(46, y + 6, 3, 3, C.red); }
    },
  },
  {
    id: 'squeegee', title: 'Wiped clean', tier: 'common', tools: ['clean-text'], about: ['text'], seconds: 5.8,
    start: (seed) => {
      const spots = Array.from({ length: 34 }, (_, k) => [rnd(k, seed) * W, rnd(k, seed + 5) * H, 1 + rnd(k, seed + 9) * 2.6, k]);
      return (g, t) => { const dirt = over(t, .1, 1.1), x = -14 + span(t, 1.7, 4.1) * 170; g.word((u, v) => { const d = u - x; return d < 0 && d > -26 && (Math.floor(d * .5 + v * .5) % 9 === 0) ? C.white : g.ink; }); for (const [a, b, r, k] of spots) if (k / 34 < dirt && a > x + 5) { g.disc(a, b, r, k % 3 ? C.brown : C.leaf); if (k % 4 === 0) g.rect(a - 5, b, 10, 1, C.brown); } if (x > -13 && x < W + 14) { for (let k = 0; k < 9; k++) { const a = x + 7 + rnd(k, frameOf(t, 9)) * 9, b = rnd(k, 4) * H; g.disc(a, b, 1.5 + rnd(k) * 2, C.sky); g.dot(a - 1, b - 1, C.white); } g.rect(x - 1, 0, 9, H, NONE); g.rect(x, 0, 3, H, C.black); g.rect(x + 3, 0, 4, H, C.blue); g.rect(x - 14, 17, 14, 6, NONE); g.rect(x - 14, 18, 14, 4, C.red); } };
    },
  },
  {
    id: 'sorted-lines', title: 'In order', tier: 'common', tools: ['line-tools'], about: ['text'], seconds: 6,
    start: (seed) => {
      // The five rows of the word slide apart, get lines of different length, and are sorted.
      const len = [62, 104, 38, 88, 50].map((v, k) => v + Math.floor(rnd(k, seed) * 9)), order = [0, 1, 2, 3, 4].sort((a, b) => len[a] - len[b]);
      return (g, t) => { const p = over(t, .3, 1) * (1 - over(t, 4.7, 5.5)), sort = over(t, 1.7, 2.9) * (1 - over(t, 4.2, 4.9)); for (let k = 0; k < 5; k++) { const to = order.indexOf(k), y = Math.round((k + (to - k) * sort) * 8), gap = p > .5 ? 1 : 0; for (let x = 0; x < W; x++) for (let j = 0; j < 8 - gap; j++) { const l = letterAt(x, k * 8 + j) >= 0, bar = x < len[k], use = dither(x, j, p) ? bar : l; if (use) g.dot(x, y + j, dither(x, j, p) ? LAMPS[k % 4] : g.ink); } if (p === 1) text(g, `${(sort > .5 ? to : k) + 1}`, 3, y + 1, k % 4 === 1 ? C.white : C.black); } };
    },
  },
  {
    id: 'four-for-three', title: 'Three in, four out', tier: 'common', tools: ['base64-encode-and-decode'], about: ['text', 'dev'], seconds: 6,
    start: () => {
      const code = 'VE9PTHM=', cell = W / 8;
      return (g, t) => WORD.concat().length && [...code].forEach((c, k) => {
        // Strip by strip the word is swapped for its own Base64, and swapped back.
        const p = over(t, .4 + k * .17, .75 + k * .17) * (1 - over(t, 4 + k * .15, 4.35 + k * .15)), x0 = Math.round(k * cell), w = Math.round((k + 1) * cell) - x0, y0 = Math.round(H * p); for (let y = 0; y < H; y++) for (let x = x0; x < x0 + w; x++) if (y >= y0 && letterAt(x, y) >= 0) g.dot(x, y, g.ink); if (p > 0) { const y = y0 - H, hc = LAMPS[k % 4], cw = textWidth(c, 2); g.rect(x0, y, w - 1, H, NONE); g.rect(x0, y + 6, w - 1, 28, hc); text(g, c, x0 + (w - 1 - cw) / 2, y + 15, bright(hc) ? C.black : C.white, 2); if (p < 1) g.rect(x0, y0, w, 1, C.gold); }
      });
    },
  },
  {
    id: 'chain-link', title: 'Links', tier: 'common', tools: ['url-encode-and-decode'], about: ['text', 'dev'], seconds: 6,
    start: () => (g, t) => {
      // The two O's let go of the word, become the links of a chain, and hook into each other.
      const p = over(t, .3, 1.3) * (1 - over(t, 4.6, 5.7)), near = over(t, 1.4, 2) * (1 - over(t, 4.2, 4.7)); g.word((x) => mix(g.ink, g.faint, p) + 0 * x, [1, 2]); const at = (s: number) => 49.5 + s * (12.5 + 8 * p - 9 * near + (t > 2 && t < 2.3 ? Math.sin((t - 2) * 20) : 0)), size = [12 + 4 * p, 20 - 10 * p, 9 * p], hole = [4 + 6 * p, 12 - 8 * p, 4 * p]; if (p === 0) { g.letter(1); g.letter(2); return; } ring(g, at(-1), 20, size, hole, mix(g.ink, C.blue, p)); ring(g, at(1), 20, size, hole, (x, y) => (near > .6 && x < 52 && y < 20 && g.get(x, y) !== NONE && g.get(x, y) !== g.ink ? g.get(x, y) : mix(g.ink, C.green, p))); if (t > 2.4 && t < 4.3) { const s = t < 3.3 ? 'A%20B' : 'A B'; tag(g, s, 100, 1, t < 3.3 ? C.red : C.green, 1); }
    },
  },
  // Developer.
  {
    id: 'blender', title: 'Into the blender', tier: 'common', tools: ['hash-generator'], about: ['dev'], seconds: 6.2,
    start: (seed) => {
      const HEX = '0123456789ABCDEF';
      return (g, t) => { const p = over(t, .4, 1.6), out_ = over(t, 4.6, 5.7), mixed = p * (1 - out_), spin = t * 14; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const n = rnd(x >> 1, (y >> 1) + seed), a = n * TAU + spin * (.6 + n), r = 4 + rnd(x >> 1, y >> 1) * 13, u = 58 + Math.cos(a) * r * 1.5, v = 20 + Math.sin(a) * r, m = clamp(mixed * 1.5 - rnd(y >> 1, x >> 1) * .5); if (m === 0) g.dot(x, y, g.ink); else if (((x ^ y) & 1) === 0 || m < .5) { const done = t > 3 && t < 4.7; if (!done) g.dot(x + (u - x) * m, y + (v - y) * m, mix(g.ink, LAMPS[letterAt(x, y) % 4], m)); } }
        if (t > 3 && t < 4.7) { const s = Array.from({ length: 24 }, (_, k) => HEX[Math.floor(rnd(k, t < 3.6 + k * .03 ? frameOf(t, 16) : seed) * 16)]); s.forEach((c, k) => text(g, c, 4 + (k % 12) * 9.3, 8 + Math.floor(k / 12) * 15, LAMPS[k % 4], 2)); } };
    },
  },
  {
    id: 'one-of-a-kind', title: 'One of a kind', tier: 'common', tools: ['uuid-generator'], about: ['dev'], seconds: 5.8,
    start: (seed) => {
      const HEX = '0123456789ABCDEF';
      return (g, t) => WORD.forEach((l, i) => { // Every letter spins like a reel and stops at a part of an ID that nothing else in the world has.
        const p = over(t, .3 + i * .12, .6 + i * .12) * (1 - over(t, 4.5 + i * .12, 4.9 + i * .12)); g.letter(i, g.ink, { sx: 1 - p }); if (p <= .1) return; const w = l.w * p, x = mid(i) - w / 2; g.rect(x, 0, w, H, g.dark ? 0x3a3a3a : 0xe6e6e6); g.rect(x, 0, w, 1, LAMPS[i % 4]); g.rect(x, 39, w, 1, LAMPS[i % 4]); if (p < 1) return; const stop = 1.4 + i * .4, roll = t < stop, off = roll ? Math.floor(t * 60) % 12 : 0, cols = i === 3 ? 1 : 2; for (let r = -1; r < 4; r++) for (let c = 0; c < cols; c++) { const y = 2 + r * 13 + off; if (y < 1 || y > 28) continue; text(g, HEX[Math.floor(rnd(r * 9 + c + i * 31, roll ? frameOf(t, 14) : seed) * 16)], mid(i) - (cols * 8 - 2) / 2 + c * 8, y, roll ? g.soft : LAMPS[i % 4], 2); } });
    },
  },
  {
    id: 'ticket', title: 'Three-part ticket', tier: 'common', tools: ['jwt-decoder'], about: ['dev'], seconds: 6,
    start: () => (g, t) => {
      // A token is a ticket in three parts: header, payload, signature. The last one is checked.
      const come = over(t, .2, .9), tear = over(t, 1.4, 1.8) * (1 - over(t, 4, 4.4)), gone = over(t, 4.8, 5.6), parts = [[0, 34, C.red, 'HEAD'], [36, 44, C.violet, 'DATA'], [82, 34, C.blue, 'SIGN']] as const; g.word((x, y) => (y < 40 * come && !dither(x, y, gone) ? NONE : g.ink)); parts.forEach(([x0, w, c, s], k) => { const dx = 0, dy = [2, -2, 2][k] * tear; for (let y = 0; y < 40 * come; y++) for (let x = x0; x < x0 + w; x++) { if (dither(x, y, gone)) continue; const notch = Math.hypot(k === 0 ? x : 99, y - 20) < 4 || Math.hypot(k === 2 ? x - 115 : 99, y - 20) < 4; if (notch) continue; const l = letterAt(x, y) >= 0; g.dot(x + dx, y + dy, l ? c : mix(c, g.dark ? 0x252525 : 0xffffff, .72)); } if (come === 1 && gone === 0) tag(g, s, x0 + w / 2, 15 + dy, C.black, 1); if (k && come === 1 && gone < .5) for (let y = 1; y < 40; y += 4) g.rect(x0 - 2, y, 1, 2, g.soft); }); if (t > 2.4 && t < 4.5) tick(g, 91, 24, C.green, 2);
    },
  },
  {
    id: 'clock-hands', title: 'Round the clock', tier: 'common', tools: ['timestamp-converter'], about: ['dev', 'number'], seconds: 6,
    start: () => (g, t) => {
      const p = over(t, .3, 1.1) * (1 - over(t, 4.7, 5.6)), n = 1798761600 + Math.floor(over(t, 1.2, 4.6) * 31536000), v = over(t, 1.1, 4.7) * TAU; g.word((_x, _y) => mix(g.ink, g.faint, p), [1, 2]); for (const i of [1, 2]) { round(g, i, p, 12, 9.5, mix(g.ink, i === 1 ? C.blue : C.red, p)); if (p === 1) { for (let k = 0; k < 12; k += 3) g.rect(mid(i) + Math.cos(k / 12 * TAU) * 8 - .5, 20 + Math.sin(k / 12 * TAU) * 8 - .5, 1, 1, g.ink); const a = v * (i === 1 ? 6 : 14) - TAU / 4, b = v * (i === 1 ? .5 : 14 / 12) - TAU / 4; g.line(mid(i), 20, mid(i) + Math.cos(a) * 8, 20 + Math.sin(a) * 8, g.ink); g.line(mid(i), 20, mid(i) + Math.cos(b) * 5, 20 + Math.sin(b) * 5, C.gold, 2); } } const up = stay(t, 1.1, 4.8, .25); if (up > 0) { const y = 41 - 8 * up; g.rect(36, y - 1, 45, 10, NONE); text(g, `${n}`, 39, y + 1, C.green); }
    },
  },
  {
    id: 'pattern', title: 'It matches', tier: 'common', tools: ['regex-tester'], about: ['dev', 'text'], seconds: 5.8,
    start: () => (g, t) => {
      // O, one or more of them: the pattern walks along the word until it fits.
      const n = clamp(Math.floor((t - 1) / .4), -1, 4), hit = t > 2.3 && t < 5.1, p = stay(t, .2, 5.5, .3), pulse = hit ? Math.abs(Math.sin((t - 2.3) * 4)) : 0; WORD.forEach((_, i) => g.letter(i, hit && (i === 1 || i === 2) ? mix(C.green, C.gold, pulse * .5) : mix(g.ink, g.soft, p))); if (t > 1 && t < 2.6) { const l = WORD[clamp(n, 0, 4)]; g.frame(l.x, 0, l.w, H, [1, 2].includes(n) ? C.green : C.red); g.frame(l.x + 1, 1, l.w - 2, H - 2, [1, 2].includes(n) ? C.green : C.red); } if (hit) { g.frame(24, 0, 51, H, C.gold); g.frame(25, 1, 49, H - 2, NONE); } if (p > .1) { const s = '/O+/G'.slice(0, clamp(Math.floor((t - .3) * 8), 0, 5)); if (s) tag(g, s, 49.5, 14, C.black, 1, p); }
    },
  },
  {
    id: 'red-green', title: 'Plus and minus', tier: 'common', tools: ['text-diff'], about: ['text', 'dev'], seconds: 6,
    start: () => (g, t) => {
      // One line taken out, one put in: tolls becomes tools.
      const p = stay(t, .3, 5.6, .6), pick = over(t, 2.7, 3.4), k = 1 - .52 * p, topY = 0; if (p === 0) { g.word(); return; } const y2 = 21 * p + (0 - 21 * p) * 0; void topY;
      const bad = [0, 1, 3, 3, 4]; if (p > .2) { g.rect(0, 0, W, 19, (x, y) => (dither(x, y, p) ? mix(C.red, g.dark ? 0x252525 : 0xffffff, .72) : NONE)); let x = 14; bad.forEach((l) => { const w = WORD[l].w * .72; g.letter(l, l === 3 && x > 48 && x < 62 && false ? C.red : C.red, { sx: .72, sy: .4, foot: 0, dx: x + w / 2 - mid(l), dy: 1.5 }); x += w + 2; }); g.rect(3, 9, 7, 2, C.red); if (pick > 0) g.rect(12, 9, 96 * pick, 2, g.ink); }
      if (p > .8) g.rect(0, 20, W, 20, mix(C.green, g.dark ? 0x252525 : 0xffffff, .72)); WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.green, p), { sx: 1 - .28 * p, sy: k, foot: 1, dx: (12 + 58 * .82 - 58 + (mid(i) - 58) * -.2) * p, dy: -1 * p + (y2 - y2) })); if (p > .8) { g.rect(3, 29, 7, 2, C.green); g.rect(5.5, 26.5, 2, 7, C.green); }
    },
  },
  {
    id: 'braces-commas', title: 'Braces to commas', tier: 'common', tools: ['json-and-csv-converter'], about: ['dev'], seconds: 6,
    start: () => (g, t) => {
      // On the left it is an object, on the right a table, and the letters go through the wall between them.
      const on = stay(t, .2, 5.7, .6), x = 58 + Math.sin(over(t, 1.2, 4.6) * TAU) * 46; g.word((u, v) => (!dither(u, v, on) ? g.ink : u < x ? C.blue : (u - Math.floor(x)) % 12 === 0 || v % 8 === 7 ? NONE : C.green)); if (on > .8) { g.rect(x - 4, 0, 9, H, NONE); g.rect(x - 1, 0, 3, H, C.gold); if (x > 16) text(g, '{', x - 14, 13, C.white, 3, true); if (x < 98) { text(g, ',', x + 7, 0, C.white); for (const y of [9, 19, 29]) g.rect(x + 7, y, 6, 3, C.white); } }
    },
  },
  {
    id: 'can-you-read-it', title: 'Can you read this?', tier: 'common', tools: ['color-contrast-checker'], about: ['dev', 'image'], seconds: 6,
    start: () => (g, t) => {
      // The background of each letter comes closer and closer to its colour, until it fails.
      const on = stay(t, .2, 5.7, .4), v = over(t, 1, 2.6) - over(t, 3.2, 4.8), bg = mix(g.dark ? 0x111111 : 0xffffff, g.dark ? 0x9c9c9c : 0x4a4a4a, v), r = (21 - 19.4 * v), ok = r >= 4.5; g.rect(0, 0, W, H, (x, y) => (dither(x, y, on) ? bg : NONE)); g.word(); const s = `${r.toFixed(1)}:1`; if (on === 1) { tag(g, s, 45, 11, ok ? C.green : C.red, 2); g.rect(84, 10, 21, 20, NONE); g.rect(85, 11, 19, 18, ok ? C.green : C.red); if (ok) text(g, r > 7 ? 'AAA' : 'AA', 95 - textWidth(r > 7 ? 'AAA' : 'AA') / 2, 17, C.black); else cross(g, 88, 14, C.white, 2); }
    },
  },
  // Calculators.
  {
    id: 'percent', title: 'Per cent', tier: 'common', tools: ['percentage-calculator'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      // The O's shrink into the two rings of a percent sign, and the word fills up to the number.
      const p = over(t, .3, 1.1) * (1 - over(t, 4.8, 5.6)), v = over(t, 1.2, 2.3) * .75 + over(t, 2.7, 3.4) * .25, y = 40 - 40 * v; const c = (_x: number, u: number) => (p < 1 ? g.ink : u >= y ? C.green : g.faint); g.word(c, [1, 2]); if (p < 1 && p > 0) g.word((_x, _y) => mix(g.ink, g.faint, t < 2 ? p : 0), [1, 2]); for (const [i, dx, dy] of [[1, 2, -10], [2, -2, 10]] as const) { const cx = mid(i) + dx * p, w = 12 - 4 * p, h = 20 - 12 * p; ring(g, cx, 20 + dy * p, [w, h, 7 * p], [4 - .5 * p, 12 - 8.5 * p, 3.5 * p], mix(g.ink, C.blue, p)); } if (p > .2) g.line(36 + 27 * (1 - p) * .5, 39, 36 + 28 * p, 39 - 38 * p, C.red, 4); if (p === 1) tag(g, `${Math.round(v * 100)}`, 98, 0, v === 1 ? C.green : C.black, 1);
    },
  },
  {
    id: 'home-loan', title: 'Month by month', tier: 'common', tools: ['emi-calculator'], about: ['number'], seconds: 6.4,
    start: () => (g, t) => {
      // An O is a house. Coins go in every month, and floor by floor it is yours.
      const p = over(t, .2, .9) * (1 - over(t, 5.5, 6.2)), n = clamp(Math.floor((t - 1.2) / .42), 0, 8), paid = n / 8; g.word(mix(g.ink, g.faint, p * .8), [2]); g.letter(2, (x, y) => (40 - (y - 0) <= paid * 40 && p === 1 ? (y > 28 && x > 58 && x < 66 ? NONE : C.green) : mix(g.ink, C.gold, p * .6)), { sy: 1 - .38 * p }); if (p > .3) { for (let j = 0; j < 14 * p; j++) g.rect(62 - j * 1.25 - 1, 3 + j + (1 - p) * 8, j * 2.5 + 2, 1, paid === 1 ? C.green : C.red); g.rect(69, 3, 4, 7 * p, C.wine); if (p === 1) { g.rect(58, 28, 8, 12, C.brown); g.dot(64, 34, C.gold); } if (paid === 1) for (let k = 0; k < 3; k++) { const f = (t + k / 3) % 1; g.disc(71 + f * 5, 2 - f * 6 + 2, 1 + f * 1.5, g.soft); } } if (t > 1 && t < 4.7) { const f = ((t - 1.2) % .42) / .42, from = n % 2 ? 6 : 110; const x = from + (62 - from) * f, y = 16 - Math.sin(f * Math.PI) * 12 + f * 8; if (t > 1.2) coin(g, x, y, t * 12); }
    },
  },
  {
    id: 'receipt', title: 'Plus tax', tier: 'common', tools: ['gst-calculator'], about: ['number'], seconds: 6.2,
    start: () => (g, t) => {
      const p = over(t, .3, 2.4), end = into(span(t, 4.7, 5.4)), len = 42 * p, y0 = -4 - end * 50, rows = [['TEA', '20'], ['PEN', '80'], ['GST', '18']]; g.word(); const x0 = 28; if (p > 0 && end < 1) { const top = Math.round(y0 - 42 + len + 4); g.rect(x0 - 1, 0, 60, Math.max(0, top + 42), NONE); g.rect(x0, Math.max(0, top), 58, Math.max(0, Math.min(41, top + 41)), paper(g)); for (let k = 0; k < 58; k += 4) { g.rect(x0 + k, top + 41, 2, 1, paper(g)); } rows.forEach(([a, b], k) => { const y = top + 5 + k * 8; if (y < -5) return; const c = k === 2 ? C.red : C.black; text(g, a, x0 + 4, y, c); text(g, b, x0 + 54 - textWidth(b), y, c); }); const y = top + 28; g.rect(x0 + 4, y, 50, 1, C.black); text(g, '₹', x0 + 4, y + 3, C.leaf, 1); text(g, '118', x0 + 54 - textWidth('118', 1), y + 3, C.leaf); if (t < 2.4) g.rect(x0 - 4, 0, 66, 2, frameOf(t, 14) % 2 ? C.gold : g.soft); }
    },
  },
  {
    id: 'birthday', title: 'One year older', tier: 'common', tools: ['age-and-date-difference'], about: ['number'], seconds: 6.4,
    start: (seed) => (g, t) => {
      const p = back(span(t, .2, .8)) * (1 - over(t, 5.6, 6.1)), blow = t > 3.2, age = 1 + Math.floor(rnd(seed) * 8); g.word((_x, y) => (y > 41 - 17 * clamp(p) ? NONE : mix(g.ink, g.faint, .4 * stay(t, .3, 6.2, .4)))); if (p > .02) { const y = 42 - 18 * p; g.rect(29, y - 1, 58, 20, NONE); for (let k = 0; k < 3; k++) g.sprite(CAKE, 31 + k * 18, y, { w: C.white, p: C.pink, b: 0xe0b07a }, { scale: 1 }); g.rect(31, y + 8, 54, 9, (x, v) => ((v - Math.round(y)) % 5 === 1 ? C.pink : (x + v) % 9 === 0 ? LAMPS[x % 4] : 0xf2d3a8)); for (let k = 0; k < Math.min(8, age); k++) { const x = 36 + k * 6, lit = Math.floor((t - 1) / .18) >= k && !(blow && t > 3.2 + k * .05); g.rect(x - 1, y - 10, 4, 11, NONE); g.rect(x, y - 7, 2, 8, LAMPS[k % 4]); if (lit) { g.rect(x, y - 10 - (frameOf(t, 9) + k) % 2, 2, 3, C.gold); g.dot(x, y - 9, C.orange); } else if (blow && t < 4.4) g.dot(x + Math.sin(t * 8 + k), y - 9 - (t - 3.2) * 12, g.soft); } } if (t > 3.4 && t < 5.7) for (let k = 0; k < 40; k++) { const f = t - 3.4 - rnd(k) * .5; if (f > 0) g.rect(rnd(k, 2) * W, -3 + f * 26 * (.7 + rnd(k, 3) * .6), 2, 2 - (frameOf(t + k, 8) % 2), LAMPS[k % 4]); }
    },
  },
  {
    id: 'tape-measure', title: 'Tape measure', tier: 'common', tools: ['unit-converter'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      const p = out(span(t, .4, 2.2)) * (1 - into(span(t, 4.4, 5))), inch = t > 3, x1 = 14 + 101 * p, up = stay(t, .1, 5.5, .3), y = 41 - 15 * up; g.word((_x, yy) => (yy > y - 2 && up > 0 ? NONE : g.ink)); if (up <= 0) return; g.rect(14, y + 2, Math.max(0, x1 - 14), 10, C.gold); const step = inch ? 13 : 5; for (let k = 0; k * step < x1 - 16; k++) { const big = inch || k % 5 === 0; g.rect(15 + k * step, y + 2, 1, big ? 5 : 3, C.black); if (big && k && 15 + k * step + 4 < x1) text(g, `${inch ? k : k}`, 17 + k * step - (inch ? 0 : 9), y + 6, inch ? C.red : C.black); if (inch) for (const q of [3, 6, 9]) if (k * step + q < x1 - 16) g.rect(15 + k * step + q, y + 2, 1, q === 6 ? 3 : 2, C.black); } g.rect(x1 - 1, y + 1, 2, 13, C.grey); g.rect(0, y - 1, 15, 17, NONE); g.rect(0, y, 14, 15, C.red); g.disc(6.5, y + 7, 4, C.white); g.disc(6.5, y + 7, 2, C.black); if (t > 1.8 && t < 4.4) tag(g, inch ? '11.4IN' : '29CM', 58, 6, inch ? C.red : C.black, 2);
    },
  },
  {
    id: 'in-words', title: 'In words', tier: 'common', tools: ['number-to-words'], about: ['number', 'text'], seconds: 6.2,
    start: () => (g, t) => {
      // Counts to a thousand, and says it.
      const on = over(t, .2, .7) * (1 - over(t, 5.3, 6)), say = [['1', 'ONE'], ['12', 'TWELVE'], ['100', 'HUNDRED'], ['1000', 'THOUSAND']], n = clamp(Math.floor((t - .7) / 1.12), 0, 3), q = ((t - .7) % 1.12) / 1.12, [a, b] = say[n]; g.word((x, y) => (dither(x, y, on) ? NONE : g.ink)); if (on < .9) return; const flip = span(q, .3, .5), w = flip > .5, k = Math.abs(1 - flip * 2), s = w ? b : a, sc = w ? (b.length > 7 ? 3 : b.length > 5 ? 3 : 4) : 6, tw = textWidth(s, sc), h = 5 * sc; const fake: [number, number, number, number][] = []; text({ rect: (x: number, y: number, u: number, v: number) => fake.push([x, y, u, v]) } as unknown as Grid, s, 58 - tw / 2, 20 - h / 2, 0, sc); for (const [x, y, u, v] of fake) g.rect(x, 20 + (y - 20) * k, u, Math.max(1, v * k), w ? C.blue : C.gold);
    },
  },
  {
    id: 'money-plant', title: 'Money plant', tier: 'common', tools: ['sip-calculator'], about: ['number'], seconds: 6.4,
    start: () => (g, t) => {
      // A little water every month. The L is the stem, and leaves and coins come out of it.
      const p = stay(t, .3, 6, .5), up = over(t, .8, 4.2) * (1 - over(t, 5.3, 6)), pour = t > .7 && t < 4.4; g.word(mix(g.ink, g.faint, p * .6), [3]); g.letter(3, mix(g.ink, C.leaf, p)); for (let k = 0; k < 7; k++) { const s = clamp(up * 8 - k); if (s > 0) { const y = 33 - k * 4.8, d = k % 2 ? 1 : -1; leafy(g, d > 0 ? 83 : 75, y, d, s * 1.1); if (s === 1 && up > .5 + k * .06) coin(g, (d > 0 ? 92 : 65), y - 3, t * 3 + k); } } if (pour) { const x = 40, y = 4 + Math.sin(t * 3); g.rect(x - 11, y - 1, 26, 13, NONE); g.rect(x - 8, y, 13, 11, C.blue); g.rect(x - 11, y + 2, 3, 6, C.blue); g.rect(x - 9, y + 3, 1, 4, NONE); g.line(x + 5, y + 8, x + 13, y + 2, C.blue, 2); for (let k = 0; k < 7; k++) { const f = (t * 1.5 + k / 7) % 1; g.rect(x + 14 + f * 20, y + 2 + f * f * 32, 1, 2, C.sky); } }
    },
  },
  {
    id: 'doubling', title: 'It doubles', tier: 'common', tools: ['compound-interest'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      const n = [1, 2, 4, 8, 16, 32], k = clamp(Math.floor((t - .6) / .6), -1, 5), on = stay(t, .2, 5.7, .4), away = into(span(t, 4.7, 5.6)); g.word(mix(g.ink, g.faint, on * .7)); if (k < 0) return; const many = n[k], fresh = n[Math.max(0, k - 1)]; for (let i = 0; i < many; i++) { const col = i % 11, row = Math.floor(i / 11), x = 8 + col * 10, y = 34 - row * 11, p = i < fresh && k > 0 ? 1 : bounce(span(t - .6 - k * .6, 0, .45)); coin(g, x, y - (1 - p) * 40 + away * (60 + col * 3), i < fresh ? 0 : (1 - p) * 8); } if (away === 0) tag(g, `X${many}`, 100, 2, C.black, 1);
    },
  },
  {
    id: 'price-tag', title: 'Half price', tier: 'common', tools: ['discount-calculator'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      // A price tag swings from the second O, and the price on it drops.
      const come = bounce(span(t, .3, 1)) * (1 - into(span(t, 4.9, 5.4))), a = Math.sin(t * 5) * Math.exp(-(t - 1) * .7) * .5 * (t > .9 ? 1 : 0) + (t > 2.2 ? Math.sin((t - 2.2) * 9) * Math.exp(-(t - 2.2) * 2) * .4 : 0), sale = t > 2.2; g.word(); const ax = 62, ay = 4 - (1 - come) * 44; if (come <= .02) return; const cos = Math.cos(a), sin = Math.sin(a), c = sale ? C.red : C.gold; for (let y = -4; y < 46; y++) for (let x = 20; x < 105; x++) { const u = (x - ax) * cos + (y - ay) * sin, v = (y - ay) * cos - (x - ax) * sin; const w = v < 6 ? 4 + v * 2 : 17, inn = v >= -1 && v <= 31 && Math.abs(u) <= w; if (inn) g.dot(x, y, NONE); if (v >= 0 && v <= 30 && Math.abs(u) <= w - 1 && Math.hypot(u, v - 4) > 2) g.dot(x, y, c); } const cx = ax - sin * 19, cy = ay + cos * 18, s = sale ? '50%' : '100'; text(g, s, cx - textWidth(s, 2) / 2, cy - 5, sale ? C.white : C.black, 2); if (sale && t < 2.6) for (let k = 0; k < 10; k++) { const d = k / 10 * TAU, r = 18 + (t - 2.2) * 50; g.rect(cx + Math.cos(d) * r, cy + Math.sin(d) * r, 2, 2, C.gold); }
    },
  },
  {
    id: 'weighing-scale', title: 'On the scale', tier: 'common', tools: ['bmi-calculator'], about: ['number'], seconds: 5.8,
    start: () => (g, t) => {
      // The word steps on the scale. It gives a little, and the needle settles.
      const up = stay(t, .2, 5.4, .4), on = t > .8 && t < 4.8 ? 1 - Math.exp(-(t - .8) * 2.4) * Math.cos((t - .8) * 9) : 0, sag = 3 * on * up, h = 13 * up; WORD.forEach((_, i) => g.letter(i, g.ink, { sy: 1 - .33 * up, foot: 0, dy: Math.max(0, sag) * .7 })); if (up > .1) { const y = 41 - h + sag * .4; g.rect(0, y - 2, W, 16, NONE); g.rect(4, y - 1, 108, 3, C.grey); g.rect(8, y + 2, 100, 12, g.dark ? 0xe4e4e4 : 0x3a3a3a); for (let x = 0; x < 60; x++) g.rect(28 + x, y + 4, 1, 3, x < 15 ? C.blue : x < 30 ? C.green : x < 45 ? C.yellow : C.red); const nx = 28 + clamp(on, 0, 1.4) * 24; g.rect(nx - 1, y + 3, 3, 9, g.dark ? 0xe4e4e4 : 0x3a3a3a); g.rect(nx, y + 3, 1, 9, g.dark ? C.black : C.white); }
    },
  },
  {
    id: 'calendar', title: 'Tear off a day', tier: 'common', tools: ['date-calculator'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      const p = back(span(t, .2, .8)) * (1 - over(t, 5.3, 5.8)), k = Math.floor((t - 1.1) / .42), n = clamp(k + 1, 0, 8), f = ((t - 1.1) % .42) / .42; g.word(mix(g.ink, g.soft, p)); if (p <= .05) return; const w = 36 * Math.min(1, p), x = 58 - w / 2, page = (dx: number, dy: number, d: number, shade = 0) => { g.rect(x + dx - 1, 6 + dy, w + 2, 34, NONE); g.rect(x + dx, 7 + dy, w, 32, mix(paper(g), 0x999999, shade)); const s = `${d}`; if (p > .9) text(g, s, 58 + dx - textWidth(s, 4) / 2, 13 + dy, d === 1 ? C.red : C.black, 4); }; page(0, 0, (24 + n - 1) % 31 + 1); if (k >= 0 && k < 8) page(f * f * 46 * (k % 2 ? 1 : -1), -Math.sin(f * 2) * 6 + f * f * 40, (24 + n - 2) % 31 + 1, f * .4); g.rect(x - 1, 0, w + 2, 9, NONE); g.rect(x, 0, w, 8, C.red); for (const q of [.22, .72]) { g.rect(x + w * q, 0, 2, 5, C.white); }
    },
  },
  {
    id: 'binary', title: 'Ones and zeros', tier: 'common', tools: ['number-base-converter'], about: ['number', 'dev'], seconds: 6,
    start: (seed) => (g, t) => {
      // A counter in lamps: each O that lights up is a one. 13 is 1101.
      const on = over(t, .2, .8) * (1 - over(t, 5.2, 5.8)), n = Math.min(31, Math.floor(span(t, .9, 4.8) * 32)); void seed; WORD.forEach((_, i) => { const bit = (n >> (4 - i)) & 1, lit = on > .5 && t > .9 && t < 5; g.letter(i, mix(g.ink, lit && bit ? C.gold : g.faint, on)); if (lit) { const f = i === 3 ? 2 : 3, s = `${bit}`; const w = textWidth(s, f); g.rect(mid(i) - w / 2 - 2, 18 - 3, w + 4, 5 * f + 5, NONE); text(g, s, mid(i) - w / 2, 18, bit ? C.gold : g.soft, f); } }); if (on === 1 && t > .9 && t < 5) tag(g, `${n}`, 104, 0, C.red, 1);
    },
  },
  // Students.
  {
    id: 'graduation', title: 'Hats off', tier: 'common', tools: ['cgpa-to-percentage'], about: ['number'], seconds: 6,
    start: () => (g, t) => {
      const on = stay(t, .2, 5.7, .4), toss = span(t, 2, 4.2), hats = [0, 1, 2, 3, 4]; WORD.forEach((_, i) => g.letter(i, t > 2 && t < 5.2 ? LAMPS[i % 4] : g.ink, { sy: 1 - .3 * on })); for (const i of hats) { const h = Math.sin(toss * Math.PI) * (11 + (i % 3) * 4), land = i === 4 ? 17 : 12, y = land - 3 - h - (1 - on) * 30, w = i === 3 ? 8 : 11, a = toss > 0 && toss < 1 ? Math.cos(toss * TAU * 1.5 + i) : 1, x = mid(i); g.rect(x - w - 1, y - 3, w * 2 + 3, 9, NONE); g.rect(x - w * .55, y + 1, w * 1.1, 4, 0x2f3f66); for (let j = -2; j < 3; j++) { const q = (w - Math.abs(j) * 4) * Math.max(.3, Math.abs(a)); g.rect(x - q, y + j * .6, q * 2, 1, 0x3d5390); } g.line(x, y, x + w - 2, y + 1, C.gold); g.rect(x + w - 2, y + 1, 1, 5, C.gold); } if (t > 4.2 && t < 5.4) tag(g, 'A+', 58, 20, C.red, 2, back(span(t, 4.2, 4.5)));
    },
  },
  {
    id: 'late-again', title: 'Late again', tier: 'common', tools: ['attendance-calculator'], about: ['number'], seconds: 6.4,
    start: () => (g, t) => {
      // T, O, O and L are present. The s runs in at the last moment.
      const away = over(t, .2, .8), back_ = span(t, 3.5, 4.2), x = 40 * (away - out(back_)), hop = back_ > 0 && back_ < 1 ? Math.abs(Math.sin(back_ * 14)) * 6 : 0; WORD.forEach((_, i) => { if (i < 4) { const up = t > 1 + i * .5 && t < 1.25 + i * .5 ? 1 : 0; g.letter(i, g.ink, { sy: 1 - up * .1 }); } else g.letter(4, t > 3.5 && t < 5.2 ? C.red : g.ink, { dx: x, dy: -Math.round(hop) }); if (t > 1.05 + i * .5 && t < 5.7 && i < 4) tick(g, mid(i) - 4, 17 + (1 - back(span(t, 1.05 + i * .5, 1.25 + i * .5))) * 6, C.green, 1); }); if (t > 2.9 && t < 3.7) text(g, '?', 101, 13, C.red, 3); if (t > 4.4 && t < 5.7) tick(g, 100, 17, C.yellow, 1); if (back_ > 0 && t < 4.6) for (let k = 0; k < 3; k++) g.rect(112 - k * 2 + x * .2, 14 + k * 9, 4, 1, g.soft);
    },
  },
  {
    id: 'quoted', title: 'Said who?', tier: 'common', tools: ['citation-generator'], about: ['text'], seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, .2, 5.5, .5), k = 1 - .3 * p; small(g, W * (1 - k) / 2, 6 * p, W * k, H * k, g.ink); const q = (x: number, y: number, s: number) => { for (const d of [0, 7]) { g.rect(x + d, y, 5 * s, 5 * s, C.blue); g.rect(x + d + (y > 9 ? 3 : 0), y + (y > 9 ? 5 : -3), 2, 3, C.blue); } }; if (p > .5) { const s = back(clamp(p * 2 - 1)); q(1, 7, s); q(102, 14, s); } const n = Math.floor((t - 1.2) * 13), line = 'JPXO, TOOLS, 2026.'; if (t > 1.2 && t < 5) { text(g, line.slice(0, clamp(n, 0, 18)), 24, 35 - 1, g.soft); if (t > 2.9) { text(g, '(1)', 99, 2, C.red); } if (n < 20 && n % 4 < 2) g.rect(24 + textWidth(line.slice(0, clamp(n, 1, 18))) + 2, 33, 1, 7, C.gold); }
    },
  },
  {
    id: 'admit-card', title: 'Admit card', tier: 'common', tools: ['exam-photo-and-signature'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // The word goes on an admit card: photo here, signature there, and stamped.
      const p = over(t, .2, 1) * (1 - over(t, 4.9, 5.7)), k = 1 - .62 * p; if (p > .1) { g.rect(0, 0, W, H, (x, y) => (dither(x, y, p * 1.1) ? paper(g) : NONE)); if (p > .7) g.frame(0, 0, W, H, C.deep); if (p > .9) g.rect(1, 1, W - 2, 4, C.deep); } small(g, 34 * p, 8 * p, W * k, H * k, p > .4 ? C.black : g.ink); if (p < 1) return; const ph = back(span(t, 1.1, 1.4)); if (ph > .1) { g.rect(5, 8, 24 * Math.min(1, ph), 27, C.sky); if (ph > .9) { ring(g, 17, 19, [6, 7, 0], [2, 3, 0], C.black); g.rect(8, 28, 18, 7, C.deep); for (const x of [13, 20]) g.dot(x, 17, C.white); } g.frame(5, 8, 24 * Math.min(1, ph), 27, C.black); } const s = span(t, 1.7, 2.7) * 38; g.rect(36, 36, 40, 1, 0xbbbbbb); for (let i = 0; i < s; i++) g.rect(37 + i, 31 + Math.sin(i * .62) * 4 * Math.cos(i * .13), 1, 2, C.deep); const st = span(t, 3, 3.2); if (st > 0) { const r = 11 + (1 - st) * 10; for (let a = 0; a < 80; a++) for (const q of [r, r - 3]) g.dot(96 + Math.cos(a / 80 * TAU) * q, 21 + Math.sin(a / 80 * TAU) * q, C.red); if (st === 1) text(g, 'OK', 93, 19, C.red); }
    },
  },
  // Everyday.
  {
    id: 'qr-code', title: 'Scan me', tier: 'common', tools: ['qr-code'], about: ['text'], seconds: 6,
    start: (seed) => {
      // Modules of 4 pixels. An O is a finder pattern already.
      const cell = (x: number, y: number) => rnd(x, y + seed % 97) > .5, eye = (x: number, y: number, x0: number, y0: number) => { const u = x - x0, v = y - y0; if (u < -1 || v < -1 || u > 7 || v > 7) return undefined; if (u < 0 || v < 0 || u > 6 || v > 6) return false; return u === 0 || v === 0 || u === 6 || v === 6 || (u > 1 && u < 5 && v > 1 && v < 5); };
      return (g, t) => { const at = (x: number, y: number) => { const a = .2 + rnd(x, y + 40) * 1.1, b = 4.5 + rnd(x, y + 41) * 1; return t >= a && t < b; }; for (let y = 0; y < 20; y++) for (let x = 0; x < 58; x++) { const q = at(x, y); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const px = x * 2 + i, py = y * 2 + j; if (!q) { if (letterAt(px, py) >= 0) g.dot(px, py, g.ink); continue; } const u = x - 19, in_ = u >= 0 && u < 20; const e = in_ ? eye(u, y, 0, 0) ?? eye(u, y, 13, 0) ?? eye(u, y, 0, 13) : undefined; if (in_ && (e ?? cell(u, y))) g.dot(px, py, g.ink); } } if (t > 1.8 && t < 4.2) { const y = 20 + Math.sin((t - 1.8) * 4) * 18; g.rect(34, y, 48, 1, C.red); for (const [x, yy, a, b] of [[33, 0, 1, 1], [82, 0, -1, 1], [33, 39, 1, -1], [82, 39, -1, -1]]) { g.rect(Math.min(x, x + a * 6), yy, 7, 2 * b > 0 ? 1 : 1, C.green); g.rect(x, Math.min(yy, yy + b * 6), 1, 7, C.green); } if (t > 3.2) { tick(g, 92, 14, C.green, 2); } } };
    },
  },
  {
    id: 'rgb-mix', title: 'Red, green, blue', tier: 'common', tools: ['color-converter'], about: ['image', 'dev'], seconds: 6,
    start: () => (g, t) => {
      // Three lights over the word. Where all of them meet, it is white.
      const r = 21 * over(t, .2, 1) * (1 - over(t, 4.9, 5.7)), near = over(t, 1.2, 2.2) * (1 - over(t, 3.6, 4.7)), a = t * 1.3; const on = [0, 1, 2].map((k) => [58 + (k - 1) * 38 * (1 - near) + Math.cos(a + k * TAU / 3) * 13 * near, 20 + Math.sin(a + k * TAU / 3) * 9 * near]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let c = 0, any = false; on.forEach(([cx, cy], k) => { if (Math.hypot(x - cx, y - cy) < r) { c |= [0xff3b30, 0x34e05a, 0x2f6bff][k] & (k === 0 ? 0xff0000 : k === 1 ? 0x00ff00 : 0x0000ff); any = true; } }); const l = letterAt(x, y) >= 0; if (any) { if (l) g.dot(x, y, c === 0xffe0ff ? C.white : c); else if (dither(x, y, .35)) g.dot(x, y, c); } else if (l) g.dot(x, y, g.ink); }
    },
  },
  {
    id: 'time-zones', title: 'Day here, night there', tier: 'common', tools: ['time-zone-converter'], about: ['number'], seconds: 6.4,
    start: () => (g, t) => {
      const on = stay(t, .2, 6.1, .6), x = 58 + Math.cos(t * 1.1) * 60; for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) { const l = letterAt(u, y) >= 0; if (!dither(u, y, on)) { if (l) g.dot(u, y, g.ink); continue; } const day = u < x + Math.sin(y * .12) * 5; if (l) g.dot(u, y, day ? C.black : C.gold); else g.dot(u, y, day ? mix(0x8fd6ff, 0xd8f3ff, y / 40) : rnd(u, y) > .985 ? C.white : 0x17204a); } if (on === 1) { g.disc(x - 24, 9, 6, C.gold); g.disc(x - 24, 9, 4, C.yellow); g.disc(x + 26, 9, 6, 0xf4f0d8); g.disc(x + 29, 7, 5, 0x17204a); const h = Math.floor(t * 2) % 12 + 1; tag(g, `${h}:00`, 18, 29, C.black, 1); tag(g, `${(h + 5) % 12 + 1}:30`, 98, 29, C.white, 1); }
    },
  },
  {
    id: 'dice-roll', title: 'Roll the dice', tier: 'common', tools: ['random-picker-and-teams'], about: ['number'], seconds: 6,
    start: (seed) => {
      const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], end = [1 + Math.floor(rnd(seed) * 6), 1 + Math.floor(rnd(seed, 3) * 6)], win = Math.floor(rnd(seed, 5) * 5);
      return (g, t) => { // The O's are dice. Then the light runs over the letters and stops at one.
        const p = over(t, .2, .8) * (1 - over(t, 5.2, 5.8)), run = t > 2.4 && t < 4.6 ? Math.floor(14 * out(span(t, 2.4, 3.9))) : -1, lit = run < 0 ? -1 : (run - 14 + win + 15) % 5; WORD.forEach((_, i) => { if (i !== 1 && i !== 2) g.letter(i, lit === i ? C.gold : g.ink); }); for (const i of [1, 2]) { const roll = t > .8 && t < 2.1, a = roll ? (t - .8) * 9 * (i === 1 ? 1 : -1) : 0, hop = roll ? Math.abs(Math.sin((t - .8) * 4.8)) * 7 : 0, n = roll ? 1 + (frameOf(t, 9) + i * 2) % 6 : end[i - 1], c = lit === i ? C.gold : mix(g.ink, i === 1 ? C.red : C.blue, p); if (p < 1) { ring(g, mid(i), 20, [12, 20 - 8 * p, 3 * p], [4 * (1 - p), 12 - 12 * p, 0], c); continue; } const cos = Math.cos(a), sin = Math.sin(a); for (let y = 0; y < H; y++) for (let x = Math.floor(mid(i) - 17); x < mid(i) + 17; x++) { const u = (x - mid(i) + .5) * cos + (y - 20 + hop) * sin, v = (y - 20 + hop) * cos - (x - mid(i) + .5) * sin; if (Math.abs(u) > 11.5 || Math.abs(v) > 11.5 || Math.abs(u) + Math.abs(v) > 21) continue; const dot = pips[n].some((q) => Math.hypot(u - (q % 3 - 1) * 6.5, v - (Math.floor(q / 3) - 1) * 6.5) < 2.1); g.dot(x, y, dot ? (lit === i ? C.black : C.white) : c); } } };
    },
  },
];
