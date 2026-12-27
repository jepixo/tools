import { back, bounce, C, clamp, dither, H, hue, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink } from './grid';
import { frameOf, mid, over, paper, photo, ring, sheet, small, stay, tag, TAU, text, textWidth, tick } from './kit';
import { clear, picture } from './tools-image';

/** One for every file conversion: what is special about the format, done to the word. */
const plate = (g: Grid, s: string, t: number, a: number, b: number, c: Ink = C.black, x = 58, y = 12) => tag(g, s, x, y, c, 2, back(span(t, a, a + .3)) * (1 - over(t, b - .3, b)));
/** The word on a page, and what one letter of it turns into. */
const onPage = (g: Grid, t: number, end: number) => { const p = stay(t, .1, end, .5); g.rect(0, 0, W, H, (x, y) => (p > 0 && dither(x, y, p * 1.1) ? paper(g) : NONE)); g.word((x, y) => (p > 0 && dither(x, y, p * 1.1) ? C.black : g.ink)); return p; };

export const CONVERT: Act[] = [
  {
    id: 'pages-to-pictures', title: 'Pages become pictures', tier: 'common', tools: ['pdf-to-images'], about: ['pdf', 'image'], seconds: 5.6,
    start: () => (g, t) => WORD.forEach((l, i) => {
      // Every letter flips over, and there is a picture on its back.
      const a = over(t, .3 + i * .22, .95 + i * .22) - over(t, 3.6 + i * .2, 4.25 + i * .2), k = Math.cos(a * Math.PI), w = l.w * Math.max(.04, Math.abs(k)), x = mid(i) - w / 2, shut = a <= 0; if (shut) { g.letter(i, g.ink); return; }
      if (k > 0) { g.rect(x, 0, w, 40, mix(paper(g), g.dark ? 0x252525 : 0xffffff, 0)); g.letter(i, C.black, { sx: Math.abs(k) }); } else { g.rect(x, 0, w, 40, (u, v) => { const p = (u - x) / w; return u <= x || u >= x + w - 1.01 || v < 1 || v > 38 ? C.white : photo((i + p) / 5, v / 40, t); }); }
    }),
  },
  {
    id: 'stack-up', title: 'Pictures on a page', tier: 'common', tools: ['images-to-pdf'], about: ['image', 'pdf'], seconds: 5.8,
    start: () => (g, t) => {
      const swap = stay(t, .1, 5.5, .4), pack = over(t, 2.6, 3.3) * (1 - over(t, 4.3, 5)); WORD.forEach((l, i) => { const f = out(span(t, .2 + i * .3, .7 + i * .3)) * (1 - over(t, 5, 5.5)), dx = (58 - mid(i)) * pack, h = 34 * f; g.letter(i, swap > .3 && f > 0 ? (_x, y) => (y > 39 * f ? g.ink : NONE) : g.ink); if (f <= 0) return; const x = l.x + dx + (l.w - 22) / 2 * pack, w = l.w + (22 - l.w) * pack, y = 3 + (1 - f) * -30 + (i - 2) * .8 * pack; g.rect(x - 1, y - 1, w + 2, h + 2, NONE); g.rect(x, y, w, h, C.white); g.rect(x + 2, y + 2, w - 4, h - 8, (u, v) => photo((u - x) / w * .7 + i * .06, (v - y) / h * 1.15, i)); });
      if (pack > .9) { g.rect(43, 0, 30, 40, NONE); sheet(g, 44, 1, 28, 38, C.blue, false); g.rect(47, 7, 22, 14, (x, y) => photo((x - 47) / 22, (y - 7) / 14)); tag(g, 'PDF', 58, 25, C.red, 1); }
    },
  },
  {
    id: 'just-the-words', title: 'Just the words', tier: 'common', tools: ['pdf-to-text'], about: ['pdf', 'text'], seconds: 5.8,
    start: (seed) => (g, t) => {
      // The letters rain off the page as plain characters, and pile up in lines.
      const drain = over(t, .4, 3) * 44, fill_ = over(t, 4.6, 5.5) * 44; g.word((_x, y) => (y >= drain || y < fill_ - 2 ? g.ink : NONE)); const S = 'TOOLSABCDEFGH1234'; for (let n = 0; n < 46; n++) { const col = n % 23, row = Math.floor(n / 23), a = .5 + rnd(n, seed) * 2, p = span(t, a, a + .9), y = -6 + (row ? 27 : 34) * bounce(p) + 6; if (p <= 0 || t > 4.6 + col * .03) continue; text(g, S[(n * 7) % S.length].replace(/[MNW]/, 'A'), col * 5 + 1, y - (row ? 0 : 1), p < 1 ? C.blue : g.dark ? C.white : C.black, 1, true); } if (t > 3.3 && t < 4.7) plate(g, 'TXT', t, 3.3, 4.7, C.blue, 58, 5);
    },
  },
  {
    id: 'word-for-word', title: 'Word for word', tier: 'common', tools: ['pdf-to-word', 'document-studio'], about: ['pdf', 'text'], seconds: 6,
    start: () => (g, t) => {
      // The same word: bold, slanted, underlined, in another colour.
      const n = Math.floor((t - .5) / .85), live = t > .5 && t < 4.75, slant = live && n === 1 ? .22 : 0, p = Math.min(1, ((t - .5) % .85) / .2); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = letterAt(Math.round(x + (y - 20) * slant * p), y); if (l >= 0) g.dot(x, y, live && n === 3 ? LAMPS[l % 4] : t > 2.2 && t < 5.3 ? mix(g.ink, C.blue, n === 2 ? p : 1 - over(t, 4.75, 5.3)) : g.ink); } if (live && n === 0) for (const d of [1, 2]) for (let y = 0; y < H; y++) for (let x = W - 1; x > 0; x--) if (d <= 2 * p && letterAt(x - d, y) >= 0 && letterAt(x, y) < 0) g.dot(x, y, g.ink); if (live && n === 2) { g.rect(0, 35, 116 * p, 5, NONE); g.rect(0, 37, 116 * p, 2, C.red); }
      const bar = stay(t, .2, 5.6, .3); if (bar > 0) { const y = 41 - 12 * bar; g.rect(33, y - 1, 51, 13, NONE); g.rect(34, y, 49, 12, C.deep); (['B', 'I', 'U', 'A'] as const).forEach((s, k) => { const x = 37 + k * 12; if (live && n === k) g.rect(x - 1, y + 1, 9, 10, C.white); text(g, s, x + (s === 'I' ? 3 : 2), y + 3, live && n === k ? C.deep : C.white); if (s === 'U') g.rect(x + 2, y + 9, 3, 1, live && n === k ? C.deep : C.white); }); }
    },
  },
  {
    id: 'cells', title: 'Into cells', tier: 'common', tools: ['pdf-to-excel', 'sheet-studio'], about: ['pdf', 'number'], seconds: 6,
    start: () => (g, t) => {
      const p = stay(t, .2, 5.6, .8), lines = over(t, .3, 1.3); g.word((x, y) => (dither(x, y, p) ? mix(g.ink, C.leaf, .85) : g.ink)); if (p <= 0) return; const grid_ = g.dark ? 0x8a8a8a : 0xbdbdbd;
      for (let x = 0; x <= W; x += 23) for (let y = 0; y < H * lines * (p === 1 ? 1 : p); y++) g.dot(Math.min(W - 1, x), y, grid_); for (let y = 0; y <= H; y += 10) for (let x = 0; x < W * lines * p; x++) g.dot(x, Math.min(H - 1, y), grid_);
      const k = Math.floor((t - 1.3) / .22); if (t > 1.3 && t < 5.3) { for (let n = 0; n < Math.min(k, 15); n++) { if (t > 4.95 + n * .02) continue; const cx = n % 5, cy = Math.floor(n / 5), v = `${Math.floor(rnd(n, 2) * 89 + 10)}`; g.rect(cx * 23 + 1, cy * 10 + 1, 22, 9, paper(g)); text(g, v, cx * 23 + 13, cy * 10 + 3, C.black); } const n = Math.min(14, k), done = k > 14; g.frame(done ? 92 : (n % 5) * 23, done ? 30 : Math.floor(n / 5) * 10, 24, 11, C.green); if (done) { g.rect(0, 31, 115, 8, C.leaf); text(g, '=TOTAL', 4, 33, C.white); text(g, `${Array.from({ length: 15 }, (_, i) => Math.floor(rnd(i, 2) * 89 + 10)).reduce((a, b) => a + b)}`, 100, 33, C.white); } }
    },
  },
  {
    id: 'next-slide', title: 'Next slide', tier: 'common', tools: ['pdf-to-powerpoint', 'slides-studio'], about: ['pdf'], seconds: 6.2,
    start: () => (g, t) => {
      // Each slide pushes the one before it out: the word, a chart, a pie, and the word again.
      const at = over(t, .5, 1) + over(t, 2, 2.5) + over(t, 3.5, 4) + over(t, 5, 5.5), off = (n: number) => Math.round((n - at) * W); for (const n of [0, 4]) if (Math.abs(off(n)) < W) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) g.dot(x + off(n), y, g.ink);
      for (const [n, c] of [[1, C.orange], [2, C.deep], [3, C.violet]]) { const x = off(n); if (Math.abs(x) >= W) continue; g.rect(x, 0, W, H, c); if (n === 1) for (let k = 0; k < 6; k++) { const h = 28 * [.35, .5, .42, .7, .82, 1][k] * back(span(t, 1 + k * .08, 1.4 + k * .08)); g.rect(x + 14 + k * 15, 36 - h, 11, h, k === 5 ? C.gold : C.white); } if (n === 2) { const a = over(t, 2.5, 3.1) * TAU; g.disc(x + 32, 20, 16, (u, v) => { const d = (Math.atan2(v - 20, u - x - 32) + TAU + 1.57) % TAU; return d > a ? NONE : d < 2.4 ? C.gold : d < 4 ? C.red : C.white; }); for (let k = 0; k < 3; k++) { g.rect(x + 60, 8 + k * 10, 6, 6, [C.gold, C.red, C.white][k]); g.rect(x + 70, 10 + k * 10, [34, 24, 30][k], 2, C.white); } } if (n === 3) { small(g, x + 23, 6, 70, 24, C.white); g.rect(x + 38, 34, 40, 2, C.gold); } for (let k = 0; k < 3; k++) g.rect(x + 53 + k * 4, 38, 2, 1, k === n - 1 ? C.white : C.black); }
    },
  },
  {
    id: 'view-source', title: 'View source', tier: 'common', tools: ['pdf-to-html'], about: ['pdf', 'dev'], seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, .2, 5.5, .5), k = 1 - .36 * p; small(g, 16 * p, 12 * p, W * k, H * k, g.ink); if (p < .4) return; const s = clamp((p - .4) / .6), c = (n: number) => LAMPS[Math.floor(t * 2 + n) % 4];
      for (const [d, x] of [[-1, 1], [1, 102]] as const) { for (let j = 0; j < 14; j++) { const u = Math.abs(j - 6.5); g.rect(x + (d < 0 ? u * .9 : 8 - u * .9) + (1 - s) * d * 14, 18 + j, 3, 1, C.red); } if (d > 0) g.line(x - 8 + (1 - s) * 14, 32, x - 3 + (1 - s) * 14, 17, C.red, 2); }
      const n = Math.floor((t - .9) * 9); if (t > .9 && t < 5) { text(g, '<H1>TOOLS</H1>'.slice(0, clamp(n, 0, 14)), 30, 3, c(0)); if (n % 4 < 2) g.rect(30 + (n > 0 ? textWidth('<H1>TOOLS</H1>'.slice(0, clamp(n, 1, 14))) + 2 : 0), 2, 1, 7, g.ink); }
    },
  },
  {
    id: 'key-value', title: 'Keys and values', tier: 'common', tools: ['pdf-to-json'], about: ['pdf', 'dev'], seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, .2, 5.5, .5); if (p === 0) { g.word(); return; } const rows = ['"T":1', '"O":2', '"O":3', '"L":4', '"S":5']; WORD.forEach((_, i) => { const a = over(t, .3 + i * .2, .8 + i * .2) * (1 - over(t, 4.6 + i * .1, 5.1 + i * .1)), k = 1 - .78 * a, col = i < 3 ? 0 : 1, row = i < 3 ? i : i - 3, X = 26 + col * 44, Y = 9 + row * 12; g.letter(i, a > .8 ? LAMPS[i % 4] : g.ink, { sx: k, sy: k, dx: (X - mid(i)) * a, dy: (Y - 20) * a, foot: .5 }); if (a > .95) { g.rect(X - 8, Y - 5, 32, 10, NONE); text(g, rows[i].slice(0, clamp(Math.floor((t - .8 - i * .2) * 16), 0, 5)), X - 7, Y - 2, LAMPS[i % 4]); } });
      const b = clamp(p * 1.4 - .4); if (b > 0) for (const d of [0, 1]) { const x = d ? 112 : 3, s = d ? -1 : 1, h = 36 * b, y = 20 - h / 2; g.rect(Math.min(x, x + s * 5), y, 6, 2, g.ink); g.rect(x, y, 2, h / 2 - 2, g.ink); g.rect(x - (d ? -1 : 2), 19, 3, 2, g.ink); g.rect(x, y + h / 2 + 2, 2, h / 2 - 2, g.ink); g.rect(Math.min(x, x + s * 5), y + h - 2, 6, 2, g.ink); }
    },
  },
  {
    id: 'jpg-blocks', title: 'Eight by eight', tier: 'common', tools: ['image-to-jpg'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      // JPG works in blocks of eight by eight pixels. The letters happen to be made of those.
      const block = (x: number, y: number) => (x >> 3) + (y >> 3) * 15, turn = (x: number, y: number) => { const a = .3 + rnd(block(x, y)) * 1.4, b = 4 + rnd(block(x, y), 3) * 1.2; return over(t, a, a + .25) * (1 - over(t, b, b + .25)); }; g.word((x, y) => { const p = turn(x, y); return p > .5 ? picture((x >> 3 << 3) + 4 + ((x & 7) - 4) * .4, (y >> 3 << 3) + 4 + ((y & 7) - 4) * .4) : p > 0 ? C.white : g.ink; }); if (t > 1.8 && t < 4.2) { const n = frameOf(t, 6), x = (n * 3 % 14) * 8, y = (n * 2 % 5) * 8; if (letterAt(x + 4, y + 4) >= 0) g.frame(x, y, 8, 8, C.gold); } plate(g, 'JPG', t, 1.8, 4.2, C.yellow, 58, 11);
    },
  },
  {
    id: 'png-clear', title: 'Nothing behind it', tier: 'common', tools: ['image-to-png'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      const wipe = over(t, .3, 1.7) * 132 - 8, back_ = over(t, 4, 5.3) * 132 - 8, sweep = (t - 2) * 90; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x + (y >> 2) * 2 < wipe && x + (y >> 2) * 2 >= back_) g.dot(x, y, clear(g, x, y)); g.word((x, y) => (Math.abs(x + y * .6 - sweep) < 5 ? C.white : x < wipe && x >= back_ ? mix(hue(x / W * .8 + .5), g.ink, .1) : g.ink)); for (const x of [wipe, back_]) if (x > 0 && x < W) { g.rect(x - 1, 0, 6, H, NONE); g.rect(x, 0, 4, H, C.pink); g.rect(x + 1, 0, 1, H, C.white); }
    },
  },
  {
    id: 'webp-web', title: 'Spun for the web', tier: 'common', tools: ['image-to-webp'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      const grow = over(t, .3, 2.2), gone = over(t, 4.9, 5.7), cx = 104, cy = 5, c = g.dark ? 0xdfe9f2 : 0x7f93a5, spin = (x: number, y: number) => { if (!dither(x, y, gone) && !(letterAt(x, y) >= 0 && false)) g.dot(x, y, letterAt(x, y) >= 0 ? mix(g.ink, C.blue, .75) : c); }; g.word();
      for (let k = 0; k < 11; k++) { const a = 1.2 + k * .205, n = 120 * clamp(grow * 1.6 - k * .05); for (let r = 0; r < n; r++) spin(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)); } for (let q = 1; q < 11; q++) { if (grow < .4 + q * .05) break; for (let k = 0; k < 10; k++) for (let s = 0; s <= 1; s += .05) { const a = 1.2 + (k + s) * .205, r = q * 11 - Math.sin(s * Math.PI) * 2.4; spin(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)); } }
      const y = -8 + 22 * over(t, .8, 1.8) + Math.sin(t * 2.4) * 3 * over(t, 1.8, 2.2) - 26 * over(t, 4.4, 5.1); if (y > -7) g.line(cx, 0, cx, Math.max(0, y), c); g.sprite(['k.k..k.k', '.k.kk.k.', '..kkkk..', 'kkrkkrkk', '..kkkk..', '.k.kk.k.', 'k..k..k.'], cx - 4, y, { k: C.black, r: C.red }, { edge: true });
    },
  },
  {
    id: 'avif-feather', title: 'Light as a feather', tier: 'common', tools: ['image-to-avif'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // So little is left of the file that the word floats, on a feather.
      const up = stay(t, .4, 5.4, 1), y = Math.sin(t * 2.2) * 3 * up; WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.blue, up * .35), { dy: Math.round(-3 * up + Math.sin(t * 2.6 + i * .8) * 3 * up), sy: 1 - .2 * up, foot: .4 })); const p = over(t, .6, 1.8) * (1 - over(t, 4.3, 5.2)), fx = 58 + Math.sin(t * 1.6) * 30, fy = 34 + (1 - p) * 14 + y * .4; for (let k = -13; k < 14; k++) { const w = Math.round(4.6 * Math.sqrt(1 - (k / 14) ** 2)), bend = k * -.42 + k * k * .012 - 2; g.rect(fx + k, fy + bend - w / 2 - 1, 1, w + 2, NONE); g.rect(fx + k, fy + bend - w / 2, 1, w, k % 4 === 0 ? C.sky : C.white); g.dot(fx + k, fy + bend, C.blue); } if (p > .9) { const kb = Math.round(420 - 380 * over(t, 1.8, 3)); tag(g, `${kb}KB`, 58, 1, kb < 60 ? C.green : C.black, 1); }
    },
  },
  {
    id: 'gif-reaction', title: 'Two hundred and fifty-six', tier: 'common', tools: ['image-to-gif'], about: ['image'], seconds: 5.4,
    start: () => (g, t) => {
      // A GIF has 256 colours at most, and it never stops.
      const f = Math.floor(t * 8), p = stay(t, .2, 5, .6); g.word((x, y) => { if (!dither(x, y, p)) return g.ink; const v = (Math.sin(x * .09 + f * .8) + Math.sin(y * .2 - f * .8) + Math.sin((x + y) * .07 + f * .4) + 3) / 6 * 7, n = Math.floor(v) + (dither(x, y, v % 1) ? 1 : 0); return [0x2b0f54, 0xab1f65, 0xff4f69, 0xff8142, 0xffda45, 0x49e7ec, 0x3368dc, 0x2b0f54][n % 8]; }); if (p === 1) tag(g, 'GIF', 58, 12, C.black, 2);
    },
  },
  {
    id: 'bmp-raw', title: 'Every single pixel', tier: 'common', tools: ['image-to-bmp'], about: ['image'], seconds: 5.8,
    start: () => (g, t) => {
      // Written out pixel by pixel, from the bottom to the top, as a BMP is.
      const cols = 29, rows = 10, clean = over(t, .2, .7), n = span(t, .7, 4.2) * cols * rows, gone = over(t, 4.7, 5.5); g.word((x, y) => { const k = (rows - 1 - (y >> 2)) * cols + (x >> 2), edge = (x & 3) === 3 || (y & 3) === 3; return k < n ? (edge && !dither(x, y, gone) ? NONE : k > n - 9 ? C.gold : mix(g.ink, LAMPS[(k * 7 + (k >> 3)) % 4], .85 * (1 - gone))) : dither(x, y, clean) ? g.faint : g.ink; }); const k = Math.floor(n); if (n > 0 && n < cols * rows) { const x = (k % cols) * 4, y = (rows - 1 - Math.floor(k / cols)) * 4; g.rect(x - 1, y - 1, 6, 6, NONE); g.rect(x, y, 4, 4, C.red); }
    },
  },
  {
    id: 'ico-nested', title: 'Every size at once', tier: 'common', tools: ['image-to-ico'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      // An icon file holds the same picture in many sizes, one inside the other.
      const sizes = [1, .62, .38, .23, .13], p = (k: number) => back(span(t, .4 + k * .4, .75 + k * .4)) * (1 - over(t, 4.6 - k * .2, 4.95 - k * .2)); sizes.forEach((s, k) => { const q = k ? p(k) : 1; if (q <= .02) return; const w = W * s * q, h = H * s * q, x = 58 - w / 2, y = 20 - h / 2; if (k) { g.rect(x - 2, y - 2, w + 4, h + 4, NONE); g.rect(x - 1, y - 1, w + 2, h + 2, LAMPS[k - 1]); } small(g, x, y, w, h, k ? (k === 2 ? C.white : C.black) : g.ink); });
    },
  },
  {
    id: 'icns-dock', title: 'Bouncing in the dock', tier: 'common', tools: ['image-to-icns'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // The letters sit in a dock and grow as the pointer passes. One of them wants to be opened.
      const on = stay(t, .2, 5.7, .6), px = -10 + over(t, 1, 2.7) * 90 , jump = t > 3 && t < 4.7 ? Math.abs(Math.sin((t - 3) * 5.5)) * 10 : 0; if (on > 0) g.rect(3, 40 - 9 * on, 110, 9 * on, g.dark ? 0x4a4a4a : 0xd9d9d9);
      WORD.forEach((l, i) => { const near = clamp(1 - Math.abs(px - mid(i)) / 34) * (t > .9 && t < 4.9 ? 1 : 0) * (1 - over(t, 4.6, 5)), k = 1 - .48 * on + .3 * near * on, up = i === 3 ? jump : 0, h = 40 * k, w = Math.max(l.w * k, 13 * on + l.w * k * (1 - on)); if (on > .5) { const x = mid(i) - w / 2 - 1, y = 38 - h - up; g.rect(x - 1, y - 1, w + 4, h + 2, NONE); g.rect(x, y, w + 2, h, LAMPS[i % 4]); g.letter(i, i % 4 === 1 ? C.white : C.black, { sx: k * .72, sy: k * .72, dy: -2 - h * .14 - up, foot: 1 }); } else g.letter(i, g.ink, { sx: k, sy: k, dy: -2 * on }); }); if (on === 1 && t < 3) g.sprite(['o....', 'oo...', 'ooo..', 'oooo.', 'ooooo', 'oo...', '.oo..'], px, 26, { o: C.red }, { edge: true });
    },
  },
  {
    id: 'psd-layers', title: 'Layer by layer', tier: 'common', tools: ['image-to-psd'], about: ['image'], seconds: 6.2,
    start: () => (g, t) => {
      // Pulled apart, the word is four sheets above one another, seen from the side.
      const p = over(t, .4, 1.5) * (1 - over(t, 4.6, 5.7)), hide = Math.floor((t - 2) / .55), n = 4; if (p === 0) { g.word(); return; } for (let k = 0; k < n; k++) { const squash = 1 - .55 * p, dy = (n - 1 - k) * 7.2 * p, lean = .55 * p, c = k === n - 1 ? g.ink : LAMPS[k]; if (t > 2 && t < 4.2 && hide % n === k) continue; const fill = k < n - 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = (y - dy) / squash, u = (x - 58 + (v - 20) * lean) / (1 - .2 * p) + 58; if (v < 0 || v >= H || u < 0 || u >= W) continue; const l = letterAt(Math.floor(u), Math.floor(v)) >= 0; if (l) g.dot(x, y, c); else if (fill && p > .5 && (u < 1.2 || u > W - 1.5 || v < 1.5 || v > H - 2)) g.dot(x, y, c); } }
      if (p === 1) for (let k = 0; k < n; k++) { const seen = !(t > 2 && t < 4.2 && hide % n === k); g.rect(108, 4 + (n - 1 - k) * 8, 7, 5, NONE); g.rect(109, 5 + (n - 1 - k) * 8, 5, 3, seen ? (k === n - 1 ? g.ink : LAMPS[k]) : g.faint); if (seen) g.dot(111, 6 + (n - 1 - k) * 8, NONE); }
    },
  },
  {
    id: 'tga-arcade', title: 'Textures', tier: 'common', tools: ['image-to-tga'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // What TGA files were mostly used for: the walls, floors and doors of games. Each letter gets another one.
      const brick = (x: number, y: number) => ((y & 7) === 7 || ((x + ((y >> 3) % 2) * 6) % 12) === 11 ? 0x6b6b6b : mix(0xa8442f, 0xc65b3f, rnd(x >> 2, y >> 2))), wood = (x: number, y: number) => (x % 8 === 7 ? 0x4d2f14 : mix(0x8a5a2b, 0xb07a3f, (Math.sin(y * .5 + Math.sin(x) * 2) + 1) / 2)), metal = (x: number, y: number) => ((x % 12 === 2 && y % 12 === 2) ? 0xdfe5ea : (x % 12 === 0 || y % 12 === 0) ? 0x4e5961 : mix(0x7b8790, 0x93a0a9, rnd(x, y))), grass = (x: number, y: number) => (y < 12 + rnd(x, 1) * 5 ? mix(C.green, C.leaf, rnd(x, y)) : mix(0x7a4c22, 0x5f3a18, rnd(x >> 1, y >> 1))), lava = (x: number, y: number) => { const v = Math.sin(x * .3 + t * 2) + Math.sin(y * .35 - t * 1.6) + Math.sin((x + y) * .2 + t); return v > 1.1 ? C.gold : v > .1 ? C.orange : v > -.9 ? C.red : 0x3a1111; }, skins = [brick, wood, metal, grass, lava]; g.word((x, y) => { const i = letterAt(x, y), a = .3 + i * .3, b = 4.4 + i * .15; return dither(x >> 1, y >> 1, span(t, a, a + .4) * 1.01) && t > a && !dither(x >> 1, y >> 1, t > b ? span(t, b, b + .5) * 1.01 : 0) ? skins[i](x, y) : g.ink; });
    },
  },
  {
    id: 'qoi-okay', title: 'Quite OK', tier: 'common', tools: ['image-to-qoi'], about: ['image'], seconds: 5.4,
    start: () => (g, t) => {
      // Packed in one quick run from left to right, line by line, and it turned out quite OK.
      const n = span(t, .3, 1.8) * W * 10, gone = over(t, 4.4, 5.1); g.word((x, y) => { const k = (y >> 2) * W + x; return k < n && !dither(x, y, gone) ? (k > n - 24 ? C.white : LAMPS[((y >> 2) * 3 + letterAt(x, y)) % 4]) : g.ink; }); const p = back(span(t, 2, 2.4)) * (1 - into(span(t, 4, 4.4))); if (p > .05) g.sprite(['....bb...', '...bbb...', '...bbb...', '..bbb....', 'c.bbbbbbb', 'c.bbbbbbb', 'c.bbbbbb.', 'c.bbbbbb.', 'c.bbbbb..'], 49, 41 - 32 * p + (t > 2.4 && t < 3.4 ? Math.round(Math.sin(t * 12)) : 0), { b: C.gold, c: C.blue }, { edge: true, scale: 2 });
    },
  },
  {
    id: 'pnm-numbers', title: 'By the numbers', tier: 'common', tools: ['image-to-pnm'], about: ['image', 'number'], seconds: 5.8,
    start: () => (g, t) => {
      // A PNM can be a text file: a number for every pixel. Here they are.
      const show = (i: number, j: number) => over(t, .3 + (i + j * 2) * .05, .5 + (i + j * 2) * .05) * (1 - over(t, 4 + (i + j * 2) * .05, 4.2 + (i + j * 2) * .05)); const done = new Set<number>(); for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) { const x = i * 8 + (i > 2 ? 1 : 0) + (i > 5 ? 1 : 0) + (i > 8 ? 1 : 0) + (i > 10 ? 1 : 0), y = j * 8, l = letterAt(x + 3, y + 3) >= 0, p = show(i, j); if (p <= 0) continue; done.add(j * 15 + i); g.rect(x, y, 8, 8, NONE); const k = Math.max(0, 1 - p * 2); if (k > 0 && l) g.rect(x + 4 - 4 * k, y, 8 * k, 8, g.ink); if (p > .5) text(g, l ? '1' : '0', x + 2, y + 2, l ? LAMPS[letterAt(x + 3, y + 3) % 4] : g.faint); }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = letterAt(x, y); if (l < 0) continue; const a = x - WORD[l].x, i = [0, 3, 6, 9, 11][l] + (a >> 3); if (!done.has((y >> 3) * 15 + i)) g.dot(x, y, g.ink); }
    },
  },
  {
    id: 'traced', title: 'Traced', tier: 'common', tools: ['image-to-svg'], about: ['vector', 'image'], seconds: 6,
    start: () => (g, t) => {
      // From rough blocks to clean curves: a tracer follows the edge of a bird on each letter's pixels.
      const p = stay(t, .2, 5.7, .5), scan = over(t, 1.2, 3.8) * 124 - 4; g.word((x, y) => (dither(x, y, p) ? g.faint : g.ink)); if (p < .3) return; const star = (x: number, y: number) => { let best = 9; for (const [cx, r] of [[21, 15], [58, 17], [95, 15]]) { const d = Math.hypot(x - cx, y - 20), a = Math.atan2(y - 20, x - cx) + 1.57, k = r * (.72 + .28 * Math.cos(a * 5)); best = Math.min(best, d / k); } return best; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const done = x < scan, X = done ? x : (x >> 2 << 2) + 2, Y = done ? y : (y >> 2 << 2) + 2, d = star(X + .5, Y + .5); if (d < 1 && dither(x, y, p)) { const rim = done && (star(x - .6, y) >= 1 || star(x + 1.6, y) >= 1 || star(x, y - .6) >= 1 || star(x, y + 1.6) >= 1); g.dot(x, y, rim ? C.red : done ? C.gold : mix(C.gold, C.brown, rnd(x >> 2, y >> 2) * .6)); } } if (scan > 0 && scan < W) { g.rect(scan - 1, 0, 3, H, NONE); g.rect(scan, 0, 1, H, C.blue); } if (t > 3.9 && t < 5.2) for (const cx of [21, 58, 95]) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - 1.57, r = cx === 58 ? 17 : 15; g.rect(cx + Math.cos(a) * r - 1, 20 + Math.sin(a) * r - 1, 3, 3, C.white); g.frame(cx + Math.cos(a) * r - 1, 20 + Math.sin(a) * r - 1, 3, 3, C.red); }
    },
  },
  {
    id: 'one-long-line', title: 'One long line', tier: 'common', tools: ['image-to-base64'], about: ['image', 'dev'], seconds: 6,
    start: () => {
      const S = 'DATA:IMAGE/PNG;BASE64'.replace(';', ':') + ',IVBORW0KGGOAAAANSUHEUGAA'.replace(',', '/') + 'AB4X7F2K9QZ0', rows = [0, 1, 2, 3, 4, 5];
      return (g, t) => { const eat = over(t, .3, 2.2) * 130 - 6, back_ = over(t, 3.8, 5.5) * 130 - 6; g.word((x) => (x < eat && x >= back_ ? NONE : g.ink)); const line = new Map<number, Ink>(); const fake = { rect: (x: number, y: number, w: number, h: number, c: Ink) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) line.set(j * 1000 + i, c); } } as unknown as Grid;
        for (const r of rows) { const s = (S + S).slice((r * 13) % 40), sh = Math.floor(t * 24 * (r % 2 ? 1 : .6)) % 4; text(fake, s.slice(0, 27), 1 - sh, 1 + r * 7 - (r > 2 ? 1 : 0), LAMPS[r % 4]); } for (const [k, c] of line) { const y = Math.floor(k / 1000), x = k % 1000; if (x < eat && x >= back_ && x < W) g.dot(x, y, letterAt(x, y) >= 0 ? c : mix(c, g.dark ? 0x252525 : 0xffffff, .72)); } for (const x of [eat, back_]) if (x > 0 && x < W) { g.rect(x - 1, 0, 5, H, NONE); g.rect(x, 0, 3, H, g.ink); } };
    },
  },
  {
    id: 'off-the-phone', title: 'Off the phone', tier: 'common', tools: ['heic-to-jpg'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // An O turns into a phone, takes a picture, and hands it over in a format that opens anywhere.
      const p = stay(t, .2, 5.7, .5), snap = t > 1.4 && t < 1.7, go = over(t, 2, 2.9) * (1 - over(t, 4.7, 5.2)); g.word((_x, _y) => (mix(g.ink, g.faint, p)), [1]); ring(g, 37, 20, [12, 20, 4 * p], [4 + 5 * p, 12 + 3 * p, 0], g.ink); if (p > .6) { g.rect(28, 5, 18, 30, (x, y) => (snap ? C.white : photo((x - 28) / 18, (y - 5) / 30, t))); g.rect(34, 2, 6, 1, NONE); g.disc(37, 37.5, 1, snap ? C.red : NONE); } if (go > 0) { const x = 36 + 46 * go, w = 6 + 24 * go, h = 6 + 24 * go, y = 20 - h / 2 - Math.sin(go * Math.PI) * 6; g.rect(x - w / 2 - 2, y - 2, w + 4, h + 8, NONE); g.rect(x - w / 2 - 1, y - 1, w + 2, h + 6, C.white); g.rect(x - w / 2, y, w, h, (u, v) => photo((u - x + w / 2) / w, (v - y) / h, t)); if (go === 1) { tag(g, t < 3.4 ? 'HEIC' : 'JPG', x, 27, t < 3.4 ? C.grey : C.green, 1); if (t > 3.5) tick(g, 101, 17, C.green, 1); } }
    },
  },
];
