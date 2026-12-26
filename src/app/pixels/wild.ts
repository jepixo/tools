import { back, C, clamp, dither, ease, H, hold, hue, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink, type Sprite } from './grid';

/** The rare ones, in which the whole word goes along. */
const TAU = Math.PI * 2;
const mid = (i: number) => WORD[i].x + WORD[i].w / 2;

/**
 * The robot is made of the word: every plate is a piece of a letter, and all of the word is used. Each is [from x, y, w, h], [to x, y, w, h],
 * and how many times it turns over on the way. Plates further down the list lie in front.
 */
type Box = [number, number, number, number];
const PLATES: [Box, Box, number][] = [
  // The s becomes the wings and the fists.
  [[92, 8, 24, 8], [66, 5, 19, 6], 1], [[92, 32, 24, 8], [31, 5, 19, 6], 1], [[92, 16, 8, 8], [77, 11, 9, 5], 2], [[108, 24, 8, 8], [30, 11, 9, 5], 2],
  // The stems are the legs, the foot of the L is one of the feet.
  [[8, 8, 8, 16], [48, 24, 8, 8], 1], [[8, 24, 8, 16], [46, 31, 10, 9], 1], [[75, 0, 8, 20], [60, 24, 8, 8], 1], [[75, 20, 8, 20], [60, 31, 10, 9], 1], [[83, 32, 8, 8], [67, 36, 6, 4], 1], [[16, 0, 8, 8], [43, 36, 6, 4], 1],
  // The outer sides of the Os are the arms.
  [[25, 0, 8, 20], [35, 11, 8, 9], 1], [[25, 20, 8, 20], [35, 20, 7, 11], 1], [[66, 0, 8, 20], [73, 11, 8, 9], 1], [[66, 20, 8, 20], [74, 20, 7, 11], 1],
  // Their inner sides close up into the chest, their ends into neck and belt.
  [[41, 0, 8, 40], [43, 10, 15, 14], 0], [[50, 0, 8, 40], [58, 10, 15, 14], 0], [[33, 0, 8, 8], [54, 8, 4, 4], 1], [[58, 0, 8, 8], [58, 8, 4, 4], 1], [[33, 32, 8, 8], [50, 22, 8, 4], 1], [[58, 32, 8, 8], [58, 22, 8, 4], 1],
  // The bar of the T is the head.
  [[0, 0, 16, 8], [50, 0, 16, 9], 2],
];

function robot(g: Grid, t: number) {
  const n = PLATES.length, go = t < 5.6;
  // Seams and rivets show first, then plate after plate unlocks, turns over and drives to its place: across, then up or down.
  const seams = Math.min(span(t, .1, .6), 1 - span(t, 9.1, 9.5)), steady = clamp(Math.min(span(t, 3.1, 3.3), 1 - span(t, 6.9, 7.1)));
  const live = t > 3.3 && t < 6.9, step = live && t > 4.9 && t < 6.3 ? Math.sin((t - 4.9) * 9) : 0, nod = live && t > 3.6 && t < 4.6 ? Math.round(Math.sin((t - 3.6) * TAU) * 2) : 0, wave = live && t > 4 && t < 5.2;
  const jolt = t > .25 && t < .7 ? Math.round(Math.sin(t * 70)) : t > 3 && t < 3.25 ? 1 : 0, breath = live ? Math.round(Math.sin(t * 5) * .5) : 0;
  if (seams <= 0) { g.word(); return; }
  PLATES.forEach(([a, b, flips], k) => {
    const wait = (k * 7 % n) / n, p = go ? span(t, .7 + wait * 1.1, 1.9 + wait * 1.1) : 1 - span(t, 6.9 + (1 - wait) * 1.1, 8 + (1 - wait) * 1.1);
    const px = ease(span(p, .1, .6)), py = ease(span(p, .42, .95)), size = ease(span(p, .3, .8)), turn = Math.cos(ease(span(p, .1, .9)) * Math.PI * flips);
    let [w, h] = [a[2] + (b[2] - a[2]) * size, a[3] + (b[3] - a[3]) * size], x = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * px, y = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * py;
    w *= Math.max(.12, Math.abs(turn)); y += jolt * (k % 2 ? 1 : -1) * +(p === 0) + jolt * +(p === 1);
    if (steady === 1) { const leg = k >= 4 && k <= 9, right = [6, 7, 8].includes(k), arm = [12, 13].includes(k); if (leg) y -= Math.max(0, right ? step : -step) * 3; else y += breath; if (k === n - 1) x += nod; if (arm && wave) { if (k === 13) { y -= 17; x += 4 + Math.sin(t * 16) * 2.4; } } }
    const x0 = Math.round(x - w / 2), y0 = Math.round(y - h / 2), W0 = Math.max(1, Math.round(w)), H0 = Math.max(1, Math.round(h)), face = turn < 0 ? g.soft : g.ink, moving = p > 0;
    if (moving) g.rect(x0 - 1, y0 - 1, W0 + 2, H0 + 2, NONE); g.rect(x0, y0, W0, H0, face);
    if (W0 > 3 && H0 > 3) { if (dither(k, k >> 2, seams)) { g.frame(x0, y0, W0, H0, moving ? mix(face, g.dark ? C.white : C.black, .35) : g.soft); if (moving) g.rect(x0 + 1, y0 + H0 - 2, W0 - 2, 1, g.soft); } g.dot(x0 + 1, y0 + 1, moving ? LAMPS[k % 4] : C.yellow); if (W0 > 6) g.dot(x0 + W0 - 2, y0 + 1, moving ? LAMPS[k % 4] : C.yellow); }
    if (p > .1 && p < .9 && (k + Math.floor(t * 15)) % 4 === 0) { g.dot(x0 - 2, y0 + H0, C.gold); g.dot(x0 + W0 + 1, y0 + H0 + 1, C.orange); }
  });
  if (steady === 0) return;
  // What only the finished robot has: a visor, lights in its chest, vents, feelers.
  const hx = 50 + nod, on = Math.floor(steady * 4) >= 2, y = breath;
  g.rect(hx + 2, 3 + y, 12, 4, C.black); if (on) { const blink = t % 1.7 < .1, look = nod; if (!blink) { g.rect(hx + 3 + Math.max(0, look), 4 + y, 3, 2, C.blue); g.rect(hx + 9 + Math.min(0, look) + (look > 0 ? 1 : 0), 4 + y, 3, 2, C.blue); } g.rect(hx + 1, y, 2, 2, C.red); g.rect(hx + 13, y, 2, 2, C.red); }
  g.disc(57.5, 16.5 + y, 5, C.black); g.disc(57.5, 16.5 + y, 3.8, on ? hue(t * .5) : C.grey); g.disc(57.5, 16.5 + y, 1.5, C.white);
  for (let k = 0; k < 3; k++) { g.rect(46, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8) % 3 ? C.gold : C.black); g.rect(66, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8 + 1) % 3 ? C.red : C.black); }
  if (t > 6.2 && t < 6.9) for (const x of [36, 80]) for (let j = 0; j < 9; j++) if (rnd(j, t * 15 | 0) > .25) g.rect(x - 2 + rnd(j, t * 15 | 0) * 2, 17 + j * 2, 4 - j * .35, 2, j < 3 ? C.white : j < 6 ? C.gold : C.orange);
  if (wave && t > 4.2) for (let k = 0; k < 3; k++) if (Math.floor(t * 9) % 3 >= k) g.line(90 + k * 4, 4, 92 + k * 4, 14, k % 2 ? C.yellow : C.blue);
}

/** The bend of a tentacle, from its root at the bottom to its tip. */
function tentacle(g: Grid, root: number, reach: number, t: number, k: number, c: Ink, spot: Ink) {
  const n = 46, side = k % 2 ? 1 : -1, at = (q: number): [number, number] => [root + Math.sin(q * 3.6 + t * 2.2 + k) * 7 * q + side * q * q * 9, 42 - q * reach + Math.max(0, q - .75) * 34 * +(reach > 26)];
  for (const pass of [0, 1, 2]) for (let j = 0; j <= n; j++) { const q = j / n, [x, y] = at(q), r = 4.4 * (1 - q * .78); if (pass === 0) g.disc(x, y, r + 1, NONE); else if (pass === 1) g.disc(x, y, r, c); else if (j % 5 === 2) g.disc(x + side * r * .45, y, Math.max(.4, r * .32), spot); }
}

export const WILD: Act[] = [
  {
    id: 'starry-night', title: 'The Starry Night', tier: 'rare', about: ['image'], seconds: 7.5,
    start: (seed) => {
      const stars = [[10, 5], [36, 4], [28, 24], [54, 21], [78, 9], [96, 12]] as const, eddies = [[44, 17, 13], [66, 14, 11]] as const;
      return (g, t) => {
        const wipe = ease(span(t, .3, 1.8)) * 150 - 15, back_ = ease(span(t, 5.8, 7.2)) * 150 - 15, blues = [0x14285c, 0x1f4a94, 0x3b78c4, 0x7fb2dc, 0xe8dc9a];
        g.word((x, y) => {
          const edge = x + (y - 20) * .5 + rnd(x, y) * 8; if (edge > wipe || edge < back_) return g.ink;
          // Brush strokes that follow the wind, wound up around two eddies.
          let a = Math.sin(x * .06 + 1) * 3 + y * .55, near = 9; for (const [ex, ey, r] of eddies) { const d = Math.hypot(x - ex, (y - ey) * 1.15); if (d < r) a = d * 1.15 - Math.atan2(y - ey, x - ex) * 1.6; } a -= t * 3.4;
          const moon = Math.hypot(x - 107, y - 13); for (const [sx, sy] of stars) near = Math.min(near, Math.hypot(x - sx, y - sy) - Math.sin(t * 5 + sx) * .5);
          if (moon < 5 && Math.hypot(x - 109.5, y - 11.5) > 3.6) return C.gold; if (moon < 9 + Math.sin(t * 3)) return Math.floor(moon - t * 4) % 2 ? 0xf2d865 : 0xd9b84a;
          if (near < 1.6) return 0xfff6c8; if (near < 5) return Math.floor(near - t * 4) % 2 ? 0xf2d865 : blues[3];
          // The cypress in the T, hills and a village below.
          if (x > 7 && x < 16 && y > 8 + Math.abs(x - 11.5) * 3 + Math.sin(y + t * 3)) return (x + y) % 3 ? 0x16311f : 0x2f5a35;
          const hill = 33 + Math.sin(x * .09) * 2.5; if (y > hill) return y < hill + 1 ? 0x2b5fa8 : rnd(x >> 1, y >> 1) > .9 ? C.gold : 0x132349;
          return blues[Math.floor(((Math.sin(a) + 1) / 2 + rnd(x >> 1, (y >> 1) + seed) * .24) * 3.6)];
        });
      };
    },
  },
  {
    id: 'kraken', title: 'Release the Kraken', tier: 'rare', about: ['pdf', 'dev'], seconds: 8,
    start: (seed) => (g, t) => {
      const sea = 7 * hold(t, .1, 7.7, .9), up = ease(span(t, .9, 2.2)) * (1 - ease(span(t, 5.8, 6.8))), pull = ease(span(t, 2.9, 4.4)) * (1 - back(span(t, 5.7, 6.4))), sway = Math.sin(t * 9) * up;
      WORD.forEach((_, i) => g.letter(i, g.ink, { dy: Math.round((i === 2 ? 26 : i === 1 || i === 3 ? 8 : 3) * pull + sway * (i % 2 ? 1 : -1) * .8), dx: Math.round(sway * .7) }));
      const c = 0x8e3b8f, spot = 0xf2a6c8;
      // It looks out of the gap it made.
      const eye = hold(t, 3.4, 5.6, .3); if (eye > .3) { g.disc(62, 13, 11 * eye, NONE); g.disc(62, 13, 10 * eye, c); g.disc(62, 13, 7 * eye, C.gold); const look = Math.sin(t * 3) * 3; g.rect(61 + look, 13 - 5 * eye, 2, 10 * eye, C.black); g.rect(58, 9, 2, 2, C.white); if (t > 4.4 && t < 4.55) g.disc(62, 13, 8, c); }
      if (up > .02) [6, 27, 47, 79, 104].forEach((x, k) => tentacle(g, x, up * (30 + rnd(k, seed) * 9), t, k, c, spot));
      for (let x = 0; x < W; x++) { const h = sea + Math.sin(x * .2 + t * 5) * 1.3 * Math.min(1, sea / 3); for (let y = Math.max(0, Math.round(40 - h)); y < 40; y++) g.dot(x, y, y < 41 - h ? C.sky : dither(x, y, .35) ? C.blue : C.deep); }
    },
  },
  {
    id: 'black-hole', title: 'Black hole', tier: 'rare', about: ['dev', 'number'], seconds: 7.6,
    start: (seed) => {
      const bits: [number, number, number, number][] = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) bits.push([x, y, Math.hypot(x - 57.5, (y - 19.5) * 1.6), Math.atan2((y - 19.5) * 1.6, x - 57.5)]);
      return (g, t) => {
        const core = hold(t, .5, 4.5, .7), bang = t - 4.5;
        if (bang < 0) {
          for (const [x, y, r, a] of bits) { const p = into(span(t, .7 + r * .032, 2.1 + r * .034)); if (p >= 1) continue; const q = r * (1 - p), b = a + p * 5.5 + (p > 0 ? p * t : 0); g.dot(p ? 57.5 + Math.cos(b) * q : x, p ? 19.5 + Math.sin(b) * q / 1.6 : y, p > .72 ? C.gold : p > .45 ? C.orange : g.ink); }
          if (core > 0) { const ring = (front: boolean) => { for (let k = 0; k < 150; k++) { const a = k / 150 * TAU + t * 3, r = (14 + rnd(k) * 12) * core, y = Math.sin(a) * r * .22; if (front === y > 0) g.dot(57.5 + Math.cos(a) * r, 19.5 + y, rnd(k, 3) > .6 ? C.gold : rnd(k, 3) > .25 ? C.orange : C.white); } }; ring(false); g.disc(57.5, 19.5, 10.5 * core, C.orange); g.disc(57.5, 19.5, 9.5 * core, C.gold); g.disc(57.5, 19.5, 8.3 * core, 0x050505); ring(true); }
          return;
        }
        // Then all of it comes back at once.
        const flash = 1 - span(t, 4.5, 4.85); for (const [x, y, r, a] of bits) { const k = rnd(x, y), p = out(span(t, 4.5, 5.3 + k * 1.4)), over = Math.sin(p * Math.PI) * (12 + k * 26), q = r * p + over, b = a + (1 - p) * 2.4; const home = p > .985; g.dot(home ? x : 57.5 + Math.cos(b) * q, home ? y : 19.5 + Math.sin(b) * q / 1.6, home ? (t < 5.6 + k * 1.5 ? hue(k + seed * .1) : g.ink) : hue(r / 60 + k * .2)); }
        if (flash > 0) g.disc(57.5, 19.5, 60 * (1 - flash), (x, y) => (dither(x, y, flash) ? C.gold : g.get(x, y)));
      };
    },
  },
  {
    id: 'liftoff', title: 'Liftoff', tier: 'rare', about: ['number', 'video'], seconds: 8,
    start: (seed) => (g, t) => {
      const shake = t > .8 && t < 2.6 ? Math.round(Math.sin(t * 60)) : 0, up = into(span(t, 1.9, 3.3)) * 62, space = hold(t, 2.9, 5.2, .5), fall = span(t, 4.8, 6.9), dy = t < 4.8 ? -up : -58 + ease(fall) * 58;
      if (space > 0) { for (let k = 0; k < 34; k++) { const y = (rnd(k, seed) * 48 + t * (18 + rnd(k, 2) * 60)) % 48 - 4; g.rect(rnd(k, 3) * W, y, 1, 1 + rnd(k, 2) * 4 * space, k % 5 ? g.soft : LAMPS[k % 4]); } const q = span(t, 3, 5.2), x = 128 - q * 150; g.disc(x, 21, 10, C.orange); g.disc(x - 2, 19, 7, C.yellow); for (let i = -17; i < 18; i++) { const y = 21 + i * .28; if (Math.abs(i) > 9 || i * .28 > -1) g.rect(x + i, y, 1, 2, C.red); } }
      const burn = t < 4.8 ? clamp((t - .6) * 1.4) : clamp((6.75 - t) * 4) * .8; // it comes down on its engines, too
      WORD.forEach((l, i) => {
        const land = t > 6 ? Math.max(0, 1 - Math.abs(t - 6.95) * 6) * .25 : 0; g.letter(i, g.ink, { dy: Math.round(dy + shake * (i % 2 ? 1 : -1) * .6), sy: 1 - land });
        if (burn) for (let j = 0; j < 22 * burn; j++) { const f = Math.floor(t * 15), wide = (i === 0 ? 8 : l.w - 2) * (1 - j / (26 * burn)), y = 40 + dy + j; if (t < 1.9) continue; const cx = i === 0 ? 12 : mid(i), w = wide * (.7 + rnd(j, f + i) * .5); g.rect(cx - w / 2, y, w, 1, j < 5 ? C.white : j < 11 ? C.gold : j < 16 ? C.orange : C.red); }
      });
      // Smoke rolls away over the ground before it leaves.
      if ((t > .6 && t < 3.4) || (t > 6 && t < 7.6)) for (let k = 0; k < 40; k++) { const p = (t * .8 + rnd(k)) % 1, s = k % 2 ? 1 : -1, x = mid(k % 5) + s * p * 26, r = 1 + p * 4 * clamp(t - .6); if (rnd(k, 8) < (t < 4 ? clamp((t - .6) * 1.2) * (1 - span(t, 2.8, 3.4)) : span(t, 6, 6.5) * (1 - span(t, 6.8, 7.6)) * .7)) g.disc(x, 40 - p * 5 * rnd(k, 4), r, k % 3 ? g.faint : k % 2 ? C.orange : g.soft); }
    },
  },
  {
    id: 'robot', title: 'The robot', tier: 'legendary', about: ['dev', 'vector'], seconds: 9.8,
    start: () => robot,
  },
  {
    id: 'spectrum', title: 'Full colour', tier: 'legendary', about: ['image', 'video'], seconds: 7.6,
    start: (seed) => (g, t) => {
      // Light comes in white, and leaves the T in every colour there is.
      const lead = ease(span(t, .3, 2)) * 150 - 12, tail = ease(span(t, 5.8, 7.3)) * 150 - 12, loud = hold(t, 1.4, 6.4, .8);
      const paint = (x: number, y: number): Ink => { const e = x + (rnd(x, y) - .5) * 9; if (e > lead || e < tail) return g.ink; if (e > lead - 5) return C.white; const v = x / W * 1.1 + y / 110 + Math.sin(x * .07 + t * 2) * .09 + Math.sin(y * .22 - t * 3) * .05 - t * .45 + seed * .1, step = Math.floor(v * 24), f = v * 24 - step; return hue((dither(x, y, f) ? step + 1 : step) / 24, .95, .58); };
      WORD.forEach((l, i) => g.letter(i, paint, { sy: 1 - .16 * loud * Math.max(0, Math.sin(t * 6 - i * .9)), sx: 1 + .02 * loud * Math.sin(t * 6 - i) }));
      for (let k = 0; k < 9 * loud; k++) { const f = t * 1.6 + rnd(k), n = Math.floor(f), p = f - n, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 50) * 36 + 2, r = Math.sin(p * Math.PI) * 3; g.rect(x - r, y, r * 2 + 1, 1, C.white); g.rect(x, y - r, 1, r * 2 + 1, C.white); }
    },
  },
  {
    id: 'midas', title: 'The Midas touch', tier: 'legendary', about: ['number'], seconds: 7.6,
    start: (seed) => (g, t) => {
      const touch = t - 1.2, spread = touch > 0 ? out(span(t, 1.2, 3.2)) * 128 : -9, crumble = span(t, 5.6, 7.2);
      // Lit from the top left, so every letter looks cast.
      g.word((x, y) => {
        if (Math.hypot(x - 4, y - 6) + (rnd(x, y) - .5) * 8 > spread || dither(x, y, crumble * 1.5 - rnd(x >> 3, y >> 3) * .5)) return g.ink;
        const i = letterAt(x, y), hi = letterAt(x - 2, y) !== i || letterAt(x, y - 2) !== i, lo = letterAt(x + 2, y) !== i || letterAt(x, y + 2) !== i, glint = (x + y * .8 - t * 70 + 400) % 95;
        return glint < 5 ? C.white : hi && !lo ? 0xfff0a0 : lo && !hi ? 0x9a5f08 : hi ? C.gold : dither(x, y, y / 52) ? 0xe0a010 : C.gold;
      });
      const p = t < 1.2 ? out(span(t, .3, 1.2)) : 1 - into(span(t, 1.7, 2.3)); if (p > 0) g.sprite(['yyyy........', 'yryy........', 'yyyyssssss..', 'yrrysssssss.', 'yyyyssssssss', 'yyyyssssd...', 'yryyssssd...', 'yyyysssd....'], -15 + p * 15, 3, { y: C.violet, r: C.gold, s: C.skin, d: 0xc98255 }, { edge: true });
      if (touch > 0 && crumble < .6) for (let k = 0; k < 12; k++) { const f = t * 1.3 + rnd(k, seed), n = Math.floor(f), q = Math.sin((f - n) * Math.PI) * 3.4, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 9) * 36 + 2; if (Math.hypot(x, y) > spread) continue; g.rect(x - q, y, q * 2 + 1, 1, C.white); g.rect(x, y - q, 1, q * 2 + 1, C.white); }
      if (crumble > 0) for (let k = 0; k < 40; k++) { const q = crumble * 1.5 - rnd(k) * .5; if (q > 0 && q < 1) g.dot(rnd(k, 2) * W, q * q * 44, k % 2 ? C.gold : C.yellow); }
    },
  },
];
