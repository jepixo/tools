// ../../../../../home/claude/tools/src/app/pixels/grid.ts
var W = 116;
var H = 40;
var FPS = 15;
var BOX = { width: 14.48 / 11, height: 5 / 11 };
var NONE = -1;
var C = {
  blue: 4180223,
  yellow: 15903232,
  red: 14692657,
  green: 4179287,
  deep: 1534402,
  orange: 15887133,
  pink: 16740270,
  violet: 10120191,
  gold: 16764723,
  brown: 9067051,
  tan: 14725242,
  skin: 15774858,
  leaf: 2068287,
  sky: 11068671,
  white: 16777215,
  black: 1381653,
  grey: 9211020,
  wine: 9379101
};
var LAMPS = [C.blue, C.red, C.green, C.yellow];
var WORD = [
  { x: 0, w: 24, rows: ["###", ".#.", ".#.", ".#.", ".#."] },
  { x: 25, w: 24, rows: ["###", "#.#", "#.#", "#.#", "###"] },
  { x: 50, w: 24, rows: ["###", "#.#", "#.#", "#.#", "###"] },
  { x: 75, w: 16, rows: ["#.", "#.", "#.", "#.", "##"] },
  { x: 92, w: 24, rows: ["...", "###", "#..", "..#", "###"] }
];
var FACES = {
  0: ["###", "#.#", "#.#", "#.#", "###"],
  1: ["##.", ".#.", ".#.", ".#.", "###"],
  2: ["###", "..#", "###", "#..", "###"],
  3: ["###", "..#", ".##", "..#", "###"],
  4: ["#.#", "#.#", "###", "..#", "..#"],
  5: ["###", "#..", "###", "..#", "###"],
  6: ["###", "#..", "###", "#.#", "###"],
  7: ["###", "..#", "..#", ".#.", ".#."],
  8: ["###", "#.#", "###", "#.#", "###"],
  9: ["###", "#.#", "###", "..#", "###"],
  "+": ["...", ".#.", "###", ".#.", "..."],
  "=": ["...", "###", "...", "###", "..."],
  "%": ["#.#", "..#", ".#.", "#..", "#.#"]
};
var face = (c) => ({ x: 0, w: 24, rows: FACES[c] });
var on = (l, x, y) => x >= 0 && y >= 0 && x < l.w && y < H && l.rows[y >> 3][x >> 3] === "#";
var AT = new Int8Array(W * H).fill(-1);
WORD.forEach((l, i) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < l.w; x++) if (on(l, x, y)) AT[y * W + l.x + x] = i;
});
var letterAt = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : AT[y * W + x];
var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
var span = (t, a, b) => clamp((t - a) / (b - a));
var ease = (p) => p * p * (3 - 2 * p);
var out = (p) => 1 - (1 - p) ** 3;
var into = (p) => p ** 3;
var back = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
var bounce = (p) => {
  const n = 7.5625, d = 2.75;
  return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + 0.75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + 0.9375 : n * (p -= 2.625 / d) * p + 0.984375;
};
var hold = (t, a, b, n = 0.4) => ease(Math.min(span(t, a, a + n), 1 - span(t, b - n, b)));
var mix = (a, b, p) => {
  const k = clamp(p), m = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s;
  return m(16) | m(8) | m(0);
};
var hue = (h, s = 0.85, l = 0.56) => {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  h = (h % 1 + 1) % 1;
  return f(0) << 16 | f(8) << 8 | f(4);
};
var rnd = (a, b = 0) => {
  let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
};
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
var dither = (x, y, p) => p >= 1 || p > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
var Grid = class {
  px = new Int32Array(W * H).fill(NONE);
  /** The colour of the word, a step towards the page from there, two steps, and a colour that stands out from the page for things like snow. */
  ink = 2039583;
  soft = 7829367;
  faint = 12566463;
  pale = C.sky;
  dark = false;
  theme(ink, dark) {
    const page = dark ? 2434341 : 16777215;
    this.ink = ink;
    this.dark = dark;
    this.soft = mix(ink, page, 0.4);
    this.faint = mix(ink, page, 0.7);
    this.pale = dark ? 16055295 : 10213877;
  }
  wipe() {
    this.px.fill(NONE);
  }
  dot(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) this.px[y * W + x] = typeof c === "number" ? c : c(x, y);
  }
  get(x, y) {
    return x >= 0 && y >= 0 && x < W && y < H ? this.px[y * W + x] : NONE;
  }
  rect(x, y, w, h, c) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
  }
  frame(x, y, w, h, c) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }
  disc(cx, cy, r, c, hole = 0) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d >= hole) this.dot(x, y, c);
    }
  }
  line(x0, y0, x1, y1, c, thick = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (thick > 1) this.rect(x - (thick - 1) / 2, y - (thick - 1) / 2, thick, thick, c);
      else this.dot(x, y, c);
    }
  }
  /** A sprite with its top left corner at x, y. `edge` clears the pixels around it, so that it stands out from the letters behind. */
  sprite(s, x, y, hues, { flip = false, edge = false, scale = 1 } = {}) {
    x = Math.round(x);
    y = Math.round(y);
    const each = (f) => s.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = hues[row[i]];
        if (c !== void 0) for (let v = 0; v < scale; v++) for (let u = 0; u < scale; u++) f(x + (flip ? row.length - 1 - i : i) * scale + u, y + j * scale + v, c);
      }
    });
    if (edge) each((i, j) => {
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) this.dot(i + u, j + v, NONE);
    });
    each((i, j, c) => this.dot(i, j, c));
  }
  /** One letter, moved and squashed. Without `put` it is where it belongs. */
  letter(l, c = this.ink, { dx = 0, dy = 0, sx = 1, sy = 1, foot: foot2 = 1 } = {}) {
    if (typeof l === "number") l = WORD[l];
    const w = l.w * Math.abs(sx), h = H * Math.abs(sy), x0 = l.x + dx + (l.w - w) / 2, y0 = dy + (H - h) * foot2;
    if (w < 0.5 || h < 0.5) return;
    for (let y = Math.round(y0); y < Math.round(y0 + h); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      let u = Math.floor((x + 0.5 - Math.round(x0)) / Math.max(1, Math.round(x0 + w) - Math.round(x0)) * l.w), v = Math.floor((y + 0.5 - Math.round(y0)) / Math.max(1, Math.round(y0 + h) - Math.round(y0)) * H);
      if (sx < 0) u = l.w - 1 - u;
      if (sy < 0) v = H - 1 - v;
      if (on(l, u, v)) this.dot(x, y, c);
    }
  }
  /** The word where it belongs, or without some of its letters. */
  word(c = this.ink, not = []) {
    for (let i = 0; i < W * H; i++) if (AT[i] >= 0 && !not.includes(AT[i])) this.px[i] = typeof c === "number" ? c : c(i % W, i / W | 0);
  }
};

// ../../../../../home/claude/tools/src/app/pixels/everyday.ts
var TAU = Math.PI * 2;
var mid = (i) => WORD[i].x + WORD[i].w / 2;
var POINTER = ["o......", "oo.....", "ooo....", "oooo...", "ooooo..", "oooooo.", "ooooooo", "oooo...", "oo.oo..", "o..oo..", "....oo."];
var MARKER = [".......bbb", "......bbbb", ".....bbbbb", "....bbbbb.", "...kbbbb..", "..kkkbb...", "..kkkk....", ".yykk.....", "yyyy......", "yy........"];
var SCISSORS = [
  [".......rrr..", "......r...r.", "kk....r...r.", ".kkkk..rrr..", "...kkkkk....", "....kkkk....", "...kkkkk....", ".kkkk..rrr..", "kk....r...r.", "......r...r.", ".......rrr.."],
  ["............", ".......rrr..", "......r...r.", "......r...r.", "kkkkkk.rrr..", "....kkkk....", "kkkkkk.rrr..", "......r...r.", "......r...r.", ".......rrr..", "............"]
];
var BRACE = ["...ooo", "..oooo", ".ooo..", ".oo...", ".oo...", ".oo...", ".oo...", ".ooo..", "..oo..", "oooo..", "ooo...", "oooo..", "..oo..", ".ooo..", ".oo...", ".oo...", ".oo...", ".oo...", ".ooo..", "..oooo", "...ooo"];
var NOTE = ["..ooo", "..o.o", "..o..", "..o..", "ooo..", "ooo.."];
var NOTES = ["..ooooo", "..o...o", "..o...o", "..o...o", "ooo.ooo", "ooo.ooo"];
var LOCK = ["...kkkk...", "..k....k..", "..k....k..", "..k....k..", "oooooooooo", "oooooooooo", "oooo..oooo", "oooo..oooo", "ooooo.oooo", "oooooooooo", "oooooooooo"];
var TOMATO = ["....gg.gg....", ".....ggg.....", "...rrgggrr...", "..rrrrgrrrr..", ".rwwrrrrrrrr.", ".rwrrrrrrrrr.", ".rrrrrrrrrrr.", ".rrrrrrrrrrr.", "..rrrrrrrrd..", "...rrrrrdd...", ".....ddd....."];
var turned = (s, q) => {
  const n = Math.max(s.length, s[0].length), at = (x, y) => s[y]?.[x] ?? ".";
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_2, x) => q === 0 ? at(x, y) : q === 1 ? at(y, n - 1 - x) : q === 2 ? at(n - 1 - x, n - 1 - y) : at(n - 1 - y, x)).join(""));
};
var MORSE = (() => {
  const beats = [];
  let at = 0;
  ["-", "---", "---", ".-..", "..."].forEach((code, i) => {
    for (const c of code) {
      const n = c === "-" ? 3 : 1;
      beats.push([i, at, at + n]);
      at += n + 1;
    }
    at += 2;
  });
  return beats;
})();
var EVERYDAY = [
  {
    id: "highlighter",
    title: "Highlighter",
    tier: "common",
    about: ["pdf", "text"],
    seconds: 4.6,
    start: () => (g, t) => {
      const lines = [[2, 0.3, 1.2], [21, 1.5, 2.4]], gone = span(t, 3.4, 4.3), ends = lines.map(([, a, b]) => ease(span(t, a, b)) * (W + 8) - 4);
      const under = (x, y) => lines.some(([top], k) => y >= top && y < top + 17 && x <= ends[k] - (y & 1)) && !dither(x, y, gone);
      g.rect(0, 0, W, 40, (x, y) => under(x, y) ? C.gold : NONE);
      g.word((x, y) => under(x, y) ? C.black : g.ink);
      lines.forEach(([top, a, b], k) => {
        if (t > a - 0.15 && t < b + 0.15) g.sprite(MARKER, ends[k] - 1, top + 5, { b: C.blue, k: g.soft, y: C.yellow }, { edge: true });
      });
    }
  },
  {
    id: "scanner",
    title: "Scanner",
    tier: "common",
    about: ["pdf", "image", "text"],
    seconds: 4,
    start: () => (g, t) => {
      const there = ease(span(t, 0.2, 1.8)) * (W + 40) - 20, again = ease(span(t, 2.1, 3.7)) * (W + 40) - 20, bar = t < 1.95 ? there : W - again;
      g.word((x, y) => {
        const near = 1 - Math.abs(x - bar) / 16;
        return near > 0 && dither(x, y, near) ? C.blue : x < bar && y % 4 > 1 ? mix(g.ink, C.blue, 0.75) : g.ink;
      });
      g.rect(bar - 1, 0, 3, 40, C.blue);
      g.rect(bar, 0, 1, 40, C.white);
    }
  },
  {
    id: "equalizer",
    title: "Equalizer",
    tier: "common",
    about: ["audio"],
    seconds: 5,
    start: (seed) => (g, t) => {
      const loud = hold(t, 0, 5, 0.6), level = (k) => {
        const wave = 0.66 + 0.24 * Math.sin(t * (5 + rnd(k, seed) * 5) + k * 1.7) + 0.16 * Math.sin(t * 11 + k * 2.9);
        return 40 * (1 - loud * (1 - clamp(wave, 0.3)));
      };
      g.word((x, y) => {
        const h = level(x >> 2), up = 40 - y;
        if (up > h) return loud > 0.3 && up < h + 4 && up > h + 2 ? C.white * +g.dark || C.blue : NONE;
        return loud > 0.05 && up > h - 3 ? up > 28 ? C.red : up > 15 ? C.yellow : C.green : g.ink;
      });
    }
  },
  {
    id: "cassette",
    title: "Mixtape",
    tier: "common",
    about: ["audio"],
    seconds: 5.4,
    start: () => (g, t) => {
      const on2 = hold(t, 0, 5.4, 0.5), full = on2 > 0.85;
      g.word(g.ink, [1, 2]);
      [1, 2].forEach((i, k) => {
        if (!full) {
          g.letter(i, g.ink, { sy: 1 - 0.4 * on2 / 0.85, foot: 0.5 });
          return;
        }
        const cx = mid(i) - 0.5, turn = -t * 4, tape = k ? 6.5 + t * 0.9 : 11.4 - t * 0.9;
        g.disc(cx, 19.5, 12, g.ink);
        g.disc(cx, 19.5, Math.min(11, tape), C.orange, 5.4);
        g.disc(cx, 19.5, 4.6, NONE);
        for (let s = 0; s < 3; s++) {
          const a = turn + s * TAU / 3;
          g.line(cx + Math.cos(a) * 1.5, 19.5 + Math.sin(a) * 1.5, cx + Math.cos(a) * 5, 19.5 + Math.sin(a) * 5, k ? C.blue : C.gold, 2);
        }
      });
      if (full) {
        g.rect(37, 32, 26, 1, C.orange);
        [0, 1, 2].forEach((k) => {
          const p = (t * 0.55 + k / 3) % 1;
          g.sprite(k === 1 ? NOTES : NOTE, 85 + p * 30, 12 - p * 14 + Math.sin(p * 9) * 2, { o: LAMPS[k] }, { edge: true });
        });
      }
    }
  },
  {
    id: "crop",
    title: "Crop",
    tier: "common",
    about: ["image"],
    seconds: 5,
    start: () => (g, t) => {
      const at = ease(span(t, 0.7, 1.7)) * (1 - ease(span(t, 3.1, 4))), show = t > 0.15 && t < 4.75, x = Math.round(24 * at), w = Math.round(W - 66 * at), y = 0, h = 40;
      g.word((i) => i >= x && i < x + w ? g.ink : g.faint);
      if (!show) return;
      const ant = (i, j) => (i + j - Math.floor(t * 12) & 7) < 4;
      g.frame(x, y, w, h, (i, j) => ant(i, j) ? C.blue : g.dark ? C.black : C.white);
      for (const [i, j] of [[x, y], [x + w - 4, y], [x, h - 4], [x + w - 4, h - 4], [x + w / 2 - 2, y], [x + w / 2 - 2, h - 4]]) {
        g.rect(i - 1, j - 1, 6, 6, NONE);
        g.rect(i, j, 4, 4, C.blue);
      }
      g.sprite(POINTER, x + w - 2, 25 + Math.sin(t * 2), { o: C.red }, { edge: true });
    }
  },
  {
    id: "bezier",
    title: "Pen tool",
    tier: "common",
    about: ["vector"],
    seconds: 5.2,
    start: () => (g, t) => {
      const pull = ease(span(t, 1.5, 2.3)), let_go = t > 2.9 ? Math.exp(-(t - 2.9) * 3.2) * Math.cos((t - 2.9) * 13) : 1, sy = 1 + 0.25 * pull * let_go;
      const nodes = [[0, 0], [23, 0], [23, 7], [15, 39], [8, 39], [0, 7], [25, 0], [48, 0], [48, 39], [25, 39], [50, 0], [73, 0], [73, 39], [50, 39], [75, 0], [82, 0], [90, 32], [90, 39], [75, 39], [92, 8], [115, 8], [115, 39], [92, 39]];
      g.word(g.ink, [4]);
      g.letter(4, g.ink, { sy });
      nodes.forEach(([x, y], k) => {
        const a = 0.2 + k * 0.035, b = 4.1 + k * 0.035;
        if (t < a || t > b) return;
        if (x > 91) y = 40 - (40 - y) * sy;
        g.rect(x - 2, y - 2, 5, 5, NONE);
        g.rect(x - 1, y - 1, 3, 3, k % 5 ? C.blue : C.red);
      });
      const top = 40 - 32 * sy;
      if (t > 1.1 && t < 3.4) {
        g.line(94, top + 5, 112, top - 5 + 6 * (1 - pull), C.blue);
        g.rect(93, top + 4, 3, 3, C.blue);
      }
      if (t > 0.9 && t < 3.9) {
        const p = ease(span(t, 0.9, 1.5)), q = ease(span(t, 3.3, 3.9));
        g.sprite(POINTER, 119 - 16 * p + 20 * q, 26 - 18 * p + (t < 2.9 ? -8 * pull : 0) + 14 * q, { o: C.yellow }, { edge: true });
      }
    }
  },
  {
    id: "braces",
    title: "Minify",
    tier: "common",
    about: ["dev"],
    seconds: 4.4,
    start: () => (g, t) => {
      const squeeze = [1, 1.55, 2.1].reduce((s, a, k2) => s + back(span(t, a, a + 0.3)) * [0.1, 0.1, 0.12][k2], 0) * (1 - back(span(t, 2.9, 3.3))), k = 1 - squeeze, come = out(span(t, 0.2, 0.8)) * (1 - ease(span(t, 3.4, 3.9)));
      for (let i = 0; i < 5; i++) g.letter(i, g.ink, { dx: (mid(i) - 58) * (k - 1), sx: k });
      const edge = 58 * k;
      if (come > 0) {
        g.sprite(BRACE, 58 - edge - 14 + 1 * come * 13, -1, { o: C.yellow }, { edge: true, scale: 2 });
        g.sprite(BRACE, 58 + edge + 2 - come * 13, -1, { o: C.blue }, { edge: true, scale: 2, flip: true });
      }
    }
  },
  {
    id: "typing",
    title: "Typed again",
    tier: "common",
    about: ["text", "dev"],
    seconds: 4.6,
    start: () => (g, t) => {
      const left = t < 0.7 ? 5 : t < 1.7 ? 5 - Math.ceil((t - 0.7) / 0.2) : clamp(Math.floor((t - 1.9) / 0.3), 0, 5), typing = t > 1.8;
      for (let i = 0; i < left; i++) {
        const age = t - 1.9 - (i + 1) * 0.3;
        g.letter(i, typing && age < 0.28 ? LAMPS[i % 4] : g.ink);
      }
      const x = left ? Math.min(113, WORD[left - 1].x + WORD[left - 1].w + 1) : 0, blink = t < 0.7 || t > 3.5 ? (t * 3.2 | 0) % 2 === 0 : true;
      if (t > 0.12 && t < 4.4 && blink) {
        if (left === 5) g.rect(x - 1, 0, 1, 40, NONE);
        g.rect(x, 0, 3, 40, C.blue);
      }
    }
  },
  {
    id: "odometer",
    title: "Odometer",
    tier: "common",
    about: ["number"],
    seconds: 4.6,
    start: (seed) => {
      const reels = WORD.map((_, i) => Array.from({ length: 7 + i * 2 }, (_2, k) => Math.floor(rnd(i * 31 + k, seed) * 10)));
      return (g, t) => reels.forEach((digits, i) => {
        const n = digits.length + 1, p = span(t, 0.15, 2.3 + i * 0.45), at = (p < 1 ? ease(p) ** 0.9 + 0.02 * Math.sin(p * Math.PI) : 1) * n;
        [Math.floor(at), Math.floor(at) + 1].forEach((k) => {
          const dy = (k - at) * 44;
          if (Math.abs(dy) > 43) return;
          if (k <= 0 || k >= n) {
            if (k <= n) g.letter(i, g.ink, { dy });
            return;
          }
          const l = face(`${digits[k - 1]}`), sx = WORD[i].w / 24;
          g.letter({ ...l, x: WORD[i].x - (24 - WORD[i].w) / 2 }, k % 3 ? g.ink : LAMPS[(k + i) % 4], { dy, sx });
        });
      });
    }
  },
  {
    id: "countdown",
    title: "Film leader",
    tier: "common",
    about: ["video"],
    seconds: 4.2,
    start: () => (g, t) => {
      const n = Math.floor((t - 0.4) / 1.05), p = (t - 0.4) % 1.05 / 1.05, run = t > 0.4 && n < 3;
      if (!run) {
        g.word();
        return;
      }
      const hue2 = [C.blue, C.yellow, C.red][n], swept = (x, y) => (Math.atan2(x - 57.5, 19.5 - y) + TAU) % TAU / TAU < p;
      g.word((x, y) => swept(x, y) ? mix(g.ink, hue2, 0.85) : g.soft);
      const a = p * TAU;
      g.line(58, 20, 58 + Math.sin(a) * 70, 20 - Math.cos(a) * 70, hue2, 1);
      g.disc(57.5, 19.5, 23, NONE);
      g.disc(57.5, 19.5, 21, hue2, 19.6);
      const d = face(`${3 - n}`), s = 0.7;
      g.letter({ ...d, x: 46 }, g.ink, { sx: s, sy: s, foot: 0.5 });
    }
  },
  {
    id: "pomodoro",
    title: "Pomodoro",
    tier: "common",
    about: ["number"],
    seconds: 4.8,
    start: () => {
      const turns = [0, 1, 2, 3].map((q) => turned(TOMATO, q));
      return (g, t) => {
        const x = -14 + span(t, 0.1, 4.5) * 132, hop = Math.abs(Math.sin(span(t, 0.1, 4.5) * Math.PI * 6)) * 5;
        for (let i = 0; i < 5; i++) {
          const d = clamp(1 - Math.abs(x + 6 - mid(i)) / 15);
          g.letter(i, g.ink, { sy: 1 - 0.32 * ease(d) });
        }
        g.sprite(turns[Math.floor(x / 5 + 40) % 4], x, 27 - hop, { r: C.red, d: C.wine, g: C.green, w: 16752015 }, { edge: true });
      };
    }
  },
  {
    id: "snake",
    title: "Snake",
    tier: "common",
    about: ["dev"],
    seconds: 6.4,
    start: () => {
      const way = [[-44, 4], [45, 4], [45, 20], [36, 20], [36, 36], [54, 36], [54, 12], [62, 12], [62, 28], [79, 28], [79, 4], [87, 4], [87, 20], [104, 20], [104, 36], [170, 36]], food = [[20, 4], [36, 28], [62, 20], [87, 12], [112, 36]];
      const at = (d) => {
        for (let k = 1; k < way.length; k++) {
          const [a, b] = way[k - 1], [x, y] = way[k], n = Math.abs(x - a) + Math.abs(y - b);
          if (d <= n) return [a + (x - a) * d / n, b + (y - b) * d / n];
          d -= n;
        }
        return [999, 0];
      };
      const total = way.reduce((s, [x, y], k) => k ? s + Math.abs(x - way[k - 1][0]) + Math.abs(y - way[k - 1][1]) : 0, 0);
      const met = food.map(([x, y]) => {
        for (let d = 0; d < total; d++) {
          const [a, b] = at(d);
          if (Math.hypot(a - x, b - y) < 3) return d;
        }
        return 0;
      });
      return (g, t) => {
        const head = Math.floor(span(t, 0, 6.3) * (total + 10) / 2) * 2, ate = met.filter((d) => d <= head).length;
        g.word();
        food.forEach(([x2, y2], k) => {
          if (head < met[k] && t > 0.2) {
            g.rect(x2 - 3, y2 - 3, 7, 7, NONE);
            g.rect(x2 - 2, y2 - 2, 5, 5, C.red);
            g.rect(x2, y2 - 3, 2, 2, C.green);
          }
        });
        const long = 26 + ate * 5;
        for (let pass = 0; pass < 2; pass++) for (let d = 0; d < long; d += 1) {
          const [x2, y2] = at(head - d);
          if (head - d >= 0) g.rect(x2 - (pass ? 2 : 3), y2 - (pass ? 2 : 3), pass ? 5 : 7, pass ? 5 : 7, pass ? Math.floor((head - d) / 5) % 2 ? C.green : C.leaf : NONE);
        }
        const [x, y] = at(head);
        g.rect(x - 2, y - 2, 5, 5, C.green);
        g.rect(x - 1, y - 1, 1, 1, C.black);
        g.rect(x + 1, y - 1, 1, 1, C.black);
      };
    }
  },
  {
    id: "pages",
    title: "Turning pages",
    tier: "common",
    about: ["pdf"],
    seconds: 4.2,
    start: () => (g, t) => WORD.forEach((_, i) => {
      const a = ease(span(t, 0.2 + i * 0.22, 2.9 + i * 0.22)) * TAU, c = Math.cos(a);
      const lift = Math.abs(Math.sin(a));
      g.letter(i, c < 0 ? LAMPS[i % 4] : (x) => lift > 0.3 && (x & 3) === 0 ? g.soft : g.ink, { sx: Math.abs(c) < 0.07 ? 0.07 : c, sy: 1 - lift * 0.08, foot: 0.5 });
    })
  },
  {
    id: "glitch",
    title: "Bad signal",
    tier: "common",
    about: ["video"],
    seconds: 3.6,
    start: (seed) => (g, t) => {
      const f = Math.floor(t * 15), burst = t > 0.3 && t < 0.9 || t > 1.3 && t < 1.55 || t > 2 && t < 3.1, wild = burst ? 1 : 0;
      if (!wild) {
        g.word();
        return;
      }
      const slip = (y) => {
        const r = rnd(Math.floor(y / 4), f >> 1 ^ seed);
        return r > 0.62 ? Math.round((rnd(y >> 2, f + seed) - 0.5) * 22) : 0;
      };
      for (const [dx, c] of [[-3, C.red], [3, C.blue], [0, g.ink]]) for (let y = 0; y < 40; y++) {
        const s = slip(y) + dx;
        for (let x = 0; x < W; x++) if (letterAt(x - s, y) >= 0) g.dot(x, y, c);
      }
      const line = f * 7 % 40;
      g.rect(0, line, W, 1, C.green);
    }
  },
  {
    id: "cmyk",
    title: "Print layers",
    tier: "common",
    about: ["image", "pdf"],
    seconds: 4.4,
    start: () => (g, t) => {
      const apart = hold(t, 0.1, 4.2, 1), move = (a) => [Math.round(Math.cos(a + t * 1.6) * 9 * apart), Math.round(Math.sin(a + t * 1.6) * 4 * apart)];
      const plates = [[0, 4], [TAU / 3, 2], [TAU * 2 / 3, 1]].map(([a, bit]) => [...move(a), bit]);
      if (apart < 0.06) {
        g.word();
        return;
      }
      const inks = { 4: C.blue, 2: C.pink, 1: C.gold, 6: C.violet, 5: C.green, 3: C.red, 7: g.ink };
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) {
        const has = plates.reduce((s, [dx, dy, bit]) => s | (letterAt(x - dx, y - dy) >= 0 ? bit : 0), 0);
        if (has) g.dot(x, y, inks[has]);
      }
    }
  },
  {
    id: "fill",
    title: "Paint bucket",
    tier: "common",
    about: ["image", "vector"],
    seconds: 5,
    start: (seed) => {
      const hue2 = LAMPS[seed % 4];
      return (g, t) => {
        const level = ease(span(t, 0.2, 2.1)) * 48 - ease(span(t, 2.8, 4.7)) * 48, deep = mix(hue2, C.black, 0.3);
        g.word((x, y) => {
          const top = 42 - level + Math.sin(x * 0.16 + t * 6) * 1.8 + Math.sin(x * 0.07 - t * 4) * 1.5;
          if (y < top || level < 0.5) return g.ink;
          if (y < top + 2) return mix(hue2, C.white, 0.6);
          const b = rnd(x * 3, seed), up = 40 - (t * 14 + b * 60) % 40;
          return b > 0.9 && Math.abs(y - up) < 1 ? mix(hue2, C.white, 0.6) : dither(x, y, (y - top) / 60) ? deep : hue2;
        });
      };
    }
  },
  {
    id: "morse",
    title: "Morse code",
    tier: "common",
    about: ["text"],
    seconds: 5.2,
    start: () => (g, t) => {
      const u = (t - 0.25) / 0.088, now = MORSE.find(([, a, b]) => u >= a && u < b);
      g.word(g.ink, now ? [now[0]] : []);
      if (now) {
        g.letter(now[0], C.yellow, { sy: now[2] - now[1] > 1 ? 0.86 : 0.94 });
      }
      MORSE.forEach(([i, a, b]) => {
        const x = 60 + (a - u) * 4;
        if (u < a || x < -14 || t > 4.9) return;
        g.rect(x - 1, 17, (b - a) * 4 + 1, 6, NONE);
        g.rect(x, 18, (b - a) * 4 - 1, 4, LAMPS[i % 4]);
      });
    }
  },
  {
    id: "password",
    title: "Password",
    tier: "common",
    about: ["pdf", "dev"],
    seconds: 4.8,
    start: () => (g, t) => {
      const shake = t > 1.7 && t < 2.3 ? Math.round(Math.sin(t * 38) * 2) : 0, wrong = t > 1.7 && t < 2.4, right = t > 3;
      WORD.forEach((_, i) => {
        const a = 0.2 + i * 0.24, b = 3.2 + i * 0.1, shut = ease(span(t, a, a + 0.18)) * (1 - span(t, b, b + 0.2)), dot = shut > 0.95;
        if (!dot) g.letter(i, shut > 0 && right ? C.green : g.ink, { sy: 1 - 0.75 * shut, sx: 1 - 0.5 * shut, foot: 0.5 });
        else g.disc(mid(i) - 0.5 + shake, 19.5, 6, wrong ? C.red : right ? C.green : C.blue);
      });
      if (t > 1.4 && t < 3.5) {
        const up = t > 2.8 ? 4 : 0;
        g.rect(54, 8, 16, 24, NONE);
        const s = LOCK;
        g.sprite(s.slice(0, 4), 57 + shake, 10 - up, { k: g.soft });
        if (up) g.rect(60, 10, 1, 4, g.soft);
        g.sprite(s.slice(4), 57 + shake, 14, { o: wrong ? C.red : right ? C.green : C.yellow });
      }
    }
  },
  {
    id: "signature",
    title: "Signature",
    tier: "common",
    about: ["pdf"],
    seconds: 4.8,
    start: () => {
      const at = (p) => p < 0.8 ? [12 + p / 0.8 * 84 + Math.sin(p * 47) * 6, 20 + Math.cos(p * 47) * (13 - p * 9) + Math.sin(p * 9) * 2] : [98 - (p - 0.8) / 0.2 * 80, 35 - Math.sin((p - 0.8) / 0.2 * Math.PI) * 3];
      return (g, t) => {
        const p = span(t, 0.3, 2.9), gone = span(t, 3.6, 4.5);
        g.word();
        const n = Math.floor(p * 420);
        for (const pass of [0, 1]) for (let k = 0; k < n; k++) {
          const [x, y] = at(k / 420);
          if (pass) {
            if (!dither(Math.round(x), Math.round(y), gone)) g.rect(x, y, 2, 2, C.blue);
          } else if (gone < 0.5) g.rect(x - 1, y - 1, 4, 4, NONE);
        }
        if (p > 0 && t < 3.2) {
          const [x, y] = at(p);
          g.sprite(["......yy", ".....yyy", "....yyy.", "...yyy..", "..yyy...", ".kyy....", ".kk.....", "k......."], x, y - 7, { y: C.yellow, k: g.dark ? C.white : C.black }, { edge: true });
        }
      };
    }
  },
  {
    id: "split",
    title: "Split and merge",
    tier: "common",
    about: ["pdf"],
    seconds: 5,
    start: () => (g, t) => {
      const cut = -14 + span(t, 0.1, 1.7) * (W + 28), apart = Math.round(6 * ease(span(t, 1.8, 2.2)) * (1 - bounce(span(t, 3.3, 4.1)))), slide = Math.round(12 * ease(span(t, 2.3, 2.8)) * (1 - ease(span(t, 2.9, 3.3))));
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
        const low = y >= 20;
        g.dot(x + (low ? slide : -slide), y + (low ? apart : -apart), g.ink);
      }
      if (t < 1.75) {
        for (let x = 0; x < W; x++) if (x < cut && letterAt(x, 20) >= 0) g.dot(x, 20, NONE);
        for (let x = 0; x < W; x++) if (x > cut + 12 && t > 0.1 && x % 6 < 3) g.rect(x, 19, 1, 2, C.blue);
        g.sprite(SCISSORS[Math.floor(t * 8) % 2].map((r) => [...r].reverse().join("")), cut, 15, { r: C.red, k: g.dark ? C.white : g.soft }, { edge: true });
      }
      if (t > 4.05 && t < 4.4) g.word((x, y) => Math.abs(y - 20) < (t - 4.05) * 70 && Math.abs(y - 20) > (t - 4.05) * 70 - 5 ? C.green : g.ink);
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/famous.ts
var TAU2 = Math.PI * 2;
var mid2 = (i) => WORD[i].x + WORD[i].w / 2;
var MOON = { m: 15983539, d: 13481594, s: 11046741, k: 2826520 };
var RABBIT = [
  ["...ww...ww...", "...wp..wp....", "...wp.wp.....", "...wwwww.....", "..wwwwwww....", "..wwkwwkw....", "..wwwwpww....", "...wwwww.....", "..rrrrrr.....", ".rrryrrrww...", "wwrrrrrr.gg..", "wwrryrr..gg..", "..wwwwww.....", "..www.www....", ".www...www..."],
  [".ww..ww......", ".wpw..wp.....", "..wpw.wp.....", "...wwwww.....", "..wwwwwww....", "..wwkwwkw....", "..wwwwpww....", "...wwwww.....", "..rrrrrr.....", ".rrryrrrww...", "wwrrrrrr.gg..", "wwrryrr..gg..", "..wwwwww.....", "...wwww......", "...ww.ww....."]
];
var HAT = [".......bb.......", ".....bbttbb.....", "...bbttbbttbb...", "..bttbbttbbttb..", "..btbbttbbttbb..", ".bbbbbbbbbbbbbb.", "bbbb........bbbb", "bb............bb"];
var APPLE = ["...b...", "..rbgg.", ".rrrrr.", "rwrrrrr", "rrrrrrr", ".rrrrd.", "..rrd.."];
var SWORD = ["...yy...", "...yy...", "...bb...", "...bb...", "...bb...", "yyyyyyyy", "yyyyyyyy", "..swws..", ...Array(20).fill("..swws.."), "..swws..", "...ww..."];
var SAUCER = [".........cccccc.........", ".......ccwccccccc.......", "......cccccccccccc......", "...ssssssssssssssssss...", ".sssssssssssssssssssssss", "ssrsssysssgsssysssrsssss", ".ddddddddddddddddddddddd", ".....dddddddddddddd....."];
var LANDER = ["....ssss....", "...swwwws...", "...swkkws...", "..ssssssss..", ".yyyyyyyyyy.", ".yoyyoyyoyy.", ".yyyyyyyyyy.", "..y..yy..y..", ".s...oo...s.", ".s........s.", "sss......sss"];
var WALKER = [".www.", "wbbbw", "wbbbw", ".www.", "wwwww", ".www.", ".w.w.", "ww.ww"];
var CARVED = [
  ["............", "..oooooooo..", "oo........oo", "............", "..oooooooo..", ".oo..oo..oo.", "oo..oooo..oo", "o...oooo...o", "oo..oooo..oo", ".oo..oo..oo.", "..oooooooo..", "....oo..oo..", "....oo...oo.", "...oo.....oo", "...oo..oo..o", "...oo..oo..o", "...oo...oooo", "...o........", "............", "............"],
  ["............", "............", "....oooo....", "..oooooooo..", ".oo......oo.", ".o........o.", "oo...oo...oo", "oo..oooo..oo", "oo..oooo..oo", "oo...oo...oo", ".o........o.", ".oo......oo.", "..oooooooo..", "....oooo....", "............", "..o..oo..o..", ".o...oo...o.", "o....oo....o", "............", "............"],
  ["............", "...oooo.....", "..oooooo....", "..oo.ooooo..", "..oooooo.o..", "...oooo.....", "..ooooooo...", "..oooooooo..", "..ooooooooo.", "..o.ooooooo.", "..o..ooooooo", "..oo..oooooo", "...oo..ooooo", "....ooooo.oo", ".....oo.o..o", ".....o..o...", ".....o..o...", "....oo.oo...", "...ooooooo..", "............"],
  ["....o...", "...ooo..", "..ooooo.", "..ooooo.", ".oo.ooo.", ".ooooo..", ".oo.oo..", ".ooooo..", "..oooo..", "..ooo...", "...o....", "...o....", "...o....", "...o....", "...o....", "...o....", "...o....", "..ooo...", "........", "........"],
  ["............", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".....oo.....", "....oooo....", "....oooo....", ".....oo.....", "............", "............"]
];
var GREEK = [["###", ".#.", ".#.", ".#.", ".#."], ["###", "#.#", "#.#", "#.#", "###"], ["###", "#.#", "#.#", "#.#", "###"], [".#.", ".#.", "#.#", "#.#", "#.#"], ["###", "#..", ".#.", "#..", "###"]].map((rows, i) => ({ x: WORD[i].x - (24 - WORD[i].w) / 2, w: 24, rows }));
var MONA = [
  "aaaaaaabbbaaaaaaaa",
  "aaaaahhhhhhhaaaaaa",
  "aaaahhhhhhhhhaaaaa",
  "aaahhhffffffhhaaaa",
  "aaahhfffffffhhaaaa",
  "cachhffffffffhhcaa",
  "cachhffffffffhhccc",
  "cchhfeeffeeffhhccc",
  "cchhfwkffwkffhhccc",
  "cchhfffffffffhhccc",
  "cchhffffgffffhhccc",
  "ddhhffffgffffhhddd",
  "ddhhfffffffffhhddd",
  "ddhhffmmmmmffhhddd",
  "ddhhfffffffffhhhdd",
  "ddhhhfffffffhhhhdd",
  "dhhhhhfffffhhhhhdd",
  "dhhhhhgffffhhhhhdd",
  "dhhhhgffffffhhhhdd",
  "dhhvvfffffffffvhhd",
  "dhvvvfffffffffvvhd",
  "hvvvvvfffffffvvvvh",
  "hvvvvvvvvvvvvvvvvh",
  "vvvvvvvvvvvvvvvvvv",
  "vvvuuvvvvvvvvuuvvv",
  "vvuuuuvvvvvvuuuuvv",
  "vvuuuufffffguuuuvv",
  "vvuuufffffffffuuvv",
  "vvvuffffffffffvvvv",
  "vvvvvffffffvvvvvvv",
  "vvvvvvvvvvvvvvvvvv",
  "vvvvvvvvvvvvvvvvvv"
];
var ADAM = ["..................sss.........", "sssssssss......ssssssss.......", "sssssssssssssssssssssssss.....", "sssssssssssssssssssssssssss...", "sssssssssssssssssssddsssssss..", "ddsssssssssssssssssssdd..ssss.", "..dddddddssssssssssssss....ss.", ".........dddddssss.ssss.......", "..............ddss..sss.......", "................sss..ss.......", ".................ss..........."];
var GIVER = ["...........ssss...............", "........sssssssss......sssssss", ".....sssssssssssssssssssssssss", "ssssssssssssssssssssssssssssss", "sssssssssddssssssssssssssssssr", "......sssssssssssssssssssssrrr", "......sssddssssssssssssssrrrrr", ".......ssssssssssssdddddrrrrrr", "........ddssssdddd.......rrrrr", "...........................rrr"];
function horse(g, x, y, p, c, dark) {
  const parts = (grow, body, far) => {
    const leg = (hx, phase, fore, k) => {
      const a = (p + phase) * TAU2, swing = Math.sin(a) * 0.95, lift = Math.max(0, Math.cos(a)), hipY = y + 13;
      const kx = x + hx + Math.sin(swing) * 6, ky = hipY + Math.cos(swing) * 6, bend = fore ? swing - lift * 1.5 : swing + lift * 0.4 - 0.5;
      g.line(x + hx, hipY, kx, ky, k, 3 + grow);
      g.line(kx, ky, kx + Math.sin(bend) * 7, ky + Math.cos(bend) * 7, k, 2 + grow);
    };
    leg(8, 0.55, false, far);
    leg(25, 0.05, true, far);
    for (let i = 0; i <= 18; i++) g.disc(x + 8 + i, y + 9.5 + Math.sin(i / 18 * Math.PI) * 0.8, 4.4 - Math.sin(i / 18 * Math.PI) * 0.7 + grow * 0.7, body);
    g.line(x + 25, y + 8, x + 32, y + 1, body, 5 + grow);
    g.line(x + 32, y + 1, x + 38, y + 5, body, 3 + grow);
    g.rect(x + 31, y - 2, 2, 3, body);
    g.line(x + 5, y + 8, x - 3, y + 6 + Math.sin(p * TAU2) * 3, far, 2 + grow);
    g.line(x + 24, y + 4, x + 30, y - 1, far, 1 + grow);
    leg(9, 0.4, false, body);
    leg(26, 0.9, true, body);
  };
  parts(2, NONE, NONE);
  parts(0, c, dark);
  g.dot(x + 33, y + 1, C.white);
}
var FAMOUS = [
  {
    id: "wave",
    title: "The Great Wave",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.4,
    start: (seed) => (g, t) => {
      const p = span(t, 0.3, 5.9), cx = 150 - p * 230, sea = 9 * hold(t, 0, 6.4, 0.9);
      const height = (x) => {
        const u = x - cx;
        return sea + Math.sin(x * 0.13 + t * 4) * 1.6 * Math.min(1, sea / 4) + 32 * (u < 0 ? Math.exp(-((u / 11) ** 2)) : Math.exp(-((u / 34) ** 2)));
      };
      for (let i = 0; i < 5; i++) {
        const up = clamp((height(mid2(i)) - 14) / 26);
        g.letter(i, g.ink, { dy: -Math.round(up * 5 * Math.sin(t * 5 + i)) });
      }
      if (t > 0.5 && t < 5.8) {
        const f = Math.min(1, span(t, 0.5, 1), 1 - span(t, 5.4, 5.8));
        for (let j = 0; j < 9 * f; j++) g.rect(Math.max(33, 37 - j), 32 - 9 * f + j, Math.min(8, 1 + j * 2), 1, () => j < 3 ? C.white * +g.dark || C.sky : 5996437);
      }
      const deep = 2050938, light = 8238291, foam = g.dark ? 16183778 : 14216437;
      for (let x = 0; x < W; x++) {
        const h = height(x), top = Math.round(40 - h);
        if (h < 0.6) continue;
        g.dot(x, top - 1, NONE);
        for (let y = Math.max(0, top); y < 40; y++) {
          const d = y - top;
          g.dot(x, y, d < 2 ? foam : Math.floor((d + Math.abs(x - cx) * 0.35) / 4) % 2 ? deep : light);
        }
      }
      const tip = 40 - 32 - sea;
      if (cx > -30 && cx < W + 20) for (let k = 0; k < 26; k++) {
        const a = k / 26, r = 11 + rnd(k, seed) * 4, x = cx - 1 - Math.sin(a * 2.6) * r, y = tip + 7 - Math.cos(a * 2.6) * 8;
        g.disc(x, y, 2.6 - a * 1.5, NONE);
        g.disc(x, y, 2 - a * 1.2, foam);
        if (k % 3 === 0) g.rect(x - 4 - rnd(k, 3) * 6, y + 4 + (t * 20 + k * 3) % 9, 1, 1, foam);
      }
    }
  },
  {
    id: "moon",
    title: "A Trip to the Moon",
    tier: "uncommon",
    about: ["video"],
    seconds: 6.4,
    start: () => (g, t) => {
      const grow = ease(span(t, 0.3, 1.1)) * (1 - ease(span(t, 5.3, 6.1))), hit = t > 2.6, ouch = hit ? Math.exp(-(t - 2.6) * 5) * Math.sin(t * 60) * 2 : 0;
      g.word(g.ink, grow > 0.05 ? [2] : []);
      if (grow > 0.05) {
        const cx = 61.5 + ouch, cy = 19.5, r = 12 + 6.5 * grow;
        g.disc(cx, cy, r + 1.5, NONE);
        g.disc(cx, cy, r, (x, y) => Math.hypot(x - cx + 4, y - cy + 3) > r * 0.98 ? MOON.d : MOON.m);
        for (const [x, y, q] of [[-10, 8, 2], [9, 11, 2.2], [-3, -14, 1.8], [11, -9, 1.6]]) g.disc(cx + x * grow, cy + y * grow, q * grow, MOON.d);
        if (grow > 0.7) {
          const shut = t > 1.7 && t < 1.85 || hit && t < 4.8;
          g.rect(cx - 9, cy - 6, 6, 1, MOON.s);
          g.rect(cx + 3, cy - 6, 6, 1, MOON.s);
          if (shut) g.rect(cx - 8, cy - 2, 5, 1, MOON.k);
          else {
            g.rect(cx - 8, cy - 3, 4, 3, C.white);
            g.rect(cx - 6, cy - 3, 2, 3, MOON.k);
          }
          if (!hit) {
            g.rect(cx + 4, cy - 3, 4, 3, shut ? MOON.m : C.white);
            g.rect(cx + 4, cy - 3, 2, 3, MOON.k);
            if (shut) g.rect(cx + 4, cy - 2, 5, 1, MOON.k);
          }
          g.rect(cx - 1, cy - 1, 2, 5, MOON.d);
          g.rect(cx - 2, cy + 4, 4, 1, MOON.s);
          if (hit && t < 4.8) {
            g.disc(cx, cy + 9.5, 2.6, MOON.k);
            g.rect(cx - 1, cy + 11, 3, 1, C.red);
          } else {
            g.rect(cx - 5, cy + 8, 10, 1, MOON.k);
            g.dot(cx - 6, cy + 7, MOON.k);
            g.dot(cx + 5, cy + 7, MOON.k);
          }
        }
        if (hit && grow > 0.7) {
          g.sprite(["..ggggggy", ".gggggggg", "ggggggggg", ".gggggggg", "..ggggggy"].map((r2) => [...r2].reverse().join("")), cx + 4, cy - 5, { g: 7307148, y: C.gold });
          g.rect(cx + 4, cy + 1, 1, 4 + t * 3 % 3, C.red);
        }
      }
      if (t > 1.6 && !hit) {
        const p = span(t, 1.6, 2.6), x = 126 - p * 59, y = 8 + Math.sin(p * Math.PI) * -8 + p * 7;
        g.sprite(["..gggggg.", ".ggggggwg", "ggggggggg", ".gggggggg", "..gggggg."], x, y, { g: 7307148, w: C.gold }, { edge: true });
        for (let k = 0; k < 5; k++) g.rect(x + 10 + k * 3, y + 2 + rnd(k, t * 15 | 0) * 2 - 1, 2, 1, k % 2 ? C.orange : C.gold);
      }
    }
  },
  {
    id: "horse",
    title: "The Horse in Motion",
    tier: "uncommon",
    about: ["video"],
    seconds: 5,
    start: () => (g, t) => {
      const p = span(t, 0.2, 4.8), x = -58 + p * 212, stride = Math.floor(t * 12) / 12 * 1.7;
      g.word((i) => Math.abs(i - x - 18) < 34 ? mix(g.ink, g.faint, 0.55 * (1 - Math.abs(i - x - 18) / 34)) : g.ink);
      for (let k = 0; k < 9; k++) {
        const at = 6 + k * 13;
        if (t > 0.15 && t < 4.7 && at > x + 38) g.rect(at, 0, 1, 40, (_, y) => y % 3 ? C.red : NONE);
      }
      horse(g, x, 12 - Math.abs(Math.sin(stride * Math.PI)) * 3, stride, C.brown, 6175258);
    }
  },
  {
    id: "fifth",
    title: "Beethoven's Fifth",
    tier: "uncommon",
    about: ["audio"],
    seconds: 6,
    start: () => {
      const beats = [[0.4, 0, false], [0.62, 1, false], [0.84, 2, false], [1.06, 3, true], [2.8, 0, false], [3.02, 1, false], [3.24, 2, false], [3.46, 4, true]];
      return (g, t) => {
        const boom = beats.filter(([a, , long]) => long && t >= a && t < a + 0.3)[0], shake = boom ? Math.round(Math.sin((t - boom[0]) * 45) * 2) : 0, lines = hold(t, 0.1, 5.7, 0.4);
        for (let k = 0; k < 5; k++) for (let x = 0; x < W * lines; x++) g.dot(x, 4 + k * 8, g.faint);
        for (let i = 0; i < 5; i++) {
          const hit = beats.filter(([a, n]) => n === i && t >= a).pop(), age = hit ? t - hit[0] : 9, long = hit?.[2];
          const sy = age < 0.16 ? 1 - (long ? 0.55 : 0.28) * Math.sin(age / 0.16 * Math.PI) : long && age < 0.5 ? 1 + 0.1 * Math.sin((age - 0.16) * 20) * (1 - age * 2) : 1;
          g.letter(i, age < (long ? 1.3 : 0.2) ? long ? C.red : C.blue : g.ink, { sy: Math.min(1, sy), dx: shake * +(i !== hit?.[1]), dy: boom && !long ? -Math.round(Math.sin(span(t, boom[0], boom[0] + 0.3) * Math.PI) * 6) : 0 });
        }
        beats.forEach(([a, i, long], k) => {
          const p = span(t, a, a + (long ? 1.9 : 1.1));
          if (p > 0 && p < 1) g.sprite(long ? NOTES : NOTE, mid2(i) - 3 + Math.sin(p * 7) * 3, 26 - p * 34, { o: long ? C.yellow : LAMPS[(k + 2) % 4] }, { edge: true });
        });
      };
    }
  },
  {
    id: "rabbit",
    title: "Down the rabbit hole",
    tier: "uncommon",
    about: ["number"],
    seconds: 6.2,
    start: () => (g, t) => {
      const hole = hold(t, 1, 5.7, 0.4), n = 5, run = span(t, 0.2, 2.4), x = -14 + run * 67, jump = span(t, 2.4, 2.95);
      g.word();
      if (hole > 0) for (let y = 8; y < 32; y++) for (let i = 58; i < 66; i++) {
        const r = Math.max(Math.abs(i - 61.5) * 2.6, Math.abs(y - 19.5));
        if (r < 13 * hole) g.dot(i, y, Math.floor(r / 3 - t * 5 + 60) % 3 ? 2363967 : C.violet);
      }
      const hues = { w: g.dark ? 16777215 : 16052458, p: C.pink, k: C.black, r: C.red, y: C.gold, g: C.gold };
      if (t > 0.2 && t < 2.4) g.sprite(RABBIT[Math.floor(run * n * 2) % 2], x, 25 - Math.abs(Math.sin(run * n * Math.PI)) * 9, hues, { edge: true });
      if (jump > 0 && jump < 1) {
        const s = RABBIT[1], keep = Math.ceil(s.length * (1 - into(jump)));
        g.sprite(s.slice(0, keep), 53 + jump * 4, 20 - Math.sin(jump * Math.PI) * 14, hues, { edge: true });
      }
      if (t > 3.2 && t < 5.6) {
        const up = out(span(t, 3.2, 3.7)) * (1 - into(span(t, 5.2, 5.6))), sway = Math.sin(t * 5) * 3 * up, y = 32 - 14 * up, cx = 61.5 + sway;
        g.line(62, 40, cx, y + 7, C.gold);
        g.disc(cx, y, 9, NONE);
        g.disc(cx, y, 8, C.gold);
        g.disc(cx, y, 6, C.white);
        g.rect(cx - 1, y - 10, 3, 2, C.gold);
        const a = t * 9;
        g.line(cx, y, cx + Math.sin(a) * 5, y - Math.cos(a) * 5, C.black);
        g.line(cx, y, cx + Math.sin(a / 12) * 3, y - Math.cos(a / 12) * 3, C.red);
      }
    }
  },
  {
    id: "detective",
    title: "The detective",
    tier: "uncommon",
    about: ["text", "image"],
    seconds: 6.4,
    start: () => (g, t) => {
      const hat = bounce(span(t, 0.2, 1)) - ease(span(t, 5.6, 6.1)) * 1.2, p = ease(span(t, 1, 5.2)), cx = -16 + p * 152, cy = 17 + Math.sin(p * 11) * 5, r = 11.5;
      g.word();
      if (t > 0.2) g.sprite(HAT, 96, -9 + hat * 9, { b: 7031339, t: 12159573 }, { edge: true });
      if (t < 1 || t > 5.3) return;
      const seen = new Int32Array(29 * 29).fill(NONE);
      for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) seen[(y + 14) * 29 + x + 14] = g.get(Math.round(cx + x / 2), Math.round(cy + y / 2));
      const print = (x, y) => {
        const u = cx + x / 2 - 53, v = (cy + y / 2 - 20) * 0.8, d = Math.hypot(u, v);
        return d < 7 && Math.floor(d * 1.6 + Math.sin(Math.atan2(v, u) * 2) * 0.8) % 2 === 0;
      };
      for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 2.5) continue;
        const c = seen[(y + 14) * 29 + x + 14];
        g.dot(cx + x, cy + y, d > r + 1.6 ? NONE : d > r - 0.7 ? C.gold : c !== NONE && print(x, y) ? C.red : c !== NONE ? mix(c, C.blue, 0.28) : x + y < -8 && x + y > -12 ? C.white : g.dark ? 3362908 : 14677245);
      }
      g.line(cx + 9, cy + 10, cx + 17, cy + 20, NONE, 5);
      g.line(cx + 9, cy + 10, cx + 16, cy + 19, 8014370, 3);
    }
  },
  {
    id: "apple",
    title: "Newton's apple",
    tier: "uncommon",
    about: ["number"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const grow = hold(t, 0.1, 5.7, 0.8), fall = t - 1.6, down = clamp(fall / 0.75), y = -1 + bounce(down) * 34 * +(fall > 0), roll = span(t, 2.5, 4.3), x = 17 + roll * 104;
      WORD.forEach((_, i) => {
        const at = 2.5 + (mid2(i) - 17) / 104 * 1.8, d = i ? clamp(1 - Math.abs(t - at) / 0.22) : 0;
        g.letter(i, g.ink, { dy: -Math.round(ease(d) * 7) });
      });
      if (grow > 0) for (let j = 0; j < 13; j++) for (let i = 0; i < 26; i++) {
        const r = Math.hypot((i - 12) / 13, (j - 4) / 8.5) + (rnd(i, j) - 0.5) * 0.3;
        if (r < 1.05 * grow) g.dot(i, j, rnd(i >> 1, j >> 1) > 0.62 ? C.leaf : C.green);
      }
      if (grow > 0.5) {
        g.rect(8, 13, 8, 27, (i) => i % 3 === seed % 3 ? 7029795 : C.brown);
        g.rect(4, 5, 3, 3, C.red);
        g.rect(11, 9, 3, 3, C.red);
      }
      if (t > 0.7 && t < 4.4) g.sprite(roll > 0 && roll * 12 % 2 > 1 ? APPLE.map((r) => [...r].reverse().join("")) : APPLE, x, y, { r: C.red, d: C.wine, g: C.leaf, b: 6175258, w: 16757672 }, { edge: true });
      if (t > 2.35 && t < 3.3) {
        g.rect(25, 2 + Math.sin(t * 20), 4, 12, NONE);
        g.rect(26, 3, 2, 6, C.gold);
        g.rect(26, 11, 2, 2, C.gold);
      }
    }
  },
  {
    id: "excalibur",
    title: "The sword in the stone",
    tier: "uncommon",
    about: ["pdf", "dev"],
    seconds: 6.4,
    start: (seed) => (g, t) => {
      const come = out(span(t, 0.3, 1)) * (1 - into(span(t, 5.6, 6.1))), tug = t > 1.5 && t < 2.6 ? Math.round(Math.sin(t * 40)) : 0, up = into(span(t, 2.7, 3.2)) * (1 - ease(span(t, 4.9, 5.4))), light = hold(t, 2.8, 5.2, 0.5);
      const ray = (x, y2) => {
        const a = Math.atan2(y2 - 12, x - 50);
        return Math.sin(a * 9 + t * 1.5) > 0.35 && dither(x, y2, light * (1 - Math.hypot(x - 50, (y2 - 12) * 1.4) / 75));
      };
      if (light > 0) g.rect(0, 0, W, H, (x, y2) => ray(x, y2) ? C.gold : NONE);
      g.word((x, y2) => light > 0 && Math.hypot(x - 50, y2 - 12) < 70 * light && ray(x, y2) ? C.gold : g.ink);
      const y = 4 + (1 - come) * 40 - up * 16;
      g.sprite(SWORD.slice(0, Math.max(0, Math.round(27 - y + (1 - come) * 40))), 46 + tug, y, { y: C.yellow, b: C.wine, s: 9413552, w: g.dark ? C.white : 14280430 }, { edge: true });
      const top = 26 + (1 - come) * 16;
      for (let j = 0; j < 15; j++) {
        const w = 10 + j * 1.1 + rnd(j, seed) * 3;
        g.rect(50 - w - 1, top + j, w * 2 + 2, 1, NONE);
        g.rect(50 - w, top + j, w * 2, 1, (x) => rnd(x >> 1, j >> 1) > 0.7 ? 10132122 : rnd(x, j) > 0.8 ? 5658198 : 7829367);
      }
      if (light > 0.5) for (let k = 0; k < 7; k++) {
        const p = (t * 0.9 + rnd(k)) % 1;
        g.dot(50 + (rnd(k, 2) - 0.5) * 40, 26 - p * 26, C.white * +g.dark || C.orange);
      }
    }
  },
  {
    id: "press",
    title: "Gutenberg's press",
    tier: "uncommon",
    about: ["pdf", "text"],
    seconds: 5.6,
    start: () => (g, t) => {
      const ball = span(t, 0.3, 1.8), bx = -8 + ball * 132, down = t < 2.7 ? into(span(t, 2, 2.4)) : 1 - ease(span(t, 2.9, 3.7)), dry = span(t, 3.6, 5.2), flat = 1 - 0.5 * down, plate = 40 * 0.5 * down - 20 * (1 - down);
      WORD.forEach((_, i) => g.letter(i, (x, y) => t < 1.9 && x > bx ? g.ink : t < 0.3 ? g.ink : dither(x, y, dry) ? g.ink : t > 2.5 && rnd(x, y) > 0.93 ? g.ink : C.blue, { sy: flat }));
      if (ball > 0 && ball < 1) {
        g.disc(bx, 19 + Math.sin(t * 16) * 9, 9, NONE);
        g.disc(bx, 19 + Math.sin(t * 16) * 9, 8, (x, y) => (x + y) % 5 ? C.brown : 7029795);
        g.rect(bx - 1, 0, 3, 10 + Math.sin(t * 16) * 9, 7029795);
      }
      if (down > 0) {
        const y = Math.round(plate);
        g.rect(0, y + 1, W, 1, NONE);
        g.rect(0, y - 8, W, 8, (x, j) => j - y === -1 ? 5131854 : (x + (j & 1) * 5) % 11 ? C.brown : 7029795);
        g.rect(52, 0, 12, Math.max(0, y - 8), (_, j) => (j + y) % 4 < 2 ? 9211020 : 6052956);
      }
    }
  },
  {
    id: "life",
    title: "Game of Life",
    tier: "uncommon",
    about: ["dev"],
    seconds: 6.4,
    start: (seed) => {
      const w = W >> 1, h = H >> 1, first = new Uint8Array(w * h).map((_, i) => +(letterAt(i % w * 2, (i / w | 0) * 2) >= 0)), days = [first];
      for (let n = 0; n < 24; n++) {
        const was = days[n], now = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let c = 0;
          for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (u || v) c += was[(y + v + h) % h * w + (x + u + w) % w];
          now[y * w + x] = +(c === 3 || c === 2 && !!was[y * w + x]);
        }
        if (n === 0) for (let k = 0; k < 40; k++) {
          const i = Math.floor(rnd(k, seed) * w * h);
          now[i] = 1;
        }
        days.push(now);
      }
      return (g, t) => {
        const n = t < 0.5 ? 0 : t < 4.4 ? Math.min(24, Math.floor((t - 0.5) * 6.5)) : Math.max(0, Math.round(24 * (1 - ease(span(t, 4.6, 6)))));
        if (!n) {
          g.word();
          return;
        }
        const now = days[n], was = days[n - 1];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (now[i]) g.rect(x * 2, y * 2, 2, 2, was[i] ? g.ink : t < 4.5 ? C.green : C.blue);
          else if (was[i]) g.dot(x * 2, y * 2, g.faint);
        }
      };
    }
  },
  {
    id: "rosetta",
    title: "The Rosetta Stone",
    tier: "uncommon",
    about: ["text"],
    seconds: 6.4,
    start: () => (g, t) => WORD.forEach((l, i) => {
      const at = i * 0.14, turns = [0.3, 2.5, 4.4].map((a) => a + at), k = turns.filter((a) => t >= a).length, last = turns[k - 1] ?? -9, p = span(t, last, last + 0.28), next2 = turns[k] ?? 99, q = span(t, next2 - 0.2, next2), dy = q > 0 ? Math.round(q * 42) : Math.round((1 - out(p)) * -42);
      if (k === 0 || k === 3) g.letter(i, k === 3 && t - last < 0.5 ? C.gold : g.ink, { dy: k === 0 && q === 0 ? 0 : dy });
      else if (k === 1) {
        const s = CARVED[i], w = s[0].length * 2;
        g.sprite(s, l.x + (l.w - w) / 2, dy, { o: i % 2 ? C.gold : C.yellow }, { scale: 2 });
      } else g.letter(GREEK[i], C.blue, { dy, sx: i === 3 ? 0.8 : 1 });
    })
  },
  {
    id: "mona",
    title: "Mona Lisa",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.2,
    start: () => (g, t) => {
      const turn = t < 3 ? span(t, 0.3, 1.1) : 1 - span(t, 5.2, 5.9), sx = Math.abs(Math.cos(ease(turn) * Math.PI)), art = turn > 0.5;
      g.word(g.ink, [2]);
      if (!art) {
        g.letter(2, g.ink, { sx: Math.max(0.05, sx) });
        return;
      }
      const hues = { a: 9414522, b: 11123082, c: 8166022, d: 7174733, h: 3022100, f: 15253629, e: 10253120, g: 12883802, m: 10769722, w: 16774364, k: 1905164, v: 3881506, u: 7035436 }, look = Math.round(Math.sin(t * 2.2));
      for (let y = 0; y < 40; y++) for (let x = 0; x < 24 * sx; x++) {
        const u = Math.floor(x / sx), at = 62 - 12 * sx + x;
        g.dot(at, y, u < 3 || u > 20 || y < 4 || y > 35 ? (u + y) % 4 === 0 ? 12155408 : u === 2 || u === 21 || y === 3 || y === 36 ? 9067024 : C.gold : hues[MONA[y - 4][u - 3]]);
      }
      if (sx > 0.95) {
        for (const x of [58, 63]) {
          g.rect(x, 12, 3, 1, hues.w);
          g.dot(x + 1 + look, 12, hues.k);
        }
        if (t > 3.2 && t < 3.4) for (const x of [58, 63]) g.rect(x, 12, 3, 1, hues.g);
        if (t > 3.6) {
          g.dot(58, 16, hues.m);
          g.dot(65, 16, hues.m);
        }
        const p = (t * 30 - 40) % 80;
        g.rect(50, 0, 24, 40, (x, y) => {
          const c = g.get(x, y);
          return Math.abs(x - 50 + y - p) < 2 && c === C.gold ? C.white : c;
        });
      }
    }
  },
  {
    id: "adam",
    title: "The Creation of Adam",
    tier: "uncommon",
    about: ["image", "vector"],
    seconds: 5.8,
    start: (seed) => (g, t) => {
      const near = ease(span(t, 0.3, 2.1)) * (1 - ease(span(t, 4.3, 5.4))), spark = t - 2.3, wave = spark > 0 ? spark * 46 : -9;
      g.word((x) => {
        const d = Math.abs(Math.abs(x - 58) - wave);
        return d < 6 && wave > 0 ? LAMPS[Math.floor((Math.abs(x - 58) + seed) / 7) % 4] : g.ink;
      });
      const skin = { s: C.skin, d: 13206101, r: 11880522 }, bob = Math.sin(t * 3);
      g.sprite(ADAM, -32 + near * 58.6, 15 + bob, skin, { edge: true });
      g.sprite(GIVER, 118 - near * 59.4, 12 - bob, skin, { edge: true });
      if (spark > 0 && spark < 1.7) for (let k = 0; k < 9; k++) {
        const a = k / 9 * TAU2 + (t * 15 | 0), r = 2 + rnd(k, t * 15 | 0) * 7 * (1 - spark / 1.7);
        g.line(57, 16, 57 + Math.cos(a) * r, 16 + Math.sin(a) * r, k % 2 ? C.gold : C.blue);
      }
    }
  },
  {
    id: "saucer",
    title: "Abducted",
    tier: "uncommon",
    about: ["pdf"],
    seconds: 6.4,
    start: () => (g, t) => {
      const x = t < 4.7 ? -30 + back(span(t, 0.2, 1.3)) * 67.5 : 37.5 + into(span(t, 5.2, 6)) * 100, y = Math.sin(t * 4) * 1, beam = hold(t, 1.5, 5.1, 0.25), up = ease(span(t, 1.9, 2.9)) * (1 - ease(span(t, 3.9, 4.7))), gone = up > 0.97;
      g.word(g.ink, [1]);
      if (beam > 0) for (let j = 8; j < 40; j++) {
        const w = 5 + (j - 8) * 0.3;
        for (let i = -w; i < w; i++) if (dither(Math.round(37 + i), j + (t * 12 | 0), 0.42 * beam)) g.dot(37 + i, j, C.gold);
      }
      if (!gone) g.letter(1, up > 0.05 ? C.green : g.ink, { sy: 1 - up * 0.85, sx: 1 - up * 0.8, foot: 1 - up * 0.8, dx: Math.sin(t * 22) * 1.5 * +(up > 0.02) });
      const hue2 = LAMPS[Math.floor(t * 8) % 4];
      g.sprite(SAUCER, x - 12, y, { c: C.green, w: C.white, s: 11121853, d: 6713980, r: hue2, y: LAMPS[(Math.floor(t * 8) + 1) % 4], g: LAMPS[(Math.floor(t * 8) + 2) % 4] }, { edge: true });
      if (gone) g.rect(x - 2, y + 1, 1, 1, C.black);
    }
  },
  {
    id: "landing",
    title: "One small step",
    tier: "uncommon",
    about: ["number"],
    seconds: 7,
    start: (seed) => (g, t) => {
      const low = ease(span(t, 0.2, 1.1)) * (1 - ease(span(t, 6, 6.7))), land = out(span(t, 0.9, 2.5)), away = into(span(t, 5.6, 6.3)), y = -13 + land * 21.5 - away * 24;
      g.word(g.ink, [3, 4]);
      g.letter(3, g.ink, { sy: 1 - 0.5 * low });
      g.letter(4, g.ink, { sy: 1 - 0.5 * low });
      if (low > 0.6) {
        for (let k = 0; k < 7; k++) g.dot(75 + rnd(k, seed) * 41, rnd(k, 9) * 15, (Math.floor(t * 4) + k) % 5 ? g.faint : C.gold);
        const e = hold(t, 1, 6, 0.8);
        g.disc(83, 19 - e * 12, 3.6, (x, j) => rnd(x >> 1, j >> 1) > 0.55 ? C.green : C.blue);
      }
      if (t > 0.9 && t < 6.3) {
        g.sprite(LANDER, 97, y, { s: 11121853, w: g.dark ? C.white : 14673900, k: C.black, y: C.gold, o: C.yellow }, { edge: true });
        if (land > 0.05 && land < 0.97 || away > 0) for (let k = 0; k < 4; k++) g.rect(102 + (k & 1), y + 10 + k, 2, 1, t * 15 + k & 1 ? C.orange : C.gold);
      }
      const flag = span(t, 3.3, 3.6) * (1 - span(t, 5.4, 5.6)), hop = t > 2.8 && t < 5.4 ? Math.abs(Math.sin((t - 2.8) * 4)) * 5 : 0, wx = 97 - span(t, 2.8, 3.9) * 10 + span(t, 4.4, 5.4) * 10;
      if (flag > 0) {
        g.rect(77, 20 - 11 * flag, 1, 11 * flag, C.white * +g.dark || g.soft);
        g.rect(78, 20 - 11 * flag, 6, 4 * flag, C.red);
      }
      if (t > 2.8 && t < 5.4) g.sprite(WALKER, wx, 14 - hop, { w: g.dark ? C.white : 12174540, b: C.yellow }, { edge: true });
    }
  },
  {
    id: "tennis",
    title: "Tennis for Two",
    tier: "uncommon",
    about: ["dev", "number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const on2 = hold(t, 0.1, 6.1, 0.4), rally = (t - 0.7) / 0.82, n = Math.floor(rally), p = rally - n, play2 = rally >= 0 && n < 6, right = n % 2 === 0, x = play2 ? right ? 20 + p * 74 : 94 - p * 74 : -9, y = 24 - Math.sin(p * Math.PI) * 21;
      g.word((i, j) => {
        const k = letterAt(i, j);
        return k === 1 || k === 2 || k === 3 ? dither(i, j, 1 - on2 * 0.8) ? g.ink : g.faint : g.ink;
      });
      if (play2) {
        const hit = Math.max(0, 1 - p * 3);
        g.letter(right ? 0 : 4, mix(g.ink, C.green, hit), {});
      }
      if (on2 > 0.4) {
        g.rect(57, 24, 3, 16, NONE);
        g.rect(58, 25, 1, 15, C.green);
        g.rect(0, 39, W * on2, 1, C.green);
      }
      if (play2) {
        for (let k = 5; k >= 0; k--) {
          const q = p - k * 0.045;
          if (q < 0) continue;
          const i = right ? 20 + q * 74 : 94 - q * 74, j = 24 - Math.sin(q * Math.PI) * 21;
          if (k) g.rect(i, j, 2, 2, mix(C.green, g.dark ? 2434341 : C.white, k / 6));
          else {
            g.rect(x - 1, y - 1, 6, 6, NONE);
            g.rect(x, y, 4, 4, C.green);
          }
        }
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/season.ts
var TAU3 = Math.PI * 2;
var mid3 = (i) => WORD[i].x + WORD[i].w / 2;
var TOPS = Array.from({ length: W }, (_, x) => {
  for (let y = 0; y < H; y++) if (letterAt(x, y) >= 0) return y;
  return H;
});
var LEDGES = [[8, 57, 32], [58, 66, 32], [33, 41, 32], [83, 91, 32], [92, 116, 8]];
var REINDEER = [
  [".........b.b.", ".........bbb.", "b........bb..", ".bbbbbbbbbbbr", ".bbbbbbbbbb..", ".bbbbbbbb....", ".b.b...b.b...", "b...b.b...b.."],
  [".........b.b.", ".........bbb.", "b........bb..", ".bbbbbbbbbbbr", ".bbbbbbbbbb..", ".bbbbbbbb....", "..bb....bb...", "..b.b..b.b..."]
];
var SLEIGH = ["......rr........", ".....rrrr.......", "....wwwwww......", ".....sskk.......", ".g..wwwwww......", "ggg.rrwwrr......", "yggrrrrrrrr....y", "yyyyyyyyyyyyyyyy", "rrrrrrrrrrrrrrr.", ".rrrrrrrrrrrrr..", "...y......y.....", "yyyyyyyyyyyyyyy."];
var GIFT = [".y.y.", "..y..", "rryrr", "yyyyy", "rryrr", "rryrr"];
var SNOWMAN = ["..kkk..", ".kkkkk.", "..www..", "..kwk..", "..woo..", ".rrrrr.", "bwwkwwb", ".wwwww.", "wwwkwww", "wwwwwww", ".wwwww."];
var HEART = [".oo.oo.", "ooooooo", "owooooo", "ooooooo", ".ooooo.", "..ooo..", "...o..."];
var BAT = [["o.........o", "oo..o.o..oo", "ooo.ooo.ooo", "ooooooooooo", ".o.ooooo.o.", "....o.o...."], ["....o.o....", "....ooo....", "..ooooooo..", ".ooooooooo.", "ooo.ooo.ooo", "oo.......oo"]];
var GHOST = ["...wwwww...", "..wwwwwww..", ".wwwwwwwww.", ".wwkkwkkww.", ".wwkkwkkww.", ".wwwwwwwww.", ".wwwwkwwww.", ".wwwwkwwww.", ".wwwwwwwww.", ".wwwwwwwww.", ".ww.www.ww.", "..w..w..w.."];
var DIYA = ["oooooooooooo", ".oyooyooyoo.", "..oooooooo..", "...oooooo..."];
var snowing = (g, t, seed, amount, c = g.pale) => {
  for (let k = 0; k < 46 * amount; k++) {
    const v = 7 + rnd(k, seed) * 9, y = (rnd(k, 1) * 46 + t * v) % 46 - 3, x = rnd(k, 2) * W + Math.sin(t * 1.4 + k) * 3;
    if (letterAt(Math.round(x), Math.round(y)) < 0 || k % 3 === 0) g.dot(x, y, letterAt(Math.round(x), Math.round(y)) >= 0 ? C.sky : c);
  }
};
var covered = (g, deep) => {
  const c = g.dark ? C.white : 12576503;
  for (let x = 0; x < W; x++) {
    const d = Math.round(deep * (0.7 + 0.5 * Math.sin(x * 0.9) * Math.sin(x * 0.37) + 0.3 * rnd(x >> 1)));
    for (let k = 0; k < d; k++) if (TOPS[x] + k < H) g.dot(x, TOPS[x] + k, c);
  }
  for (const [a, b, y] of LEDGES) for (let x = Math.max(a, 33); x < b; x++) for (let k = 1; k <= deep * 0.8 * (1 - Math.abs((x - (a + b - 1) / 2) / (b - a)) * 0.8); k++) if (letterAt(x, y - k) < 0 && letterAt(x, y) >= 0) g.dot(x, y - k, c);
};
var flame = (g, x, y, t, k, size = 1) => {
  const f = Math.floor(t * 12) + k, lean = Math.round((rnd(f, k) - 0.5) * 1.6);
  for (let j = 0; j < 6 * size; j++) {
    const w = [1.4, 2, 1.8, 1.3, 0.8, 0.4][Math.floor(j / size)] * size;
    g.rect(x - w / 2 + lean * j / 6, y - j, Math.max(1, w), 1, j < 2 * size ? g.dark ? C.white : C.gold : j < 4 * size ? g.dark ? C.gold : C.yellow : C.orange);
  }
};
var SEASONS = [
  {
    id: "fairy-lights",
    title: "Fairy lights",
    tier: "common",
    season: "christmas",
    seconds: 6,
    start: () => (g, t) => {
      const p = ease(span(t, 0.1, 1.2)) - into(span(t, 5.2, 5.8)), snow = hold(t, 0.3, 5.8, 1.2);
      g.word();
      covered(g, 3.2 * snow);
      const string = (x) => 9 + Math.abs(Math.sin(x / 116 * Math.PI * 4)) * 11, all = Math.round(W * p);
      for (let x = 0; x < all; x++) {
        const y = string(x);
        g.rect(x, y - 1, 1, 3, (i, j) => letterAt(i, j) >= 0 ? NONE : g.get(i, j));
        g.dot(x, y, C.leaf);
      }
      for (let k = 0; k < 13; k++) {
        const x = 4 + k * 9;
        if (x + 4 > all) continue;
        const y = string(x), on2 = t < 2.6 ? (k + Math.floor(t * 4)) % 4 < 2 : t < 4 ? (k + Math.floor(t * 10)) % 3 === 0 : Math.floor(t * 5) % 2 === 0, c = LAMPS[k % 4];
        g.rect(x - 2, y, 5, 7, NONE);
        g.rect(x, y + 1, 1, 1, C.grey);
        g.rect(x - 1, y + 2, 3, 3, on2 ? c : mix(c, C.black, 0.55));
        g.dot(x, y + 5, on2 ? c : mix(c, C.black, 0.55));
        if (on2) g.dot(x - 1, y + 2, C.white);
      }
    }
  },
  {
    id: "snowfall",
    title: "Snowed in",
    tier: "common",
    season: "christmas",
    seconds: 7,
    start: (seed) => (g, t) => {
      const lie = ease(span(t, 0.8, 3.6)) * (1 - ease(span(t, 5.6, 6.8)));
      g.word();
      covered(g, 7 * lie);
      snowing(g, t, seed, hold(t, 0.1, 6, 1));
      if (t > 3 && t < 6) {
        const up = back(span(t, 3, 3.5)) - into(span(t, 5.5, 6));
        g.sprite(SNOWMAN.slice(0, Math.round(11 * clamp(up))), 72, 40 - Math.round(11 * clamp(up)), { k: C.black, w: C.white, o: C.orange, r: C.red, b: C.brown }, { edge: true });
      }
    }
  },
  {
    id: "sleigh",
    title: "Special delivery",
    tier: "uncommon",
    season: "christmas",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const p = span(t, 0.3, 4.4), x = -62 + p * 190, y = 5 + Math.sin(t * 2.6) * 4, drops = [[1.75, 37], [2.3, 62], [3.05, 87]];
      g.word();
      snowing(g, t, seed, hold(t, 0, 6.6, 0.8) * 0.6);
      drops.forEach(([at, cx], k) => {
        const f = t - at;
        if (f < 0) return;
        const land = 26, fy = 14 + bounce(clamp(f / 0.6)) * (land - 14), shut = into(span(t, 5.7, 6.3));
        if (shut < 1) g.sprite(GIFT.slice(0, Math.ceil(6 * (1 - shut))), cx - 2, fy + 6 * shut, { r: LAMPS[(k + 1) % 4], y: k === 2 ? C.red : C.gold }, { edge: true });
      });
      if (p > 0 && p < 1) {
        g.line(x + 15, y + 6, x + 56, y + 5 + Math.sin(t * 9), C.gold);
        for (const k of [0, 1]) g.sprite(REINDEER[Math.floor(t * 8 + k) % 2], x + 24 + k * 17, y + 1 + Math.sin(t * 9 + k) * 1, { b: C.brown, r: k ? C.red : C.black }, { edge: true });
        g.sprite(SLEIGH, x, y, { r: C.red, w: C.white, s: C.skin, k: C.black, y: C.gold, g: C.green }, { edge: true });
        for (let k = 0; k < 14; k++) g.dot(x - k * 2.5, y + 9 + Math.sin(k + t * 8) * 3, k % 2 ? C.gold : C.white * +g.dark || C.yellow);
      }
    }
  },
  {
    id: "tree",
    title: "Oh Christmas tree",
    tier: "uncommon",
    season: "christmas",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const grow = back(span(t, 0.3, 1.2)) * (1 - ease(span(t, 5.7, 6.3))), lit = t > 1.4;
      g.word(g.ink, grow > 0.15 ? [0] : []);
      snowing(g, t, seed, hold(t, 0, 6.6, 1) * 0.5);
      if (grow <= 0.15) return;
      const top = 5, row = (y) => {
        const k = y - top;
        return k < 0 ? 0 : k < 9 ? 1 + k * 0.85 : k < 19 ? 4 + (k - 9) * 0.75 : k < 30 ? 6 + (k - 19) * 0.55 : 0;
      };
      g.rect(10, 34, 4, 6, C.brown);
      for (let y = 0; y < 36; y++) {
        const w = Math.round(row(y) * clamp(grow, 0, 1.15));
        for (let x = -w; x < w; x++) g.dot(12 + x, y, x > w - 3 || rnd(x + 40, y) > 0.82 ? C.leaf : C.green);
      }
      if (lit) {
        for (let k = 0; k < 30; k++) {
          const y = 10 + k, x = Math.sin(k * 0.8) * row(y) * 0.85;
          if (y < 34 && k < (t - 1.4) * 40) g.dot(12 + x, y, C.gold);
        }
        [[9, 13], [14, 18], [7, 22], [15, 26], [6, 31], [12, 29], [18, 32], [11, 23]].forEach(([x, y], k) => {
          if (t > 1.5 + k * 0.13) g.rect(x, y, 2, 2, (k + Math.floor(t * 4)) % 3 ? LAMPS[k % 4] : C.white);
        });
      }
      if (t > 1.2 && t < 5.9) {
        const s = back(span(t, 1.2, 1.6)), r = 2 + s * 2 + Math.sin(t * 8) * 0.4;
        for (let y = -5; y < 6; y++) for (let x = -5; x < 6; x++) if (Math.abs(x) + Math.abs(y) < r || Math.abs(x) < 1 && Math.abs(y) <= r || Math.abs(y) < 1 && Math.abs(x) <= r) g.dot(12 + x, 4 + y, C.gold);
      }
    }
  },
  {
    id: "fireworks",
    title: "Fireworks",
    tier: "common",
    season: "newyear",
    seconds: 6.4,
    start: (seed) => {
      const shots = Array.from({ length: 11 }, (_, k) => ({ at: 0.3 + k * 0.42, x: 8 + rnd(k, seed) * 100, y: 7 + rnd(k, seed + 1) * 15, c: LAMPS[k % 4], d: k % 3 ? C.gold : C.pink }));
      return (g, t) => {
        const glow = shots.map((s) => ({ ...s, on: t > s.at + 0.4 ? Math.exp(-(t - s.at - 0.4) * 2.6) : 0 })).filter((s) => s.on > 0.05);
        g.word((x, y) => {
          let c = g.ink;
          for (const s of glow) {
            const k = s.on * (1 - Math.hypot(x - s.x, y - s.y) / 30);
            if (k > 0 && dither(x, y, k * 1.3)) c = s.c;
          }
          return c;
        });
        for (const s of shots) {
          const age = t - s.at;
          if (age < 0 || age > 1.7) continue;
          if (age < 0.4) {
            const y = 42 - out(age / 0.4) * (42 - s.y);
            g.rect(s.x - 1, y - 1, 3, 6, NONE);
            g.rect(s.x, y, 1, 4, C.gold);
            continue;
          }
          const p = (age - 0.4) / 1.3, r = out(p) * 15;
          for (let k = 0; k < 20; k++) {
            const a = k / 20 * TAU3, q = k % 2 ? 1 : 0.6;
            if (p > 0.55 && (k + Math.floor(t * 15)) % 3 === 0) continue;
            const x = s.x + Math.cos(a) * r * q, y = s.y + Math.sin(a) * r * q * 0.9 + p * p * 7;
            g.rect(x - 1, y - 1, 3, 3, NONE);
            g.rect(x, y, p < 0.5 ? 2 : 1, p < 0.5 ? 2 : 1, k % 2 ? s.c : s.d);
          }
        }
      };
    }
  },
  {
    id: "hearts",
    title: "Hearts",
    tier: "common",
    season: "valentine",
    seconds: 5.4,
    start: (seed) => (g, t) => {
      const beat = (b) => Math.max(0, Math.sin(t * 7 + b)) ** 4, on2 = hold(t, 0.2, 5.2, 0.5);
      WORD.forEach((_, i) => g.letter(i, (i === 1 || i === 2) && on2 > 0.5 ? dither(0, i, on2) ? C.red : g.ink : g.ink, { sy: 1 - 0.1 * beat(i) * on2 }));
      for (let k = 0; k < 13; k++) {
        const p = (t * 0.42 + rnd(k, seed)) % 1, x = rnd(k, 5) * 110, y = 44 - p * 56;
        if (t < 0.3 + rnd(k) || t > 4.4 + rnd(k) * 0.7) continue;
        g.sprite(HEART, x + Math.sin(t * 3 + k) * 3, y, { o: k % 3 ? C.pink : C.red, w: C.white }, { edge: true });
      }
    }
  },
  {
    id: "holi",
    title: "Holi colours",
    tier: "common",
    season: "holi",
    seconds: 6,
    start: (seed) => {
      const inks = [C.pink, C.gold, C.green, C.blue, C.violet, C.orange], throws = Array.from({ length: 12 }, (_, k) => ({ at: 0.3 + k * 0.24, x: 6 + rnd(k, seed) * 104, y: 5 + rnd(k, seed + 3) * 30, r: 12 + rnd(k, 4) * 9, c: inks[k % 6] }));
      return (g, t) => {
        const wash = span(t, 4.3, 5.7);
        g.word((x, y) => {
          let c = g.ink;
          for (const s of throws) {
            const p = out(span(t, s.at, s.at + 0.4));
            if (p > 0 && Math.hypot(x - s.x, y - s.y) + (rnd(x, y) - 0.5) * 7 < s.r * p) c = s.c;
          }
          return dither(x, y, wash * 1.4 - x / W * 0.4) ? g.ink : c;
        });
        for (const s of throws) {
          const age = t - s.at;
          if (age < 0 || age > 1.3) continue;
          for (let k = 0; k < 26; k++) {
            const a = rnd(k, s.x) * TAU3, d = s.r * (0.5 + rnd(k, 2)) * out(age / 1.3) * 1.2;
            if (!dither(k, k >> 2, 1.1 - age)) continue;
            g.dot(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8 + age * age * 6, s.c);
          }
        }
      };
    }
  },
  {
    id: "pumpkins",
    title: "Trick or treat",
    tier: "common",
    season: "halloween",
    seconds: 6.4,
    start: () => (g, t) => {
      const on2 = hold(t, 0.3, 6, 0.6), lit = on2 > 0.9;
      g.word(g.ink, on2 > 0.15 ? [1, 2] : []);
      if (on2 > 0.15) [1, 2].forEach((i) => {
        const cx = mid3(i) - 0.5, r = 11.5, glow = Math.floor(t * 9 + i * 3) % 4 ? C.gold : C.yellow;
        g.rect(cx - 1, 4, 3, 6, C.leaf);
        g.rect(cx + 1, 3, 3, 2, C.leaf);
        for (let y = -14; y < 15; y++) for (let x = -12; x < 13; x++) {
          if ((x / r) ** 2 + (y / 13) ** 2 > on2 * on2) continue;
          const rib = Math.abs(Math.sin(x * 0.52)) < 0.28 && Math.abs(x) > 1;
          g.dot(cx + x, 23 + y, rib ? 12077069 : C.orange);
        }
        if (lit) {
          for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.rect(cx + s * 5 - k / 2, 16 + k, k + 1, 1, glow);
          g.rect(cx, 22, 1, 2, glow);
          for (let x = -7; x < 8; x++) {
            const y = 27 + Math.round(Math.sqrt(49 - x * x) * 0.55);
            g.rect(cx + x, 27, 1, (x + 8) % 4 < 2 && Math.abs(x) < 6 ? y - 28 : y - 26, glow);
          }
        }
      });
      for (const k of [0, 1, 2]) {
        const p = span(t, 0.8 + k * 1.1, 3.4 + k * 1.1);
        if (p > 0 && p < 1) g.sprite(BAT[Math.floor(t * 9 + k) % 2], -12 + p * 130, 6 + k * 4 + Math.sin(p * 15 + k) * 7, { o: g.dark ? C.violet : 4861821 }, { edge: true });
      }
      const peek = hold(t, 3, 5.6, 0.5);
      if (peek > 0) g.sprite(GHOST, 99, 40 - peek * 36 + Math.sin(t * 5) * 1.5, { w: g.dark ? C.white : 14673650, k: C.black }, { edge: true });
    }
  },
  {
    id: "diyas",
    title: "Diwali lamps",
    tier: "common",
    season: "diwali",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const lamps = [[12, 0], [37, 1], [62, 2], [83, 3], [104, 4]], on2 = (k) => span(t, 0.9 + k * 0.3, 1.2 + k * 0.3) * (1 - span(t, 5.5 + k * 0.1, 5.7 + k * 0.1)), rise = ease(span(t, 0.1, 0.8)) * (1 - ease(span(t, 5.9, 6.5)));
      g.word((x, y) => {
        let c = g.ink;
        lamps.forEach(([cx], k) => {
          const d = 1 - Math.hypot(x - cx, (y - 28) * 0.9) / (24 + Math.sin(t * 11 + k) * 1.5);
          if (d > 0 && dither(x, y, d * 1.1 * on2(k))) c = d > 0.55 ? C.gold : C.orange;
        });
        return c;
      });
      if (rise > 0.1) lamps.forEach(([cx], k) => {
        const y = 40 - rise * 5;
        g.sprite(DIYA, cx - 6, y, { o: 11883306, y: C.gold }, { edge: true });
        if (on2(k) > 0.5) {
          g.rect(cx - 2, y - 7, 4, 7, NONE);
          flame(g, cx, y - 1, t, k);
        }
      });
      for (const cx of [37, 62]) if (t > 2.4 && t < 5.4) for (let k = 0; k < 12; k++) {
        const f = Math.floor(t * 15), a = rnd(k, f + cx) * TAU3, r = 2 + rnd(k, f) * 7;
        g.dot(cx + Math.cos(a) * r * 0.8, 17 + Math.sin(a) * r, k % 3 ? C.gold : [C.pink, C.blue, C.green][(k + seed) % 3]);
      }
    }
  },
  {
    id: "rangoli",
    title: "Rangoli",
    tier: "uncommon",
    season: "diwali",
    seconds: 6.2,
    start: (seed) => (g, t) => {
      const r = out(span(t, 0.2, 3)) * 70, gone = span(t, 4.6, 5.9), turn = t * 0.25;
      g.word((x, y) => {
        const u = x - 57.5, v = y - 19.5, d = Math.hypot(u, v);
        if (d > r || dither(x, y, gone)) return g.ink;
        const a = Math.atan2(v, u) + turn, petal = Math.cos(a * 8) * 4, band = Math.floor((d + petal) / 6);
        return (d + petal) % 6 < 1 ? C.white : hue((band * 0.17 + seed * 0.1) % 1, 0.85, 0.55);
      });
    }
  }
];
var DAY = 864e5;
var MONTH = 29.530588853;
var NEW = Date.UTC(2e3, 0, 6, 18, 14);
var fromMoon = (at, full = false) => {
  const days = (at - NEW) / DAY - (full ? MONTH / 2 : 0);
  return days - Math.round(days / MONTH) * MONTH;
};
function seasonsAt(d) {
  const m = d.getMonth() + 1, day = d.getDate(), at = d.getTime(), md = m * 100 + day, all = [];
  if (md >= 1201 || md <= 102) all.push("christmas");
  if (md >= 1229 || md <= 105) all.push("newyear");
  if (md >= 210 && md <= 214) all.push("valentine");
  if (md >= 1022 && md <= 1101) all.push("halloween");
  const moon = (full, from, to, before, after) => {
    const off = fromMoon(at, full), feast = new Date(at - off * DAY), f = (feast.getMonth() + 1) * 100 + feast.getDate();
    return off >= -before && off <= after && f >= from && f <= to;
  };
  if (moon(false, 1017, 1115, 6, 2.5)) all.push("diwali");
  if (moon(true, 227, 328, 3, 2.5)) all.push("holi");
  return all;
}

// ../../../../../home/claude/tools/src/app/pixels/wild.ts
var TAU4 = Math.PI * 2;
var mid4 = (i) => WORD[i].x + WORD[i].w / 2;
var PLATES = [
  // The s becomes the wings and the fists.
  [[92, 8, 24, 8], [66, 5, 19, 6], 1],
  [[92, 32, 24, 8], [31, 5, 19, 6], 1],
  [[92, 16, 8, 8], [77, 11, 9, 5], 2],
  [[108, 24, 8, 8], [30, 11, 9, 5], 2],
  // The stems are the legs, the foot of the L is one of the feet.
  [[8, 8, 8, 16], [48, 24, 8, 8], 1],
  [[8, 24, 8, 16], [46, 31, 10, 9], 1],
  [[75, 0, 8, 20], [60, 24, 8, 8], 1],
  [[75, 20, 8, 20], [60, 31, 10, 9], 1],
  [[83, 32, 8, 8], [67, 36, 6, 4], 1],
  [[16, 0, 8, 8], [43, 36, 6, 4], 1],
  // The outer sides of the Os are the arms.
  [[25, 0, 8, 20], [35, 11, 8, 9], 1],
  [[25, 20, 8, 20], [35, 20, 7, 11], 1],
  [[66, 0, 8, 20], [73, 11, 8, 9], 1],
  [[66, 20, 8, 20], [74, 20, 7, 11], 1],
  // Their inner sides close up into the chest, their ends into neck and belt.
  [[41, 0, 8, 40], [43, 10, 15, 14], 0],
  [[50, 0, 8, 40], [58, 10, 15, 14], 0],
  [[33, 0, 8, 8], [54, 8, 4, 4], 1],
  [[58, 0, 8, 8], [58, 8, 4, 4], 1],
  [[33, 32, 8, 8], [50, 22, 8, 4], 1],
  [[58, 32, 8, 8], [58, 22, 8, 4], 1],
  // The bar of the T is the head.
  [[0, 0, 16, 8], [50, 0, 16, 9], 2]
];
function robot(g, t) {
  const n = PLATES.length, go = t < 5.6;
  const seams = Math.min(span(t, 0.1, 0.6), 1 - span(t, 9.1, 9.5)), steady = clamp(Math.min(span(t, 3.1, 3.3), 1 - span(t, 6.9, 7.1)));
  const live = t > 3.3 && t < 6.9, step = live && t > 4.9 && t < 6.3 ? Math.sin((t - 4.9) * 9) : 0, nod = live && t > 3.6 && t < 4.6 ? Math.round(Math.sin((t - 3.6) * TAU4) * 2) : 0, wave = live && t > 4 && t < 5.2;
  const jolt = t > 0.25 && t < 0.7 ? Math.round(Math.sin(t * 70)) : t > 3 && t < 3.25 ? 1 : 0, breath = live ? Math.round(Math.sin(t * 5) * 0.5) : 0;
  if (seams <= 0) {
    g.word();
    return;
  }
  PLATES.forEach(([a, b, flips], k) => {
    const wait = k * 7 % n / n, p = go ? span(t, 0.7 + wait * 1.1, 1.9 + wait * 1.1) : 1 - span(t, 6.9 + (1 - wait) * 1.1, 8 + (1 - wait) * 1.1);
    const px = ease(span(p, 0.1, 0.6)), py = ease(span(p, 0.42, 0.95)), size = ease(span(p, 0.3, 0.8)), turn = Math.cos(ease(span(p, 0.1, 0.9)) * Math.PI * flips);
    let [w, h] = [a[2] + (b[2] - a[2]) * size, a[3] + (b[3] - a[3]) * size], x = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * px, y2 = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * py;
    w *= Math.max(0.12, Math.abs(turn));
    y2 += jolt * (k % 2 ? 1 : -1) * +(p === 0) + jolt * +(p === 1);
    if (steady === 1) {
      const leg = k >= 4 && k <= 9, right = [6, 7, 8].includes(k), arm = [12, 13].includes(k);
      if (leg) y2 -= Math.max(0, right ? step : -step) * 3;
      else y2 += breath;
      if (k === n - 1) x += nod;
      if (arm && wave) {
        if (k === 13) {
          y2 -= 17;
          x += 4 + Math.sin(t * 16) * 2.4;
        }
      }
    }
    const x0 = Math.round(x - w / 2), y0 = Math.round(y2 - h / 2), W0 = Math.max(1, Math.round(w)), H0 = Math.max(1, Math.round(h)), face2 = turn < 0 ? g.soft : g.ink, moving = p > 0;
    if (moving) g.rect(x0 - 1, y0 - 1, W0 + 2, H0 + 2, NONE);
    g.rect(x0, y0, W0, H0, face2);
    if (W0 > 3 && H0 > 3) {
      if (dither(k, k >> 2, seams)) {
        g.frame(x0, y0, W0, H0, moving ? mix(face2, g.dark ? C.white : C.black, 0.35) : g.soft);
        if (moving) g.rect(x0 + 1, y0 + H0 - 2, W0 - 2, 1, g.soft);
      }
      g.dot(x0 + 1, y0 + 1, moving ? LAMPS[k % 4] : C.yellow);
      if (W0 > 6) g.dot(x0 + W0 - 2, y0 + 1, moving ? LAMPS[k % 4] : C.yellow);
    }
    if (p > 0.1 && p < 0.9 && (k + Math.floor(t * 15)) % 4 === 0) {
      g.dot(x0 - 2, y0 + H0, C.gold);
      g.dot(x0 + W0 + 1, y0 + H0 + 1, C.orange);
    }
  });
  if (steady === 0) return;
  const hx = 50 + nod, on2 = Math.floor(steady * 4) >= 2, y = breath;
  g.rect(hx + 2, 3 + y, 12, 4, C.black);
  if (on2) {
    const blink = t % 1.7 < 0.1, look = nod;
    if (!blink) {
      g.rect(hx + 3 + Math.max(0, look), 4 + y, 3, 2, C.blue);
      g.rect(hx + 9 + Math.min(0, look) + (look > 0 ? 1 : 0), 4 + y, 3, 2, C.blue);
    }
    g.rect(hx + 1, y, 2, 2, C.red);
    g.rect(hx + 13, y, 2, 2, C.red);
  }
  g.disc(57.5, 16.5 + y, 5, C.black);
  g.disc(57.5, 16.5 + y, 3.8, on2 ? hue(t * 0.5) : C.grey);
  g.disc(57.5, 16.5 + y, 1.5, C.white);
  for (let k = 0; k < 3; k++) {
    g.rect(46, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8) % 3 ? C.gold : C.black);
    g.rect(66, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8 + 1) % 3 ? C.red : C.black);
  }
  if (t > 6.2 && t < 6.9) {
    for (const x of [36, 80]) for (let j = 0; j < 9; j++) if (rnd(j, t * 15 | 0) > 0.25) g.rect(x - 2 + rnd(j, t * 15 | 0) * 2, 17 + j * 2, 4 - j * 0.35, 2, j < 3 ? C.white : j < 6 ? C.gold : C.orange);
  }
  if (wave && t > 4.2) {
    for (let k = 0; k < 3; k++) if (Math.floor(t * 9) % 3 >= k) g.line(90 + k * 4, 4, 92 + k * 4, 14, k % 2 ? C.yellow : C.blue);
  }
}
function tentacle(g, root, reach, t, k, c, spot) {
  const n = 46, side = k % 2 ? 1 : -1, at = (q) => [root + Math.sin(q * 3.6 + t * 2.2 + k) * 7 * q + side * q * q * 9, 42 - q * reach + Math.max(0, q - 0.75) * 34 * +(reach > 26)];
  for (const pass of [0, 1, 2]) for (let j = 0; j <= n; j++) {
    const q = j / n, [x, y] = at(q), r = 4.4 * (1 - q * 0.78);
    if (pass === 0) g.disc(x, y, r + 1, NONE);
    else if (pass === 1) g.disc(x, y, r, c);
    else if (j % 5 === 2) g.disc(x + side * r * 0.45, y, Math.max(0.4, r * 0.32), spot);
  }
}
var WILD = [
  {
    id: "starry-night",
    title: "The Starry Night",
    tier: "rare",
    about: ["image"],
    seconds: 7.5,
    start: (seed) => {
      const stars = [[10, 5], [36, 4], [28, 24], [54, 21], [78, 9], [96, 12]], eddies = [[44, 17, 13], [66, 14, 11]];
      return (g, t) => {
        const wipe = ease(span(t, 0.3, 1.8)) * 150 - 15, back_ = ease(span(t, 5.8, 7.2)) * 150 - 15, blues = [1321052, 2050708, 3897540, 8368860, 15260826];
        g.word((x, y) => {
          const edge = x + (y - 20) * 0.5 + rnd(x, y) * 8;
          if (edge > wipe || edge < back_) return g.ink;
          let a = Math.sin(x * 0.06 + 1) * 3 + y * 0.55, near = 9;
          for (const [ex, ey, r] of eddies) {
            const d = Math.hypot(x - ex, (y - ey) * 1.15);
            if (d < r) a = d * 1.15 - Math.atan2(y - ey, x - ex) * 1.6;
          }
          a -= t * 3.4;
          const moon = Math.hypot(x - 107, y - 13);
          for (const [sx, sy] of stars) near = Math.min(near, Math.hypot(x - sx, y - sy) - Math.sin(t * 5 + sx) * 0.5);
          if (moon < 5 && Math.hypot(x - 109.5, y - 11.5) > 3.6) return C.gold;
          if (moon < 9 + Math.sin(t * 3)) return Math.floor(moon - t * 4) % 2 ? 15915109 : 14268490;
          if (near < 1.6) return 16774856;
          if (near < 5) return Math.floor(near - t * 4) % 2 ? 15915109 : blues[3];
          if (x > 7 && x < 16 && y > 8 + Math.abs(x - 11.5) * 3 + Math.sin(y + t * 3)) return (x + y) % 3 ? 1454367 : 3103285;
          const hill = 33 + Math.sin(x * 0.09) * 2.5;
          if (y > hill) return y < hill + 1 ? 2842536 : rnd(x >> 1, y >> 1) > 0.9 ? C.gold : 1254217;
          return blues[Math.floor(((Math.sin(a) + 1) / 2 + rnd(x >> 1, (y >> 1) + seed) * 0.24) * 3.6)];
        });
      };
    }
  },
  {
    id: "kraken",
    title: "Release the Kraken",
    tier: "rare",
    about: ["pdf", "dev"],
    seconds: 8,
    start: (seed) => (g, t) => {
      const sea = 7 * hold(t, 0.1, 7.7, 0.9), up = ease(span(t, 0.9, 2.2)) * (1 - ease(span(t, 5.8, 6.8))), pull = ease(span(t, 2.9, 4.4)) * (1 - back(span(t, 5.7, 6.4))), sway = Math.sin(t * 9) * up;
      WORD.forEach((_, i) => g.letter(i, g.ink, { dy: Math.round((i === 2 ? 26 : i === 1 || i === 3 ? 8 : 3) * pull + sway * (i % 2 ? 1 : -1) * 0.8), dx: Math.round(sway * 0.7) }));
      const c = 9321359, spot = 15902408;
      const eye = hold(t, 3.4, 5.6, 0.3);
      if (eye > 0.3) {
        g.disc(62, 13, 11 * eye, NONE);
        g.disc(62, 13, 10 * eye, c);
        g.disc(62, 13, 7 * eye, C.gold);
        const look = Math.sin(t * 3) * 3;
        g.rect(61 + look, 13 - 5 * eye, 2, 10 * eye, C.black);
        g.rect(58, 9, 2, 2, C.white);
        if (t > 4.4 && t < 4.55) g.disc(62, 13, 8, c);
      }
      if (up > 0.02) [6, 27, 47, 79, 104].forEach((x, k) => tentacle(g, x, up * (30 + rnd(k, seed) * 9), t, k, c, spot));
      for (let x = 0; x < W; x++) {
        const h = sea + Math.sin(x * 0.2 + t * 5) * 1.3 * Math.min(1, sea / 3);
        for (let y = Math.max(0, Math.round(40 - h)); y < 40; y++) g.dot(x, y, y < 41 - h ? C.sky : dither(x, y, 0.35) ? C.blue : C.deep);
      }
    }
  },
  {
    id: "black-hole",
    title: "Black hole",
    tier: "rare",
    about: ["dev", "number"],
    seconds: 7.6,
    start: (seed) => {
      const bits = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) bits.push([x, y, Math.hypot(x - 57.5, (y - 19.5) * 1.6), Math.atan2((y - 19.5) * 1.6, x - 57.5)]);
      return (g, t) => {
        const core = hold(t, 0.5, 4.5, 0.7), bang = t - 4.5;
        if (bang < 0) {
          for (const [x, y, r, a] of bits) {
            const p = into(span(t, 0.7 + r * 0.032, 2.1 + r * 0.034));
            if (p >= 1) continue;
            const q = r * (1 - p), b = a + p * 5.5 + (p > 0 ? p * t : 0);
            g.dot(p ? 57.5 + Math.cos(b) * q : x, p ? 19.5 + Math.sin(b) * q / 1.6 : y, p > 0.72 ? C.gold : p > 0.45 ? C.orange : g.ink);
          }
          if (core > 0) {
            const ring = (front) => {
              for (let k = 0; k < 150; k++) {
                const a = k / 150 * TAU4 + t * 3, r = (14 + rnd(k) * 12) * core, y = Math.sin(a) * r * 0.22;
                if (front === y > 0) g.dot(57.5 + Math.cos(a) * r, 19.5 + y, rnd(k, 3) > 0.6 ? C.gold : rnd(k, 3) > 0.25 ? C.orange : C.white);
              }
            };
            ring(false);
            g.disc(57.5, 19.5, 10.5 * core, C.orange);
            g.disc(57.5, 19.5, 9.5 * core, C.gold);
            g.disc(57.5, 19.5, 8.3 * core, 328965);
            ring(true);
          }
          return;
        }
        const flash = 1 - span(t, 4.5, 4.85);
        for (const [x, y, r, a] of bits) {
          const k = rnd(x, y), p = out(span(t, 4.5, 5.3 + k * 1.4)), over = Math.sin(p * Math.PI) * (12 + k * 26), q = r * p + over, b = a + (1 - p) * 2.4;
          const home = p > 0.985;
          g.dot(home ? x : 57.5 + Math.cos(b) * q, home ? y : 19.5 + Math.sin(b) * q / 1.6, home ? t < 5.6 + k * 1.5 ? hue(k + seed * 0.1) : g.ink : hue(r / 60 + k * 0.2));
        }
        if (flash > 0) g.disc(57.5, 19.5, 60 * (1 - flash), (x, y) => dither(x, y, flash) ? C.gold : g.get(x, y));
      };
    }
  },
  {
    id: "liftoff",
    title: "Liftoff",
    tier: "rare",
    about: ["number", "video"],
    seconds: 8,
    start: (seed) => (g, t) => {
      const shake = t > 0.8 && t < 2.6 ? Math.round(Math.sin(t * 60)) : 0, up = into(span(t, 1.9, 3.3)) * 62, space = hold(t, 2.9, 5.2, 0.5), fall = span(t, 4.8, 6.9), dy = t < 4.8 ? -up : -58 + ease(fall) * 58;
      if (space > 0) {
        for (let k = 0; k < 34; k++) {
          const y = (rnd(k, seed) * 48 + t * (18 + rnd(k, 2) * 60)) % 48 - 4;
          g.rect(rnd(k, 3) * W, y, 1, 1 + rnd(k, 2) * 4 * space, k % 5 ? g.soft : LAMPS[k % 4]);
        }
        const q = span(t, 3, 5.2), x = 128 - q * 150;
        g.disc(x, 21, 10, C.orange);
        g.disc(x - 2, 19, 7, C.yellow);
        for (let i = -17; i < 18; i++) {
          const y = 21 + i * 0.28;
          if (Math.abs(i) > 9 || i * 0.28 > -1) g.rect(x + i, y, 1, 2, C.red);
        }
      }
      const burn = t < 4.8 ? clamp((t - 0.6) * 1.4) : clamp((6.75 - t) * 4) * 0.8;
      WORD.forEach((l, i) => {
        const land = t > 6 ? Math.max(0, 1 - Math.abs(t - 6.95) * 6) * 0.25 : 0;
        g.letter(i, g.ink, { dy: Math.round(dy + shake * (i % 2 ? 1 : -1) * 0.6), sy: 1 - land });
        if (burn) for (let j = 0; j < 22 * burn; j++) {
          const f = Math.floor(t * 15), wide = (i === 0 ? 8 : l.w - 2) * (1 - j / (26 * burn)), y = 40 + dy + j;
          if (t < 1.9) continue;
          const cx = i === 0 ? 12 : mid4(i), w = wide * (0.7 + rnd(j, f + i) * 0.5);
          g.rect(cx - w / 2, y, w, 1, j < 5 ? C.white : j < 11 ? C.gold : j < 16 ? C.orange : C.red);
        }
      });
      if (t > 0.6 && t < 3.4 || t > 6 && t < 7.6) for (let k = 0; k < 40; k++) {
        const p = (t * 0.8 + rnd(k)) % 1, s = k % 2 ? 1 : -1, x = mid4(k % 5) + s * p * 26, r = 1 + p * 4 * clamp(t - 0.6);
        if (rnd(k, 8) < (t < 4 ? clamp((t - 0.6) * 1.2) * (1 - span(t, 2.8, 3.4)) : span(t, 6, 6.5) * (1 - span(t, 6.8, 7.6)) * 0.7)) g.disc(x, 40 - p * 5 * rnd(k, 4), r, k % 3 ? g.faint : k % 2 ? C.orange : g.soft);
      }
    }
  },
  {
    id: "robot",
    title: "The robot",
    tier: "legendary",
    about: ["dev", "vector"],
    seconds: 9.8,
    start: () => robot
  },
  {
    id: "spectrum",
    title: "Full colour",
    tier: "legendary",
    about: ["image", "video"],
    seconds: 7.6,
    start: (seed) => (g, t) => {
      const lead = ease(span(t, 0.3, 2)) * 150 - 12, tail = ease(span(t, 5.8, 7.3)) * 150 - 12, loud = hold(t, 1.4, 6.4, 0.8);
      const paint = (x, y) => {
        const e = x + (rnd(x, y) - 0.5) * 9;
        if (e > lead || e < tail) return g.ink;
        if (e > lead - 5) return C.white;
        const v = x / W * 1.1 + y / 110 + Math.sin(x * 0.07 + t * 2) * 0.09 + Math.sin(y * 0.22 - t * 3) * 0.05 - t * 0.45 + seed * 0.1, step = Math.floor(v * 24), f = v * 24 - step;
        return hue((dither(x, y, f) ? step + 1 : step) / 24, 0.95, 0.58);
      };
      WORD.forEach((l, i) => g.letter(i, paint, { sy: 1 - 0.16 * loud * Math.max(0, Math.sin(t * 6 - i * 0.9)), sx: 1 + 0.02 * loud * Math.sin(t * 6 - i) }));
      for (let k = 0; k < 9 * loud; k++) {
        const f = t * 1.6 + rnd(k), n = Math.floor(f), p = f - n, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 50) * 36 + 2, r = Math.sin(p * Math.PI) * 3;
        g.rect(x - r, y, r * 2 + 1, 1, C.white);
        g.rect(x, y - r, 1, r * 2 + 1, C.white);
      }
    }
  },
  {
    id: "midas",
    title: "The Midas touch",
    tier: "legendary",
    about: ["number"],
    seconds: 7.6,
    start: (seed) => (g, t) => {
      const touch = t - 1.2, spread = touch > 0 ? out(span(t, 1.2, 3.2)) * 128 : -9, crumble = span(t, 5.6, 7.2);
      g.word((x, y) => {
        if (Math.hypot(x - 4, y - 6) + (rnd(x, y) - 0.5) * 8 > spread || dither(x, y, crumble * 1.5 - rnd(x >> 3, y >> 3) * 0.5)) return g.ink;
        const i = letterAt(x, y), hi = letterAt(x - 2, y) !== i || letterAt(x, y - 2) !== i, lo = letterAt(x + 2, y) !== i || letterAt(x, y + 2) !== i, glint = (x + y * 0.8 - t * 70 + 400) % 95;
        return glint < 5 ? C.white : hi && !lo ? 16773280 : lo && !hi ? 10116872 : hi ? C.gold : dither(x, y, y / 52) ? 14721040 : C.gold;
      });
      const p = t < 1.2 ? out(span(t, 0.3, 1.2)) : 1 - into(span(t, 1.7, 2.3));
      if (p > 0) g.sprite(["yyyy........", "yryy........", "yyyyssssss..", "yrrysssssss.", "yyyyssssssss", "yyyyssssd...", "yryyssssd...", "yyyysssd...."], -15 + p * 15, 3, { y: C.violet, r: C.gold, s: C.skin, d: 13206101 }, { edge: true });
      if (touch > 0 && crumble < 0.6) for (let k = 0; k < 12; k++) {
        const f = t * 1.3 + rnd(k, seed), n = Math.floor(f), q = Math.sin((f - n) * Math.PI) * 3.4, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 9) * 36 + 2;
        if (Math.hypot(x, y) > spread) continue;
        g.rect(x - q, y, q * 2 + 1, 1, C.white);
        g.rect(x, y - q, 1, q * 2 + 1, C.white);
      }
      if (crumble > 0) for (let k = 0; k < 40; k++) {
        const q = crumble * 1.5 - rnd(k) * 0.5;
        if (q > 0 && q < 1) g.dot(rnd(k, 2) * W, q * q * 44, k % 2 ? C.gold : C.yellow);
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/cast.ts
var ACTS = [...EVERYDAY, ...FAMOUS, ...SEASONS, ...WILD];
var ODDS = { common: 58, uncommon: 30, rare: 9, legendary: 3 };
var IN_SEASON = 0.4;
var FITTING = 0.6;
var one = (all, dice) => all[Math.floor(dice() * all.length)];
function draw({ about = [], recent: recent2 = [], date = /* @__PURE__ */ new Date(), dice = Math.random } = {}) {
  let at = dice() * 100;
  const tier = Object.keys(ODDS).find((k) => (at -= ODDS[k]) < 0) ?? "common", usual = tier === "common" || tier === "uncommon", now = seasonsAt(date);
  const fresh = (all2) => {
    const left = all2.filter((a) => !recent2.includes(a.id));
    return left.length ? left : all2;
  };
  const festive = ACTS.filter((a) => a.season && now.includes(a.season));
  if (usual && festive.length && dice() < IN_SEASON) return one(fresh(festive), dice);
  const all = ACTS.filter((a) => !a.season && a.tier === tier), fitting = all.filter((a) => a.about?.some((k) => about.includes(k)));
  return one(fresh(fitting.length && dice() < FITTING ? fitting : all), dice);
}

// ../../../../../home/claude/tools/src/app/pixels/play.ts
var KEY = "jpxo_pixels";
var RECENT = 10;
var INTRO = 0.45;
var running;
function foot(host) {
  const mark = document.createElement("i");
  mark.style.cssText = "display:inline-block;width:0;height:0";
  host.append(mark);
  const box = host.getBoundingClientRect(), y = (mark.getBoundingClientRect().bottom - box.top) * (host.offsetHeight / box.height || 1);
  mark.remove();
  return y / parseFloat(getComputedStyle(host).fontSize);
}
var calm = ["(prefers-reduced-motion: reduce)", "(forced-colors: active)"].map((q) => matchMedia(q));
var recent = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};
var subject = () => {
  const k = window.jpxoAbout?.() ?? "home";
  return k === "home" ? [] : k === "text" ? ["text", "dev"] : [k];
};
var next = () => {
  const act = draw({ about: subject(), recent: recent() });
  try {
    sessionStorage.setItem(KEY, JSON.stringify([act.id, ...recent()].slice(0, RECENT)));
  } catch {
  }
  return act;
};
function play(host, id, intro = false) {
  const act = id ? ACTS.find((a) => a.id === id) : next();
  if (!act) return void 0;
  running?.stop();
  const canvas = document.createElement("canvas"), brush = canvas.getContext("2d");
  if (!brush) return void 0;
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "px";
  canvas.dataset.act = act.id;
  canvas.style.cssText = `position:absolute;left:0;width:${BOX.width}em;height:${BOX.height}em;pointer-events:none`;
  const grid = new Grid(), picture = brush.createImageData(W, H), paint = act.start(Math.floor(Math.random() * 1e6)), born = performance.now();
  let raf = 0, last = -1, colour = "", end = () => {
  };
  const done = new Promise((ok) => {
    end = ok;
  });
  const show = (f) => {
    const t = f / FPS - (intro ? INTRO : 0), now = getComputedStyle(run.host).color;
    if (now !== colour) {
      colour = now;
      const [r, g, b] = now.match(/[\d.]+/g).map(Number);
      grid.theme(r << 16 | g << 8 | b, r + g + b > 382);
    }
    if (f % FPS === 0) canvas.style.imageRendering = canvas.clientWidth * devicePixelRatio / W >= 2.5 ? "pixelated" : "auto";
    grid.wipe();
    if (t < 0) {
      const p = 1 + t / INTRO;
      grid.word((x, y) => dither(x, y, p * 1.7 - x / W * 0.7) ? grid.ink : -1);
    } else paint(grid, t);
    for (let i = 0; i < W * H; i++) {
      const c = grid.px[i], o = i * 4;
      picture.data[o] = c >> 16 & 255;
      picture.data[o + 1] = c >> 8 & 255;
      picture.data[o + 2] = c & 255;
      picture.data[o + 3] = c < 0 ? 0 : 255;
    }
    brush.putImageData(picture, 0, 0);
  };
  const frame = (now) => {
    const f = Math.max(0, Math.floor((now - born) / 1e3 * FPS));
    if (f >= (act.seconds + (intro ? INTRO : 0)) * FPS || !run.host.isConnected) {
      run.stop();
      return;
    }
    if (f !== last) {
      last = f;
      show(f);
    }
    raf = requestAnimationFrame(frame);
  };
  const run = {
    act,
    host,
    done,
    stop: () => {
      cancelAnimationFrame(raf);
      canvas.remove();
      run.host.classList.remove("has-px");
      if (running === run) running = void 0;
      end();
    },
    move: (to) => {
      run.host.classList.remove("has-px");
      run.host = to;
      to.classList.add("has-px");
      canvas.style.top = `${foot(to) - BOX.height}em`;
      to.append(canvas);
    }
  };
  running = run;
  run.move(host);
  frame(born);
  return run;
}
export {
  ACTS,
  FPS,
  Grid,
  H,
  IN_SEASON,
  ODDS,
  W,
  draw,
  play
};
