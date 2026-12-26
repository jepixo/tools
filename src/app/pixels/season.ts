import { back, bounce, C, clamp, dither, ease, H, hold, hue, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink, type Season, type Sprite } from './grid';
import { mid, over, ring, TAU } from './kit';

/** For a time of the year. Each only plays while its season lasts. */
/** The tops things can rest on: the first ink from above in each column, over open space. */
const TOPS = Array.from({ length: W }, (_, x) => { for (let y = 0; y < H; y++) if (letterAt(x, y) >= 0) return y; return H; });
/** Floors under open space inside the letters: the holes of the Os, the foot of the L, the lower half of the s. */
const LEDGES = [[8, 57, 32], [58, 66, 32], [33, 41, 32], [83, 91, 32], [92, 116, 8]] as const;

const REINDEER: Sprite[] = [
  ['.........b.b.', '.........bbb.', 'b........bb..', '.bbbbbbbbbbbr', '.bbbbbbbbbb..', '.bbbbbbbb....', '.b.b...b.b...', 'b...b.b...b..'],
  ['.........b.b.', '.........bbb.', 'b........bb..', '.bbbbbbbbbbbr', '.bbbbbbbbbb..', '.bbbbbbbb....', '..bb....bb...', '..b.b..b.b...'],
];
const SLEIGH: Sprite = ['......rr........', '.....rrrr.......', '....wwwwww......', '.....sskk.......', '.g..wwwwww......', 'ggg.rrwwrr......', 'yggrrrrrrrr....y', 'yyyyyyyyyyyyyyyy', 'rrrrrrrrrrrrrrr.', '.rrrrrrrrrrrrr..', '...y......y.....', 'yyyyyyyyyyyyyyy.'];
const GIFT: Sprite = ['.y.y.', '..y..', 'rryrr', 'yyyyy', 'rryrr', 'rryrr'];
const SNOWMAN: Sprite = ['..kkk..', '.kkkkk.', '..www..', '..kwk..', '..woo..', '.rrrrr.', 'bwwkwwb', '.wwwww.', 'wwwkwww', 'wwwwwww', '.wwwww.'];
const HEART: Sprite = ['.oo.oo.', 'ooooooo', 'owooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'];
const BAT: Sprite[] = [['o.........o', 'oo..o.o..oo', 'ooo.ooo.ooo', 'ooooooooooo', '.o.ooooo.o.', '....o.o....'], ['....o.o....', '....ooo....', '..ooooooo..', '.ooooooooo.', 'ooo.ooo.ooo', 'oo.......oo']];
const GHOST: Sprite = ['...wwwww...', '..wwwwwww..', '.wwwwwwwww.', '.wwkkwkkww.', '.wwkkwkkww.', '.wwwwwwwww.', '.wwwwkwwww.', '.wwwwkwwww.', '.wwwwwwwww.', '.wwwwwwwww.', '.ww.www.ww.', '..w..w..w..'];
const DIYA: Sprite = ['oooooooooooo', '.oyooyooyoo.', '..oooooooo..', '...oooooo...'];

const snowing = (g: Grid, t: number, seed: number, amount: number, c: Ink = g.pale) => { for (let k = 0; k < Math.floor(46 * amount); k++) { const v = 7 + rnd(k, seed) * 9, y = (rnd(k, 1) * 46 + t * v) % 46 - 3, x = rnd(k, 2) * W + Math.sin(t * 1.4 + k) * 3; if (letterAt(Math.round(x), Math.round(y)) < 0 || k % 3 === 0) g.dot(x, y, letterAt(Math.round(x), Math.round(y)) >= 0 ? C.sky : c); } };
/** Snow lying on the letters, `deep` pixels of it, dripping unevenly over their edge. */
const covered = (g: Grid, deep: number) => { const c = g.dark ? C.white : 0xbfe6f7; for (let x = 0; x < W; x++) { const d = Math.round(deep * (.7 + .5 * Math.sin(x * .9) * Math.sin(x * .37) + .3 * rnd(x >> 1))); for (let k = 0; k < d; k++) if (TOPS[x] + k < H) g.dot(x, TOPS[x] + k, c); } for (const [a, b, y] of LEDGES) for (let x = Math.max(a, 33); x < b; x++) for (let k = 1; k <= deep * .8 * (1 - Math.abs((x - (a + b - 1) / 2) / (b - a)) * .8); k++) if (letterAt(x, y - k) < 0 && letterAt(x, y) >= 0) g.dot(x, y - k, c); };

const flame = (g: Grid, x: number, y: number, t: number, k: number, size = 1) => { const f = Math.floor(t * 12) + k, lean = Math.round((rnd(f, k) - .5) * 1.6); for (let j = 0; j < 6 * size; j++) { const w = [1.4, 2, 1.8, 1.3, .8, .4][Math.floor(j / size)] * size; g.rect(x - w / 2 + lean * j / 6, y - j, Math.max(1, w), 1, j < 2 * size ? (g.dark ? C.white : C.gold) : j < 4 * size ? (g.dark ? C.gold : C.yellow) : C.orange); } };

export const SEASONS: Act[] = [
  {
    id: 'fairy-lights', title: 'Fairy lights', tier: 'common', season: 'christmas', seconds: 6,
    start: () => (g, t) => {
      const p = ease(span(t, .1, 1.2)) - into(span(t, 5.2, 5.8)), snow = hold(t, .3, 5.8, 1.2); g.word(); covered(g, 3.2 * snow);
      const string = (x: number) => 9 + Math.abs(Math.sin(x / 116 * Math.PI * 4)) * 11, all = Math.round(W * p);
      for (let x = 0; x < all; x++) { const y = string(x); g.rect(x, y - 1, 1, 3, (i, j) => (letterAt(i, j) >= 0 ? NONE : g.get(i, j))); g.dot(x, y, C.leaf); }
      for (let k = 0; k < 13; k++) { const x = 4 + k * 9; if (x + 4 > all) continue; const y = string(x), on = t < 2.6 ? (k + Math.floor(t * 4)) % 4 < 2 : t < 4 ? (k + Math.floor(t * 10)) % 3 === 0 : Math.floor(t * 5) % 2 === 0, c = LAMPS[k % 4]; g.rect(x - 2, y, 5, 7, NONE); g.rect(x, y + 1, 1, 1, C.grey); g.rect(x - 1, y + 2, 3, 3, on ? c : mix(c, C.black, .55)); g.dot(x, y + 5, on ? c : mix(c, C.black, .55)); if (on) g.dot(x - 1, y + 2, C.white); }
    },
  },
  {
    id: 'snowfall', title: 'Snowed in', tier: 'common', season: 'christmas', seconds: 7,
    start: (seed) => (g, t) => {
      const lie = ease(span(t, .8, 3.6)) * (1 - ease(span(t, 5.6, 6.8))); g.word(); covered(g, 7 * lie); snowing(g, t, seed, hold(t, .1, 6, 1));
      if (t > 3 && t < 6) { const up = back(span(t, 3, 3.5)) - into(span(t, 5.5, 6)); g.sprite(SNOWMAN.slice(0, Math.round(11 * clamp(up))), 72, 40 - Math.round(11 * clamp(up)), { k: C.black, w: C.white, o: C.orange, r: C.red, b: C.brown }, { edge: true }); }
    },
  },
  {
    id: 'sleigh', title: 'Special delivery', tier: 'uncommon', season: 'christmas', seconds: 6.6,
    start: (seed) => (g, t) => {
      const p = span(t, .3, 4.4), x = -62 + p * 190, y = 5 + Math.sin(t * 2.6) * 4, drops = [[1.75, 37], [2.3, 62], [3.05, 87]]; g.word(); snowing(g, t, seed, hold(t, 0, 6.6, .8) * .6);
      drops.forEach(([at, cx], k) => { const f = t - at; if (f < 0) return; const land = 26, fy = 14 + bounce(clamp(f / .6)) * (land - 14), shut = into(span(t, 5.7, 6.3)); if (shut < 1) g.sprite(GIFT.slice(0, Math.ceil(6 * (1 - shut))), cx - 2, fy + 6 * shut, { r: LAMPS[(k + 1) % 4], y: k === 2 ? C.red : C.gold }, { edge: true }); });
      if (p > 0 && p < 1) { g.line(x + 15, y + 6, x + 56, y + 5 + Math.sin(t * 9), C.gold); for (const k of [0, 1]) g.sprite(REINDEER[Math.floor(t * 8 + k) % 2], x + 24 + k * 17, y + 1 + Math.sin(t * 9 + k) * 1, { b: C.brown, r: k ? C.red : C.black }, { edge: true }); g.sprite(SLEIGH, x, y, { r: C.red, w: C.white, s: C.skin, k: C.black, y: C.gold, g: C.green }, { edge: true }); for (let k = 0; k < 14; k++) g.dot(x - k * 2.5, y + 9 + Math.sin(k + t * 8) * 3, k % 2 ? C.gold : C.white * +g.dark || C.yellow); }
    },
  },
  {
    id: 'tree', title: 'Oh Christmas tree', tier: 'uncommon', season: 'christmas', seconds: 6.6,
    start: (seed) => (g, t) => {
      const grown = Math.min(over(t, .2, 1.2), 1 - over(t, 5.6, 6.4)), line = 40 * (1 - grown), grow = 1, lit = t > 1.4 && t < 5.7; g.word(g.ink, [0]); g.letter(0, (_, y) => (y < line ? g.ink : NONE)); snowing(g, t, seed, hold(t, 0, 6.6, 1) * .5);
      if (grown <= 0) return;
      // The T grows into the tree from the ground up: three tiers and a trunk.
      const top = 5, row = (y: number) => { const k = y - top; return k < 0 ? 0 : k < 9 ? 1 + k * .85 : k < 19 ? 4 + (k - 9) * .75 : k < 30 ? 6 + (k - 19) * .55 : 0; };
      g.rect(10, Math.max(34, line), 4, 40, C.brown); for (let y = Math.ceil(line); y < 36; y++) { const w = Math.round(row(y) * clamp(grow, 0, 1.15)); for (let x = -w; x < w; x++) g.dot(12 + x, y, x > w - 3 || rnd(x + 40, y) > .82 ? C.leaf : C.green); }
      if (lit) { for (let k = 0; k < 30; k++) { const y = 10 + k, x = Math.sin(k * .8) * row(y) * .85; if (y < 34 && k < (t - 1.4) * 40) g.dot(12 + x, y, C.gold); } [[9, 13], [14, 18], [7, 22], [15, 26], [6, 31], [12, 29], [18, 32], [11, 23]].forEach(([x, y], k) => { if (t > 1.5 + k * .13) g.rect(x, y, 2, 2, (k + Math.floor(t * 4)) % 3 ? LAMPS[k % 4] : C.white); }); }
      if (t > 1.2 && t < 5.7) { const s = back(span(t, 1.2, 1.6)) - 1.6 * into(span(t, 5.4, 5.7)), r = 2 + s * 2 + Math.sin(t * 8) * .4; for (let y = -5; y < 6; y++) for (let x = -5; x < 6; x++) if (Math.abs(x) + Math.abs(y) < r || (Math.abs(x) < 1 && Math.abs(y) <= r) || (Math.abs(y) < 1 && Math.abs(x) <= r)) g.dot(12 + x, 4 + y, C.gold); }
    },
  },
  {
    id: 'fireworks', title: 'Fireworks', tier: 'common', season: 'newyear', seconds: 6.4,
    start: (seed) => {
      const shots = Array.from({ length: 11 }, (_, k) => ({ at: .3 + k * .42, x: 8 + rnd(k, seed) * 100, y: 7 + rnd(k, seed + 1) * 15, c: LAMPS[k % 4], d: k % 3 ? C.gold : C.pink }));
      return (g, t) => {
        const glow = shots.map((s) => ({ ...s, on: t > s.at + .4 ? Math.exp(-(t - s.at - .4) * 2.6) : 0 })).filter((s) => s.on > .05);
        g.word((x, y) => { let c = g.ink; for (const s of glow) { const k = s.on * (1 - Math.hypot(x - s.x, y - s.y) / 30); if (k > 0 && dither(x, y, k * 1.3)) c = s.c; } return c; });
        for (const s of shots) { const age = t - s.at; if (age < 0 || age > 1.7) continue; if (age < .4) { const y = 42 - out(age / .4) * (42 - s.y); g.rect(s.x - 1, y - 1, 3, 6, NONE); g.rect(s.x, y, 1, 4, C.gold); continue; } const p = (age - .4) / 1.3, r = out(p) * 15; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, q = k % 2 ? 1 : .6; if (p > .55 && (k + Math.floor(t * 15)) % 3 === 0) continue; const x = s.x + Math.cos(a) * r * q, y = s.y + Math.sin(a) * r * q * .9 + p * p * 7; g.rect(x - 1, y - 1, 3, 3, NONE); g.rect(x, y, p < .5 ? 2 : 1, p < .5 ? 2 : 1, k % 2 ? s.c : s.d); } }
      };
    },
  },
  {
    id: 'hearts', title: 'Hearts', tier: 'common', season: 'valentine', seconds: 5.4,
    start: (seed) => (g, t) => {
      const beat = (b: number) => Math.max(0, Math.sin(t * 7 + b)) ** 4, on = hold(t, .2, 5.2, .5); WORD.forEach((_, i) => g.letter(i, (x, y) => ((i === 1 || i === 2) && dither(x, y, on * 1.2) ? C.red : g.ink), { sy: 1 - .1 * beat(i) * on }));
      for (let k = 0; k < 13; k++) { const p = (t * .42 + rnd(k, seed)) % 1, x = rnd(k, 5) * 110, y = 44 - p * 56; if (t < .3 + rnd(k) || t > 4.4 + rnd(k) * .7) continue; g.sprite(HEART, x + Math.sin(t * 3 + k) * 3, y, { o: k % 3 ? C.pink : C.red, w: C.white }, { edge: true }); }
    },
  },
  {
    id: 'holi', title: 'Holi colours', tier: 'common', season: 'holi', seconds: 6,
    start: (seed) => {
      const inks = [C.pink, C.gold, C.green, C.blue, C.violet, C.orange], throws = Array.from({ length: 12 }, (_, k) => ({ at: .3 + k * .24, x: 6 + rnd(k, seed) * 104, y: 5 + rnd(k, seed + 3) * 30, r: 12 + rnd(k, 4) * 9, c: inks[k % 6] }));
      return (g, t) => {
        const wash = span(t, 4.3, 5.7);
        g.word((x, y) => { let c = g.ink; for (const s of throws) { const p = out(span(t, s.at, s.at + .4)); if (p > 0 && Math.hypot(x - s.x, y - s.y) + (rnd(x, y) - .5) * 7 < s.r * p) c = s.c; } return dither(x, y, wash * 1.4 - x / W * .4) ? g.ink : c; });
        for (const s of throws) { const age = t - s.at; if (age < 0 || age > 1.3) continue; for (let k = 0; k < 26; k++) { const a = rnd(k, s.x) * TAU, d = s.r * (.5 + rnd(k, 2)) * out(age / 1.3) * 1.2; if (!dither(k, k >> 2, 1.1 - age)) continue; g.dot(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * .8 + age * age * 6, s.c); } }
      };
    },
  },
  {
    id: 'pumpkins', title: 'Trick or treat', tier: 'common', season: 'halloween', seconds: 6.4,
    start: () => (g, t) => {
      const swell = Math.min(over(t, .2, 1), 1 - over(t, 5.4, 6.2)), on = Math.min(over(t, .7, 1.2), 1 - over(t, 5.1, 5.6)), lit = on > .9; g.word(g.ink, [1, 2]);
      // The Os swell up into pumpkins.
      for (const i of [1, 2]) { const p = swell; if (on < 1) ring(g, mid(i), 20 + 3 * p, [12 - .5 * p, 20 - 7 * p, 11 * p], [4 * (1 - on), 12 - 6 * p - 6 * on, 4 * p], (x, y) => (dither(x, y, on) ? C.orange : g.ink)); }
      if (on > 0) [1, 2].forEach((i) => {
        const cx = mid(i) - .5, r = 11.5, glow = Math.floor(t * 9 + i * 3) % 4 ? C.gold : C.yellow; if (lit) { g.rect(cx - 1, 5, 3, 6, C.leaf); g.rect(cx + 1, 4, 3, 2, C.leaf); }
        for (let y = -14; y < 15; y++) for (let x = -12; x < 13; x++) { if ((x / r) ** 2 + (y / 13) ** 2 > 1 || !dither(cx + x + .5, 23 + y, on * 1.2)) continue; const rib = Math.abs(Math.sin(x * .52)) < .28 && Math.abs(x) > 1; g.dot(cx + x, 23 + y, rib ? 0xb8480d : C.orange); }
        if (lit) { for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.rect(cx + s * 5 - k / 2, 16 + k, k + 1, 1, glow); g.rect(cx, 22, 1, 2, glow); for (let x = -7; x < 8; x++) { const y = 27 + Math.round(Math.sqrt(49 - x * x) * .55); g.rect(cx + x, 27, 1, (x + 8) % 4 < 2 && Math.abs(x) < 6 ? y - 28 : y - 26, glow); } }
      });
      for (const k of [0, 1, 2]) { const p = span(t, .8 + k * 1.1, 3.4 + k * 1.1); if (p > 0 && p < 1) g.sprite(BAT[Math.floor(t * 9 + k) % 2], -12 + p * 130, 6 + k * 4 + Math.sin(p * 15 + k) * 7, { o: g.dark ? C.violet : 0x4a2f7d }, { edge: true }); }
      const peek = hold(t, 3, 5.6, .5); if (peek > 0) g.sprite(GHOST, 99, 40 - peek * 36 + Math.sin(t * 5) * 1.5, { w: g.dark ? C.white : 0xdfe6f2, k: C.black }, { edge: true });
    },
  },
  {
    id: 'diyas', title: 'Diwali lamps', tier: 'common', season: 'diwali', seconds: 6.6,
    start: (seed) => (g, t) => {
      const lamps = [[12, 0], [37, 1], [62, 2], [83, 3], [104, 4]], on = (k: number) => span(t, .9 + k * .3, 1.2 + k * .3) * (1 - span(t, 5.5 + k * .1, 5.7 + k * .1)), rise = ease(span(t, .1, .8)) * (1 - ease(span(t, 5.9, 6.5)));
      g.word((x, y) => { let c = g.ink; lamps.forEach(([cx], k) => { const d = 1 - Math.hypot(x - cx, (y - 28) * .9) / (24 + Math.sin(t * 11 + k) * 1.5); if (d > 0 && dither(x, y, d * 1.1 * on(k))) c = d > .55 ? C.gold : C.orange; }); return c; });
      if (rise > .1) lamps.forEach(([cx], k) => { const y = 40 - rise * 5; g.sprite(DIYA, cx - 6, y, { o: 0xb5532a, y: C.gold }, { edge: true }); if (on(k) > .5) { g.rect(cx - 2, y - 7, 4, 7, NONE); flame(g, cx, y - 1, t, k); } });
      // Sparklers in the holes of the Os.
      for (const cx of [37, 62]) if (t > 2.4 && t < 5.4) for (let k = 0; k < 12; k++) { const f = Math.floor(t * 15), a = rnd(k, f + cx) * TAU, r = 2 + rnd(k, f) * 7; g.dot(cx + Math.cos(a) * r * .8, 17 + Math.sin(a) * r, k % 3 ? C.gold : [C.pink, C.blue, C.green][(k + seed) % 3]); }
    },
  },
  {
    id: 'rangoli', title: 'Rangoli', tier: 'uncommon', season: 'diwali', seconds: 6.2,
    start: (seed) => (g, t) => {
      const r = out(span(t, .2, 3)) * 70, gone = span(t, 4.6, 5.9), turn = t * .25;
      g.word((x, y) => { const u = x - 57.5, v = y - 19.5, d = Math.hypot(u, v); if (d > r || dither(x, y, gone)) return g.ink; const a = Math.atan2(v, u) + turn, petal = Math.cos(a * 8) * 4, band = Math.floor((d + petal) / 6); return (d + petal) % 6 < 1 ? C.white : hue((band * .17 + seed * .1) % 1, .85, .55); });
    },
  },
];

const DAY = 86400e3, MONTH = 29.530588853, NEW = Date.UTC(2000, 0, 6, 18, 14);
/** Days from the nearest new moon (or full moon) to this moment: below zero before it. */
const fromMoon = (at: number, full = false) => { const days = (at - NEW) / DAY - (full ? MONTH / 2 : 0); return days - Math.round(days / MONTH) * MONTH; };
/** The seasons at a date. Two go by the moon: Diwali by the new moon after 16 October, Holi by the full moon after 26 February. */
export function seasonsAt(d: Date): Season[] {
  const m = d.getMonth() + 1, day = d.getDate(), at = d.getTime(), md = m * 100 + day, all: Season[] = [];
  if (md >= 1201 || md <= 102) all.push('christmas');
  if (md >= 1229 || md <= 105) all.push('newyear');
  if (md >= 210 && md <= 214) all.push('valentine');
  if (md >= 1022 && md <= 1101) all.push('halloween');
  const moon = (full: boolean, from: number, to: number, before: number, after: number) => { const off = fromMoon(at, full), feast = new Date(at - off * DAY), f = (feast.getMonth() + 1) * 100 + feast.getDate(); return off >= -before && off <= after && f >= from && f <= to; };
  if (moon(false, 1017, 1115, 6, 2.5)) all.push('diwali');
  if (moon(true, 227, 328, 3, 2.5)) all.push('holi');
  return all;
}
