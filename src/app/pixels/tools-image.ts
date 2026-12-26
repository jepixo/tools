import { back, C, clamp, dither, H, hue, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink } from './grid';
import { bright, frameOf, mid, over, paper, photo, ring, sheet, small, stay, tag, TAU, text, textWidth, tick, turned } from './kit';

/** One for every image and audio tool. */
const edgeOf = (x: number, y: number) => letterAt(x, y) >= 0 && (letterAt(x - 1, y) !== letterAt(x, y) || letterAt(x + 1, y) !== letterAt(x, y) || letterAt(x, y - 1) < 0 || letterAt(x, y + 1) < 0);
/** The checks that stand for see-through. */
export const clear = (g: Grid, x: number, y: number): Ink => ((x >> 2) + (y >> 2)) % 2 ? (g.dark ? 0x3c3c3c : 0xdcdcdc) : NONE;
/** The word cut out of a picture. */
export const picture = (x: number, y: number, t = 0) => photo(x / W, y / H, t);
const RUN = [
  ['...oo...', '...oo...', '..ooo...', '.o.ooo..', 'o..oo.o.', '...oo...', '..o.oo..', '.o...o..', 'o....o..', '......o.'],
  ['...oo...', '...oo...', '..ooo...', '..oooo..', '.o.oo...', '...oo...', '...ooo..', '...o.o..', '..o.o...', '..o.....'],
  ['...oo...', '...oo...', '..oooo..', '.o.oo.o.', '...oo...', '...oo...', '..oo.o..', '..o...o.', '.o....o.', 'o.......'],
  ['...oo...', '...oo...', '...oo...', '..oooo..', '...oo.o.', '...oo...', '...oo...', '..o.oo..', '..oo.o..', '.....o..'],
];

export const IMAGE: Act[] = [
  {
    id: 'outlines', title: 'Down to the outlines', tier: 'common', tools: ['svg-editor'], about: ['vector'], seconds: 6,
    start: () => {
      // Around each letter, as one path.
      const paths = WORD.map((_, i) => { const all: [number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) === i && edgeOf(x, y)) all.push([x, y]); const path = [all.shift()!]; while (all.length) { const [a, b] = path.at(-1)!; let k = 0, d = 1e9; all.forEach(([x, y], n) => { const q = (x - a) ** 2 + (y - b) ** 2; if (q < d) { d = q; k = n; } }); path.push(all.splice(k, 1)[0]); } return path; });
      return (g, t) => { const empty = over(t, .3, .9) * (1 - over(t, 4.6, 5.6)), p = span(t, .8, 3); g.word((x, y) => (dither(x, y, empty) ? NONE : g.ink));
        paths.forEach((path, i) => { const n = path.length * p; for (let k = 0; k < n; k++) if (empty > 0) g.dot(path[k][0], path[k][1], dither(k, k >> 2, empty * 1.3) ? LAMPS[i % 4] : g.ink); if (p > 0 && p < 1) { const [x, y] = path[Math.floor(n)]; g.rect(x - 2, y - 2, 5, 5, NONE); g.rect(x - 1, y - 1, 3, 3, g.ink); } });
        if (t > 3 && t < 4.6) { const f = Math.floor((t - 3) / .3); WORD.forEach((l, i) => { for (const y of [0, H - 1]) for (const x of [l.x, l.x + l.w - 1]) if (letterAt(x, y) === i) { g.rect(x - 2, y - 2, 5, 5, NONE); g.rect(x - 1, y - 1, 3, 3, f % 5 === i ? C.gold : g.ink); } }); } };
    },
  },
  {
    id: 'squeezed', title: 'Fewer kilobytes', tier: 'common', tools: ['compress-image'], about: ['image'], seconds: 5.8,
    start: () => (g, t) => {
      // A picture shows through the letters. Its blocks grow, its size falls, and it still looks the same from afar.
      const on = stay(t, .1, 5.5, .6), q = over(t, 1.2, 3), n = [1, 2, 4, 8][Math.floor(q * 3.99)] || 1; g.word((x, y) => (dither(x, y, on) ? picture(Math.floor(x / n) * n + n / 2, Math.floor(y / n) * n + n / 2) : g.ink));
      const up = stay(t, .6, 5.1, .3), kb = Math.round(980 - 860 * out(q)), s = `${kb}KB`; tag(g, s, 58, 12, t > 3 ? C.green : C.black, 2, up); if (t > 3.1 && t < 4.8) tick(g, 84, 16, C.green, 1);
    },
  },
  {
    id: 'handles', title: 'Corner handles', tier: 'common', tools: ['resize-image'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      const k = 1 - .52 * over(t, .8, 1.8) + .52 * over(t, 3.3, 4.6), on = stay(t, .2, 5.3, .3), w = W * k, h = H * k; small(g, 0, 0, w, h);
      if (on > .1) { for (let i = 0; i < w; i++) if ((i + frameOf(t, 10)) % 4 < 2) for (const y of [0, h - 1]) g.dot(i, y, C.blue); for (let j = 0; j < h; j++) if ((j + frameOf(t, 10)) % 4 < 2) for (const x of [0, w - 1]) g.dot(x, j, C.blue); for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) { g.rect(x - 3, y - 3, 7, 7, NONE); g.rect(x - 2, y - 2, 5, 5, C.blue); g.rect(x - 1, y - 1, 3, 3, C.white); } }
      if (k < .75) { const s = `${Math.round(1200 * k)}X${Math.round(414 * k)}`; text(g, s, w + 5, 6, g.ink); text(g, `${Math.round(k * 100)}%`, w + 5, 17, C.blue, 2); }
    },
  },
  {
    id: 'mirror', title: 'Mirror, mirror', tier: 'common', tools: ['rotate-and-flip-image'], about: ['image'], seconds: 5.4,
    start: () => (g, t) => {
      const flip = (a: number) => Math.cos(over(t, a, a + .75) * Math.PI), x = flip(.4) * flip(3.1), y = flip(1.7) * flip(4.2), thin = Math.min(Math.abs(x), Math.abs(y));
      const kx = Math.max(.02, Math.abs(x)), ky = Math.max(.03, Math.abs(y)); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let u = (i + .5 - 58) / kx + 58, v = (j + .5 - 20) / ky + 20; if (x < 0) u = W - u; if (y < 0) v = H - v; const l = letterAt(Math.floor(u), Math.floor(v)); if (l >= 0) g.dot(i, j, thin < .97 ? mix(g.ink, x < 0 !== y < 0 ? C.blue : C.red, (1 - thin) * 1.3) : g.ink); }
      if (thin < .97) for (let k = 0; k < (Math.abs(x) < Math.abs(y) ? H : W); k += 4) if (Math.abs(x) < Math.abs(y)) g.rect(58, k, 1, 2, C.gold); else g.rect(k, 20, 2, 1, C.gold);
    },
  },
  {
    id: 'colour-drain', title: 'The colour runs out', tier: 'common', tools: ['black-and-white-image'], about: ['image'], seconds: 5.8,
    start: () => (g, t) => {
      const fill = over(t, .1, 1.1) * 1.05, level = over(t, 1.6, 3.6) * 46, back_ = over(t, 4.6, 5.5); const wave = (x: number) => level + Math.sin(x * .16 + t * 5) * 2.5 * (level > 0 && level < 46 ? 1 : 0);
      const at = (x: number, y: number) => { const c = picture(x, y, t); if (y > wave(x)) return c; const v = (c >> 16) * .3 + ((c >> 8) & 255) * .59 + (c & 255) * .11, n = dither(x, y, v / 255) ? 0xe9e9e9 : 0x4a4a4a; return mix(n, mix(0, 0xffffff, v / 255), .55); };
      g.word((x, y) => (!dither(x, y, fill) ? g.ink : dither(x, y, back_) ? g.ink : at(x, y)));
      if (t > 1.7 && t < 4.4) for (let k = 0; k < 9; k++) { const f = ((t * .9 + rnd(k)) % 1), x = 6 + rnd(k, 4) * 104; if (letterAt(Math.round(x), 38) >= 0) g.rect(x, 34 + f * 8, 2, 3, hue(k / 9)); }
    },
  },
  {
    id: 'copyright', title: 'Copyright', tier: 'common', tools: ['watermark-image'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      // A round stamp comes down on each letter in turn and leaves its mark.
      const gone = over(t, 4.6, 5.3); g.word(); [12, 37, 62, 83, 104].forEach((x, i) => { const a = .4 + i * .5, p = t - a; if (p < 0) return; const land = clamp(p / .16), r = 8 + (1 - land) * 9, cy = i === 4 ? 24 : 20; if (gone < 1) { const c = LAMPS[i % 4]; if (land === 1) g.disc(x, cy, 9, (u, v) => (dither(u, v, gone) ? g.get(u, v) : NONE)); for (let k = 0; k < 90; k++) { const d = k / 90 * TAU, u = Math.round(x + Math.cos(d) * r), v = Math.round(cy + Math.sin(d) * r); if (!dither(u, v, gone)) g.dot(u, v, c); if (Math.abs(d - Math.PI) < 2.2) { const e = Math.round(x + Math.cos(d) * r * .5), f = Math.round(cy + Math.sin(d) * r * .5); if (!dither(e, f, gone)) g.rect(e, f, 1, 1, c); } } } });
    },
  },
  {
    id: 'tags-off', title: 'Off with the tags', tier: 'common', tools: ['strip-photo-metadata'], about: ['image'], seconds: 5.8,
    start: () => (g, t) => {
      // Place, time, camera: what a photo says about you is peeled off, one by one.
      g.word((x, y) => (t > 4.2 && t < 5.4 && Math.abs(x + y - (t - 4.2) * 140) < 8 ? C.white : g.ink)); (['GPS', 'TIME', 'F2.8', 'ISO', 'CAM']).forEach((s, i) => { const x = [15, 40, 65, 88, 101][i], y = [5, 23, 6, 29, 14][i], come = back(span(t, .2 + i * .16, .5 + i * .16)), go = Math.max(0, t - (1.8 + i * .45)), w = textWidth(s) + 6; if (come <= 0 || go > 1.1) return; const px = x - w / 2 + Math.sin(go * 7) * 5, py = y + go * go * 42 - (go > 0 ? Math.sin(Math.min(1, go * 3) * Math.PI) * 6 : 0), c = LAMPS[i % 4]; if (come < .9) { g.rect(px + w / 2 - 2, py, 5, 9, c); return; } g.rect(px - 1, py - 1, w + 2, 11, NONE); g.rect(px, py, w, 9, c); g.dot(px + 1, py + 4, NONE); text(g, s, px + 4, py + 2, bright(c) ? C.black : C.white); });
    },
  },
  {
    id: 'looping', title: 'On a loop', tier: 'common', tools: ['gif-maker'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      // The letters dance the same few steps over and over, as a good GIF does.
      const n = Math.floor((t - .4) / .125), beat = t > .4 && t < 4.9 ? n % 8 : -1; WORD.forEach((_, i) => { if (beat < 0) { g.letter(i, g.ink); return; } const f = (beat + i) % 4, side = beat < 4 ? 1 : -1; turned(g, i, [0, .14, 0, -.14][f] * side, f === 1 ? LAMPS[i % 4] : g.ink, { dy: [0, 2, 0, 2][f], s: [1, .9, 1, .9][f] }); });
      const p = stay(t, .3, 5.1, .25); if (p > 0) { tag(g, 'GIF', 58, 14, C.red, 1, p); const k = clamp(((t - .4) % 1) / 1); g.rect(47, 23, 22, 3, NONE); g.rect(48, 24, 20 * k, 1, C.gold); }
    },
  },
  {
    id: 'onion-skin', title: 'Onion skin', tier: 'common', tools: ['apng-maker'], about: ['image'], seconds: 5.6,
    start: () => (g, t) => {
      // An O bounces along the word. The frames before it stay visible for a moment.
      const go = span(t, .5, 4.6), at = (p: number): [number, number, number] => { const q = clamp(p), hops = q * 4, f = hops % 1, x = q < .5 ? 62 + 42 * Math.sin(q * TAU) : 62 - 50 * Math.sin((q - .5) * TAU); const up = q >= 1 || q <= 0 ? 0 : Math.sin(f * Math.PI); return [x - 62, 0, up]; };
      const fade = stay(t, .3, 5, .5); g.word(mix(g.ink, g.faint, fade), [2]); for (let k = 5; k >= 0; k--) { const p = Math.floor((go - k * .025) * 80) / 80, [dx, , up] = at(p); if (k && (go - k * .025 <= 0 || go >= 1)) continue; const c = k ? mix(k % 2 ? C.blue : C.green, g.faint, k / 7) : mix(g.ink, C.red, fade); g.letter(2, c, { dx: Math.round(dx), sy: 1 - up * .42, sx: 1 - up * .12, foot: 0 }); }
    },
  },
  {
    id: 'sprite-run', title: 'Sprite sheet', tier: 'common', tools: ['sprite-sheet-builder'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      // The poses stand in the letters; then they run, one after the other, in the same place.
      const on = stay(t, .2, 5.6, .4), play = t - 2.1; g.word((x, y) => (dither(x, y, on) ? g.faint : g.ink)); if (on < .5) return;
      const f = play > 0 && t < 5 ? frameOf(play, 10) % 4 : -1; [12, 37, 62, 104].forEach((x, i) => { if (t < .6 + i * .3 || t > 4.95 + i * .1) return; const lit = f === i; g.rect(x - 11, 5, 23, 32, NONE); g.frame(x - 11, 5, 23, 32, lit ? C.gold : g.soft); g.sprite(RUN[i], x - 7, 11, { o: lit ? C.red : C.blue }, { scale: 2 }); });
      if (play > 0 && t < 5) { const x = -12 + play / 2.9 * 140; g.sprite(RUN[f < 0 ? 0 : f], x, 28 - 9, { o: g.ink }, { edge: true, scale: 2 }); }
    },
  },
  {
    id: 'film-strip', title: 'Frame by frame', tier: 'common', tools: ['extract-gif-frames'], about: ['image', 'video'], seconds: 6,
    start: () => (g, t) => {
      const on = over(t, .2, .9) * (1 - over(t, 5, 5.8)), pull = over(t, 1.2, 2) * 30 + over(t, 2.4, 3.2) * 30 + over(t, 3.6, 4.4) * 30, y0 = 40 - 40 * on; g.word((_x, y) => (y >= y0 ? NONE : g.ink));
      g.rect(0, y0, W, 40, (x, y) => { const v = y - y0, u = ((x + pull) % 30 + 30) % 30, k = Math.floor((x + pull) / 30); if (v < 6 || v > 33) return v > 1 && v < 38 && (x + pull) % 6 < 3 && v !== 5 && v !== 34 ? (g.dark ? 0x252525 : C.white) : C.black; if (u < 2) return C.black; const a = k * .7, d = Math.hypot(u - 16, v - 20 + Math.abs(Math.sin(a)) * 8 - 4); return d < 4.5 ? C.gold : v > 29 ? C.leaf : v > 27 - Math.sin(u * .3 + k) * 2 ? C.green : [C.sky, 0xffd2a8, 0xe4c1ff, 0xbdf0c8][((k % 4) + 4) % 4]; });
      const lit = frameOf(t, 6) % 2; if (on === 1) g.frame(43 - 1, 5, 30, 30, lit ? C.red : C.white);
    },
  },
  {
    id: 'colour-picker', title: 'Five colours', tier: 'common', tools: ['color-palette-from-image'], about: ['image'], seconds: 6,
    start: () => {
      const spots = [[13, 6], [37, 4], [84, 34], [62, 36], [104, 12]] as const;
      return (g, t) => { const on = stay(t, .1, 2.9, .4), flat = (i: number) => over(t, .9 + i * .4, 1.15 + i * .4), gone = over(t, 4.9, 5.7);
        WORD.forEach((l, i) => { const c = picture(spots[i][0], spots[i][1]), up = flat(i) * H; g.letter(i, (x, y) => (H - y <= up ? (dither(x, y, gone) ? g.ink : c) : dither(x, y, on * 1.4) ? picture(x, y) : g.ink)); if (t > 1.4 + i * .4 && gone < .3) { const s = ['3F', 'A9', '3F', '1F', '66'][i], cc = bright(c) ? C.black : C.white; void l; if (i !== 3 && t > 3.1) text(g, s, mid(i) - 3 - (i === 1 || i === 2 ? 0 : 0), i === 1 || i === 2 ? 34 : i === 4 ? 34 : 2, cc); } });
        const k = clamp(Math.floor((t - .5) / .4), 0, 4), p = over(t, .5 + k * .4, .8 + k * .4), a = spots[Math.max(0, k - 1)], b = spots[k]; if (t > .4 && t < 3) { const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p; g.sprite(['......bbb', '.....bbbb', '....bbbbb', '...wwbbb.', '..wwwbb..', '.wwwb....', '.ww......', 'k........'], x, y - 8, { b: C.red, w: C.white, k: C.black }, { edge: true }); } };
    },
  },
  {
    id: 'browser-tab', title: 'In a browser tab', tier: 'common', tools: ['favicon-pack'], about: ['image'], seconds: 6,
    start: () => (g, t) => {
      const p = over(t, .3, 1.2) * (1 - over(t, 4.9, 5.7)), tabs = p > .2, k = 1 - p * .82; if (tabs) { const pg = g.dark ? 0x3a3a3a : 0xe6e6e6, hi = g.dark ? 0x565656 : C.white; g.rect(0, 2, W, 12, pg); g.rect(0, 13, W, 27, hi); g.rect(4, 3, 60, 11, hi); g.rect(3, 13, 1, 1, hi); for (const [i, c] of [C.red, C.yellow, C.green].entries()) g.rect(100 + i * 5, 6, 3, 3, c); g.rect(5, 18, 104, 9, pg); text(g, 'JPXO', 25, 20, g.soft); ring(g, 11, 22.5, [2.5, 2.5, 1], [1, 1, 1], C.green); g.rect(5, 31, 70, 2, pg); g.rect(5, 35, 48, 2, pg); if (p < .7) g.rect(0, 0, W, H, (x, y) => (dither(x, y, (p - .2) * 2) ? g.get(x, y) : NONE)); }
      const x = 7 * p, y = 4.5 * p; if (k > .5) small(g, x, y, W * k, H * k); else { const n = Math.floor((t - 1.4) / .5), c = t > 1.4 && t < 4.6 ? LAMPS[n % 4] : g.ink, s = 7 + (t > 1.4 && t < 4.6 ? 2 * Math.abs(Math.sin((t - 1.4) / .5 * Math.PI)) : 0); if (tabs) { g.rect(7, 12 - s, s, s, c); const m = Math.max(1, Math.round(s / 5)); g.rect(7 + m, 12 - s + m, s - m * 2, m, bright(c) ? C.black : C.white); g.rect(7 + (s - m) / 2, 12 - s + m, m, s - m * 2, bright(c) ? C.black : C.white); if (p === 1) small(g, 22, 5, 26, 7, g.dark ? C.white : C.black); } }
    },
  },
  {
    id: 'passport-photo', title: 'Look at the camera', tier: 'common', tools: ['passport-photo-sheet'], about: ['image'], seconds: 6.4,
    start: () => (g, t) => {
      // An O sits for its picture. Flash. Then there are a whole sheet of them.
      const on = stay(t, .2, 6.1, .5), flash = t > 2.1 && t < 2.55 ? 1 - (t - 2.1) / .45 : 0, many = t > 2.3 && t < 5.2, blink = t > 1.2 && t < 1.32; const who = (x: number, y: number, s: number) => { g.rect(x - 7 * s, y - 9 * s, 14 * s, 18 * s, C.sky); ring(g, x, y - s, [4 * s, 5 * s, 0], [1.4 * s, 2 * s, 0], C.black); g.rect(x - 6 * s, y + 5 * s, 12 * s, 4 * s, C.deep); for (const d of [-1, 1]) g.rect(x + d * 2.7 * s - s * .4, y - 2.2 * s, Math.max(1, s * .8), Math.max(1, s * .8), C.white); };
      if (many && t < 5.2) { const gone = over(t, 4.7, 5.2); g.rect(0, 0, W, H, (x, y) => (dither(x, y, 1 - gone) ? paper(g) : letterAt(x, y) >= 0 ? g.ink : NONE)); for (let k = 0; k < 12; k++) if (t > 2.5 + k * .07 && t < 4.1 + k * .05) who(12 + (k % 6) * 18.4, 10 + Math.floor(k / 6) * 20, 1); } else { g.word(g.ink, on > .4 && t < 2.6 ? [2] : []); if (on > .4 && t < 2.6) { g.rect(49, 0, 26, 40, C.sky); g.letter(2, C.black, { sy: .8, sx: .85, foot: 1, dy: -2 }); g.rect(51, 35, 22, 5, C.deep); for (const x of [55, 66]) g.rect(x, blink ? 18 : 16, 3, blink ? 1 : 4, C.white); g.rect(58, 27 + (t > 1.5 ? 1 : 0), 8, 1, C.white); if (t > 1.5) { g.dot(57, 27, C.white); g.dot(66, 27, C.white); } for (const [x, y, a, b] of [[47, 0, 1, 1], [76, 0, -1, 1], [47, 39, 1, -1], [76, 39, -1, -1]]) { g.rect(Math.min(x, x + a * 6), y, 7, 1, C.red); g.rect(x, Math.min(y, y + b * 6), 1, 7, C.red); } } }
      if (flash > 0) g.rect(0, 0, W, H, (x, y) => (dither(x, y, flash * 1.2) ? (g.dark ? C.white : C.gold) : g.get(x, y)));
    },
  },
  // Audio.
  {
    id: 'snip', title: 'Snipped to length', tier: 'common', tools: ['trim-audio'], about: ['audio'], seconds: 6,
    start: () => {
      const loud = (x: number) => 3 + Math.abs(Math.sin(x * .21) * 8 + Math.sin(x * .57 + 1) * 6 + Math.sin(x * .09) * 5);
      return (g, t) => { const wave = over(t, .2, 1) * (1 - over(t, 4.8, 5.7)), a = 26 * over(t, 1.3, 2.1), b = W - 30 * over(t, 1.8, 2.6), cut = over(t, 2.9, 3.4), play = t > 3.4 ? a + (t - 3.4) * 52 : -9;
        for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { const l = letterAt(x, y) >= 0, inside = x >= a && x < b, h = loud(x) * (inside ? Math.min(1, (x - a) / 12 + .15, (b - x) / 12 + .15) : 1), w = x % 3 < 2 && Math.abs(y - 19.5) < h; if (dither(x, y, 1 - wave)) { if (l) g.dot(x, y, g.ink); } else if (w && (inside || !dither(x, y, cut))) g.dot(x, y, !inside ? g.faint : x < play ? C.red : C.green); }
        if (wave > .9 && t > 1.1 && t < 4.7) for (const [x, s] of [[a, 1], [b - 1, -1]]) { g.rect(x - 1, 0, 3, H, NONE); g.rect(x, 0, 1, H, C.gold); g.rect(s > 0 ? x : x - 4, 0, 5, 6, C.gold); g.rect(s > 0 ? x : x - 4, 34, 5, 6, C.gold); } };
    },
  },
  {
    id: 'crossfade', title: 'Crossfade', tier: 'common', tools: ['merge-audio'], about: ['audio'], seconds: 5.8,
    start: () => (g, t) => {
      // Two songs from either side; where they meet, one gets quieter as the other gets louder.
      const wave = over(t, .2, 1) * (1 - over(t, 4.7, 5.5)), gap = 40 * (1 - over(t, 1.1, 2.3)), x0 = 40, x1 = 76; for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) { if (dither(x, y, 1 - wave)) { if (letterAt(x, y) >= 0) g.dot(x, y, g.ink); continue; } const A = x + gap, B = x - gap, fa = 1 - clamp((A - x0) / (x1 - x0)), fb = clamp((B - x0) / (x1 - x0)), a = fa * (6 + Math.abs(Math.sin(A * .5 - t * 7)) * 12), b = fb * (6 + Math.abs(Math.sin(B * .33 + t * 6)) * 12), d = Math.abs(y - 19.5); if (x % 3 === 2) continue; if (d < a && d < b) g.dot(x, y, C.violet); else if (d < a) g.dot(x, y, C.blue); else if (d < b) g.dot(x, y, C.red); }
      if (wave === 1 && t > 2.3) for (let x = x0; x < x1; x++) { const p = (x - x0) / (x1 - x0); for (const y of [2 + p * 35, 37 - p * 35]) { g.rect(x, y - 1, 1, 3, NONE); g.dot(x, y, C.gold); } }
    },
  },
  {
    id: 'voices', title: 'Funny voices', tier: 'common', tools: ['voice-changer'], about: ['audio'], seconds: 6.2,
    start: () => (g, t) => {
      // The word speaks as a mouse, a giant and a robot.
      const n = t < .4 || t > 5.2 ? -1 : Math.floor((t - .4) / 1.6), p = n < 0 ? 0 : Math.min(1, ((t - .4) % 1.6) / .25, (1.6 - (t - .4) % 1.6) / .25), beat = Math.abs(Math.sin(t * 16));
      WORD.forEach((_, i) => { const wob = Math.sin(t * (n === 1 ? 7 : 22) + i * 1.3); if (n === 0) g.letter(i, mix(g.ink, C.pink, p), { sy: 1 - p * (.55 + .1 * wob), sx: 1 - p * .4 }); else if (n === 1) g.letter(i, mix(g.ink, C.deep, p * .9), { sx: 1 + p * .04, sy: 1 - p * .12 * (1 + wob), dy: 0 }); else if (n === 2) g.letter(i, (x, y) => (p > .5 && (y + frameOf(t, 14)) % 4 === 0 ? C.green : mix(g.ink, C.green, p * .35)), { dx: Math.round(p * 2 * Math.sign(wob)) * (i % 2 ? 1 : -1) }); else g.letter(i, g.ink); });
      if (n === 0 && p === 1) for (let k = 0; k < 5; k++) text(g, '!', mid(k) - 1, 8 + beat * 3 - k % 2 * 3, k % 2 ? C.gold : C.pink); if (n === 1) for (let k = 0; k < 3; k++) { const r = ((t * 1.2 + k / 3) % 1); g.rect(0, 38 - r * 38, W, 1, (x, y) => (dither(x, y, .5) ? C.gold : g.get(x, y))); } if (n === 2 && p === 1) for (const i of [1, 2]) { g.rect(mid(i) - 3, 14, 7, 3, C.red); g.rect(mid(i) - 3, 23, 7, 5, (_x, y) => ((y + frameOf(t, 14)) % 2 ? C.gold : NONE)); }
    },
  },
  {
    id: 'staircase', title: 'From wave to steps', tier: 'common', tools: ['convert-audio'], about: ['audio'], seconds: 5.8,
    start: () => (g, t) => {
      const on = over(t, .2, .9) * (1 - over(t, 4.8, 5.6)), turn = over(t, 1.5, 3) * 132 - 6; g.word((x, y) => (dither(x, y, on) ? g.faint : g.ink)); if (on < .3) return; let last = 20; for (let x = 0; x < W; x++) { const step = x < turn, u = step ? Math.floor(x / 5) * 5 + 2 : x; let y = 20 - Math.sin(u * .11 + t * 2.4) * 12 - Math.sin(u * .27 + t) * 4; if (step) y = Math.round(y / 4) * 4; if (!x) last = y; g.rect(x, Math.min(y, last) - 2, 1, Math.abs(y - last) + 5, NONE); g.rect(x, Math.min(y, last) - 1, 1, Math.abs(y - last) + 3, step ? C.green : C.red); last = y; }
      const names = ['MP3', 'WAV', 'OGG', 'FLAC']; if (on === 1) tag(g, names[Math.floor(t * 2.2) % 4], 100, 3, C.black, 1); if (turn > 0 && turn < W) { g.rect(turn - 1, 0, 3, H, NONE); g.rect(turn, 0, 1, H, C.gold); }
    },
  },
];
