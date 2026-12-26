import { back, bounce, C, clamp, dither, H, hue, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, Grid, type Act, type Ink, type Sprite } from './grid';
import { frameOf, has, mid, over, ring, small, stay, tag, TAU, text, textWidth, turned } from './kit';

/**
 * The jokes that go around, told by the letters. Only the joke is taken: no person, no character of anyone's and no picture is copied.
 * A joke gets old, so each has an `until`, the day from which it is not played any more. To add one, add it here, with a date and a line in
 * SOURCES.md; to retire one early, take it out or set its date back. Those without a date have been funny for ten years and may stay.
 */
const eyes = (g: Grid, x: number, y: number, look: number, c: Ink = C.white) => { for (const d of [-5, 3]) { g.rect(x + d - 1, y - 1, 5, 6, NONE); g.rect(x + d, y, 3, 4, c); g.rect(x + d + 1 + look, y + 1, 1, 2, C.black); } };
const CAT: Sprite = ['k.....k.....', 'kk...kk.....', 'kkkkkkk.....', 'kykkkyk.....', 'kkkpkkk.....', '.kkkkk......', '.kkkkkkkkk..', '.kkkkkkkkkk.', '.kkkkkkkkkkk', '.k.k..k.k..k'];
const typed = (s: string, t: number, a: number, v = 14) => s.slice(0, clamp(Math.floor((t - a) * v), 0, s.length));
/** A line at the bottom, as under a clip. */
const caption = (g: Grid, s: string, y = 33, c: Ink = C.white) => { const w = textWidth(s); g.rect(58 - w / 2 - 3, y - 2, w + 6, 9, C.black); text(g, s, 58 - w / 2, y, c); };
/** A hero of nobody's: a mask, a stripe on the chest and boots. */
const HERO = (f: number): Sprite => ['..mmm..', '.mmmmm.', '.mkskm.', '..sss..', '.ccccc.', 'cclllcc', 'c.ccc.c', 's.ccc.s', '..p.p..', ...(f % 2 ? ['.pp.pp.'] : ['..ppp..'])];
/** A silver axe with two blades, turned by `a` around the end of its handle. */
const axe = (g: Grid, x: number, y: number, a: number, size = 1, around: Ink = NONE) => { for (const pass of [1, 0]) for (let v = -2; v < 25 * size; v += .5) for (let u = -9 * size; u <= 9 * size; u += .5) { const q = v / size, e = Math.abs(u) / size, blade = q > 13 && q < 24 && e > .9 && e < 7.6 && Math.abs(q - 18.5) < 1.6 + e * .52, shaft = e < .9 && q > -1 && q < 23; if (!blade && !shaft) continue; const c = shaft ? (q < 4 ? C.red : 0x4a4a4a) : e > 6.3 ? C.white : u < 0 ? 0xd3dbe2 : 0xa9b4bd, X = x + Math.sin(a) * v + Math.cos(a) * u, Y = y - Math.cos(a) * v + Math.sin(a) * u; if (pass) g.rect(X - 1, Y - 1, 3, 3, around); else g.dot(X, Y, c); } };
/** A name in the middle of its card, large enough to be read on a phone. */
const name = (g: Grid, s: string, y: number, scale: number, c: Ink) => { const x = 58 - textWidth(s, scale) / 2; text(g, s, x + 1, y + 1, C.black, scale); text(g, s, x, y, c, scale); };

export const MEMES: Act[] = [
  {
    id: 'six-seven', title: 'Six, seven', tier: 'meme', until: '2027-07-01', about: ['number'], seconds: 5.6, best: .45,
    start: () => (g, t) => {
      // The two O's turn into the numbers and go up and down like two hands that cannot decide.
      const p = over(t, .3, .7) * (1 - over(t, 4.8, 5.3)), s = Math.sin((t - .7) * 8.5) * 5.5 * p, six = { x: 25, w: 24, rows: ['###', '#..', '###', '#.#', '###'] }, seven = { x: 50, w: 24, rows: ['###', '..#', '..#', '..#', '..#'] }, sq = Math.abs(1 - over(t, .3, .7) * 2) , sz = t < 4.8 ? sq : Math.abs(1 - over(t, 4.8, 5.3) * 2), num = t > .5 && t < 5.05; WORD.forEach((_, i) => { if (i !== 1 && i !== 2) g.letter(i, g.ink, { sy: 1 - .12 * Math.abs(s / 7) * (i % 2 ? 1 : .6) }); }); const k = Math.max(.05, sz) * (1 - .26 * p); for (const [l, i, d] of [[six, 1, 1], [seven, 2, -1]] as const) { g.letter(num ? l : i, num ? (i === 1 ? C.blue : C.red) : g.ink, { sx: Math.max(.05, sz), sy: k + .26 * p * 0 + (sz < 1 ? 0 : 0), dy: -3 * p + d * s * .8, foot: .4 }); if (p === 1) { const y = 32 + d * s * .8, x = mid(i); g.rect(x - 9, y - 1, 19, 7, NONE); g.rect(x - 8, y, 17, 4, C.skin); g.rect(x - 8 + (i === 1 ? -1 : 15), y - 2, 3, 4, C.skin); for (let n = 0; n < 3; n++) g.rect(x - 5 + n * 5, y + 1, 1, 3, C.tan); } }
    },
  },
  {
    id: 'awkward-monkey', title: 'Awkward monkey', tier: 'meme', about: ['image'], seconds: 6.4, best: .7,
    start: () => (g, t) => {
      // A monkey of our own. It looks away, it looks at you, it looks away, and shows its teeth.
      const p = over(t, .2, .9) * (1 - over(t, 5.5, 6.2)), look = t < 1.6 ? 0 : t < 2.5 ? -2 : t < 3.1 ? 0 : t < 4 ? 2 : 0, teeth = t > 4.1 && t < 5.6 ? back(span(t, 4.1, 4.3)) : 0, dark = 0x6b4527, face = 0xe5b98a, x = 62, y = 20 + (teeth ? Math.sin(t * 40) * .5 : 0); g.word(g.ink, [2]); if (p < .5) { ring(g, 62, 20, [12 + 4 * p, 20 - 2 * p, 14 * p], [4 * (1 - p * 2), 12 * (1 - p * 2), 0], mix(g.ink, dark, p * 2)); return; } g.disc(x, y, 19, (u, v) => (Math.abs(v - 20) < 21 && Math.hypot((u - x) / 1.04, v - y) < 18.5 ? NONE : g.get(u, v))); for (const d of [-1, 1]) { g.disc(x + d * 17, y - 1, 5.6, NONE); g.disc(x + d * 17, y - 1, 4.8, dark); g.disc(x + d * 17, y - 1, 2.6, face); } g.disc(x, y, 16.5 * Math.min(1, p * 1.1), (u, v) => (((u * 7 + v * 3) % 11) ? dark : 0x7d5431)); for (const d of [-1, 1]) g.disc(x + d * 5, y - 4, 6.4, face); g.disc(x, y + 6, 9, face); for (const d of [-1, 1]) { g.disc(x + d * 5, y - 4, 4.4, C.white); g.rect(x + d * 5 - 1 + look, y - 5, 3, 3, C.black); if (teeth) g.rect(x + d * 5 - 4, y - 10, 8, 1, dark); } g.rect(x - 1, y + 2, 1, 1, dark); g.rect(x + 1, y + 2, 1, 1, dark); if (teeth) { const w = 15 * Math.min(1, teeth); g.rect(x - w / 2 - 1, y + 5, w + 2, 7, C.wine); g.rect(x - w / 2, y + 6, w, 5, C.white); for (let k = 2; k < w; k += 3) g.rect(x - w / 2 + k, y + 6, 1, 5, 0xc9c9c9); g.rect(x - w / 2, y + 8, w, 1, 0xc9c9c9); } else g.rect(x - 4, y + 8, 9, 1, dark);
    },
  },
  {
    id: 'off-screen-man', title: 'Off Screen Man', tier: 'meme', until: '2027-12-31', about: ['video'], seconds: 7, best: .72,
    start: () => (g, t) => {
      // He walks out of the picture for the greatest fight of all time. The camera stays where it is, and all there is to see is his name.
      const on = over(t, .2, .7) * (1 - over(t, 6.3, 6.9)), x = -18 + span(t, .5, 2.2) * 140, fight = t > 2.2 && t < 3.6, shake = fight ? Math.round((rnd(frameOf(t, 14)) - .5) * 3) : 0, card = over(t, 3.6, 3.9) * (1 - over(t, 5.9, 6.3)), deep = 0x0f5a2a; WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.green, on), { dx: shake }));
      if (t > .5 && x < W) g.sprite(HERO(frameOf(t, 8)), x, 19, { m: deep, s: C.skin, k: C.black, c: C.leaf, l: 0x9cf0ae, p: deep }, { edge: true, scale: 2 });
      if (fight) { const k = frameOf(t, 10); for (let y = 0; y < H; y++) { const w = 5 + rnd(y >> 1, k) * 17; for (let u = W - Math.ceil(w); u < W; u++) if (dither(u, y, (u - W + w) / w * 1.3)) g.dot(u, y, k % 2 ? 0x9cf0ae : deep); } for (let n = 0; n < 9; n++) { const f = (t * 2.4 + rnd(n)) % 1; g.rect(W - f * 44, rnd(n, 3) * 30 + f * f * 10, 3, 2, n % 2 ? C.leaf : 0x9cf0ae); } }
      if (card > 0) { const h = Math.round(H * card), y0 = 20 - h / 2; g.rect(0, y0, W, h, (u, y) => ((u + y + Math.floor(t * 20)) % 12 < 6 ? deep : 0x0c4b23)); g.rect(0, y0, W, 1, 0x9cf0ae); g.rect(0, y0 + h - 1, W, 1, 0x9cf0ae); if (card > .95) { name(g, 'OFF SCREEN', 5, 2, 0x9cf0ae); name(g, 'MAN', 19, 3, C.white); } }
    },
  },
  {
    id: 'almost-man', title: 'Almost Man', tier: 'meme', until: '2027-12-31', about: ['number'], seconds: 7.4, best: .7,
    start: () => {
      const bolt = (g: Grid, x: number, seed: number, to: number, c: Ink, around: Ink = NONE) => { let u = x, y = 0; while (y < to) { const n = x + (rnd(y, seed) - .5) * 18, m = Math.min(to, y + 6); g.line(u, y, n, m, around, 5); g.line(u, y, n, m, c, 3); g.line(u, y, n, m, C.white); u = n; y = m; } };
      // Axe up, lightning all around, 99 per cent: he has as good as won. Then a green beam comes from off screen, and he is gone.
      const puff = new Grid(), GREEN = 0x9cf0ae;
      return (g, t) => { const on = over(t, .2, .7) * (1 - over(t, 6.7, 7.3)), x = -16 + out(span(t, .6, 1.7)) * 62, lift = over(t, 1.7, 2.1), power = span(t, 1.9, 3.2), shot = t - 3.25, beam = shot > 0 ? Math.min(clamp(shot / .08), 1 - over(shot, .45, .65)) : 0, gone = clamp(shot / .75), card = over(t, 4.2, 4.5) * (1 - over(t, 6.3, 6.7)), strikes = [2, 2.35, 2.65, 2.9, 3.08, 4.6, 5.3, 5.9], hit = strikes.findIndex((s) => t >= s && t < s + .13), a = .5 - .5 * lift + (shot < 0 ? Math.sin(t * 11) * .08 * (1 - lift) : 0), hero = { m: C.black, s: C.skin, k: C.white, c: 0x5a5a5a, l: C.red, p: C.black };
        WORD.forEach((_, i) => g.letter(i, mix(g.ink, mix(i % 2 ? 0x6d6d6d : 0x9a9a9a, C.gold, shot < 0 ? power * .35 * (.6 + .4 * Math.sin(t * 30)) : 0), on)));
        if (t > .6 && shot < .04) { const hx = x + 13, hy = 33 - lift * 5; if (hit >= 0 && hit < 5) bolt(g, hx + (hit % 2 ? 7 : -7), hit + 3, 15, C.gold); g.sprite(HERO(t < 1.7 ? frameOf(t, 11) : 0), x, 19, hero, { edge: true, scale: 2 }); axe(g, hx + lift, hy, a, .8); for (let k = 0; k < 16 * power; k++) { const d = rnd(k, frameOf(t, 14)) * TAU, r = 9 + rnd(k, frameOf(t, 14) + 5) * 12; g.rect(hx + Math.cos(d) * r, 13 + Math.sin(d) * r * .8, 2, 1, k % 2 ? C.gold : C.white); } }
        if (shot >= .04 && gone < 1) { puff.wipe(); puff.sprite(HERO(0), x, 19, hero, { scale: 2 }); for (let i = 0; i < W * H; i++) if (puff.px[i] >= 0 && rnd(i) > gone) { const f = gone * (.3 + rnd(i, 2)); g.dot(i % W - f * 46, (i / W | 0) + (rnd(i, 3) - .5) * f * 34, gone < .7 ? mix(puff.px[i], GREEN, .35 + gone) : GREEN); } }
        if (shot >= .04 && t < 4.5) { const q = clamp(shot / .6); axe(g, x + 14 + q * 8, 28 - q * 11 - Math.sin(q * Math.PI) * 12, q < 1 ? q * 9.1 : 9.1 + Math.sin(shot * 40) * .14 * Math.exp(-(shot - .6) * 5), .8); }
        if (beam > 0) { const h = 8 * beam + Math.sin(t * 60) * 1.2, x0 = shot < .08 ? W - (W - x) * clamp(shot / .08) : -2; for (let u = Math.max(0, Math.floor(x0)); u < W; u++) for (let v = -h; v <= h; v++) { const e = Math.abs(v) / h; g.dot(u, 27 + v, e < .35 ? C.white : e < .7 ? GREEN : (u + frameOf(t, 30) * 3) % 7 < 5 ? C.green : NONE); } }
        if (t > 1.7 && shot < .5) { const v = Math.min(99, Math.round(power * 99)), up = stay(t, 1.7, 3.75, .15); if (up > .9) { g.rect(68, 1, 47, 11, NONE); g.rect(69, 2, 45, 9, C.black); text(g, `${v}% WON`, 73, 4, shot > 0 ? C.red : C.gold); } }
        if (card > 0) { const h = Math.round(H * card), y0 = 20 - h / 2; g.rect(0, y0, W, h, C.black); g.rect(0, y0, W, 1, C.red); g.rect(0, y0 + h - 1, W, 1, C.red); if (card > .95) { const flash = hit >= 5; if (flash) { bolt(g, 9, hit, 40, C.gold, C.black); bolt(g, 108, hit + 5, 40, C.gold, C.black); } else for (const [u, k] of [[9, 3], [108, 8]]) { let a = u, y = 0; while (y < 38) { const n = u + (rnd(y, k) - .5) * 12; g.line(a, y + 1, n, y + 7, C.yellow, 2); a = n; y += 6; } } name(g, 'ALMOST', 3, 3, flash ? C.white : 0xc4c4c4); name(g, 'MAN', 22, 3, C.red); axe(g, 86, 38, .5, .78, C.black); } } };
    },
  },
  {
    id: 'power-up', title: 'Power level', tier: 'meme', about: ['number'], seconds: 6.6, best: .55,
    start: (seed) => (g, t) => {
      // Every anime has this scene, and it always takes three episodes: rocks rise, the air burns, and the hair turns gold.
      const p = over(t, .4, 2.8) * (1 - over(t, 5.6, 6.3)), burst = t > 2.8 && t < 5.6, hot = stay(t, 2.5, 5.9, .5), shake = p > .15 && p < 1 || burst ? Math.round(Math.sin(t * 70) * p * 1.4) : 0; if (p > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let d = 99; for (const l of WORD) d = Math.min(d, Math.hypot(Math.max(l.x - x, 0, x - l.x - l.w + 1), 0)); const lick = Math.sin(x * .35 + t * 9) * 3 + Math.sin(x * .8 - t * 13) * 2 + (H - y) * .12, h = p * 46 + lick; if (H - y < h && dither(x, y + frameOf(t, 16), .45 + .3 * p) && d < 20) g.dot(x, y, mix(C.blue, rnd(x, y + frameOf(t, 14)) > .5 ? C.gold : C.yellow, hot)); } for (let k = 0; k < 9; k++) { const f = clamp((t - .7 - rnd(k) * 1.2) / 2.4); if (f > 0 && f < 1 && t < 5) g.rect(rnd(k, seed) * W, 38 - f * 42, 3, 3, C.grey); } WORD.forEach((_, i) => { g.letter(i, mix(mix(g.ink, C.blue, p * .3), C.white, hot), { dx: shake, sy: 1 - .16 * p }); if (burst) { const l = WORD[i]; for (let k = 0; k < 4; k++) { const x = l.x + 2 + k * (l.w - 4) / 3.4, h = 7 + (k % 2) * 3 + Math.sin(t * 20 + k + i) * 1; for (let j = 0; j < h; j++) g.rect(x - (h - j) * .22 + 1 + shake, 14 - j - (i === 4 ? -7 : 7), Math.max(1, (h - j) * .45), 1, C.gold); } } }); if (burst) { const n = Math.floor(out(span(t, 2.8, 4.6)) * 9999); tag(g, `${n}`, 58, 29, C.red, 1); }
    },
  },
  {
    id: 'face-off', title: 'The stare before the fight', tier: 'meme', about: ['video'], seconds: 6.2, best: .45,
    start: () => (g, t) => {
      // Two pairs of eyes, speed lines, and a cut. Then one of the letters falls apart, a moment later than you think.
      const on = stay(t, .3, 3.1, .25), slash = span(t, 3.1, 3.3), split = over(t, 4, 4.6) * (1 - over(t, 5.3, 6)); g.word((_x, _y) => g.ink); if (on > 0) { const h = 18 * on; for (const [y0, c, dir] of [[1, C.red, 1], [21, C.blue, -1]] as const) { g.rect(0, y0 - 1 + 9 - h / 2, W, h + 1, NONE); g.rect(0, y0 + 9 - h / 2, W, h - 1, (x, y) => (rnd(y, Math.floor((x * dir * -1 + t * 260) / 26)) > .62 ? C.white : c)); if (on === 1) { const x = 58 + dir * (t - 1.6) * 8; g.rect(x - 27, y0 + 3, 54, 12, C.skin); for (const d of [-1, 1]) { g.rect(x + d * 14 - 8, y0 + 7, 16, 5, C.white); g.rect(x + d * 14 - 3 + dir * 2, y0 + 7, 5, 5, c); g.rect(x + d * 14 - 2 + dir * 2, y0 + 8, 2, 3, C.black); for (let k = 0; k < 18; k++) g.rect(x + d * (5 + k), y0 + 7 - k * .22, 1, 2, C.black); } } } } if (slash > 0 && t < 3.6) { g.line(118, -2, 118 - 122 * slash, 42 * slash, NONE, 5); g.line(118, -2, 118 - 122 * slash, 42 * slash, C.white, 3); g.line(118, -2, 118 - 122 * slash, 42 * slash, C.blue); } if (split > 0) { for (let i = 0; i < W * H; i++) g.px[i] = NONE; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const low = y > 40 - x * .345; g.dot(x + (low ? 1 : -1) * Math.round(split * 5), y + (low ? 1 : -1) * Math.round(split * 2.4), g.ink); } }
    },
  },
  {
    id: 'sweat-drop', title: 'Sweat drop', tier: 'meme', about: ['text'], seconds: 5.8, best: .5,
    start: () => (g, t) => {
      // Somebody said something. Nobody knows what to say. Three dots, one crow, and a drop the size of a head.
      const on = stay(t, .3, 5.4, .3), slide = over(t, 1.6, 3.6), n = Math.floor((t - .8) / .35); g.word(mix(g.ink, g.soft, on)); if (on > .8) { for (const i of [1, 2]) { g.rect(mid(i) - 3, 11, 2, 1, C.white); g.rect(mid(i) + 1, 11, 2, 1, C.white); } for (let k = 0; k < Math.min(3, n); k++) g.rect(46 + k * 9, 2, 4, 4, g.dark ? C.white : C.black); } for (const [x, y, s] of [[48, 9, 1], [73, 5, 1.25], [114, 10, .9]]) { const d = y + slide * 9; if (on < .5) continue; const c = 0x6fd0ff; g.disc(x - 2, d + 5 * s, 5.4 * s, NONE); g.disc(x - 2, d + 5 * s, 4.2 * s, c); for (let k = 0; k < 8 * s; k++) g.rect(x - 2 - k * .42, d - 5 * s + k, k * .85 + 1, 1, c); g.rect(x - 4, d + 4 * s, 1, 3, C.white); } const cx = 124 - (t - 1.4) * 42; if (t > 1.4) g.sprite(frameOf(t, 6) % 2 ? ['k...k', '.k.k.', '..k..'] : ['.....', 'kkkkk', '..k..'], cx, 14 + Math.sin(t * 5) * 2, { k: g.dark ? C.white : C.black }, { edge: true });
    },
  },
  {
    id: 'blossoms', title: 'Cherry blossom moment', tier: 'meme', about: ['image'], seconds: 6.4, best: .55,
    start: (seed) => (g, t) => {
      // Slow music. The L sees the s for the first time, and the wind picks exactly this second.
      const on = stay(t, .3, 6, .6), look = over(t, 1.4, 2.2) * (1 - over(t, 5.2, 5.9)); g.word((x, y) => (dither(x, y, on * .9) ? mix(g.ink, C.pink, .28 * on) : g.ink), [3, 4]); g.letter(3, mix(g.ink, C.pink, .5 * on), { dx: 1 * look, sy: 1 - .04 * look }); g.letter(4, mix(g.ink, C.pink, .5 * on), { dx: -1 * look, sy: 1 }); for (let k = 0; k < 34; k++) { const x = ((rnd(k, seed) * 150 + t * (14 + rnd(k, 2) * 16)) % 150) - 16, y = ((rnd(k, 3) * 60 + t * (5 + rnd(k, 4) * 8)) % 60) - 10 + Math.sin(t * 2 + k) * 3; if (rnd(k, 9) < on) { g.rect(x, y, 2, 2, k % 3 ? C.pink : 0xffd1e3); g.dot(x + 2, y + 1, C.pink); } } if (look > .8) { for (const [x, d] of [[80, 1], [106, -1]]) { g.rect(x - 1, 12, 5, 6, NONE); g.rect(x, 13, 3, 4, C.white); g.rect(x + (d > 0 ? 2 : 0), 14, 1, 2, C.black); g.rect(x - 1, 19, 4, 1, C.red); } const b = 1 + Math.abs(Math.sin(t * 5)) * .5; g.sprite(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], 88, 1 - b, { r: C.red }, { edge: true }); }
    },
  },
  {
    id: 'glow-up', title: 'Loading, 0 to 100', tier: 'meme', until: '2027-07-01', about: ['image'], seconds: 6.4, best: .8,
    start: () => (g, t) => {
      // The clip that counts up to 100 and then shows what became of it.
      const p = span(t, .8, 3.8), v = Math.round((p < .7 ? p / .7 * 68 : 68 + (p - .7) / .3 * 32)), done = t > 3.9, end = over(t, 5.4, 6.2), on = stay(t, .3, 4, .3), q = Math.max(1, Math.round(6 - v / 20)); g.word((x, y) => { if (done) { if (t < 4.15 && !dither(x, y, (t - 3.9) * 4)) return g.soft; const c = hue(x / W * .8 + t * .35, .9, .6), sh = Math.abs(((t - 3.9) * 90) - x - y * .6) < 6; return dither(x, y, end) ? g.ink : sh ? C.white : c; } const X = Math.floor(x / q) * q + (q >> 1), Y = Math.floor(y / q) * q + (q >> 1); return on > .5 && p < 1 && letterAt(X, Y) < 0 ? NONE : mix(g.ink, x < W * v / 100 ? g.soft : g.faint, Math.max(on, t > 3.6 && !done ? 1 : 0)); }); if (on > .3) tag(g, `${v}%`, 58, 11, C.black, 2, on); if (done && t < 5.4) for (let k = 0; k < 16; k++) { const f = (t * .9 + rnd(k)) % 1, x = rnd(k, 3) * W, y = rnd(k, 4) * H, s = Math.sin(f * Math.PI) * 3; g.rect(x - s, y, s * 2 + 1, 1, C.white); g.rect(x, y - s, 1, s * 2 + 1, C.white); }
    },
  },
  {
    id: 'my-year', title: 'Definitely my year', tier: 'meme', until: '2027-02-15', about: ['number'], seconds: 6.8, best: .45,
    start: () => (g, t) => {
      // It will definitely be my year. The sign holds for about two seconds.
      const on = stay(t, .2, 6.4, .4), up = bounce(span(t, .6, 1.4)), slip = over(t, 3.2, 3.5), fall = into(span(t, 4.2, 5)); g.word(mix(g.ink, g.faint, on)); if (t < .6 || fall >= 1) { if (t > 4.9 && t < 6.2) caption(g, 'OK, NEXT YEAR'); return; } const y0 = -34 + 38 * up + fall * 50, a = slip * .32; const pts: [number, number, number, number, number][] = []; let k = 0; const fake = { rect: (x: number, y: number, w: number, h: number) => pts.push([x, y, w, h, k]) } as unknown as Grid; let x = 58 - textWidth('2027', 5) / 2; for (const c of '2027') { text(fake, c, x, 0, 0, 5); x += 20; k++; } for (const pass of [1, 0]) for (const [u, v, w, h, n] of pts) for (let j = -pass; j < h + pass; j++) for (let i = -pass; i < w + pass; i++) { const X = u + i - 20, Y = v + j; g.dot(20 + X * Math.cos(a) - Y * Math.sin(a), y0 + X * Math.sin(a) + Y * Math.cos(a), pass ? NONE : frameOf(t, 6) % 2 ? LAMPS[n] : C.gold); } if (t > 1.6 && t < 3.2) for (let n = 0; n < 26; n++) { const f = t - 1.6; g.rect(rnd(n) * W, -4 + f * 30 * (.5 + rnd(n, 2)), 2, 2, LAMPS[n % 4]); }
    },
  },
  {
    id: 'thrown-hands', title: 'Throwing hands', tier: 'meme', until: '2027-06-01', about: ['video'], seconds: 6, best: .5,
    start: () => (g, t) => {
      // The two O's put their gloves on, and neither of them has ever done this before.
      const on = stay(t, .3, 5.6, .3), k = frameOf(t, 7), fight = t > 1.2 && t < 4.8, ko = over(t, 4.2, 4.5) * (1 - over(t, 5.3, 5.8)); WORD.forEach((_, i) => { if (i !== 1 && i !== 2) g.letter(i, mix(g.ink, g.soft, on)); }); for (const [i, d, c] of [[1, 1, C.red], [2, -1, C.blue]] as const) { const hit = fight && (k + i) % 2 ? 1 : 0, lean = fight ? (hit ? .1 : -.12) * d : 0; turned(g, i, i === 2 ? lean + ko * 1.4 : lean, g.ink, { dx: -d * 5 * on + (i === 2 ? ko * 4 : 0), dy: i === 2 ? ko * 6 : fight ? -Math.abs(Math.sin(t * 11 + i)) * 2 : 0, s: 1 - .12 * on }); if (on < .6 || (i === 2 && ko > .3)) continue; const x = mid(i) - d * 5; eyes(g, x + d * 2, 5, d > 0 ? 1 : -1); for (const s of [0, 1]) { const out_ = fight && ((k + i + s) % 2) ? 9 : 0, gx = x + d * (9 + out_ * .9), gy = 18 + s * 8 + (out_ ? -3 : 0); g.disc(gx, gy, 4.6, NONE); g.disc(gx, gy, 3.8, c); g.rect(gx - d * 5, gy - 1, 2, 3, C.white); } } if (fight && t < 4.2) { const n = frameOf(t, 7); if (n % 2) { for (let a = 0; a < 6; a++) { const q = a / 6 * TAU + n; g.line(50 + Math.cos(q) * 3, 14 + Math.sin(q) * 3, 50 + Math.cos(q) * 7, 14 + Math.sin(q) * 7, C.gold); } } } if (ko > .5) tag(g, 'KO', 50, 2, C.gold, 1);
    },
  },
  {
    id: 'wizard-cat', title: 'Wizard at the keyboard', tier: 'meme', until: '2027-07-01', about: ['text', 'dev'], seconds: 6.4, best: .55,
    start: (seed) => (g, t) => {
      // A cat with a pointed hat types very fast and very seriously. Nobody knows what about.
      const on = stay(t, .2, 6.1, .5), y = 44 - 42 * on, k = frameOf(t, 13), S = 'ABRACADABRA'; g.word(mix(g.ink, g.faint, on)); if (on <= 0) return; g.rect(35, y + 12, 46, 30, NONE); g.sprite(['....p....', '...ppp...', '...pgp...', '..ppppp..', '.ppppgpp.', 'ppppppppp'], 45, y - 2, { p: C.violet, g: C.gold }, { edge: true, scale: 2 }); g.sprite(['k.....k', 'kk...kk', 'kkkkkkk', 'kykkkyk', 'kkkpkkk', '.kkkkk.'], 47, y + 10 + (k % 2), { k: 0x3a3a44, y: C.green, p: C.pink }, { edge: true, scale: 2 }); g.rect(34, y + 28, 48, 10, NONE); g.rect(35, y + 29, 46, 8, g.dark ? 0xdadada : 0x5a5a5a); for (let a = 0; a < 11; a++) for (let b = 0; b < 2; b++) g.rect(37 + a * 4, y + 30 + b * 3, 3, 2, (a + b * 3 + k * 5) % 7 === 0 ? C.gold : g.dark ? 0x8a8a8a : 0xbdbdbd); for (const d of [0, 1]) g.rect(45 + d * 20, y + 25 + ((k + d) % 2) * 3, 6, 5, 0x3a3a44); if (on === 1) for (let n = 0; n < 12; n++) { const f = (t * .8 + rnd(n, seed)) % 1, s = n % 2 ? 1 : -1; text(g, S[n % S.length], 58 + s * (24 + rnd(n, 2) * 28), 34 - f * 36, [C.violet, C.gold, C.blue][n % 3], 1, true); }
    },
  },
  {
    id: 'fill-the-gaps', title: 'We will fill the gaps', tier: 'meme', until: '2027-07-01', about: ['image'], seconds: 6.6, best: .55,
    start: () => (g, t) => {
      // The builder comes to the line between two tiles: a little grout there, and all is well. The letters have four of those.
      const gaps = [24, 49, 74, 91], at = (k: number) => .7 + k * .85, gone = over(t, 5.3, 6.2); g.word(); gaps.forEach((x, k) => { const p = span(t, at(k), at(k) + .5) * H; for (let y = 0; y < p; y++) for (const u of [x]) if (!dither(u, y, gone)) g.dot(u, y, C.gold); if (gone < .5 && p > 0) g.rect(x - 1, Math.max(0, p - 4), 3, Math.min(4, p), C.gold); }); const k = clamp(Math.floor((t - .3) / .85), 0, 3), f = t - at(k), y = f < 0 ? 0 : span(f, 0, .5) * 38, x = gaps[k] - (f < -.1 && k ? 0 : 0); if (t > .4 && t < 4.4) { g.sprite(['......bb', '.....bb.', '..iibb..', '.iiii...', 'iiii....', 'iii.....'], x - 1, y - 7 + Math.sin(t * 24) * 1, { i: 0xb9c4cc, b: C.brown }, { edge: true, scale: 2 }); g.rect(x - 1, y + 2, 4, 2, C.gold); } if (t > 4.3 && t < 5.6) { for (let n = 0; n < 5; n++) { const a = rnd(n) * W, b = rnd(n, 2) * 30, s = Math.sin(((t * 1.4 + rnd(n)) % 1) * Math.PI) * 4; g.rect(a - s, b, s * 2 + 1, 1, C.gold); g.rect(a, b - s, 1, s * 2 + 1, C.gold); } caption(g, 'LIKE NEW', 32); }
    },
  },
  {
    id: 'two-doors', title: 'Easy choice', tier: 'meme', until: '2027-07-01', about: ['dev'], seconds: 6.4, best: .6,
    start: () => (g, t) => {
      // Two doors, one says what is good for you. The s does not even slow down.
      const on = stay(t, .2, 6.1, .4), x = 104 - over(t, 1.2, 2) * 40 , pick = over(t, 2.6, 3.3), inn = over(t, 3.3, 3.7), shut = t > 3.8 && t < 5.6; WORD.forEach((_, i) => { if (i === 0 || i === 3) g.letter(i, mix(g.ink, g.faint, on)); }); for (const [i, s, c] of [[1, 'SLEEP', C.green], [2, 'REELS', C.red]] as const) { const cut = 40 * on; if (on < 1) { g.letter(i, (_x, y) => (y >= cut ? g.ink : NONE)); if (on < .05) continue; } const X = WORD[i].x + (i === 1 ? -9 : 9) * on; if (on < 1) { g.rect(X, 0, 24, cut, c); continue; } g.rect(X - 1, 0, 26, 40, NONE); g.rect(X, 0, 24, 40, c); g.rect(X + 2, 9, 20, 31, i === 2 && t > 2.9 && t < 3.8 ? C.black : mix(c, C.black, .35)); g.rect(X + 18, 24, 2, 2, C.gold); text(g, s, X + 12 - textWidth(s) / 2, 2, i === 1 ? C.black : C.white); if (i === 2 && shut) for (let y = 11; y < 40; y++) for (let u = X + 2; u < X + 22; u++) if (rnd(u >> 1, (y >> 1) + frameOf(t, 7)) > .72) g.dot(u, y, LAMPS[(u + y) % 4]); } const px = on < 1 ? 0 : (x - 104) + pick * 8, sc = 1 - .5 * over(t, .8, 1.3) * (1 - over(t, 5.2, 5.8)) ; if (inn < 1 && t < 5.2) g.letter(4, g.ink, { dx: px * (t < 5 ? 1 : 0), sx: sc * (1 - inn * .5), sy: sc * (1 - inn * .5), foot: 1, dy: -Math.abs(Math.sin(t * 13)) * 3 * (t > 1.2 && t < 3.3 ? 1 : 0) }); else g.letter(4, g.ink, { sy: back(span(t, 5.2, 5.8)), foot: 1 });
    },
  },
  {
    id: 'made-up-study', title: 'According to a study I made up', tier: 'meme', until: '2027-07-01', about: ['number'], seconds: 6.6, best: .7,
    start: () => (g, t) => {
      const on = stay(t, .2, 6.3, .5), a = over(t, 1, 2.6) * TAU * .97; g.word((x, y) => (dither(x, y, on) ? NONE : g.ink)); if (on < 1) return; const r = 16; g.disc(24, 20, r + 1, (x, y) => { const d = (Math.atan2(y - 20, x - 24) + TAU + 1.57) % TAU; return Math.hypot(x - 24, y - 20) > r ? NONE : d < a ? C.gold : t > 2.6 && d >= TAU * .97 ? C.blue : g.faint; }); const s = `${Math.round(a / TAU * 100)}%`; text(g, s, 47, 5, C.gold, 3); if (t > 2.6) { text(g, typed('SHOULD NAP MORE.', t, 2.6, 26), 47, 24, g.ink); } if (t > 4 && t < 6) text(g, '*SOURCE: ME', 47, 33, C.red); 
    },
  },
  {
    id: 'heart-eyes', title: 'My eyes when I see it', tier: 'meme', until: '2027-07-01', about: ['image'], seconds: 6, best: .55,
    start: () => (g, t) => {
      // The holes of the O's are the eyes. Then something lovely comes past.
      const on = stay(t, .3, 5.6, .4), x = 128 - (t - 1) * 46, love = t > 1.9 && t < 5, look = clamp((x - 50) / 30, -1, 1) * 2; g.word(); if (on > .3) for (const i of [1, 2]) { g.rect(mid(i) - 9, 8, 18, 24, (u, v) => (Math.hypot((u - mid(i) + .5) / 9, (v - 19.5) / 12) < on ? C.white : g.ink)); if (love) { const b = 1 + (Math.sin(t * 11) > 0 ? 1 : 0); g.sprite(['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], mid(i) - 3.5 * (b), 20 - 3 * b, { r: C.red }, { scale: b }); } else { g.disc(mid(i) + look, 20, 4, C.black); g.rect(mid(i) + look - 2, 17, 2, 2, C.white); } } if (t > 1 && x > -16) g.sprite(['...ggg...', '..gpppg..', '.gppwppg.', '.pppppppp', '.bbbbbbb.', '.bdbdbdb.', '..bdbdb..', '..bbbbb..'], x, 31 - Math.abs(Math.sin(t * 6)) * 4 - 4, { g: C.red, p: C.pink, w: C.white, b: C.tan, d: C.brown }, { edge: true });
    },
  },
  {
    id: 'tiny-knight', title: 'Me against Monday', tier: 'meme', until: '2027-07-01', about: ['image'], seconds: 6.4, best: .5,
    start: () => (g, t) => {
      // A very small cat, a very large sword, and an everyday problem that has no idea.
      const on = stay(t, .2, 6.1, .4), x = 70 - over(t, .7, 1.4) * 8 , sw = t > 2 && t < 4.2 ? Math.sin((t - 2) * 6) : 0, down = over(t, 3.6, 4) * (1 - over(t, 5.4, 5.9)); WORD.forEach((_, i) => { if (i === 3 && on > .5) return; if (i === 0) { turned(g, 0, -down * .3, mix(g.ink, C.red, .6 * on), { dx: -down * 2, s: 1 }); return; } g.letter(i, mix(g.ink, g.faint, on)); }); if (on <= .5) return; if (!down) text(g, 'MON', 6, 1.5, C.white); const cx = 48 + (x - 62) * 1, y = 21 - (sw > 0 ? sw * 6 : 0), h = { k: 0x5a5f6b, y: C.green, p: C.pink }; g.sprite(CAT, cx + 10, y - 2, h, { edge: true, scale: 2 }); g.rect(cx + 8, y - 5, 18, 6, NONE); g.rect(cx + 9, y - 4, 16, 5, 0xb9c4cc); g.rect(cx + 16, y - 9, 2, 5, C.red); const a = -2.5 + sw * .75, hx = cx + 9, hy = y + 11; for (const [c, w] of [[NONE, 5], [0xdfe8ee, 3], [C.white, 1]] as const) g.line(hx, hy, hx + Math.cos(a) * 30, hy + Math.sin(a) * 26, c, w); g.line(hx - 3, hy + 3, hx + 3, hy - 3, C.gold, 2); if (sw > .6 && t < 4) for (let k = 0; k < 6; k++) g.dot(22 + rnd(k, frameOf(t, 12)) * 12, 4 + rnd(k, 3) * 24, C.gold);
    },
  },
  {
    id: 'home-alone-s', title: 'Everybody is out', tier: 'meme', until: '2027-07-01', about: ['audio'], seconds: 6.8, best: .5,
    start: () => (g, t) => {
      // T, O, O and L are at the party. The s is at home, and fine. Really.
      const on = stay(t, .2, 6.4, .5), n = Math.floor(t * 3.2), f = t * 3.2 - n; for (let y = 0; y < H; y++) for (let x = 0; x < 91; x++) if (letterAt(x, y) < 0 && dither(x, y, on * .28)) g.dot(x, y, LAMPS[(Math.floor(x / 14 + y / 20) + n) % 4]); for (let i = 0; i < 4; i++) turned(g, i, on * Math.sin(f * Math.PI) * .16 * ((n + i) % 2 ? 1 : -1), mix(g.ink, LAMPS[(i + n) % 4], on), { dy: on * 2 - on * Math.sin(f * Math.PI) * 4, s: 1 - .12 * on }); if (on > .3) { g.disc(49, 2, 4, (x, y) => ((x + y + n) % 3 ? 0xdfe8ee : C.white)); } g.letter(4, mix(g.ink, g.faint, on), { sy: 1 - .28 * on, foot: 1 }); if (on === 1) { for (let y = 0; y < 34; y++) if (rnd(y, frameOf(t, 12)) > .6) g.dot(93 + rnd(y, frameOf(t, 11)) * 22, (y + t * 26) % 38, C.blue); eyes(g, 104, 24, t % 3 < 1.6 ? -1 : 0); g.rect(102, 31, 5, 1, C.black); if (t > 3 && t < 5.8) text(g, 'FINE.', 95, 3, C.white, 1, true); }
    },
  },
  {
    id: 'talking-to-camera', title: 'As seen in a documentary', tier: 'meme', until: '2027-07-01', about: ['video'], seconds: 6.8, best: .6,
    start: () => (g, t) => {
      // The O sits down in front of the camera and explains what really happened. The zoom gives it away.
      const on = stay(t, .2, 6.4, .5), z = 1 + over(t, 3.4, 3.7) * .28 * (1 - over(t, 5.6, 6.1)), look = t > 1.6 && t < 2.5 ? -1 : t > 3.4 ? 0 : 1, talk = t > .9 && t < 5.4 && frameOf(t, 8) % 2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = letterAt(x, y); if (dither(x, y, on)) { if (y > 33) g.dot(x, y, 0x54402c); else g.dot(x, y, x < 24 && x > 6 && y > 6 && y < 26 ? (x === 7 || y === 7 || x === 23 || y === 25 || x === 15 ? 0x8a7350 : 0x9fc3d8) : (x > 92 && x < 110 && (y === 12 || y === 23)) ? 0x8a7350 : 0x3b4a4a); } else if (l >= 0) g.dot(x, y, g.ink); } if (on < .6) return; for (const [x, y, c] of [[94, 6, C.red], [97, 5, C.gold], [100, 7, C.blue], [104, 17, C.green], [96, 18, C.gold]] as const) g.rect(x, y, 2, y < 12 ? 12 - y : 23 - y, c); const s = .72 * z; turned(g, 1, 0, 0xd9d9d9, { dx: 21, dy: 6 * (2 - z), s }); g.rect(58 - 8 * z, 36 - 2, 16 * z, 6, C.wine); const y = 26 - 16 * s + 3; eyes(g, 59, y + 3, look); g.rect(56, y + 11, 5, talk ? 4 : 1, C.black); if (on === 1) { g.rect(3, 2, 14, 7, C.black); g.disc(6, 5, 1.4, frameOf(t, 2) % 2 ? C.red : C.wine); text(g, 'REC', 9, 3, C.white); caption(g, t < 2.4 ? 'IT WAS FINE.' : t < 3.4 ? 'I WAS CALM.' : 'I DELETED IT ALL.', 32); }
    },
  },
  {
    id: 'aura-points', title: 'Minus a thousand aura', tier: 'meme', until: '2027-06-01', about: ['number'], seconds: 6.6, best: .75,
    start: () => (g, t) => {
      // The s walks in like the coolest letter there is. And then it trips.
      const walk = over(t, .5, 2.8), x = 26 * (1 - walk) * (t > .5 ? 1 : 0) + (t <= .5 ? over(t, .1, .5) * 26 : 0), cool = t > .6 && t < 2.9, trip = over(t, 2.9, 3.2) * (1 - over(t, 5.2, 5.9)), n = cool ? Math.floor(walk * 900) : Math.round(900 - 1900 * out(span(t, 3.1, 4))); for (let i = 0; i < 4; i++) g.letter(i, g.ink); if (cool) for (let k = 0; k < 14; k++) { const a = rnd(k, frameOf(t, 9)) * 24; g.rect(92 + x + a, 38 - rnd(k, frameOf(t, 7)) * 40, 1, 3, C.violet); } turned(g, 4, trip * 1.6, cool ? mix(g.ink, C.violet, .5) : g.ink, { dx: x - trip * 3, dy: trip * 7 - (cool ? Math.abs(Math.sin(t * 7)) * 2 : 0), s: 1 - trip * .08 }); if (cool && x < 14) { g.rect(95 + x, 14, 18, 2, C.black); g.rect(96 + x, 15, 7, 4, C.black); g.rect(105 + x, 15, 7, 4, C.black); g.dot(97 + x, 16, C.white); g.dot(106 + x, 16, C.white); } if (t > .9 && t < 5.3) { const s = `${n >= 0 ? '+' : ''}${n} AURA`; tag(g, s, 46, 14, n >= 0 ? C.violet : C.red, 1, stay(t, .9, 5.3, .2)); }
    },
  },
  {
    id: 'half-drawn-horse', title: 'Drawn until Friday', tier: 'meme', about: ['vector', 'image'], seconds: 6.8, best: .75,
    start: () => (g, t) => {
      // Begun with great care, finished at five to six. The T has light and shadow. The s has a line.
      const p = over(t, .3, 3.4) * 128 - 6, gone = over(t, 5.6, 6.6); g.word((x, y) => (x < p && !dither(x, y, gone) ? NONE : g.ink)); const keep = (x: number, y: number) => x < p && !dither(x, y, gone); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = letterAt(x, y); if (i < 0 || !keep(x, y)) continue; const e = letterAt(x - 1, y) !== i || letterAt(x + 1, y) !== i || letterAt(x, y - 1) !== i || letterAt(x, y + 1) !== i; if (i === 0) { const v = (x + y) / 50 + Math.sin(x * .6) * .05; g.dot(x, y, e ? C.brown : dither(x, y, v) ? 0xb9803f : 0xf0c98a); } else if (i === 1) g.dot(x, y, e ? C.brown : (x + y) % 5 === 0 ? 0xb9803f : 0xf0c98a); else if (i === 2 && e) g.dot(x, y, C.brown); } if (p > 76) for (let k = 0; k < 40; k++) { const x = 78 + Math.sin(k * .5) * 1.4, y = k * .92; if (keep(x, y)) g.rect(x, y, 2, 1, g.ink); } for (let k = 0; k < 16; k++) if (keep(78 + k, 37)) g.rect(78 + k, 37 + Math.sin(k) * 1, 1, 2, g.ink); const s: [number, number][] = [[113, 11], [103, 9], [95, 14], [99, 21], [109, 24], [112, 31], [103, 36], [94, 34]]; for (let k = 1; k < s.length; k++) if (keep(s[k][0], s[k][1])) g.line(s[k - 1][0], s[k - 1][1], s[k][0], s[k][1], g.ink, 2); if (p < W && t > .4 && t < 3.5) g.sprite(['.....oo', '....ooo', '...ooo.', '..ooo..', '.too...', 'kt.....'], p, 14 + Math.sin(t * (6 + p * .2)) * 12, { o: C.yellow, t: C.tan, k: g.ink }, { edge: true });
    },
  },
  // Older ones, from the time when they came by e-mail.
  {
    id: 'deal-with-it', title: 'Deal with it', tier: 'meme', about: ['image'], seconds: 5.8, best: .6,
    start: () => (g, t) => {
      const y = -14 + 25 * over(t, .6, 2.4) - into(span(t, 4.7, 5.4)) * 26, on = t > 2.4 && t < 4.7; g.word((x, v) => (on && Math.abs(x + v - (t - 2.5) * 110) < 5 ? C.white : g.ink)); const px = (x: number, v: number, w: number, h: number, c: Ink) => g.rect(x, y + v, w, h, c); if (y > -12) { px(23, -1, 54, 5, NONE); for (const x of [25, 50]) px(x, 0, 24, 13, NONE); px(24, 0, 52, 3, C.black); for (const x of [26, 51]) { px(x, 0, 22, 9, C.black); px(x + 3, 9, 16, 3, C.black); px(x + 3, 3, 3, 3, C.white); px(x + 6, 6, 3, 3, C.white); px(x + 9, 3, 3, 3, C.white); } g.rect(23, y - 1, 54, 1, g.ink); } if (on) caption(g, 'DEAL WITH IT', 32);
    },
  },
  {
    id: 'buffering', title: 'Buffering', tier: 'meme', about: ['video'], seconds: 6.4, best: .5,
    start: () => (g, t) => {
      // The video stops at the best moment, like it was 2009. It goes on for one second. And stops.
      const stop = (t > .5 && t < 3) || (t > 3.7 && t < 5.3), s = stay(t, .2, 6, .3), pos = t < .5 ? .2 : t < 3 ? .3 : t < 3.7 ? .3 + (t - 3) * .1 : t < 5.3 ? .37 : .37 + (t - 5.3) * .8; g.word(stop ? g.soft : g.ink); if (stop) { g.disc(58, 18, 13, NONE); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, n = (8 + k - frameOf(t, 10) % 8) % 8; g.disc(58 + Math.cos(a) * 9, 18 + Math.sin(a) * 9, 2, mix(g.ink, g.dark ? 0x252525 : 0xffffff, n / 8)); } } if (s > .5) { g.rect(0, 35, W, 5, NONE); g.rect(0, 36, W, 3, g.faint); g.rect(0, 36, W * (pos + .06 + Math.sin(t) * .01), 3, g.soft); g.rect(0, 36, W * pos, 3, C.red); g.disc(W * pos, 37, 2, C.red); }
    },
  },
  {
    id: 'blue-screen', title: 'It ran into a problem', tier: 'meme', about: ['dev'], seconds: 6.4, best: .55,
    start: (seed) => (g, t) => {
      // No system in particular. It is always at the moment before saving.
      const on = t > 1 && t < 5.4, frozen = t > .4 && t <= 1; if (!on) { for (let y = 0; y < H; y++) { const d = frozen || (t > 5.4 && t < 5.6) ? Math.round((rnd(y >> 2, frameOf(t, 8) + seed) - .5) * 14) : 0; for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) g.dot(x + d, y, g.ink); } return; } g.rect(0, 0, W, H, C.deep); text(g, ':(', 6, 5, C.white, 4); text(g, 'YOUR TOOLS', 34, 6, C.white); text(g, typed('HAD A PROBLEM', t, 1.4), 34, 14, C.white); const v = Math.min(100, Math.floor(span(t, 1.8, 5) ** 2 * 100)); text(g, `${v}% DONE`, 34, 23, C.white); g.rect(34, 32, 74, 2, 0x4c8fd8); g.rect(34, 32, 74 * v / 100, 2, C.white);
    },
  },
  {
    id: 'stick-fight', title: 'After school, 2006', tier: 'meme', about: ['video', 'vector'], seconds: 7, best: .5,
    start: () => (g, t) => {
      // Stick figures fighting on top of the letters: everybody drew this, in every maths book.
      const on = stay(t, .2, 6.6, .4), k = 1 - .5 * on; WORD.forEach((_, i) => g.letter(i, g.ink, { sy: k, foot: 1 })); if (on < 1) return; const f = Math.floor(t * 5), stick = (x: number, y: number, d: number, c: Ink, pose: number) => { g.disc(x + d, y - 15, 2.4, c); g.line(x, y - 12, x, y - 6, c, 1); const legs = [[-3, 3], [-4, 2], [-2, 6], [-3, 3]][pose]; g.line(x, y - 6, x + legs[0], y, c); g.line(x, y - 6, x + legs[1] * d, pose === 2 ? y - 6 : y, c); const arm = [[4, -9], [7, -11], [3, -13], [6, -8]][pose]; g.line(x, y - 11, x + arm[0] * d, y + arm[1], c); g.line(x, y - 11, x - 3 * d, y - 8, c); if (pose !== 2) g.line(x + arm[0] * d, y + arm[1], x + (arm[0] + 7) * d, y + arm[1] - 5, C.grey); }; const meet = over(t, .7, 1.6), push = Math.sin(t * 2.2) * 9, end = t > 5, ax = 12 + meet * 38 + push, bx = 104 - meet * 34 + push, by = bx > 91 ? 24 : 20; stick(ax, 20 - (f % 5 === 2 ? 4 : 0), 1, C.blue, end ? 2 : f % 4); if (!end) { stick(bx, by - (f % 6 === 4 ? 4 : 0), -1, C.red, (f + 2) % 4); if (meet === 1 && f % 2) for (let n = 0; n < 5; n++) g.dot((ax + bx) / 2 + (rnd(n, f) - .5) * 9, 9 + (rnd(n, f + 1) - .5) * 7, C.gold); } else { const q = (t - 5) / 1.2; if (q < 1) { const x = bx + q * 44, y = by - 9 - Math.sin(q * 3) * 8; g.line(x, y, x + Math.cos(q * 14) * 7, y + Math.sin(q * 14) * 7, C.red); g.disc(x - Math.cos(q * 14) * 3, y - Math.sin(q * 14) * 3, 2.4, C.red); } }
    },
  },
  {
    id: 'dial-up', title: 'Get off the phone', tier: 'meme', about: ['dev', 'audio'], seconds: 6.6, best: .5,
    start: () => (g, t) => {
      // Going online used to make a noise, and it ended when somebody wanted to make a call.
      const on = stay(t, .2, 6.2, .4), n = clamp(Math.floor((t - .8) / .9), 0, 3), lost = t > 4.6; g.word((x, y) => { const p = ((t * 60 + x) % 34) / 34, i = letterAt(x, y); return mix(g.ink, lost ? g.faint : i <= n + 0 || y > 40 - ((t - .8) * 14) ? (Math.sin(x * (.4 + p) + t * 30) > .3 ? C.green : g.soft) : g.faint, on); }); if (on < .9) return; const s = lost ? 'NO CARRIER' : ['DIALING...', 'BEEP BOOP', 'KSHHHHH', '56K ONLINE!'][n]; caption(g, s, 17, lost ? C.red : C.green); if (!lost) for (let k = 0; k < 9; k++) { const h = 1 + Math.abs(Math.sin(t * 17 + k * 1.7)) * 5; g.rect(34 + k * 6, 11 - h, 3, h, LAMPS[k % 4]); }
    },
  },
];
