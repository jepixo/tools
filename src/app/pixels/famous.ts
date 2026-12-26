import { back, bounce, C, clamp, dither, ease, H, hold, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Grid, type Ink, type Letter, type Sprite } from './grid';
import { NOTE, NOTES } from './everyday';
import { mid, over, round, TAU } from './kit';

/** Famous things that belong to everyone, each next to a tool it has something to do with. SOURCES.md says where they come from. */

const MOON: Record<string, Ink> = { m: 0xf3e3b3, d: 0xcdb67a, s: 0xa88f55, k: 0x2b2118 };
const RABBIT: Sprite[] = [
  ['...ww...ww...', '...wp..wp....', '...wp.wp.....', '...wwwww.....', '..wwwwwww....', '..wwkwwkw....', '..wwwwpww....', '...wwwww.....', '..rrrrrr.....', '.rrryrrrww...', 'wwrrrrrr.gg..', 'wwrryrr..gg..', '..wwwwww.....', '..www.www....', '.www...www...'],
  ['.ww..ww......', '.wpw..wp.....', '..wpw.wp.....', '...wwwww.....', '..wwwwwww....', '..wwkwwkw....', '..wwwwpww....', '...wwwww.....', '..rrrrrr.....', '.rrryrrrww...', 'wwrrrrrr.gg..', 'wwrryrr..gg..', '..wwwwww.....', '...wwww......', '...ww.ww.....'],
];
const HAT: Sprite = ['.......bb.......', '.....bbttbb.....', '...bbttbbttbb...', '..bttbbttbbttb..', '..btbbttbbttbb..', '.bbbbbbbbbbbbbb.', 'bbbb........bbbb', 'bb............bb'];
const APPLE: Sprite = ['...b...', '..rbgg.', '.rrrrr.', 'rwrrrrr', 'rrrrrrr', '.rrrrd.', '..rrd..'];
const SWORD: Sprite = ['...yy...', '...yy...', '...bb...', '...bb...', '...bb...', 'yyyyyyyy', 'yyyyyyyy', '..swws..', ...Array<string>(20).fill('..swws..'), '..swws..', '...ww...'];
const SAUCER: Sprite = ['.........cccccc.........', '.......ccwccccccc.......', '......cccccccccccc......', '...ssssssssssssssssss...', '.sssssssssssssssssssssss', 'ssrsssysssgsssysssrsssss', '.ddddddddddddddddddddddd', '.....dddddddddddddd.....'];
const LANDER: Sprite = ['....ssss....', '...swwwws...', '...swkkws...', '..ssssssss..', '.yyyyyyyyyy.', '.yoyyoyyoyy.', '.yyyyyyyyyy.', '..y..yy..y..', '.s...oo...s.', '.s........s.', 'sss......sss'];
const WALKER: Sprite = ['.www.', 'wbbbw', 'wbbbw', '.www.', 'wwwww', '.www.', '.w.w.', 'ww.ww'];
/** Three signs, the way they were carved: an eye, water, and a bird. The other two letters turn into the sun and a reed. */
const CARVED: Sprite[] = [
  ['............', '..oooooooo..', 'oo........oo', '............', '..oooooooo..', '.oo..oo..oo.', 'oo..oooo..oo', 'o...oooo...o', 'oo..oooo..oo', '.oo..oo..oo.', '..oooooooo..', '....oo..oo..', '....oo...oo.', '...oo.....oo', '...oo..oo..o', '...oo..oo..o', '...oo...oooo', '...o........', '............', '............'],
  ['............', '............', '....oooo....', '..oooooooo..', '.oo......oo.', '.o........o.', 'oo...oo...oo', 'oo..oooo..oo', 'oo..oooo..oo', 'oo...oo...oo', '.o........o.', '.oo......oo.', '..oooooooo..', '....oooo....', '............', '..o..oo..o..', '.o...oo...o.', 'o....oo....o', '............', '............'],
  ['............', '...oooo.....', '..oooooo....', '..oo.ooooo..', '..oooooo.o..', '...oooo.....', '..ooooooo...', '..oooooooo..', '..ooooooooo.', '..o.ooooooo.', '..o..ooooooo', '..oo..oooooo', '...oo..ooooo', '....ooooo.oo', '.....oo.o..o', '.....o..o...', '.....o..o...', '....oo.oo...', '...ooooooo..', '............'],
  ['....o...', '...ooo..', '..ooooo.', '..ooooo.', '.oo.ooo.', '.ooooo..', '.oo.oo..', '.ooooo..', '..oooo..', '..ooo...', '...o....', '...o....', '...o....', '...o....', '...o....', '...o....', '...o....', '..ooo...', '........', '........'],
  ['............', '............', '.o....o....o', 'ooo..ooo..oo', 'o.oooo.oooo.', '............', '.o....o....o', 'ooo..ooo..oo', 'o.oooo.oooo.', '............', '.o....o....o', 'ooo..ooo..oo', 'o.oooo.oooo.', '............', '.....oo.....', '....oooo....', '....oooo....', '.....oo.....', '............', '............'],
];
const GREEK: Letter[] = [['###', '.#.', '.#.', '.#.', '.#.'], ['###', '#.#', '#.#', '#.#', '###'], ['###', '#.#', '#.#', '#.#', '###'], ['.#.', '.#.', '#.#', '#.#', '#.#'], ['###', '#..', '.#.', '#..', '###']].map((rows, i) => ({ x: WORD[i].x - (24 - WORD[i].w) / 2, w: 24, rows }));
const MONA: Sprite = [
  'aaaaaaabbbaaaaaaaa', 'aaaaahhhhhhhaaaaaa', 'aaaahhhhhhhhhaaaaa', 'aaahhhffffffhhaaaa', 'aaahhfffffffhhaaaa', 'cachhffffffffhhcaa', 'cachhffffffffhhccc', 'cchhfeeffeeffhhccc', 'cchhfwkffwkffhhccc', 'cchhfffffffffhhccc', 'cchhffffgffffhhccc', 'ddhhffffgffffhhddd', 'ddhhfffffffffhhddd',
  'ddhhffmmmmmffhhddd', 'ddhhfffffffffhhhdd', 'ddhhhfffffffhhhhdd', 'dhhhhhfffffhhhhhdd', 'dhhhhhgffffhhhhhdd', 'dhhhhgffffffhhhhdd', 'dhhvvfffffffffvhhd', 'dhvvvfffffffffvvhd', 'hvvvvvfffffffvvvvh', 'hvvvvvvvvvvvvvvvvh', 'vvvvvvvvvvvvvvvvvv', 'vvvuuvvvvvvvvuuvvv', 'vvuuuuvvvvvvuuuuvv', 'vvuuuufffffguuuuvv', 'vvuuufffffffffuuvv', 'vvvuffffffffffvvvv', 'vvvvvffffffvvvvvvv', 'vvvvvvvvvvvvvvvvvv', 'vvvvvvvvvvvvvvvvvv',
];
/** Adam's hand hangs, the other one points. */
const ADAM: Sprite = ['..................sss.........', 'sssssssss......ssssssss.......', 'sssssssssssssssssssssssss.....', 'sssssssssssssssssssssssssss...', 'sssssssssssssssssssddsssssss..', 'ddsssssssssssssssssssdd..ssss.', '..dddddddssssssssssssss....ss.', '.........dddddssss.ssss.......', '..............ddss..sss.......', '................sss..ss.......', '.................ss...........'];
const GIVER: Sprite = ['...........ssss...............', '........sssssssss......sssssss', '.....sssssssssssssssssssssssss', 'ssssssssssssssssssssssssssssss', 'sssssssssddssssssssssssssssssr', '......sssssssssssssssssssssrrr', '......sssddssssssssssssssrrrrr', '.......ssssssssssssdddddrrrrrr', '........ddssssdddd.......rrrrr', '...........................rrr'];

/** A horse out of a few strokes, so that all of its legs can really run. `p` is how far through its stride it is. */
function horse(g: Grid, x: number, y: number, p: number, c: Ink, dark: Ink) {
  const parts = (grow: number, body: Ink, far: Ink) => {
    const leg = (hx: number, phase: number, fore: boolean, k: Ink) => {
      const a = (p + phase) * TAU, swing = Math.sin(a) * .95, lift = Math.max(0, Math.cos(a)), hipY = y + 13;
      const kx = x + hx + Math.sin(swing) * 6, ky = hipY + Math.cos(swing) * 6, bend = fore ? swing - lift * 1.5 : swing + lift * .4 - .5;
      g.line(x + hx, hipY, kx, ky, k, 3 + grow); g.line(kx, ky, kx + Math.sin(bend) * 7, ky + Math.cos(bend) * 7, k, 2 + grow);
    };
    leg(8, .55, false, far); leg(25, .05, true, far);
    for (let i = 0; i <= 18; i++) g.disc(x + 8 + i, y + 9.5 + Math.sin(i / 18 * Math.PI) * .8, 4.4 - Math.sin(i / 18 * Math.PI) * .7 + grow * .7, body);
    g.line(x + 25, y + 8, x + 32, y + 1, body, 5 + grow); g.line(x + 32, y + 1, x + 38, y + 5, body, 3 + grow); g.rect(x + 31, y - 2, 2, 3, body);
    g.line(x + 5, y + 8, x - 3, y + 6 + Math.sin(p * TAU) * 3, far, 2 + grow); g.line(x + 24, y + 4, x + 30, y - 1, far, 1 + grow);
    leg(9, .4, false, body); leg(26, .9, true, body);
  };
  parts(2, NONE, NONE); parts(0, c, dark); g.dot(x + 33, y + 1, C.white);
}

export const FAMOUS: Act[] = [
  {
    id: 'wave', title: 'The Great Wave', tier: 'uncommon', about: ['image'], seconds: 6.4,
    start: (seed) => (g, t) => {
      const p = span(t, .3, 5.9), cx = 150 - p * 230, sea = 9 * hold(t, 0, 6.4, .9);
      // Steep in front with a long back. The crest leans over its own front.
      const height = (x: number) => { const u = x - cx; return sea + Math.sin(x * .13 + t * 4) * 1.6 * Math.min(1, sea / 4) + 32 * (u < 0 ? Math.exp(-((u / 11) ** 2)) : Math.exp(-((u / 34) ** 2))); };
      for (let i = 0; i < 5; i++) { const up = clamp((height(mid(i)) - 14) / 26); g.letter(i, g.ink, { dy: -Math.round(up * 5 * Math.sin(t * 5 + i)) }); }
      if (t > .5 && t < 5.8) { const f = Math.min(1, span(t, .5, 1), 1 - span(t, 5.4, 5.8)); for (let j = 0; j < 9 * f; j++) g.rect(Math.max(33, 37 - j), 32 - 9 * f + j, Math.min(8, 1 + j * 2), 1, () => (j < 3 ? C.white * +g.dark || C.sky : 0x5b7f95)); }
      const deep = 0x1f4b7a, light = 0x7db4d3, foam = g.dark ? 0xf6f1e2 : 0xd8ecf5;
      for (let x = 0; x < W; x++) { const h = height(x), top = Math.round(40 - h); if (h < .6) continue; g.dot(x, top - 1, NONE); for (let y = Math.max(0, top); y < 40; y++) { const d = y - top; g.dot(x, y, d < 2 ? foam : Math.floor((d + Math.abs(x - cx) * .35) / 4) % 2 ? deep : light); } }
      const tip = 40 - 32 - sea; if (cx > -30 && cx < W + 20) for (let k = 0; k < 26; k++) { const a = k / 26, r = 11 + rnd(k, seed) * 4, x = cx - 1 - Math.sin(a * 2.6) * r, y = tip + 7 - Math.cos(a * 2.6) * 8; g.disc(x, y, 2.6 - a * 1.5, NONE); g.disc(x, y, 2 - a * 1.2, foam); if (k % 3 === 0) g.rect(x - 4 - rnd(k, 3) * 6, y + 4 + (t * 20 + k * 3) % 9, 1, 1, foam); }
    },
  },
  {
    id: 'moon', title: 'A Trip to the Moon', tier: 'uncommon', about: ['video'], seconds: 6.4,
    start: () => (g, t) => {
      const roll = Math.min(over(t, .2, .9), 1 - over(t, 5.5, 6.25)), grow = Math.min(over(t, .7, 1.3), 1 - over(t, 5.1, 5.75)), hit = t > 2.6, ouch = hit ? Math.exp(-(t - 2.6) * 5) * Math.sin(t * 60) * 2 : 0; g.word(g.ink, [2]);
      // The O rolls up into a disc first, and the moon rises in it.
      if (grow < 1) round(g, 2, roll, 12, 4 * (1 - grow), (x, y) => (dither(x, y, grow) ? MOON.m : g.ink));
      if (grow > 0) {
        const cx = 61.5 + ouch, cy = 19.5, r = 12 + 6.5 * grow; if (grow > .5) g.disc(cx, cy, r + 1.5, NONE); g.disc(cx, cy, r, (x, y) => (!dither(x, y, grow * 1.3) ? g.get(x, y) : Math.hypot(x - cx + 4, y - cy + 3) > r * .98 ? MOON.d : MOON.m));
        if (grow > .6) for (const [x, y, q] of [[-10, 8, 2], [9, 11, 2.2], [-3, -14, 1.8], [11, -9, 1.6]]) g.disc(cx + x * grow, cy + y * grow, q * grow, MOON.d);
        if (grow > .7) { // the face
          const shut = (t > 1.7 && t < 1.85) || (hit && t < 4.8); g.rect(cx - 9, cy - 6, 6, 1, MOON.s); g.rect(cx + 3, cy - 6, 6, 1, MOON.s);
          if (shut) g.rect(cx - 8, cy - 2, 5, 1, MOON.k); else { g.rect(cx - 8, cy - 3, 4, 3, C.white); g.rect(cx - 6, cy - 3, 2, 3, MOON.k); }
          if (!hit) { g.rect(cx + 4, cy - 3, 4, 3, shut ? MOON.m : C.white); g.rect(cx + 4, cy - 3, 2, 3, MOON.k); if (shut) g.rect(cx + 4, cy - 2, 5, 1, MOON.k); }
          g.rect(cx - 1, cy - 1, 2, 5, MOON.d); g.rect(cx - 2, cy + 4, 4, 1, MOON.s);
          if (hit && t < 4.8) { g.disc(cx, cy + 9.5, 2.6, MOON.k); g.rect(cx - 1, cy + 11, 3, 1, C.red); } else { g.rect(cx - 5, cy + 8, 10, 1, MOON.k); g.dot(cx - 6, cy + 7, MOON.k); g.dot(cx + 5, cy + 7, MOON.k); }
        }
        if (hit && grow > .7) { g.sprite(['..ggggggy', '.gggggggg', 'ggggggggg', '.gggggggg', '..ggggggy'].map((r) => [...r].reverse().join('')), cx + 4, cy - 5, { g: 0x6f7f8c, y: C.gold }); g.rect(cx + 4, cy + 1, 1, 4 + (t * 3 % 3), C.red); }
      }
      if (t > 1.6 && !hit) { const p = span(t, 1.6, 2.6), x = 126 - p * 59, y = 8 + Math.sin(p * Math.PI) * -8 + p * 7; g.sprite(['..gggggg.', '.ggggggwg', 'ggggggggg', '.gggggggg', '..gggggg.'], x, y, { g: 0x6f7f8c, w: C.gold }, { edge: true }); for (let k = 0; k < 5; k++) g.rect(x + 10 + k * 3, y + 2 + rnd(k, t * 15 | 0) * 2 - 1, 2, 1, k % 2 ? C.orange : C.gold); }
    },
  },
  {
    id: 'horse', title: 'The Horse in Motion', tier: 'uncommon', about: ['video'], seconds: 5,
    start: () => (g, t) => {
      const p = span(t, .2, 4.8), x = -58 + p * 212, stride = Math.floor(t * 12) / 12 * 1.7; g.word((i) => (Math.abs(i - x - 18) < 34 ? mix(g.ink, g.faint, .55 * (1 - Math.abs(i - x - 18) / 34)) : g.ink));
      // The numbered threads he hung across the track, snapping as it runs through them.
      for (let k = 0; k < 9; k++) { const at = 6 + k * 13; if (t > .15 && t < 4.7 && at > x + 38) g.rect(at, 0, 1, 40, (_, y) => (y % 3 ? C.red : NONE)); }
      horse(g, x, 12 - Math.abs(Math.sin(stride * Math.PI)) * 3, stride, C.brown, 0x5e3a1a);
    },
  },
  {
    id: 'fifth', title: "Beethoven's Fifth", tier: 'uncommon', about: ['audio'], seconds: 6,
    start: () => {
      // Three short and one long, twice over.
      const beats: [number, number, boolean][] = [[.4, 0, false], [.62, 1, false], [.84, 2, false], [1.06, 3, true], [2.8, 0, false], [3.02, 1, false], [3.24, 2, false], [3.46, 4, true]];
      return (g, t) => {
        const boom = beats.filter(([a, , long]) => long && t >= a && t < a + .3)[0], shake = boom ? Math.round(Math.sin((t - boom[0]) * 45) * 2) : 0, lines = hold(t, .1, 5.7, .4);
        for (let k = 0; k < 5; k++) for (let x = 0; x < W * lines; x++) g.dot(x, 4 + k * 8, g.faint);
        for (let i = 0; i < 5; i++) {
          const hit = beats.filter(([a, n]) => n === i && t >= a).pop(), age = hit ? t - hit[0] : 9, long = hit?.[2];
          const sy = age < .16 ? 1 - (long ? .55 : .28) * Math.sin(age / .16 * Math.PI) : long && age < .5 ? 1 + .1 * Math.sin((age - .16) * 20) * (1 - age * 2) : 1;
          g.letter(i, age < (long ? 1.3 : .2) ? (long ? C.red : C.blue) : g.ink, { sy: Math.min(1, sy), dx: shake * +(i !== hit?.[1]), dy: boom && !long ? -Math.round(Math.sin(span(t, boom[0], boom[0] + .3) * Math.PI) * 6) : 0 });
        }
        beats.forEach(([a, i, long], k) => { const p = span(t, a, a + (long ? 1.9 : 1.1)); if (p > 0 && p < 1) g.sprite(long ? NOTES : NOTE, mid(i) - 3 + Math.sin(p * 7) * 3, 26 - p * 34, { o: long ? C.yellow : LAMPS[(k + 2) % 4] }, { edge: true }); });
      };
    },
  },
  {
    id: 'rabbit', title: 'Down the rabbit hole', tier: 'uncommon', about: ['number'], seconds: 6.2,
    start: () => (g, t) => {
      const hole = hold(t, 1, 5.7, .4), n = 5, run = span(t, .2, 2.4), x = -14 + run * 67, jump = span(t, 2.4, 2.95); g.word();
      // Behind the second O it goes down for ever.
      if (hole > 0) for (let y = 8; y < 32; y++) for (let i = 58; i < 66; i++) { const r = Math.max(Math.abs(i - 61.5) * 2.6, Math.abs(y - 19.5)); if (r < 13 * hole) g.dot(i, y, Math.floor(r / 3 - t * 5 + 60) % 3 ? 0x24123f : C.violet); }
      const hues = { w: g.dark ? 0xffffff : 0xf4f0ea, p: C.pink, k: C.black, r: C.red, y: C.gold, g: C.gold };
      if (t > .2 && t < 2.4) g.sprite(RABBIT[Math.floor(run * n * 2) % 2], x, 25 - Math.abs(Math.sin(run * n * Math.PI)) * 9, hues, { edge: !0 });
      if (jump > 0 && jump < 1) { const s = RABBIT[1], keep = Math.ceil(s.length * (1 - into(jump))); g.sprite(s.slice(0, keep), 53 + jump * 4, 20 - Math.sin(jump * Math.PI) * 14, hues, { edge: true }); }
      // Only its watch comes back up, late as ever.
      if (t > 3.2 && t < 5.6) { const up = out(span(t, 3.2, 3.7)) * (1 - into(span(t, 5.2, 5.6))), sway = Math.sin(t * 5) * 3 * up, y = 32 - 14 * up, cx = 61.5 + sway; g.line(62, 40, cx, y + 7, C.gold); g.disc(cx, y, 9, NONE); g.disc(cx, y, 8, C.gold); g.disc(cx, y, 6, C.white); g.rect(cx - 1, y - 10, 3, 2, C.gold); const a = t * 9; g.line(cx, y, cx + Math.sin(a) * 5, y - Math.cos(a) * 5, C.black); g.line(cx, y, cx + Math.sin(a / 12) * 3, y - Math.cos(a / 12) * 3, C.red); }
    },
  },
  {
    id: 'detective', title: 'The detective', tier: 'uncommon', about: ['text', 'image'], seconds: 6.4,
    start: () => (g, t) => {
      const hat = bounce(span(t, .2, 1)) - ease(span(t, 5.6, 6.1)) * 1.2, p = ease(span(t, 1, 5.2)), cx = -16 + p * 152, cy = 17 + Math.sin(p * 11) * 5, r = 11.5; g.word();
      if (t > .2) g.sprite(HAT, 96, -9 + hat * 9, { b: 0x6b4a2b, t: 0xb98a55 }, { edge: true });
      if (t < 1 || t > 5.3) return;
      const seen = new Int32Array(29 * 29).fill(NONE); for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) seen[(y + 14) * 29 + x + 14] = g.get(Math.round(cx + x / 2), Math.round(cy + y / 2));
      // Prints on the second O, which only show under the glass.
      const print = (x: number, y: number) => { const u = cx + x / 2 - 53, v = (cy + y / 2 - 20) * .8, d = Math.hypot(u, v); return d < 7 && Math.floor(d * 1.6 + Math.sin(Math.atan2(v, u) * 2) * .8) % 2 === 0; };
      for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) { const d = Math.hypot(x, y); if (d > r + 2.5) continue; const c = seen[(y + 14) * 29 + x + 14]; g.dot(cx + x, cy + y, d > r + 1.6 ? NONE : d > r - .7 ? C.gold : c !== NONE && print(x, y) ? C.red : c !== NONE ? mix(c, C.blue, .28) : x + y < -8 && x + y > -12 ? C.white : g.dark ? 0x33505c : 0xdff4fd); }
      g.line(cx + 9, cy + 10, cx + 17, cy + 20, NONE, 5); g.line(cx + 9, cy + 10, cx + 16, cy + 19, 0x7a4a22, 3);
    },
  },
  {
    id: 'apple', title: "Newton's apple", tier: 'uncommon', about: ['number'], seconds: 6,
    start: (seed) => (g, t) => {
      const grow = hold(t, .1, 5.7, .8), fall = t - 1.6, down = clamp(fall / .75), y = -1 + bounce(down) * 34 * +(fall > 0), roll = span(t, 2.5, 4.3), x = 17 + roll * 104;
      WORD.forEach((_, i) => { const at = 2.5 + (mid(i) - 17) / 104 * 1.8, d = i ? clamp(1 - Math.abs(t - at) / .22) : 0; g.letter(i, g.ink, { dy: -Math.round(ease(d) * 7) }); });
      // The T is the tree.
      if (grow > 0) for (let j = 0; j < 13; j++) for (let i = 0; i < 26; i++) { const r = Math.hypot((i - 12) / 13, (j - 4) / 8.5) + (rnd(i, j) - .5) * .3; if (r < 1.05 * grow) g.dot(i, j, rnd(i >> 1, j >> 1) > .62 ? C.leaf : C.green); }
      if (grow > .5) { g.rect(8, 13, 8, 27, (i) => (i % 3 === seed % 3 ? 0x6b4423 : C.brown)); g.rect(4, 5, 3, 3, C.red); g.rect(11, 9, 3, 3, C.red); }
      if (t > .7 && t < 4.4) g.sprite(roll > 0 && roll * 12 % 2 > 1 ? APPLE.map((r) => [...r].reverse().join('')) : APPLE, x, y, { r: C.red, d: C.wine, g: C.leaf, b: 0x5e3a1a, w: 0xffb3a8 }, { edge: true });
      if (t > 2.35 && t < 3.3) { g.rect(25, 2 + Math.sin(t * 20), 4, 12, NONE); g.rect(26, 3, 2, 6, C.gold); g.rect(26, 11, 2, 2, C.gold); }
    },
  },
  {
    id: 'excalibur', title: 'The sword in the stone', tier: 'uncommon', about: ['pdf', 'dev'], seconds: 6.4,
    start: (seed) => (g, t) => {
      const come = out(span(t, .3, 1)) * (1 - into(span(t, 5.6, 6.1))), tug = t > 1.5 && t < 2.6 ? Math.round(Math.sin(t * 40)) : 0, up = into(span(t, 2.7, 3.2)) * (1 - ease(span(t, 4.9, 5.4))), light = hold(t, 2.8, 5.2, .5);
      const ray = (x: number, y: number) => { const a = Math.atan2(y - 12, x - 50); return Math.sin(a * 9 + t * 1.5) > .35 && dither(x, y, light * (1 - Math.hypot(x - 50, (y - 12) * 1.4) / 75)); };
      if (light > 0) g.rect(0, 0, W, H, (x, y) => (ray(x, y) ? C.gold : NONE)); g.word((x, y) => (light > 0 && Math.hypot(x - 50, y - 12) < 70 * light && ray(x, y) ? C.gold : g.ink));
      const y = 4 + (1 - come) * 40 - up * 16; g.sprite(SWORD.slice(0, Math.max(0, Math.round(27 - y + (1 - come) * 40))), 46 + tug, y, { y: C.yellow, b: C.wine, s: 0x8fa3b0, w: g.dark ? C.white : 0xd9e6ee }, { edge: true });
      const top = 26 + (1 - come) * 16; for (let j = 0; j < 15; j++) { const w = 10 + j * 1.1 + rnd(j, seed) * 3; g.rect(50 - w - 1, top + j, w * 2 + 2, 1, NONE); g.rect(50 - w, top + j, w * 2, 1, (x) => (rnd(x >> 1, j >> 1) > .7 ? 0x9a9a9a : rnd(x, j) > .8 ? 0x565656 : 0x777777)); }
      if (light > .5) for (let k = 0; k < 7; k++) { const p = (t * .9 + rnd(k)) % 1; g.dot(50 + (rnd(k, 2) - .5) * 40, 26 - p * 26, C.white * +g.dark || C.orange); }
    },
  },
  {
    id: 'press', title: "Gutenberg's press", tier: 'uncommon', about: ['pdf', 'text'], seconds: 5.6,
    start: () => (g, t) => {
      const ball = span(t, .3, 1.8), bx = -8 + ball * 132, down = t < 2.7 ? into(span(t, 2, 2.4)) : 1 - ease(span(t, 2.9, 3.7)), dry = span(t, 3.6, 5.2), flat = 1 - .5 * down, plate = 40 * .5 * down - 20 * (1 - down);
      WORD.forEach((_, i) => g.letter(i, (x, y) => (t < 1.9 && x > bx ? g.ink : t < .3 ? g.ink : dither(x, y, dry) ? g.ink : t > 2.5 && rnd(x, y) > .93 ? g.ink : C.blue), { sy: flat }));
      if (ball > 0 && ball < 1) { g.disc(bx, 19 + Math.sin(t * 16) * 9, 9, NONE); g.disc(bx, 19 + Math.sin(t * 16) * 9, 8, (x, y) => ((x + y) % 5 ? C.brown : 0x6b4423)); g.rect(bx - 1, 0, 3, 10 + Math.sin(t * 16) * 9, 0x6b4423); }
      if (down > 0) { const y = Math.round(plate); g.rect(0, y + 1, W, 1, NONE); g.rect(0, y - 8, W, 8, (x, j) => (j - y === -1 ? 0x4e4e4e : (x + (j & 1) * 5) % 11 ? C.brown : 0x6b4423)); g.rect(52, 0, 12, Math.max(0, y - 8), (_, j) => ((j + y) % 4 < 2 ? 0x8c8c8c : 0x5c5c5c)); }
    },
  },
  {
    id: 'life', title: 'Game of Life', tier: 'uncommon', about: ['dev'], seconds: 7.4,
    start: (seed) => {
      // Two pixels to a cell, by the rules of 1970.
      const w = W >> 1, h = H >> 1, days = [new Uint8Array(w * h).map((_, i) => +(letterAt((i % w) * 2, (i / w | 0) * 2) >= 0))], DAYS = 26, STEP = .2;
      for (let n = 0; n < DAYS; n++) {
        const was = days[n], now = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (u || v) c += was[(y + v + h) % h * w + (x + u + w) % w]; now[y * w + x] = +(c === 3 || (c === 2 && !!was[y * w + x])); }
        if (n < 3) for (let k = 0; k < 34; k++) now[Math.floor(rnd(k + n * 50, seed) * w * h)] = 1; // without a few strays the letters stay too tidy
        days.push(now);
      }
      // No two cells turn at the same moment: life spreads in from the left, every cell keeps its own time, and the letters grow back the same way.
      return (g, t) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, own = rnd(x, y), starts = .3 + x / w * 1.5 + own * .55, ends = 5 + x / w * 1.4 + own * .5;
        if (t < starts || t >= ends) { const fresh = t - ends; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (letterAt(x * 2 + a, y * 2 + b) >= 0) g.dot(x * 2 + a, y * 2 + b, fresh >= 0 && fresh < .4 ? mix(C.blue, g.ink, fresh / .4) : g.ink); continue; }
        const at = Math.max(0, (t - .9) / STEP + own), n = Math.min(DAYS, Math.floor(at)), age = (at - n) * STEP, on = days[n][i], before = n ? days[n - 1][i] : on;
        if (on && !before) { if (age < .06) g.dot(x * 2, y * 2, C.green); else g.rect(x * 2, y * 2, 2, 2, mix(C.green, g.ink, age / STEP * .5)); }
        else if (on) g.rect(x * 2, y * 2, 2, 2, n > 1 && !days[n - 2][i] ? mix(C.green, g.ink, .5 + age / STEP * .5) : g.ink);
        else if (before && age < .12) g.dot(x * 2, y * 2, g.soft);
      } };
    },
  },
  {
    id: 'rosetta', title: 'The Rosetta Stone', tier: 'uncommon', about: ['text'], seconds: 6.4,
    start: () => (g, t) => WORD.forEach((l, i) => {
      // Carved signs, then Greek, then the word, as on the stone.
      const at = i * .14, turns = [.3, 2.5, 4.4].map((a) => a + at), k = turns.filter((a) => t >= a).length, last = turns[k - 1] ?? -9, p = span(t, last, last + .28), next = turns[k] ?? 99, q = span(t, next - .2, next), dy = q > 0 ? Math.round(q * 42) : Math.round((1 - out(p)) * -42);
      if (k === 0 || k === 3) g.letter(i, k === 3 && t - last < .5 ? C.gold : g.ink, { dy: k === 0 && q === 0 ? 0 : dy });
      else if (k === 1) { const s = CARVED[i], w = s[0].length * 2; g.sprite(s, l.x + (l.w - w) / 2, dy, { o: i % 2 ? C.gold : C.yellow }, { scale: 2 }); }
      else g.letter(GREEK[i], C.blue, { dy, sx: i === 3 ? .8 : 1 });
    }),
  },
  {
    id: 'mona', title: 'Mona Lisa', tier: 'uncommon', about: ['image'], seconds: 6.2,
    start: () => (g, t) => {
      const turn = t < 3 ? span(t, .3, 1.1) : 1 - span(t, 5.2, 5.9), sx = Math.abs(Math.cos(ease(turn) * Math.PI)), art = turn > .5; g.word(g.ink, [2]);
      if (!art) { g.letter(2, g.ink, { sx: Math.max(.05, sx) }); return; }
      const hues: Record<string, Ink> = { a: 0x8fa77a, b: 0xa9b98a, c: 0x7c9a86, d: 0x6d7a4d, h: 0x2e1d14, f: 0xe8c07d, e: 0x9c7340, g: 0xc4975a, m: 0xa4553a, w: 0xfff4dc, k: 0x1d120c, v: 0x3b3a22, u: 0x6b5a2c }, look = Math.round(Math.sin(t * 2.2));
      for (let y = 0; y < 40; y++) for (let x = 0; x < 24 * sx; x++) { const u = Math.floor(x / sx), at = 62 - 12 * sx + x; g.dot(at, y, u < 3 || u > 20 || y < 4 || y > 35 ? ((u + y) % 4 === 0 ? 0xb97a10 : u === 2 || u === 21 || y === 3 || y === 36 ? 0x8a5a10 : C.gold) : hues[MONA[y - 4][u - 3]]); }
      if (sx > .95) { for (const x of [58, 63]) { g.rect(x, 12, 3, 1, hues.w); g.dot(x + 1 + look, 12, hues.k); } if (t > 3.2 && t < 3.4) for (const x of [58, 63]) g.rect(x, 12, 3, 1, hues.g); if (t > 3.6) { g.dot(58, 16, hues.m); g.dot(65, 16, hues.m); } const p = (t * 30 - 40) % 80; g.rect(50, 0, 24, 40, (x, y) => { const c = g.get(x, y); return Math.abs(x - 50 + y - p) < 2 && c === C.gold ? C.white : c; }); }
    },
  },
  {
    id: 'adam', title: 'The Creation of Adam', tier: 'uncommon', about: ['image', 'vector'], seconds: 5.8,
    start: (seed) => (g, t) => {
      const near = ease(span(t, .3, 2.1)) * (1 - ease(span(t, 4.3, 5.4))), spark = t - 2.3, wave = spark > 0 ? spark * 46 : -9;
      g.word((x) => { const d = Math.abs(Math.abs(x - 58) - wave); return d < 6 && wave > 0 ? LAMPS[Math.floor((Math.abs(x - 58) + seed) / 7) % 4] : g.ink; });
      const skin = { s: C.skin, d: 0xc98255, r: 0xb5484a }, bob = Math.sin(t * 3); g.sprite(ADAM, -32 + near * 58.6, 15 + bob, skin, { edge: true }); g.sprite(GIVER, 118 - near * 59.4, 12 - bob, skin, { edge: true });
      if (spark > 0 && spark < 1.7) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + (t * 15 | 0), r = 2 + rnd(k, t * 15 | 0) * 7 * (1 - spark / 1.7); g.line(57, 16, 57 + Math.cos(a) * r, 16 + Math.sin(a) * r, k % 2 ? C.gold : C.blue); }
    },
  },
  {
    id: 'saucer', title: 'Abducted', tier: 'uncommon', about: ['pdf'], seconds: 6.4,
    start: () => (g, t) => {
      const x = t < 4.7 ? -30 + back(span(t, .2, 1.3)) * 67.5 : 37.5 + into(span(t, 5.2, 6)) * 100, y = Math.sin(t * 4) * 1, beam = hold(t, 1.5, 5.1, .25), up = ease(span(t, 1.9, 2.9)) * (1 - ease(span(t, 3.9, 4.7))), gone = up > .97; g.word(g.ink, [1]);
      if (beam > 0) for (let j = 8; j < 40; j++) { const w = 5 + (j - 8) * .3; for (let i = -w; i < w; i++) if (dither(Math.round(37 + i), j + (t * 12 | 0), .42 * beam)) g.dot(37 + i, j, C.gold); }
      if (!gone) g.letter(1, up > .05 ? C.green : g.ink, { sy: 1 - up * .85, sx: 1 - up * .8, foot: 1 - up * .8, dx: Math.sin(t * 22) * 1.5 * +(up > .02) });
      const hue = LAMPS[Math.floor(t * 8) % 4]; g.sprite(SAUCER, x - 12, y, { c: C.green, w: C.white, s: 0xa9b4bd, d: 0x66727c, r: hue, y: LAMPS[(Math.floor(t * 8) + 1) % 4], g: LAMPS[(Math.floor(t * 8) + 2) % 4] }, { edge: true });
      if (gone) g.rect(x - 2, y + 1, 1, 1, C.black);
    },
  },
  {
    id: 'landing', title: 'One small step', tier: 'uncommon', about: ['number'], seconds: 7,
    start: (seed) => (g, t) => {
      const low = ease(span(t, .2, 1.1)) * (1 - ease(span(t, 6, 6.7))), land = out(span(t, .9, 2.5)), away = into(span(t, 5.6, 6.3)), y = -13 + land * 21.5 - away * 24; g.word(g.ink, [3, 4]);
      // The last two letters sink into the ground they come down on.
      g.letter(3, g.ink, { sy: 1 - .5 * low }); g.letter(4, g.ink, { sy: 1 - .5 * low });
      if (low > .6) { for (let k = 0; k < 7; k++) g.dot(75 + rnd(k, seed) * 41, rnd(k, 9) * 15, (Math.floor(t * 4) + k) % 5 ? g.faint : C.gold); const e = hold(t, 1, 6, .8); g.disc(83, 19 - e * 12, 3.6, (x, j) => (rnd(x >> 1, j >> 1) > .55 ? C.green : C.blue)); }
      if (t > .9 && t < 6.3) { g.sprite(LANDER, 97, y, { s: 0xa9b4bd, w: g.dark ? C.white : 0xdfe7ec, k: C.black, y: C.gold, o: C.yellow }, { edge: true }); if ((land > .05 && land < .97) || away > 0) for (let k = 0; k < 4; k++) g.rect(102 + (k & 1), y + 10 + k, 2, 1, (t * 15 + k & 1) ? C.orange : C.gold); }
      const flag = span(t, 3.3, 3.6) * (1 - span(t, 5.4, 5.6)), hop = t > 2.8 && t < 5.4 ? Math.abs(Math.sin((t - 2.8) * 4)) * 5 : 0, wx = 97 - span(t, 2.8, 3.9) * 10 + span(t, 4.4, 5.4) * 10;
      if (flag > 0) { g.rect(77, 20 - 11 * flag, 1, 11 * flag, C.white * +g.dark || g.soft); g.rect(78, 20 - 11 * flag, 6, 4 * flag, C.red); }
      if (t > 2.8 && t < 5.4) g.sprite(WALKER, wx, 14 - hop, { w: g.dark ? C.white : 0xb9c4cc, b: C.yellow }, { edge: true });
    },
  },
  {
    id: 'tennis', title: 'Tennis for Two', tier: 'uncommon', about: ['dev', 'number'], seconds: 6.4,
    start: () => (g, t) => {
      // The T serves, the s returns, on the round green screen it was first played on.
      const on = hold(t, .1, 6.1, .4), rally = (t - .7) / .82, n = Math.floor(rally), p = rally - n, play = rally >= 0 && n < 6, right = n % 2 === 0, x = play ? (right ? 20 + p * 74 : 94 - p * 74) : -9, y = 24 - Math.sin(p * Math.PI) * 21;
      g.word((i, j) => { const k = letterAt(i, j); return k === 1 || k === 2 || k === 3 ? (dither(i, j, 1 - on * .8) ? g.ink : g.faint) : g.ink; });
      if (play) { const hit = Math.max(0, 1 - p * 3); g.letter(right ? 0 : 4, mix(g.ink, C.green, hit), {}); }
      if (on > .4) { g.rect(57, 24, 3, 16, NONE); g.rect(58, 25, 1, 15, C.green); g.rect(0, 39, W * on, 1, C.green); }
      if (play) { for (let k = 5; k >= 0; k--) { const q = p - k * .045; if (q < 0) continue; const i = right ? 20 + q * 74 : 94 - q * 74, j = 24 - Math.sin(q * Math.PI) * 21; if (k) g.rect(i, j, 2, 2, mix(C.green, g.dark ? 0x252525 : C.white, k / 6)); else { g.rect(x - 1, y - 1, 6, 6, NONE); g.rect(x, y, 4, 4, C.green); } } }
    },
  },
];
