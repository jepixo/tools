import { back, C, clamp, dither, ease, H, hue, LAMPS, letterAt, mix, NONE, rnd, span, W, WORD, type Act, type Ink } from './grid';
import { frameOf, mid, over, round, stay, tag, TAU, text, tick } from './kit';

/** What is inside the audio editor: the desk, its buses, the curves on a track and the plugins in the rack. */
const HEAT: [number, Ink][] = [[0, 0x120a2a], [.3, 0x5b1a8b], [.55, 0xd6336c], [.78, 0xff922b], [1, 0xfff3bf]];
const heat = (v: number): Ink => { let k = 0; while (k < HEAT.length - 2 && v > HEAT[k + 1][0]) k++; return mix(HEAT[k][1], HEAT[k + 1][1], (v - HEAT[k][0]) / (HEAT[k + 1][0] - HEAT[k][0])); };
/** How loud the beat is on part `i`, 0 to 1: up at once, down slowly. */
const beat = (t: number, i: number) => { const f = (t * 2 + [0, .5, .25, .75, 0][i % 5]) % 1; return (1 - f) ** 1.6 * (.7 + .3 * rnd(Math.floor(t * 2 + i * .37), i)); };
const led = (k: number): Ink => (k > .82 ? C.red : k > .6 ? C.gold : C.green);

export const AUDIO: Act[] = [
  {
    id: 'mixing-desk', title: 'Mixing desk', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.4, best: .5,
    start: () => (g, t) => {
      // Every letter is a channel with a fader and a meter. Each fader finds its place, and the s is the master.
      const p = over(t, .2, 1) * (1 - over(t, 6.4, 7.2)), run = stay(t, 1, 6.3, .5); WORD.forEach((_, i) => { const x = Math.round(mid(i)), at = clamp(.25 + .5 * (.5 + .5 * Math.sin(t * (1.1 + i * .23) + i * 1.9)) * run + .15 * run); if (p > .9) { const c = i === 4 ? C.red : LAMPS[(i + 1) % 4]; g.rect(x - 5, 1, 3, 25, g.faint); g.rect(x - 4, 1, 1, 25, g.dark ? 0x111111 : 0x777777); for (let k = 0; k < 5; k++) g.rect(x - 8, 1 + k * 6, 2, 1, g.soft); const lvl = run * (i === 4 ? .35 + .55 * Math.max(beat(t, 0), beat(t, 1)) : beat(t, i) * (.55 + at * .6)); for (let k = 0; k < 9; k++) for (const e of i === 4 ? [2, 6] : [3]) g.rect(x + e, 24 - k * 2.9, 3, 2, lvl * 9 > k + .3 ? led(k / 8) : g.faint); const y = 22 - at * 20; g.rect(x - 8, y - 1, 9, 6, NONE); g.rect(x - 7, y, 7, 4, c); g.rect(x - 7, y + 1.6, 7, 1, C.white); } g.letter(i, g.ink, { sx: 1 - .55 * p, sy: 1 - .72 * p, foot: 1 }); });
    },
  },
  {
    id: 'bus-lines', title: 'Four tracks, one bus', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.4, best: .55,
    start: () => {
      // Four letters each send their own sound. The lines meet in one thick bus, and the s has to take it all.
      const cs = [C.blue, C.red, C.green, C.gold], ys = [5, 15, 25, 35];
      return (g, t) => { const p = over(t, .3, 1.1) * (1 - over(t, 6.3, 7.1)), go = span(t, 1.2, 2.1), end = span(t, 5.5, 6.2), bang = t > 2 && t < 5.8 ? Math.max(beat(t, 0), beat(t, 1) * .7) : 0;
        if (p === 1) { for (let k = 0; k < 4; k++) for (let x = 12; x < 12 + go * 76; x++) { if (x < 12 + end * 76) continue; const q = ease(clamp((x - 40) / 26)), y0 = ys[k], y1 = 17 + k * 2, y = y0 + (y1 - y0) * q, w = Math.sin(x * [.9, .5, 1.3, .7][k] - t * [16, 11, 21, 13][k]) * beat(t - x * .004, k) * 4.4 * (1 - q); if (q < 1) { const v = Math.round(w); g.rect(x, y + Math.min(0, v), 1, Math.abs(v) + 1 + (q > .2 ? 1 : 0), cs[k]); } else { const h = Math.round(1 + beat(t - x * .004, k) * 1.4); g.rect(x, y, 1, h + 1, cs[k]); } } if (go === 1 && end === 0) for (let k = 0; k < 3; k++) { const x = 66 + ((t * 26 + k * 8) % 22); g.rect(x, 15, 1, 12, (_, y) => (y > 15 && y < 26 ? C.white : NONE)); } }
        WORD.forEach((_, i) => { if (i === 4) { g.letter(4, (x, y) => mix(g.ink, cs[Math.floor(clamp((y + (x % 2) * .5) / H * 4, 0, 3))], bang), { dy: 0, sy: 1 - .18 * p + bang * .18, sx: 1 + bang * .06, foot: .6 }); return; } const s = 1 - .74 * p, b = p === 1 && t > 1.2 && t < 6 ? beat(t, i) * .5 : 0; g.letter(i, mix(g.ink, cs[i], p), { sx: s + b * .1, sy: s + b * .1 - .04 * p, dx: (6 - mid(i)) * p, dy: (ys[i] + 1 - 20) * p, foot: .5 }); }); };
    },
  },
  {
    id: 'automation', title: 'Volume on a curve', tier: 'common', tools: ['audio-studio', 'video-studio'], about: ['audio'], seconds: 7.4, best: .5,
    start: () => {
      // Points on the volume line are pulled down one by one, and the word is only as tall as the line lets it be.
      const pts: [number, number, number][] = [[4, 1, 0], [30, 24, 1], [56, 6, 1.6], [82, 28, 2.2], [112, 1, 0]];
      return (g, t) => { const home = over(t, 5.9, 6.7), at = pts.map(([x, y, s]) => [x, 1 + (y - 1) * (s ? over(t, s, s + .45) : 0) * (1 - home)]), line = (x: number) => { let k = 0; while (k < 3 && x > at[k + 1][0]) k++; return at[k][1] + (at[k + 1][1] - at[k][1]) * ease(clamp((x - at[k][0]) / (at[k + 1][0] - at[k][0]))); }, on = stay(t, .3, 7, .4), head = span(t, 3, 5.6) * (W + 6) - 3, playing = t > 3 && t < 5.7;
        for (let x = 0; x < W; x++) { const top = Math.max(0, line(x) - 1), h = H - top, k = playing && x < head ? Math.max(0, 1 - (head - x) / 34) : 0; for (let y = Math.round(top); y < H; y++) if (letterAt(x, Math.floor((y + .5 - top) / h * H)) >= 0) g.dot(x, y, k > 0 ? mix(g.ink, hue(.32 - (1 - top / 30) * .3, .85, .55), k) : g.ink); }
        if (on > .3) { for (let x = 0; x < W * on; x++) { const y = line(x); g.rect(x, y - 1, 1, 4, NONE); g.rect(x, y, 1, 2, C.violet); } at.forEach(([x, y], k) => { if (on < 1 && k) return; g.disc(x, y + .5, 4, NONE); g.disc(x, y + .5, 3, C.violet); g.disc(x, y + .5, 1.2, C.white); }); if (playing) { g.rect(head - 1, 0, 3, H, NONE); g.rect(head, 0, 1, H, C.red); } }
        const k = pts.findIndex(([, , s]) => s > 0 && t > s - .2 && t < s + .5); if (k >= 0) g.sprite(['..k..', '.kwk.', '.kwk.', '.kwkk', 'kkwwk', 'kwwwk', '.kwwk', '.kkkk'], at[k][0] - 1, at[k][1] + 1, { k: C.black, w: C.white }, { edge: true }); };
    },
  },
  {
    id: 'waterfall', title: 'Cut out the whistle', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.4, best: .42,
    start: () => (g, t) => {
      // The sound as a picture: time goes along, pitch goes up. That bright line is a whistle. Mark it, and it is gone.
      const on = stay(t, .2, 7.1, .7), mark = over(t, 2.4, 3.2), gone = over(t, 3.9, 4.6), sound = (x: number, y: number) => { const X = x + t * 16, n = Math.floor(X / 9), f = 1 - ((X / 9) % 1), root = 5 + Math.floor(rnd(n, 2) * 5), up = 39 - y, near = Math.abs(((up + root / 2) % root) - root / 2); let v = (near < 1 ? .95 : .25) * f * clamp(1.15 - up / 34) + rnd(Math.floor(X), y) * .16; if (y === 11 || y === 12) v = Math.max(v, (1 - gone) * (.88 + .12 * Math.sin(X))); else if (y === 10 || y === 13) v = Math.max(v, (1 - gone) * .5); return clamp(v); }; g.word((x, y) => { if (!dither(x, y, on)) return g.ink; return heat(sound(x, y)); }); if (t > 2.3 && t < 4.7) { const w = W * mark, y0 = 7, h = 9, c = g.dark ? C.white : C.black; for (let x = 0; x < w; x++) for (const y of [y0, y0 + h]) g.dot(x, y, (x + frameOf(t, 14)) % 6 < 3 ? c : C.gold); for (let y = y0; y <= y0 + h; y++) { g.dot(0, y, c); g.dot(w - 1, y, c); } if (gone > 0 && gone < 1) { const x = gone * W; g.rect(x - 1, y0, 3, h + 1, C.white); for (let k = 0; k < 7; k++) g.dot(x - rnd(k, frameOf(t)) * 9, y0 + rnd(frameOf(t), k) * h, C.gold); } } if (t > 4.8 && t < 6.6) tick(g, 95, 1, C.green);
    },
  },
  {
    id: 'compressor', title: 'Compressor', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.4, best: .47,
    start: () => {
      // The letters are as loud as they like. Then the plate comes down on the loudest, and all of them are turned up together.
      const loud = [.95, .45, 1, .35, .8];
      return (g, t) => { const wild = stay(t, .2, 6.9, .5), press = over(t, 2.3, 3), lift = over(t, 4, 4.9), plate = 40 - 40 * (1.12 - .62 * press + .5 * lift); if (t > 1.3 && t < 5.4) for (let x = 0; x < W; x++) if ((x + 2) % 6 < 4) g.dot(x, 19, g.soft); WORD.forEach((_, i) => { const raw = clamp(loud[i] * (.72 + .28 * beat(t * .8, i)) + .06 * Math.sin(t * 9 + i)), limit = 1.12 - .62 * press, pressed = Math.min(raw, limit * .96), even = pressed + (.48 - pressed) * press * .75, k = (even * (1 - lift) + 1 * lift), s = 1 + (k - 1) * wild, hit = t > 1.2 && press < 1 && raw > .9 && lift === 0; const squash = press > .3 && raw > limit && lift < .4 ? 1.1 : 1; g.letter(i, hit ? mix(g.ink, C.red, wild) : lift > 0 && t < 5.6 ? mix(g.ink, C.green, (1 - span(t, 4.9, 5.5)) * lift) : g.ink, { sy: s, sx: squash, foot: 1 }); }); if (t > 1.7 && t < 4.5 && plate > -6) { g.rect(0, plate - 7, W, 8, NONE); g.rect(0, plate - 6, W, 6, (x, y) => (y === Math.round(plate) - 1 ? C.grey : (x + y) % 12 < 6 ? C.gold : C.black)); for (const x of [30, 58, 86]) g.rect(x - 2, 0, 5, Math.max(0, plate - 6), 0x8d949c); if (press > .5 && press < 1) for (let k = 0; k < 14; k++) g.dot(rnd(k, frameOf(t)) * W, plate + 1 + rnd(frameOf(t), k) * 4, k % 2 ? C.gold : C.white); } if (t > 5 && t < 6.4) tag(g, 'EVEN', 58, 15, C.green, 1, back(span(t, 5, 5.3))); };
    },
  },
  {
    id: 'plugin-rack', title: 'Down the rack', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.6, best: .16,
    start: () => {
      // One plugin after another gets the word: delay, chorus, stutter, tape stop.
      const names = ['DELAY', 'CHORUS', 'STUTTER', 'TAPE STOP'], hues = [C.blue, C.violet, C.red, C.gold], T = 1.7;
      return (g, t) => { const s = t - .4, k = Math.floor(s / T), f = clamp((s - k * T) / T), on = s < 0 || k > 3 ? 0 : Math.sin(clamp(f) * Math.PI) ** .7;
        const put = (dx: number, dy: number, c: Ink, from = 0, to = W) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= from && x < to && letterAt(x, y) >= 0) g.dot(x + dx, y + dy, c); }; const page = g.dark ? 0x252525 : 0xffffff;
        if (on === 0) g.word(); else if (k === 0) { for (let n = 4; n > 0; n--) put(Math.round(n * 7 * on), 0, mix(hue(.58 + n * .05), page, n * .19)); g.word(); } else if (k === 1) { put(Math.sin(t * 5) * 5 * on, Math.cos(t * 4) * 1.6 * on, C.sky); put(-Math.sin(t * 5 + .6) * 5 * on, -Math.cos(t * 4) * 1.6 * on, C.pink); g.word(); } else if (k === 2) { const l = Math.min(4, Math.floor(f * 5)), n = Math.floor(f * 30) % 3; WORD.forEach((_, i) => { if (i > l || f > .84) { g.letter(i, f > .84 ? g.ink : mix(g.ink, g.faint, clamp(on * 1.5 - .1))); return; } g.letter(i, i === l && n === 1 ? C.red : g.ink, i === l ? { dx: (n - 1) * 2.4, sy: 1 - n * .07 } : {}); }); } else { const slow = f < .75 ? ease(f / .75) : 1 - ease((f - .75) / .25); for (let y = 0; y < H; y++) { const q = (1 - y / H) * slow; for (let x = 0; x < W; x++) if (letterAt(Math.round(x - q * 17), Math.round(y - slow * 9 * Math.sin((x / W) * Math.PI))) >= 0) g.dot(x, y, mix(g.ink, C.gold, slow * .75 * (y % 2))); } }
        if (on > .35) tag(g, names[k], 58, 30, hues[k], 1); };
    },
  },
  {
    id: 'panning', title: 'Left ear, right ear', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.2, best: .42,
    start: () => (g, t) => {
      // The O's are the speakers, and the sound walks from one to the other and back.
      const p = over(t, .3, 1) * (1 - over(t, 6, 6.8)), pan = Math.sin((t - 1) * 1.9) * stay(t, 1, 6, .5), kick = p === 1 ? beat(t * 1.3, 0) : 0; WORD.forEach((_, i) => { if (i === 1 || i === 2) return; const side = i === 0 ? clamp(-pan) : clamp(pan); g.letter(i, mix(g.ink, i === 0 ? C.blue : C.red, side * .9 * p), { dx: (i === 0 ? -1 : 1) * side * kick * 2.4 }); }); for (const i of [1, 2]) { const v = clamp(.5 + (i === 1 ? -pan : pan) * .5), c = i === 1 ? C.blue : C.red, k = kick * v; if (p === 0) { g.letter(i); continue; } round(g, i, p, 12.6, 4 * (1 - p), g.ink); if (p < 1) continue; const cx = mid(i); g.disc(cx - .5, 19.5, 10.4, g.dark ? 0x15181c : 0xe4e6ea); g.disc(cx - .5, 19.5, 8 + k * 2, mix(g.soft, c, v)); g.disc(cx - .5, 19.5, 5.6 + k * 1.6, g.dark ? 0x2c3036 : 0x3a3f46); g.disc(cx - .5, 19.5, 2.4 + k * 1.4, mix(g.soft, c, v)); for (let r = 0; r < 3; r++) { const f = ((t * 1.3 + r / 3) % 1), R = 14 + f * 10; if (v > .55) for (let a = -5; a <= 5; a++) { const A = a * .09 + (i === 1 ? Math.PI : 0), x = cx + Math.cos(A) * R, y = 19.5 + Math.sin(A) * R; if (f < (v - .5) * 2) g.dot(x, y, c); } } } if (p > .9 && t > 1 && t < 6) { g.rect(33, 35, 51, 5, NONE); g.rect(36, 37, 45, 1, g.soft); text(g, 'L', 31, 35, C.blue, 1, true); text(g, 'R', 83, 35, C.red, 1, true); g.disc(58 + pan * 20, 37, 2.6, C.gold); }
    },
  },
  {
    id: 'grain-cloud', title: 'Grain cloud', tier: 'common', tools: ['audio-studio'], about: ['audio'], seconds: 7.2, best: .45,
    start: (seed) => (g, t) => {
      // The sound is cut into grains. They swarm about, each with a colour of its pitch, and settle as the word again.
      const p = (d: number) => over(t, .3 + d * .7, 1.7 + d * .7) * (1 - over(t, 4.9 + d * .6, 6.3 + d * .6)); const grains: [number, number, number, Ink][] = []; for (const l of WORD) for (let y = 0; y < H; y += 2) for (let x = l.x; x < l.x + l.w; x += 2) { if (letterAt(x, y) < 0) continue; const d = rnd(x + seed % 97, y), q = p(d), a = rnd(y, x) * TAU + t * (.5 + d), r = 5 + 15 * rnd(x, y + 5), cx = 58 + (x - 58) * .82 + Math.sin(t * 1.1 + d * 5) * 7, cy = 20 + (y - 20) * .5 + Math.cos(t * 1.4 + d * 4) * 4; grains.push([x + (cx + Math.cos(a) * r - x) * q, y + (cy + Math.sin(a) * r * .75 - y) * q, q, mix(g.ink, hue(.55 + (cx + Math.cos(a) * r) / W * .45, .85, g.dark ? .64 : .5), q)]); } for (const [x, y, q, c] of grains) { const s = q > .5 && rnd(Math.round(x), Math.round(y)) < .45 ? 1 : 2; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j; if (q > 0 || letterAt(X, Y) >= 0) g.dot(X, Y, c); } }
    },
  },
];
