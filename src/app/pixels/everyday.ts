import { back, bounce, C, clamp, dither, ease, face, hold, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Sprite } from './grid';

import { mid, over, pointer, POINTER, ring, round, stay, TAU } from './kit';

/** The common ones: short, and each about something the site does. */

const MARKER: Sprite = ['.......bbb', '......bbbb', '.....bbbbb', '....bbbbb.', '...kbbbb..', '..kkkbb...', '..kkkk....', '.yykk.....', 'yyyy......', 'yy........'];
const SCISSORS: Sprite[] = [
  ['.......rrr..', '......r...r.', 'kk....r...r.', '.kkkk..rrr..', '...kkkkk....', '....kkkk....', '...kkkkk....', '.kkkk..rrr..', 'kk....r...r.', '......r...r.', '.......rrr..'],
  ['............', '.......rrr..', '......r...r.', '......r...r.', 'kkkkkk.rrr..', '....kkkk....', 'kkkkkk.rrr..', '......r...r.', '......r...r.', '.......rrr..', '............'],
];
const BRACE: Sprite = ['...ooo', '..oooo', '.ooo..', '.oo...', '.oo...', '.oo...', '.oo...', '.ooo..', '..oo..', 'oooo..', 'ooo...', 'oooo..', '..oo..', '.ooo..', '.oo...', '.oo...', '.oo...', '.oo...', '.ooo..', '..oooo', '...ooo'];
export const NOTE: Sprite = ['..ooo', '..o.o', '..o..', '..o..', 'ooo..', 'ooo..'];
export const NOTES: Sprite = ['..ooooo', '..o...o', '..o...o', '..o...o', 'ooo.ooo', 'ooo.ooo'];
const LOCK: Sprite = ['...kkkk...', '..k....k..', '..k....k..', '..k....k..', 'oooooooooo', 'oooooooooo', 'oooo..oooo', 'oooo..oooo', 'ooooo.oooo', 'oooooooooo', 'oooooooooo'];

const TOMATO: Sprite = ['....gg.gg....', '.....ggg.....', '...rrgggrr...', '..rrrrgrrrr..', '.rwwrrrrrrrr.', '.rwrrrrrrrrr.', '.rrrrrrrrrrr.', '.rrrrrrrrrrr.', '..rrrrrrrrd..', '...rrrrrdd...', '.....ddd.....'];
/** A square sprite turned by quarters. */
const turned = (s: Sprite, q: number): Sprite => { const n = Math.max(s.length, s[0].length), at = (x: number, y: number) => s[y]?.[x] ?? '.'; return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (q === 0 ? at(x, y) : q === 1 ? at(y, n - 1 - x) : q === 2 ? at(n - 1 - x, n - 1 - y) : at(n - 1 - y, x))).join('')); };

/** Morse, as [letter, from, to] in units. A dash is three dots long. */
const MORSE = (() => { const beats: [number, number, number][] = []; let at = 0; ['-', '---', '---', '.-..', '...'].forEach((code, i) => { for (const c of code) { const n = c === '-' ? 3 : 1; beats.push([i, at, at + n]); at += n + 1; } at += 2; }); return beats; })();

export const EVERYDAY: Act[] = [
  {
    id: 'highlighter', title: 'Highlighter', tier: 'common', tools: ['highlight-pdf'], about: ['pdf', 'text'], seconds: 4.6,
    start: () => (g, t) => {
      const lines = [[2, .3, 1.2], [21, 1.5, 2.4]], gone = span(t, 3.4, 4.3), ends = lines.map(([, a, b]) => ease(span(t, a, b)) * (W + 8) - 4);
      const under = (x: number, y: number) => lines.some(([top], k) => y >= top && y < top + 17 && x <= ends[k] - (y & 1)) && !dither(x, y, gone);
      g.rect(0, 0, W, 40, (x, y) => (under(x, y) ? C.gold : NONE));
      g.word((x, y) => (under(x, y) ? C.black : g.ink));
      lines.forEach(([top, a, b], k) => { if (t > a - .15 && t < b + .15) g.sprite(MARKER, ends[k] - 1, top + 5, { b: C.blue, k: g.soft, y: C.yellow }, { edge: true }); });
    },
  },
  {
    id: 'scanner', title: 'Scanner', tier: 'common', tools: ['scan-to-pdf'], about: ['pdf', 'image', 'text'], seconds: 4,
    start: () => (g, t) => {
      const there = ease(span(t, .2, 1.8)) * (W + 40) - 20, again = ease(span(t, 2.1, 3.7)) * (W + 40) - 20, bar = t < 1.95 ? there : W - again;
      g.word((x, y) => { const near = 1 - Math.abs(x - bar) / 16; return near > 0 && dither(x, y, near) ? C.blue : x < bar && y % 4 > 1 ? mix(g.ink, C.blue, .75) : g.ink; });
      g.rect(bar - 1, 0, 3, 40, C.blue); g.rect(bar, 0, 1, 40, C.white);
    },
  },
  {
    id: 'equalizer', title: 'Equalizer', tier: 'common', tools: ['audio-effects'], about: ['audio'], seconds: 5,
    start: (seed) => (g, t) => {
      const loud = hold(t, 0, 5, .6), level = (k: number) => { const wave = .66 + .24 * Math.sin(t * (5 + rnd(k, seed) * 5) + k * 1.7) + .16 * Math.sin(t * 11 + k * 2.9); return 40 * (1 - loud * (1 - clamp(wave, .3))); };
      g.word((x, y) => { const h = level(x >> 2), up = 40 - y; if (up > h) return loud > .3 && up < h + 4 && up > h + 2 ? C.white * +g.dark || C.blue : NONE; return loud > .05 && up > h - 3 ? (up > 28 ? C.red : up > 15 ? C.yellow : C.green) : g.ink; });
    },
  },
  {
    id: 'cassette', title: 'Mixtape', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 6.4,
    start: () => (g, t) => {
      // The Os roll up into reels, tape winds onto them, and all of it goes back the same way.
      const reel = Math.min(over(t, .25, 1.05), 1 - over(t, 5.35, 6.15)), wound = Math.min(over(t, .9, 1.5), 1 - over(t, 4.9, 5.45)), spin = Math.min(t, 5.6) * 4 - 2 * Math.exp(-t * 2), run = clamp((t - 1.5) / 3.4);
      g.word(g.ink, [1, 2]);
      [1, 2].forEach((i, k) => {
        const cx = mid(i), hub = 4.8; round(g, i, reel, 12, hub);
        if (wound > 0) { const r = hub + .6 + (k ? 1.2 + run * 4.2 : 5.4 - run * 4.2) * wound; ring(g, cx, 20, [r, r, r], [hub, hub, hub], C.orange); }
        if (reel > .55) { const arm = hub * over(reel, .55, 1); for (let s = 0; s < 3; s++) { const a = -spin + s * TAU / 3; for (let q = 1.2; q < arm; q += .5) g.rect(cx - 1 + Math.cos(a) * q, 19 + Math.sin(a) * q, 2, 2, k ? C.blue : C.gold); } }
      });
      if (wound > 0) g.rect(38, 32, 24 * wound, 1, C.orange);
      [0, 1, 2].forEach((k) => { const p = ((t - 1.4) * .5 + 1 - k / 3) % 1, on = stay(t, 1.4, 5.1, .3); if (on > .5 && t - 1.4 > k * .66 - .01) g.sprite(k === 1 ? NOTES : NOTE, 85 + p * 32, 12 - p * 19 + Math.sin(p * 9) * 2, { o: LAMPS[k] }, { edge: true }); });
    },
  },
  {
    id: 'crop', title: 'Crop', tier: 'common', tools: ['crop-image'], about: ['image'], seconds: 5.4,
    start: () => (g, t) => {
      // Drawn open like any selection, then pulled in from its corner.
      const open = over(t, .15, .75), at = over(t, 1.05, 2) * (1 - over(t, 3.3, 4.2)), shut = over(t, 4.6, 5.15), x = Math.round(24 * at), w = Math.round((W - 66 * at) * open), h = Math.round(40 * open), dim = mix(g.ink, g.faint, at);
      g.word((i) => (i >= x && i < x + Math.max(w, W * (1 - Math.min(1, at * 9))) ? g.ink : dim)); if (open <= 0 || shut >= 1) return;
      const ant = (i: number, j: number) => ((i + j - Math.floor(t * 12)) & 7) < 4;
      g.frame(x, 0, w, h, (i, j) => (dither(i, j, 1 - shut) ? ant(i, j) ? C.blue : g.dark ? C.black : C.white : g.get(i, j)));
      const s = 4 * (1 - shut); if (open === 1 && s > 1) for (const [i, j] of [[x + 2, 2], [x + w - 2, 2], [x + 2, h - 2], [x + w - 2, h - 2], [x + w / 2, 2], [x + w / 2, h - 2]]) { g.rect(i - s / 2 - 1, j - s / 2 - 1, s + 2, s + 2, NONE); g.rect(i - s / 2, j - s / 2, s, s, C.blue); }
      pointer(g, x + w - 3 + shut * 9, h - 8 - over(t, 1, 1.4) * 8 * (1 - over(t, 4.2, 4.6)) + shut * 14);
    },
  },
  {
    id: 'bezier', title: 'Pen tool', tier: 'common', tools: ['vector-studio'], about: ['vector'], seconds: 5.2,
    start: () => (g, t) => {
      const pull = ease(span(t, 1.5, 2.3)), let_go = t > 2.9 ? Math.exp(-(t - 2.9) * 3.2) * Math.cos((t - 2.9) * 13) : 1, sy = 1 + .25 * pull * let_go;
      const nodes = [[0, 0], [23, 0], [23, 7], [15, 39], [8, 39], [0, 7], [25, 0], [48, 0], [48, 39], [25, 39], [50, 0], [73, 0], [73, 39], [50, 39], [75, 0], [82, 0], [90, 32], [90, 39], [75, 39], [92, 8], [115, 8], [115, 39], [92, 39]];
      g.word(g.ink, [4]); g.letter(4, g.ink, { sy });
      nodes.forEach(([x, y], k) => { const a = .2 + k * .035, b = 4.1 + k * .035; if (t < a || t > b) return; if (x > 91) y = 40 - (40 - y) * sy; g.rect(x - 2, y - 2, 5, 5, NONE); g.rect(x - 1, y - 1, 3, 3, k % 5 ? C.blue : C.red); });
      const top = 40 - 32 * sy; if (t > 1.1 && t < 3.4) { g.line(94, top + 5, 112, top - 5 + 6 * (1 - pull), C.blue); g.rect(93, top + 4, 3, 3, C.blue); }
      if (t > .9 && t < 3.9) { const p = ease(span(t, .9, 1.5)), q = ease(span(t, 3.3, 3.9)); g.sprite(POINTER, 119 - 16 * p + 20 * q, 26 - 18 * p + (t < 2.9 ? -8 * pull : 0) + 14 * q, { o: C.yellow }, { edge: true }); }
    },
  },
  {
    id: 'braces', title: 'Minify', tier: 'common', tools: ['json-formatter'], about: ['dev'], seconds: 4.4,
    start: () => (g, t) => {
      const squeeze = [1, 1.55, 2.1].reduce((s, a, k) => s + back(span(t, a, a + .3)) * [.1, .1, .12][k], 0) * (1 - back(span(t, 2.9, 3.3))), k = 1 - squeeze, come = out(span(t, .2, .8)) * (1 - ease(span(t, 3.4, 3.9)));
      for (let i = 0; i < 5; i++) g.letter(i, g.ink, { dx: (mid(i) - 58) * (k - 1), sx: k });
      const edge = 58 * k; if (come > 0) { g.sprite(BRACE, 58 - edge - 14 + 1 * come * 13, -1, { o: C.yellow }, { edge: true, scale: 2 }); g.sprite(BRACE, 58 + edge + 2 - come * 13, -1, { o: C.blue }, { edge: true, scale: 2, flip: true }); }
    },
  },
  {
    id: 'typing', title: 'Typed again', tier: 'common', tools: ['type-on-pdf'], about: ['text', 'dev', 'pdf'], seconds: 4.6,
    start: () => (g, t) => {
      const gone = (i: number) => over(t, .75 + (4 - i) * .19, .87 + (4 - i) * .19), back_ = (i: number) => over(t, 1.95 + i * .3, 2.09 + i * .3), typing = t > 1.8; let left = 0;
      WORD.forEach((l, i) => { const k = typing ? back_(i) : 1 - gone(i); if (k <= 0) return; left = l.x + l.w * k; const fresh = typing ? 1 - over(t, 2.05 + i * .3, 2.45 + i * .3) : 0; g.letter(i, mix(g.ink, LAMPS[i % 4], fresh), { sx: k, dx: -l.w * (1 - k) / 2, sy: .6 + .4 * k }); });
      const x = Math.min(113, left ? left + 1 : 0), blink = t < .7 || t > 3.7 ? Math.floor(t * 3.2) % 2 === 0 : true;
      if (t > .12 && t < 4.4 && blink) { g.rect(x - 1, 0, 1, 40, NONE); g.rect(x, 0, 3, 40, C.blue); }
    },
  },
  {
    id: 'odometer', title: 'Odometer', tier: 'common', tools: ['word-counter'], about: ['number'], seconds: 4.6,
    start: (seed) => {
      const reels = WORD.map((_, i) => Array.from({ length: 7 + i * 2 }, (_, k) => Math.floor(rnd(i * 31 + k, seed) * 10)));
      return (g, t) => reels.forEach((digits, i) => {
        const n = digits.length + 1, p = span(t, .15, 2.3 + i * .45), at = (p < 1 ? ease(p) ** .9 + .02 * Math.sin(p * Math.PI) : 1) * n;
        [Math.floor(at), Math.floor(at) + 1].forEach((k) => {
          const dy = (k - at) * 44; if (Math.abs(dy) > 43) return;
          if (k <= 0 || k >= n) { if (k <= n) g.letter(i, g.ink, { dy }); return; }
          const l = face(`${digits[k - 1]}`), sx = WORD[i].w / 24; g.letter({ ...l, x: WORD[i].x - (24 - WORD[i].w) / 2 }, k % 3 ? g.ink : LAMPS[(k + i) % 4], { dy, sx });
        });
      });
    },
  },
  {
    id: 'countdown', title: 'Film leader', tier: 'common', tools: ['video-studio'], about: ['video'], seconds: 4.4,
    start: () => (g, t) => {
      const on = Math.min(over(t, .1, .5), 1 - over(t, 3.8, 4.25)), at = clamp((t - .5) / 1.08, 0, 3), n = Math.min(2, Math.floor(at)), p = at - n, hues = [C.blue, C.yellow, C.red], grey = mix(g.ink, g.soft, on);
      // Each hand paints over what the last one left, so nothing ever jumps back.
      const turn = (x: number, y: number) => ((Math.atan2(x - 57.5, 19.5 - y) + TAU) % TAU) / TAU < p;
      g.word((x, y) => { const c = turn(x, y) ? hues[n] : n ? hues[n - 1] : -1; return c < 0 ? grey : mix(g.ink, c, .85 * on); });
      if (on < .05) return; const a = p * TAU, r = 70 * on; g.line(58, 20, 58 + Math.sin(a) * r, 20 - Math.cos(a) * r, hues[n]);
      g.disc(57.5, 19.5, 23 * on, NONE); g.disc(57.5, 19.5, 21 * on, hues[n], 19.6 * on);
      const slip = over(p, .88, 1) * (n < 2 ? 1 : 0), s = .7 * on; for (const [k, q] of [[n, 1 - slip], [n + 1, slip]]) if (q > .05 && k < 3) g.letter({ ...face(`${3 - k}`), x: 46 }, g.ink, { sx: s * q, sy: s, foot: .5 });
    },
  },
  {
    id: 'pomodoro', title: 'Pomodoro', tier: 'common', tools: ['pomodoro-timer'], about: ['number'], seconds: 4.8,
    start: () => {
      const turns = [0, 1, 2, 3].map((q) => turned(TOMATO, q));
      return (g, t) => {
        const x = -14 + span(t, .1, 4.5) * 132, hop = Math.abs(Math.sin(span(t, .1, 4.5) * Math.PI * 6)) * 5;
        for (let i = 0; i < 5; i++) { const d = clamp(1 - Math.abs(x + 6 - mid(i)) / 15); g.letter(i, g.ink, { sy: 1 - .32 * ease(d) }); }
        g.sprite(turns[Math.floor(x / 5 + 40) % 4], x, 27 - hop, { r: C.red, d: C.wine, g: C.green, w: 0xff9d8f }, { edge: true });
      };
    },
  },
  {
    id: 'snake', title: 'Snake', tier: 'uncommon', about: ['dev'], seconds: 6.4,
    start: () => {
      const way = [[-44, 4], [45, 4], [45, 20], [36, 20], [36, 36], [54, 36], [54, 12], [62, 12], [62, 28], [79, 28], [79, 4], [87, 4], [87, 20], [104, 20], [104, 36], [170, 36]], food = [[20, 4], [36, 28], [62, 20], [87, 12], [112, 36]];
      const at = (d: number): [number, number] => { for (let k = 1; k < way.length; k++) { const [a, b] = way[k - 1], [x, y] = way[k], n = Math.abs(x - a) + Math.abs(y - b); if (d <= n) return [a + (x - a) * d / n, b + (y - b) * d / n]; d -= n; } return [999, 0]; };
      const total = way.reduce((s, [x, y], k) => (k ? s + Math.abs(x - way[k - 1][0]) + Math.abs(y - way[k - 1][1]) : 0), 0);
      const met = food.map(([x, y]) => { for (let d = 0; d < total; d++) { const [a, b] = at(d); if (Math.hypot(a - x, b - y) < 3) return d; } return 0; });
      return (g, t) => {
        const head = Math.floor(span(t, 0, 6.3) * (total + 10) / 2) * 2, ate = met.filter((d) => d <= head).length; g.word();
        food.forEach(([x, y], k) => { if (head < met[k] && t > .2) { g.rect(x - 3, y - 3, 7, 7, NONE); g.rect(x - 2, y - 2, 5, 5, C.red); g.rect(x, y - 3, 2, 2, C.green); } });
        const long = 26 + ate * 5; for (let pass = 0; pass < 2; pass++) for (let d = 0; d < long; d += 1) { const [x, y] = at(head - d); if (head - d >= 0) g.rect(x - (pass ? 2 : 3), y - (pass ? 2 : 3), pass ? 5 : 7, pass ? 5 : 7, pass ? (Math.floor((head - d) / 5) % 2 ? C.green : C.leaf) : NONE); }
        const [x, y] = at(head); g.rect(x - 2, y - 2, 5, 5, C.green); g.rect(x - 1, y - 1, 1, 1, C.black); g.rect(x + 1, y - 1, 1, 1, C.black);
      };
    },
  },
  {
    id: 'pages', title: 'Turning pages', tier: 'common', tools: ['pdf-viewer'], about: ['pdf'], seconds: 4.2,
    start: () => (g, t) => WORD.forEach((_, i) => {
      const a = ease(span(t, .2 + i * .22, 2.9 + i * .22)) * TAU, c = Math.cos(a); // round once, showing a coloured back
      const lift = Math.abs(Math.sin(a)); g.letter(i, c < 0 ? LAMPS[i % 4] : (x) => (lift > .3 && (x & 3) === 0 ? g.soft : g.ink), { sx: Math.abs(c) < .07 ? .07 : c, sy: 1 - lift * .08, foot: .5 });
    }),
  },
  {
    id: 'glitch', title: 'Bad signal', tier: 'uncommon', about: ['video'], seconds: 3.6,
    start: (seed) => (g, t) => {
      const f = Math.floor(t * 15), burst = (t > .3 && t < .9) || (t > 1.3 && t < 1.55) || (t > 2 && t < 3.1), wild = burst ? 1 : 0; if (!wild) { g.word(); return; }
      const slip = (y: number) => { const r = rnd(Math.floor(y / 4), f >> 1 ^ seed); return r > .62 ? Math.round((rnd(y >> 2, f + seed) - .5) * 22) : 0; };
      for (const [dx, c] of [[-3, C.red], [3, C.blue], [0, g.ink]] as const) for (let y = 0; y < 40; y++) { const s = slip(y) + dx; for (let x = 0; x < W; x++) if (letterAt(x - s, y) >= 0) g.dot(x, y, c); }
      const line = (f * 7) % 40; g.rect(0, line, W, 1, C.green);
    },
  },
  {
    id: 'cmyk', title: 'Print layers', tier: 'common', tools: ['image-to-tiff'], about: ['image', 'pdf'], seconds: 4.4,
    start: () => (g, t) => {
      const apart = hold(t, .1, 4.2, 1), move = (a: number) => [Math.round(Math.cos(a + t * 1.6) * 9 * apart), Math.round(Math.sin(a + t * 1.6) * 4 * apart)];
      const plates = [[0, 4], [TAU / 3, 2], [TAU * 2 / 3, 1]].map(([a, bit]) => [...move(a), bit]);
      if (apart < .06) { g.word(); return; }
      const inks: Record<number, number> = { 4: C.blue, 2: C.pink, 1: C.gold, 6: C.violet, 5: C.green, 3: C.red, 7: g.ink };
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) { const has = plates.reduce((s, [dx, dy, bit]) => s | (letterAt(x - dx, y - dy) >= 0 ? bit : 0), 0); if (has) g.dot(x, y, inks[has]); }
    },
  },
  {
    id: 'fill', title: 'Paint bucket', tier: 'common', tools: ['image-studio'], about: ['image', 'vector'], seconds: 5,
    start: (seed) => { const hue = LAMPS[seed % 4]; return (g, t) => {
      const level = ease(span(t, .2, 2.1)) * 48 - ease(span(t, 2.8, 4.7)) * 48, deep = mix(hue, C.black, .3);
      g.word((x, y) => { const top = 42 - level + Math.sin(x * .16 + t * 6) * 1.8 + Math.sin(x * .07 - t * 4) * 1.5; if (y < top || level < .5) return g.ink; if (y < top + 2) return mix(hue, C.white, .6); const b = rnd(x * 3, seed), up = 40 - ((t * 14 + b * 60) % 40); return b > .9 && Math.abs(y - up) < 1 ? mix(hue, C.white, .6) : dither(x, y, (y - top) / 60) ? deep : hue; });
    }; },
  },
  {
    id: 'morse', title: 'Morse code', tier: 'uncommon', about: ['text'], seconds: 5.2,
    start: () => (g, t) => {
      const u = (t - .25) / .088, now = MORSE.find(([, a, b]) => u >= a && u < b); g.word(g.ink, now ? [now[0]] : []);
      if (now) { g.letter(now[0], C.yellow, { sy: now[2] - now[1] > 1 ? .86 : .94 }); }
      // The strip of paper it is written on runs along the bottom.
      MORSE.forEach(([i, a, b]) => { const x = 60 + (a - u) * 4; if (u < a || x < -14 || t > 4.9) return; g.rect(x - 1, 17, (b - a) * 4 + 1, 6, NONE); g.rect(x, 18, (b - a) * 4 - 1, 4, LAMPS[i % 4]); });
    },
  },
  {
    id: 'password', title: 'Password', tier: 'common', tools: ['password-generator'], about: ['pdf', 'dev'], seconds: 4.8,
    start: () => (g, t) => {
      const shake = t > 1.8 && t < 2.4 ? Math.round(Math.sin(t * 38) * 2) : 0, wrong = t > 1.8 && t < 2.5, right = t > 3.05, hue = wrong ? C.red : right ? C.green : C.blue, lock = stay(t, 1.35, 3.65, .2);
      WORD.forEach((_, i) => { const a = .15 + i * .2, b = 3.2 + i * .13, shut = Math.min(over(t, a, a + .32), 1 - over(t, b, b + .35)); g.letter(i, shut > .02 ? (dither(i, i * 2, shut) ? hue : g.ink) : g.ink, { sx: 1 - .72 * shut, sy: 1 - .8 * shut, foot: .5 }); if (shut > .3) g.disc(mid(i) - .5 + shake, 19.5, 6 * over(shut, .3, 1), hue); });
      if (lock > 0) { const up = 4 * over(t, 2.85, 3.05), y = 24 - 14 * lock + (1 - lock) * 20; g.rect(54, y - 3, 16, 40, NONE); g.sprite(LOCK.slice(0, 4), 57 + shake, y - up, { k: g.soft }); if (up > 1) g.rect(60, y + 4 - up, 1, up, g.soft); g.sprite(LOCK.slice(4), 57 + shake, y + 4, { o: wrong ? C.red : right ? C.green : C.yellow }); }
    },
  },
  {
    id: 'signature', title: 'Signature', tier: 'common', tools: ['sign-pdf'], about: ['pdf'], seconds: 4.8,
    start: () => {
      // A looping scrawl with a stroke under it.
      const at = (p: number): [number, number] => (p < .8 ? [12 + p / .8 * 84 + Math.sin(p * 47) * 6, 20 + Math.cos(p * 47) * (13 - p * 9) + Math.sin(p * 9) * 2] : [98 - (p - .8) / .2 * 80, 35 - Math.sin((p - .8) / .2 * Math.PI) * 3]);
      return (g, t) => {
        const p = span(t, .3, 2.9), gone = span(t, 3.6, 4.5); g.word();
        const n = Math.floor(p * 420); for (const pass of [0, 1]) for (let k = 0; k < n; k++) { const [x, y] = at(k / 420); if (pass) { if (!dither(Math.round(x), Math.round(y), gone)) g.rect(x, y, 2, 2, C.blue); } else for (let v = -1; v < 3; v++) for (let u = -1; u < 3; u++) if (!dither(Math.round(x) + u, Math.round(y) + v, gone)) g.dot(x + u, y + v, NONE); }
        if (p > 0 && t < 3.2) { const [x, y] = at(p); g.sprite(['......yy', '.....yyy', '....yyy.', '...yyy..', '..yyy...', '.kyy....', '.kk.....', 'k.......'], x, y - 7, { y: C.yellow, k: g.dark ? C.white : C.black }, { edge: true }); }
      };
    },
  },
  {
    id: 'split', title: 'Split and merge', tier: 'common', tools: ['split-pdf-by-ranges'], about: ['pdf'], seconds: 5,
    start: () => (g, t) => {
      const cut = -14 + span(t, .1, 1.7) * (W + 28), apart = Math.round(6 * ease(span(t, 1.8, 2.2)) * (1 - bounce(span(t, 3.3, 4.1)))), slide = Math.round(12 * ease(span(t, 2.3, 2.8)) * (1 - ease(span(t, 2.9, 3.3))));
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const low = y >= 20; g.dot(x + (low ? slide : -slide), y + (low ? apart : -apart), g.ink); }
      if (t < 1.75) { for (let x = 0; x < W; x++) if (x < cut && letterAt(x, 20) >= 0) g.dot(x, 20, NONE); for (let x = 0; x < W; x++) if (x > cut + 12 && t > .1 && x % 6 < 3) g.rect(x, 19, 1, 2, C.blue); g.sprite(SCISSORS[Math.floor(t * 8) % 2].map((r) => [...r].reverse().join('')), cut, 15, { r: C.red, k: g.dark ? C.white : g.soft }, { edge: true }); }
      if (t > 4.05 && t < 4.4) g.word((x, y) => (Math.abs(y - 20) < (t - 4.05) * 70 && Math.abs(y - 20) > (t - 4.05) * 70 - 5 ? C.green : g.ink));
    },
  },
];
