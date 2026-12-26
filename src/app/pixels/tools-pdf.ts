import { back, bounce, C, clamp, dither, ease, H, into, LAMPS, letterAt, mix, NONE, out, rnd, span, W, WORD, type Act, type Ink } from './grid';
import { frameOf, mid, over, paper, photo, pointer, ring, round, sheet, small, stay, tag, TAU, text, textWidth, tick, turned } from './kit';

/** One for every PDF tool, showing on the word what the tool does to a page. */
const L = (i: number) => WORD[i];
/** Paper lies behind the word, `p` of it unrolled from the left. */
const laid = (x: number, y: number, x1: number, dark: boolean): Ink => (x < x1 ? (y === 0 || y === H - 1 || x === 0 ? 0x9a9a9a : dark ? 0xf2f2f2 : 0xf3f0e6) : NONE);

export const PDF: Act[] = [
  {
    id: 'one-canvas', title: 'One canvas', tier: 'common', tools: ['studio'], about: ['pdf', 'image', 'vector'], seconds: 5.6,
    start: () => (g, t) => {
      // Each letter becomes a frame for another kind of work: text, a picture, a shape, a table, a drawing.
      const on = (i: number) => stay(t, .3 + i * .25, 4.6 + i * .15, .3);
      WORD.forEach((l, i) => { const p = on(i); g.letter(i, g.ink); if (p <= 0) return; const h = Math.round(40 * p); g.rect(l.x, 0, l.w, h, (x, y) => { const u = (x - l.x) / l.w, v = y / 40, c = LAMPS[[0, 3, 1, 2, 0][i]];
        if (x === l.x || x === l.x + l.w - 1 || y === 0 || y === h - 1) return c;
        if (i === 0) return y % 5 === 3 && x > l.x + 2 && u < [.85, .7, .9, .5][Math.floor(y / 5) % 4] && t * 60 > y * 2 + x - l.x ? C.blue : paper(g);
        if (i === 1) return photo(u, v, t);
        if (i === 2) { const d = Math.hypot(x - l.x - 11.5, y - 20); return d < 8.5 && d > 6.5 ? C.red : Math.abs(y - 20) < 1 && d > 8 ? C.blue : paper(g); }
        if (i === 3) return x % 5 === 0 || y % 6 === 0 ? 0xb9b9b9 : (Math.floor(x / 5) + Math.floor(y / 6)) % 3 === 0 ? C.green : paper(g);
        const w = Math.sin(x * .5 + t * 3) * 5 + 20 + (x - l.x - 12) * .6; return Math.abs(y - w) < 2 ? C.violet : paper(g); }); });
      const k = clamp(Math.floor((t - .4) / .8), 0, 4), l = L(k), m = over(t, .4 + k * .8, .7 + k * .8), from = L(Math.max(0, k - 1)); if (t > .4 && t < 4.7) pointer(g, from.x + from.w - 5 + (l.x + l.w - from.x - from.w) * m, 27, C.red);
    },
  },
  {
    id: 'desk', title: 'On the desk', tier: 'common', tools: ['pdf-studio'], about: ['pdf'], seconds: 6,
    start: () => (g, t) => {
      const sheetEdge = over(t, .1, .8) * 118 * (1 - over(t, 5.2, 5.85)), draw = over(t, .9, 1.7), ringP = over(t, 1.9, 2.9), stamp = t - 3.4, off = over(t, 4.7, 5.2);
      g.rect(0, 0, W, H, (x, y) => laid(x, y, sheetEdge, g.dark)); g.word((x) => (x < sheetEdge ? C.black : g.ink));
      const keep = (x: number, y: number) => !dither(x, y, off);
      for (let x = 1; x < 24 * draw; x++) for (const y of [36, 37]) if (keep(x, y)) g.dot(x, y - Math.round(Math.sin(x * .6)), C.blue);
      for (let k = 0; k < 130 * ringP; k++) { const a = k / 125 * TAU - 1.2, x = 62 + Math.cos(a) * (16 + k * .02), y = 20 + Math.sin(a) * 17; if (keep(Math.round(x), Math.round(y))) g.rect(x, y, 2, 2, C.red); }
      if (stamp > 0) { const drop = into(clamp(stamp / .22)), y = -14 + 26 * drop; if (stamp > .22) for (let j = 12; j < 25; j++) for (let x = 87; x < 114; x++) if ((j < 14 || j > 22 || x < 89 || x > 111) && rnd(x, j) > .12 && keep(x, j)) g.dot(x, j, C.green); if (stamp > .22 && off < .5) text(g, 'DONE', 93, 16, C.green); if (stamp < .8) { const up = stamp > .4 ? (stamp - .4) * 70 : 0; g.rect(86, y - 6 - up, 29, 8, NONE); g.rect(87, y - 5 - up, 27, 6, C.brown); g.rect(97, y - 13 - up, 7, 8, 0x6b4423); } }
      const pen = t < 1.8 ? [24 * draw, 34] : [62 + Math.cos(ringP * TAU - 1.2) * 17, 20 + Math.sin(ringP * TAU - 1.2) * 17]; if (t > .8 && t < 3.1) g.sprite(['.....yy', '....yyy', '...yyy.', '..yyy..', '.kyy...', 'kk.....'], pen[0], pen[1] - 6, { y: t < 1.8 ? C.blue : C.red, k: C.black }, { edge: true });
    },
  },
  {
    id: 'merge', title: 'Merge', tier: 'common', tools: ['merge-pdfs'], about: ['pdf'], seconds: 5,
    start: () => (g, t) => {
      // Two sheets, half of the word on each, meet and become one.
      const apart = Math.round(13 * over(t, .2, .9) * (1 - into(span(t, 2.1, 2.45)))), papers = stay(t, .1, 4.4, .5), one = t > 2.45, flash = one ? 1 - span(t, 2.45, 3.1) : 0;
      for (const [x, w, d, c] of [[0, 60, -apart, C.red], [60, 56, apart, C.blue]]) g.rect(x + d, 20 - 20 * papers, w, 40 * papers, (i, j) => (j < 21 - 20 * papers || j > 18 + 20 * papers || i === x + d || i === x + d + w - 1 ? (one ? (Math.abs(i - 60) < 3 ? paper(g) : C.green) : c) : paper(g)));
      for (let i = 0; i < 5; i++) for (let y = 0; y < 40; y++) for (let x = L(i).x; x < L(i).x + L(i).w; x++) if (letterAt(x, y) === i) { const d = x < 60 ? -apart : apart; g.dot(x + d, y, Math.abs(y - 19.5) < 20 * papers ? C.black : g.ink); }
      if (flash > 0) for (let y = 0; y < 40; y++) { const r = (1 - flash) * 30; for (const s of [-1, 1]) if (dither(y, y >> 2, flash)) g.rect(60 + s * r, y, 2, 1, C.gold); }
      if (one && t < 4.2) tick(g, 53, 14, C.green, 2);
    },
  },
  {
    id: 'zip', title: 'Zipped together', tier: 'common', tools: ['interleave-pdfs'], about: ['pdf'], seconds: 5,
    start: () => (g, t) => {
      // Odd rows from one side, even rows from the other, closing like a zip.
      const open = over(t, .2, 1.3), zip = over(t, 1.9, 4) * 150 - 14;
      for (let y = 0; y < 40; y++) { const odd = Math.floor(y / 4) % 2; for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const shut = clamp((zip - x) / 14), d = Math.round(34 * open * (1 - ease(shut)) * (odd ? 1 : -1) * (.35 + .65 * x / W)); g.dot(x + (t < 1.9 ? Math.round(34 * open * (odd ? 1 : -1) * (.35 + .65 * x / W)) : d), y, shut < 1 && open > .02 ? mix(g.ink, odd ? C.red : C.blue, Math.min(1, open * 1.2) * (1 - shut * .7)) : g.ink); } }
      if (t > 1.8 && t < 4.1) { g.rect(zip - 3, 13, 11, 14, NONE); g.rect(zip - 2, 14, 7, 12, C.gold); g.rect(zip, 17, 3, 6, NONE); g.rect(zip + 5, 18, 5, 4, C.yellow); }
    },
  },
  {
    id: 'chop', title: 'Every few pages', tier: 'common', tools: ['split-pdf-into-files'], about: ['pdf'], seconds: 5.2,
    start: () => (g, t) => {
      const cuts = [24.5, 49.5, 74.5, 91.5], at = (k: number) => .5 + k * .5, close = over(t, 3.6, 4.4);
      WORD.forEach((_, i) => { let d = 0; cuts.forEach((_c, k) => { const p = back(span(t, at(k) + .12, at(k) + .4)); d += (i > k ? 1 : -1) * p * 1.7; }); d *= 1 - close; g.letter(i, t > at(Math.min(i, 3)) + .12 && close < .5 ? mix(g.ink, LAMPS[i % 4], .8 * (1 - over(t, at(Math.min(i, 3)) + .6, 3.4))) : g.ink, { dx: Math.round(d), sx: 1 - .06 * Math.min(1, Math.abs(d)) }); });
      cuts.forEach((x, k) => { const f = t - at(k); if (f < -.3 || f > .55) return; const y = f < .12 ? -30 + 40 * into(clamp((f + .3) / .42)) : 10 - 46 * into(clamp((f - .2) / .35)); g.rect(x - 7, y - 11, 15, 32, NONE); g.rect(x - 6, y - 10, 13, 6, C.brown); g.rect(x - 5, y - 4, 11, 20, 0xa9b4bd); for (let j = 0; j < 4; j++) g.rect(x - 5, y + 16 + j, 11 - j * 3, 1, C.white); });
    },
  },
  {
    id: 'weigh', title: 'By the megabyte', tier: 'common', tools: ['split-pdf-by-size'], about: ['pdf'], seconds: 5.6,
    start: () => (g, t) => {
      // A gauge fills up; whenever it is full, what was read so far becomes a part of its own.
      const read = span(t, .4, 3.4) * W, part = (x: number) => Math.floor(x / 39), shut = over(t, 4.3, 5.2);
      for (let k = 0; k < 3; k++) { const done = over(t, .4 + (k + 1), .7 + (k + 1)), drop = Math.round((done > 0 ? 3 * Math.sin(done * Math.PI) : 0)); for (let y = 0; y < 40; y++) for (let x = k * 39; x < Math.min(W, k * 39 + 39); x++) if (letterAt(x, y) >= 0) { const c = x < read ? LAMPS[[0, 3, 1][k]] : g.ink; g.dot(x + Math.round((k - 1) * 2 * done * (1 - shut)), y + drop, dither(x, y, shut) ? g.ink : c); } }
      if (t > .3 && t < 4.6) { const full = clamp((read % 39) / 39), up = stay(t, .3, 4.5, .25); g.rect(30, 27 + 14 * (1 - up), 56, 13, NONE); g.frame(31, 28 + 14 * (1 - up), 54, 11, g.dark ? C.white : C.black); g.rect(33, 30 + 14 * (1 - up), 50 * (read >= W ? 1 : full), 7, full > .8 || read >= W ? C.red : C.green); if (up === 1) text(g, `${Math.min(3, part(read) + 1)}/3`, 51, 31, g.dark ? C.white : C.black, 1); }
    },
  },
  {
    id: 'claw', title: 'Claw machine', tier: 'common', tools: ['extract-pdf-pages'], about: ['pdf'], seconds: 6.4,
    start: () => (g, t) => {
      // It wants the second O. The first try slips.
      const x = t < 3 ? 104 - 42 * over(t, .2, 1) : 62, first = Math.min(over(t, 1, 1.5), 1 - over(t, 1.9, 2.3)), slip = t > 1.6 && t < 2 ? Math.sin((t - 1.6) / .4 * Math.PI) * 6 : 0, second = over(t, 2.6, 3), lift = over(t, 3.3, 4) * (1 - bounce(span(t, 4.8, 5.4))), y = -26 + 28 * Math.max(first, second) * (1 - over(t, 5, 5.5)) + 12 * over(t, .3, .9) * (1 - over(t, 5, 5.5)) * (1 - Math.max(first, second)) - lift * 8, grab = (t > 1.5 && t < 1.75) || (t > 3.1 && t < 4.8);
      g.word(g.ink, [2]); g.letter(2, lift > .02 || (t > 3.1 && t < 4.9) ? C.gold : g.ink, { dy: -Math.round(slip), sy: 1 - lift * .5, sx: 1 - lift * .3, foot: 1 - lift * .85 });
      if (lift > .3) for (const [a, b] of [[54, 1], [70, 0]]) g.rect(a, 30 - frameOf(t, 8) % 2 * b, 1, 4, C.gold);
      if (t < 5.6) { g.rect(x - 1, -2, 3, y + 6, C.grey); g.rect(x - 7, y + 3, 15, 6, NONE); g.rect(x - 6, y + 4, 13, 4, C.red); const w = grab ? 7 : 11; for (const s of [-1, 1]) { g.line(x + s * 5, y + 8, x + s * w, y + 13, NONE, 4); g.line(x + s * w, y + 13, x + s * (w - 3), y + 19, NONE, 4); g.line(x + s * 5, y + 8, x + s * w, y + 13, 0xa9b4bd, 2); g.line(x + s * w, y + 13, x + s * (w - 3), y + 19, 0xa9b4bd, 2); } }
    },
  },
  {
    id: 'bin', title: 'In the bin', tier: 'common', tools: ['remove-pdf-pages'], about: ['pdf'], seconds: 6,
    start: (seed) => (g, t) => {
      const crush = over(t, .4, 1.1), fly = span(t, 1.4, 2.2), bin = stay(t, .2, 5.2, .35), again = over(t, 3.9, 4.7), bx = 62, x = 104 - (104 - bx) * fly, y = 24 - Math.sin(fly * Math.PI) * 34 + fly * 4;
      g.word(g.ink, [2, 4]); g.letter(2, g.ink, { sy: 1 - .35 * bin });
      if (t < .4 || again >= 1) g.letter(4, g.ink); else if (crush < .7) g.letter(4, g.ink, { sx: 1 - crush * .6, sy: 1 - crush * .7, foot: .6 }); else if (again > 0) g.letter(4, dither(1, 1, again) ? g.ink : C.green, { sy: back(again), sx: .4 + .6 * again });
      if (crush >= .7 && fly < 1) { g.disc(x, y, 7, NONE); g.disc(x, y, 6, (i, j) => (rnd(Math.floor((i - x) * Math.cos(t * 9) + (j - y) * Math.sin(t * 9)) >> 1, seed) > .5 ? paper(g) : 0xb5b5b5)); g.rect(x - 1, y - 2, 4, 1, C.black); g.rect(x - 3, y + 1, 4, 1, C.black); }
      const b = 40 - 14 * bin, lid = t > 1.3 && t < 2.25 ? 5 : 0, jig = t > 2.2 && t < 2.6 ? Math.round(Math.sin(t * 50)) : 0; if (bin > 0) { g.rect(bx - 9 + jig, b - 1, 19, 16, NONE); for (let j = 0; j < 14; j++) g.rect(bx - 7 + Math.floor(j / 6) + jig, b + 1 + j, 15 - Math.floor(j / 6) * 2, 1, (i) => ((i - bx - jig + 70) % 4 === 0 ? C.wine : C.red)); g.rect(bx - 9 + jig, b - 1 - lid, 19, 2, C.red); g.rect(bx - 2 + jig, b - 3 - lid, 5, 2, C.red); }
    },
  },
  {
    id: 'reorder', title: 'Cup shuffle', tier: 'common', tools: ['reorder-pdf-pages'], about: ['pdf'], seconds: 5.8,
    start: () => {
      // Two letters at a time trade places. The last trades undo the first ones.
      const swaps: [number, number][] = [[0, 4], [1, 3], [0, 2], [0, 2], [1, 3], [0, 4]], where = [[0, 1, 2, 3, 4]];
      for (const [a, b] of swaps) { const now = [...where.at(-1)!]; [now[a], now[b]] = [now[b], now[a]]; where.push(now); }
      return (g, t) => { const at = clamp((t - .4) / .8, 0, 6), n = Math.min(5, Math.floor(at)), p = ease(at - n), from = where[n], to = where[n + 1], order = [0, 1, 2, 3, 4].sort((a, b) => +(from.indexOf(a) !== to.indexOf(a)) - +(from.indexOf(b) !== to.indexOf(b)));
        for (const i of order) { const a = from.indexOf(i), b = to.indexOf(i), moves = a !== b && p > 0 && p < 1, up = moves ? Math.sin(p * Math.PI) * (a < b ? 1 : -1) : 0; g.letter(i, moves ? (a < b ? C.blue : C.yellow) : g.ink, { dx: Math.round(mid(a) + (mid(b) - mid(a)) * p - mid(i)), sy: 1 - Math.abs(up) * .3, sx: 1 - Math.abs(up) * .15, foot: up > 0 ? 0 : 1 }); } };
    },
  },
  {
    id: 'turn', title: 'Quarter turns', tier: 'common', tools: ['rotate-pdf'], about: ['pdf'], seconds: 5.2,
    start: () => (g, t) => WORD.forEach((_, i) => {
      const at = [.3, 1.25, 2.2, 3.15].map((a) => a + i * .13), n = at.filter((a) => t >= a + .4).length, p = back(span(t, at[Math.min(3, n)], at[Math.min(3, n)] + .4)), a = (n + (n < 4 ? p : 0)) * TAU / 4; if (n >= 4 || t < at[0]) { g.letter(i, g.ink); return; }
      const turning = p > 0 && p < 1; turned(g, i, a, turning ? LAMPS[(i + n) % 4] : g.ink, { s: .62 + .38 * Math.abs(Math.cos(a)) ** 6 });
    }),
  },
  {
    id: 'carousel', title: 'Back to front', tier: 'common', tools: ['reverse-pdf-pages'], about: ['pdf'], seconds: 5.4,
    start: () => (g, t) => {
      // The word goes once around: halfway it stands in reverse.
      const p = t < 2.4 ? over(t, .3, 2) / 2 : .5 + over(t, 3, 4.9) / 2, a = p * TAU, all = WORD.map((_, i) => { const x = mid(i) - 58; return { i, x: x * Math.cos(a), z: x * Math.sin(a) / 58 }; }).sort((m, n) => m.z - n.z);
      for (const { i, x, z } of all) { const s = 1 + z * .28, near = clamp((z + 1) / 2); if (Math.abs(z) < .01) g.letter(i, g.ink, { dx: Math.round(58 + x - mid(i)) }); else { g.letter(i, NONE, { dx: 58 + x - mid(i), sx: s * .9 + .1, sy: s, foot: .5 }); g.letter(i, mix(g.faint, near > .5 ? C.blue : g.ink, near), { dx: 58 + x - mid(i), sx: s * .9, sy: Math.min(1, s * .95), foot: .5 }); } }
    },
  },
  {
    id: 'copies', title: 'Duplicates', tier: 'common', tools: ['duplicate-pdf-pages'], about: ['pdf'], seconds: 4.8,
    start: () => (g, t) => {
      const n = 5, fan = over(t, .3, 1.5) * (1 - over(t, 3.2, 4.4)); for (let k = n; k > 0; k--) { const d = k * fan; if (d < .3) continue; const s = Math.sin(t * 3 - k * .7) * fan, c = LAMPS[k % 4]; for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const px = x + Math.round(d * 3.2 * s), py = y + Math.round(d * 1.7 * Math.cos(t * 3 - k * .7)); g.dot(px, py, c); } if (fan > .2) for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0 && (letterAt(x - 1, y) < 0 || letterAt(x, y - 1) < 0)) g.dot(x + Math.round((d - .5) * 3.2 * s), y + Math.round((d - .5) * 1.7 * Math.cos(t * 3 - k * .7)), NONE); }
      g.word();
    },
  },
  {
    id: 'blank-page', title: 'A blank slips in', tier: 'common', tools: ['insert-blank-pdf-pages'], about: ['pdf'], seconds: 5.2,
    start: () => (g, t) => {
      const room = over(t, .3, .9) * (1 - over(t, 4.2, 4.8)), gap = 17 * room, down = back(span(t, .9, 1.5)) * (1 - into(span(t, 3.7, 4.2))), k = 1 - gap * 1.1 / W;
      WORD.forEach((_, i) => g.letter(i, g.ink, { sx: k, dx: (mid(i) - 58) * (k - 1) * .4 + (i < 2 ? -gap / 2 : gap / 2) * (1 - Math.abs(mid(i) - 49.5) / 130) - (i < 2 ? 0 : (mid(i) - 49.5) * (1 - k) * .9) + (i < 2 ? (49.5 - mid(i)) * (1 - k) * .9 : 0) }));
      if (down > .02) { const y = -42 + 43 * down, x = 41, w = 17; g.rect(x - 1, y - 1, w + 2, 40, NONE); g.rect(x, y, w, 38, paper(g)); for (let j = 0; j < 38; j++) for (const i of [0, w - 1]) if ((j + frameOf(t, 8)) % 6 < 3) g.dot(x + i, y + j, C.blue); for (let i = 0; i < w; i++) for (const j of [0, 37]) if ((i + frameOf(t, 8)) % 6 < 3) g.dot(x + i, y + j, C.blue); if (t > 1.5) { const s = 5 + Math.round(Math.sin(t * 6)); g.rect(x + 8 - s / 2 - 1, y + 18, s + 3, 3, C.green); g.rect(x + 7, y + 19 - s / 2 - 1, 3, s + 3, C.green); } }
    },
  },
  {
    id: 'sweep', title: 'Blanks swept out', tier: 'common', tools: ['remove-blank-pdf-pages'], about: ['pdf'], seconds: 5.6,
    start: () => (g, t) => {
      const come = over(t, .2, .9), bx = -20 + span(t, 1.4, 4) * 170, spots = [20, 44, 69, 88]; g.word();
      spots.forEach((x0, k) => { const hit = bx + 8 > x0, x = hit ? bx + 10 + k * 1.5 : x0, y = hit ? 26 - Math.abs(Math.sin(t * 9 + k)) * 13 : 12 - (1 - come) * 50 + Math.round(Math.sin(t * 3 + k)); if (x > W + 6) return; sheet(g, x - 6, y, 13, 17, C.blue, false); if (!hit && come === 1) text(g, '?', x - 1, y + 6, C.red); });
      if (bx > -18 && bx < W + 14) { const s = Math.round(Math.sin(t * 14) * 3); g.line(bx - 10 + s, 0, bx + 1, 27, NONE, 5); g.line(bx - 10 + s, 0, bx + 1, 27, C.brown, 3); g.rect(bx - 6, 26, 17, 14, NONE); for (let j = 0; j < 13; j++) g.rect(bx - 4 - j / 4, 27 + j, 12 + j / 2, 1, (x) => ((x + j) % 3 ? C.gold : C.yellow)); g.rect(bx - 4, 27, 12, 2, C.red); }
    },
  },
  {
    id: 'trim', title: 'Trimmed to size', tier: 'common', tools: ['crop-pdf-pages'], about: ['pdf'], seconds: 5.4,
    start: () => (g, t) => {
      const page = stay(t, .1, 5.1, .5), m = 6, fall = (k: number) => Math.max(0, t - (1.9 + k * .35)), dark = paper(g);
      const strips: [number, number, number, number][] = [[0, 0, W, m], [W - m, 0, m, 40], [0, 40 - m, W, m], [0, 0, m, 40]];
      // The page keeps its middle, and its margins come off one after the other.
      const inner = (x: number, y: number) => strips.every(([a, b, w, h], k) => fall(k) <= 0 || x < a || y < b || x >= a + w || y >= b + h);
      if (page > 0) g.rect(0, 0, W, 40, (x, y) => (dither(x, y, page) && inner(x, y) ? dark : NONE)); g.word((x, y) => (page > .5 && inner(x, y) ? C.black : page > .5 ? NONE : g.ink));
      if (t > 1 && t < 3.6) for (const [x, y, sx, sy] of [[m, m, -1, -1], [W - m - 1, m, 1, -1], [m, 39 - m, -1, 1], [W - m - 1, 39 - m, 1, 1]]) { const p = Math.round(5 * over(t, 1, 1.4)); g.rect(Math.min(x, x + sx * p), y, p + 1, 1, C.red); g.rect(x, Math.min(y, y + sy * p), 1, p + 1, C.red); }
      strips.forEach(([a, b, w, h], k) => { const f = fall(k); if (f <= 0 || f > 1.2) return; const dx = [0, 1, 0, -1][k] * f * 16, dy = f * f * 60 + [-1, 0, 1, 0][k] * f * 12 - Math.sin(Math.min(1, f * 4) * Math.PI) * 3; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = a + i, y = b + j; g.dot(x + dx, y + dy + Math.sin(i * .1 + f * 9) * 1.5, letterAt(x, y) >= 0 ? 0x777777 : 0xd8d8d8); } });
      if (t > 3.6 && page < .6) g.word((x, y) => (dither(x, y, 1 - page) || inner(x, y) ? g.ink : NONE)); else if (t > 3.8) g.word((x, y) => (inner(x, y) ? C.black : dither(x, y, over(t, 3.9, 4.6)) ? g.ink : NONE));
    },
  },
  {
    id: 'a4', title: 'A4 to letter', tier: 'common', tools: ['resize-pdf-pages'], about: ['pdf'], seconds: 5.8,
    start: () => (g, t) => {
      const on = stay(t, .2, 5.4, .55), at = over(t, 1.7, 2.3) - over(t, 3.6, 4.2), w = 116 - on * (88 - 6 * at), h = 40 - on * (1 + 3 * at), x = 58 - w / 2, y = 20 - h / 2, k = on > .4 ? 1 : 0;
      if (on > .1) { g.rect(x, y, w, h, (i, j) => (dither(i, j, on * 1.4) ? paper(g) : NONE)); g.frame(x, y, w, h, C.blue); }
      const m = 3 * on; small(g, x + m, y + (h - (w - m * 2) * 40 / 116) / 2 * on + m * (1 - on), w - m * 2, (40 - (40 - (w - 6) * 40 / 116) * on), k ? C.black : g.ink);
      if (on > .9) { for (let j = Math.round(y + 27); j < y + h - 3; j += 3) g.rect(x + 4, j, w - 8, 1, 0xb0b0b0); tag(g, 'A4', 22, 11, at < .5 ? C.blue : g.soft, 2); tag(g, 'LTR', 95, 11, at > .5 ? C.red : g.soft, 2); const ax = 58 + (at - .5) * 4; for (const s of [-1, 1]) { g.rect(ax + s * (w / 2 + 3) - 1, 19, 3, 3, C.gold); } }
    },
  },
  {
    id: 'four-up', title: 'Four to a sheet', tier: 'common', tools: ['nup-pdf-sheet'], about: ['pdf'], seconds: 5.4,
    start: () => (g, t) => {
      const p = over(t, .4, 1.3) * (1 - over(t, 4, 4.9)), w = 116 - 60 * p, h = 40 - 21 * p; if (p > .05) g.rect(0, 0, W, 40, (x, y) => (dither(x, y, p * 1.1) ? (Math.abs(x - 57.5) < 1 || Math.abs(y - 19.5) < 1 ? 0xb9b9b9 : paper(g)) : NONE));
      const spots = [[0, 0], [60, 0], [0, 21], [60, 21]]; spots.forEach(([x, y], k) => { const come = k ? over(t, 1.2 + k * .3, 1.5 + k * .3) * (1 - over(t, 3.5 + (3 - k) * .15, 3.7 + (3 - k) * .15)) : 1; if (come > 0) small(g, x * p + (w * (1 - come)) / 2, y * p + h * (1 - come), w * come, h * come, p > .5 ? [C.black, C.blue, C.red, C.leaf][k] : g.ink); });
      if (t > 2.4 && t < 3.6) for (let k = 0; k < 4; k++) text(g, `${k + 1}`, spots[k][0] + 50, spots[k][1] + 1, C.yellow, 1);
    },
  },
  {
    id: 'aloud', title: 'Read out loud', tier: 'common', tools: ['read-pdf-aloud'], about: ['pdf', 'audio'], seconds: 5.8,
    start: () => (g, t) => {
      // The first O does the talking, and the words light up as it gets to them.
      const on = stay(t, .2, 5.4, .5), talk = t > .9 && t < 4.9 ? Math.abs(Math.sin(t * 8) * .6 + Math.sin(t * 13) * .4) : 0, said = Math.floor((t - 1) / .8);
      WORD.forEach((_, i) => { if (i !== 1) g.letter(i, said >= 0 && t < 4.9 && [0, 2, 3, 4][said % 4] === i ? C.gold : g.ink); });
      const cy = 20, hh = 4 * on + 12 * (1 - on) + 6 * talk; ring(g, 37, cy, [12, 20 - 6 * on + 3 * talk, 9 * on], [4 + 3 * on, Math.max(1, hh - 3 * on), 5 * on], on > .3 ? (x, y) => (dither(x, y, on) ? C.red : g.ink) : g.ink);
      if (on > .9 && talk > .25) { g.rect(33, 20 - hh + 4, 8, 2, C.white); g.disc(37, 20 + hh - 5, 2.6, C.pink); }
      if (t > .9 && t < 4.9) for (let k = 0; k < 3; k++) { const r = ((t * 1.5 + k / 3) % 1) * 22 + 10; for (let a = -.6; a <= .6; a += .03) for (const s of [1, -1]) { const x = 37 + s * Math.cos(a) * (r + 6), y = 20 + Math.sin(a) * r; if (letterAt(Math.round(x), Math.round(y)) < 0) g.rect(x, y, 1, 2, k % 2 ? C.blue : C.yellow); } }
    },
  },
  {
    id: 'marked-up', title: 'Red pen', tier: 'common', tools: ['annotate-pdf'], about: ['pdf'], seconds: 5.8,
    start: () => {
      // A circle, an arrow at it, a wavy line and a smile, as on homework.
      const lines: [number, number][][] = [Array.from({ length: 50 }, (_, k) => { const a = k / 46 * TAU - 2; return [62 + Math.cos(a) * 15, 20 + Math.sin(a) * 18]; }), Array.from({ length: 24 }, (_, k) => [108 - k * 1.2, 4 + k * .35 + Math.sin(k * .12) * 3]), [[86, 5], [81, 12], [88, 15]], Array.from({ length: 40 }, (_, k) => [1 + k * .6, 35 + Math.sin(k * .7) * 2]), Array.from({ length: 30 }, (_, k) => { const a = k / 29 * Math.PI; return [104 - Math.cos(a) * 7, 22 + Math.sin(a) * 6]; })];
      const total = lines.reduce((n, l) => n + l.length, 0);
      return (g, t) => { g.word(); const n = span(t, .3, 4) * total, gone = span(t, 4.8, 5.6); let left = n, tip: [number, number] | undefined;
        for (const pass of [0, 1]) { left = n; for (const l of lines) { for (let k = 1; k < l.length && k < left; k++) { const [a, b] = l[k - 1], [x, y] = l[k]; const paint = (c: Ink) => (i: number, j: number) => (dither(i, j, gone) ? g.get(i, j) : c); g.line(a, b, x, y, paint(pass ? C.red : NONE), pass ? 2 : 4); tip = l[k]; } left -= l.length; if (left <= 0) break; } }
        if (n >= total) for (const x of [100, 107]) if (!gone) g.rect(x, 14, 2, 4, C.red);
        if (tip && t < 4.1) g.sprite(['.....rr', '....rrr', '...rrr.', '..rrr..', '.krr...', 'kk.....'], tip[0], tip[1] - 6, { r: C.wine, k: C.black }, { edge: true }); };
    },
  },
  {
    id: 'form', title: 'All boxes ticked', tier: 'common', tools: ['fill-pdf-form'], about: ['pdf'], seconds: 5.4,
    start: () => (g, t) => {
      const on = stay(t, .2, 5, .4); WORD.forEach((l, i) => {
        const at = .8 + i * .55, done = t > at + .12; g.letter(i, mix(g.ink, g.faint, on)); if (on <= .2) return;
        const w = l.w, h = Math.round(40 * Math.min(1, on * 1.2)), y = 20 - h / 2; g.frame(l.x, y, w, h, done ? C.green : C.blue); g.frame(l.x + 1, y + 1, w - 2, h - 2, done ? C.green : C.blue);
        const p = back(span(t, at, at + .22)), s = i === 3 ? 1 : 2; if (p > 0 && on > .8) { if (i === 4) { const q = clamp((t - at) / .5); for (let k = 0; k < 20 * q; k++) g.rect(94 + k, 22 + Math.sin(k * .9) * 5, 2, 2, C.blue); } else tick(g, mid(i) - 4 * s, 20 - 3 * s + (1 - p) * -8, C.green, s); }
      });
      const k = clamp(Math.floor((t - .5) / .55), 0, 4), q = over(t, .5 + k * .55, .75 + k * .55), a = mid(Math.max(0, k - 1)), b = mid(k); if (t > .5 && t < 3.9) pointer(g, a + (b - a) * q + 3, 24 + Math.abs(Math.sin(t * 6)) * 3, C.yellow);
    },
  },
  {
    id: 'whiteout', title: 'Correction tape', tier: 'common', tools: ['whiteout-pdf'], about: ['pdf'], seconds: 5.8,
    start: () => (g, t) => {
      // Three strips of tape cover it, and then it is written again.
      const rows = [0, 13, 26], ends = rows.map((_, k) => ease(span(t, .3 + k * .55, .8 + k * .55)) * (W + 4)), again = span(t, 2.7, 4.9) * (W + 4), tape = g.dark ? 0x3a3a3a : 0xe4e4e4;
      g.word((x, y) => { const k = Math.min(2, Math.floor(y / 13.4)); return x < again - 2 ? g.ink : x < ends[k] ? NONE : g.ink; });
      const gone = over(t, 5, 5.5); rows.forEach((y, k) => { for (let j = y; j < y + 14 && j < 40; j++) for (let x = 0; x < Math.min(W, ends[k]); x++) if (g.get(x, j) === NONE && !dither(x, j, gone)) g.dot(x, j, (j === y || x % 9 === 0) && rnd(x, j) > .5 ? mix(tape, C.grey, .25) : tape); if (t > .3 + k * .55 && t < .84 + k * .55) { const x = ends[k]; g.rect(x - 3, y - 1, 17, 15, NONE); g.rect(x - 2, y, 15, 13, C.blue); g.disc(x + 5, y + 6, 4, C.white); g.disc(x + 5, y + 6, 2, C.deep); } });
      if (t > 2.7 && t < 4.95) { const y = 20 + Math.sin(t * 22) * 13; g.sprite(['......yy', '.....yyy', '....yyy.', '...yyy..', '..yyy...', '.kyy....', 'kk......'], again, y - 7, { y: C.yellow, k: g.dark ? C.white : C.black }, { edge: true }); }
    },
  },
  {
    id: 'redacted', title: 'Top secret', tier: 'common', tools: ['redact-pdf'], about: ['pdf'], seconds: 5.8,
    start: () => (g, t) => {
      const bars = [[0, 0, 74, 12], [28, 14, 88, 12], [0, 28, 66, 12], [74, 28, 42, 12], [82, 0, 34, 12], [0, 14, 22, 12]], ink = g.dark ? 0xe6e6e6 : 0x101010, hit = t - 2.9, out_ = t > 4.6; g.word();
      bars.forEach(([x, y, w, h], k) => { const a = .3 + k * .32, p = into(span(t, a, a + .22)) , q = over(t, 4.6 + k * .09, 5 + k * .09); if (p <= 0 || q >= 1) return; const x0 = x + w * q, w0 = w * p * (1 - q) ; g.rect(x0 - 1, y - 1, w0 + 2, h + 2, NONE); g.rect(x0, y, w0, h, ink); });
      if (hit > 0 && !out_) { const s = hit < .16 ? 1 + (1 - hit / .16) * .5 : 1, w = 74 * s, h = 17 * s, x = 58 - w / 2, y = 20 - h / 2; g.rect(x - 2, y - 2, w + 4, h + 4, NONE); g.rect(x, y, w, h, C.red); g.rect(x + 2, y + 2, w - 4, h - 4, g.dark ? 0x252525 : C.white); if (s === 1) { text(g, 'SECRET', 58 - textWidth('SECRET', 2) / 2, 15, C.red, 2); } }
    },
  },
  {
    id: 'page-numbers', title: 'Page numbers', tier: 'common', tools: ['add-page-numbers'], about: ['pdf'], seconds: 5.2,
    start: () => (g, t) => {
      const end = over(t, 4.3, 4.8); WORD.forEach((_, i) => { const a = .4 + i * .32, p = back(span(t, a, a + .3)) * (1 - end), hop = t > a && t < a + .3 ? Math.sin((t - a) / .3 * Math.PI) * 5 : 0; g.letter(i, g.ink, { dy: -Math.round(hop) });
        if (p > .1) { const n = t < 2.4 ? i + 1 : (i + 1) + Math.min(94, Math.floor((t - 2.4) * 60)), s = `${n}`, w = textWidth(s, 2) + 6, h = 14 * p; g.rect(mid(i) - w / 2 - 1, 39 - h, w + 2, h + 1, NONE); g.rect(mid(i) - w / 2, 40 - h, w, h, LAMPS[i % 4]); if (p > .8) text(g, s, mid(i) - w / 2 + 3, 28, i % 4 === 1 ? C.white : C.black, 2); } });
    },
  },
  {
    id: 'numbering-stamp', title: 'Numbering stamp', tier: 'common', tools: ['bates-numbering-pdf'], about: ['pdf'], seconds: 5.6,
    start: () => (g, t) => {
      const k = Math.floor((t - .3) / .72), p = ((t - .3) % .72) / .72, x = (n: number) => mid(clamp(n, 0, 4)), gone = over(t, 4.7, 5.3); let sag = 0; if (k >= 0 && k < 5 && p > .5 && p < .8) sag = Math.sin((p - .5) / .3 * Math.PI) * .22;
      WORD.forEach((_, i) => { g.letter(i, g.ink, { sy: i === k ? 1 - sag : 1 }); if (i < k || (i === k && p > .65)) { const s = `00${i + 1}`, w = textWidth(s); if (gone < 1) { g.rect(x(i) - w / 2 - 2, 15, w + 3, 9, (a, b) => (dither(a, b, gone) ? g.get(a, b) : NONE)); if (gone < .5) text(g, s, x(i) - w / 2, 17, C.blue); } } });
      if (k >= 0 && k < 5) { const cx = x(k - 1) + (x(k) - x(k - 1)) * ease(clamp(p / .4)), y = p < .4 ? -9 : p < .62 ? -9 + 22 * into((p - .4) / .22) : 13 - 26 * ease(clamp((p - .66) / .34)); g.rect(cx - 9, y - 13, 19, 16, NONE); g.rect(cx - 8, y - 4, 17, 6, 0x5c5c5c); g.rect(cx - 6, y - 8, 13, 4, C.red); g.rect(cx - 2, y - 13, 5, 5, C.brown); }
    },
  },
  {
    id: 'watermark', title: 'Watermark', tier: 'common', tools: ['watermark-pdf'], about: ['pdf'], seconds: 5.4,
    start: () => {
      // DRAFT across the letters, slanted, so that both can be read.
      const plate = new Uint8Array(W * H), fake = { rect: (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const v = Math.round(j - (i - 58) * .16); for (const d of [0, 1]) if (i >= 0 && i < W && v + d >= 0 && v + d < H) plate[(v + d) * W + i] = 1; } } }; text(fake as never, 'DRAFT', 58 - textWidth('DRAFT', 4) / 2, 10, 0, 4);
      return (g, t) => { const on = stay(t, .3, 5, 1.1), sweep = (t * 60 - 90) % 170; g.word(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (plate[y * W + x] && dither(x, y, on * 1.1)) { const lit = Math.abs(x + y * .5 - sweep) < 6 && t > 1.5; g.dot(x, y, lit ? C.white : letterAt(x, y) >= 0 ? C.blue : mix(C.blue, g.dark ? 0x252525 : C.white, .45)); } };
    },
  },
  {
    id: 'press-down', title: 'Hydraulic press', tier: 'common', tools: ['compress-pdf'], about: ['pdf'], seconds: 6,
    start: (seed) => (g, t) => {
      const come = over(t, .2, .9), squeeze = over(t, 1, 2.7), open = over(t, 3.6, 4), spring = t > 3.7 ? 1 - Math.exp(-(t - 3.7) * 3.4) * Math.cos((t - 3.7) * 15) : 0, k = t < 3.7 ? 1 - .68 * squeeze : .32 + .68 * spring, shake = t > 1.4 && t < 3.5 ? Math.round(Math.sin(t * 70) * .7) : 0;
      WORD.forEach((_, i) => g.letter(i, squeeze > .7 && t < 3.9 ? mix(g.ink, C.red, (squeeze - .7) * 2.4 * (1 - open)) : g.ink, { sy: Math.min(1, k), sx: 1 + (1 - k) * .03, foot: .5, dx: shake }));
      const half = 20 * k + open * 24 + (1 - come) * 22; if (t < 4.6) for (const s of [-1, 1]) { const y = s < 0 ? 20 - half : 20 + half; g.rect(0, s < 0 ? y - 30 : y, W, 30, NONE); if (half < 22) { g.rect(3, s < 0 ? y - 5 : y + 1, 110, 4, (x) => (Math.floor((x + (s < 0 ? 0 : 5)) / 5) % 2 ? C.gold : C.black)); g.rect(48, s < 0 ? y - 30 : y + 5, 20, 25, 0x8c969e); } }
      if (squeeze > .8 && t < 3.6) for (let n = 0; n < 8; n++) { const f = (t * 3 + rnd(n)) % 1, s = n % 2 ? 1 : -1; g.dot(58 + s * (57 + f * 0), 20 + (rnd(n, seed) - .5) * 10 + f * f * 8, C.gold); }
    },
  },
  {
    id: 'chained', title: 'Under lock and key', tier: 'common', tools: ['protect-pdf'], about: ['pdf'], seconds: 6,
    start: () => (g, t) => {
      // Two chains are pulled across from the corners, and a lock snaps shut where they meet.
      const pull = over(t, .3, 1.5) * (1 - over(t, 4.7, 5.6)), lock = bounce(span(t, 1.5, 2.1)) * (1 - into(span(t, 4.4, 4.8))), shut = t > 2.4 && t < 4.4; g.word();
      const link = (x: number, y: number, k: number) => { if (k % 2) { g.rect(x - 3, y - 2, 7, 5, NONE); g.rect(x - 2, y - 1, 5, 3, 0x8c969e); g.rect(x - 1, y, 3, 1, NONE); } else { g.rect(x - 2, y - 1, 5, 3, NONE); g.rect(x - 2, y, 5, 1, C.white); } };
      for (const s of [0, 1]) for (let k = 0; k * 4.4 < 122 * pull; k++) { const u = k * 4.4 / 122; link(Math.round(s ? 118 - u * 122 : -2 + u * 122), Math.round(3 + u * 34 + Math.sin(u * Math.PI) * 2 * Math.sin(t * 7) * (shut ? 0 : 1)), k); }
      if (lock > 0) { const y = -18 + 28 * lock, up = shut ? 0 : 3; g.rect(48, y - 1 - up, 20, 25, NONE); ring(g, 58, y + 6 - up, [7, 7, 7], [4, 5, 4], 0x8c969e); g.rect(50, y + 7, 16, 14, C.yellow); g.rect(50, y + 7, 16, 2, C.gold); g.disc(57.5, y + 13, 2, C.black); g.rect(57, y + 14, 2, 4, C.black); if (t > 2.4 && t < 2.7) for (let a = 0; a < 8; a++) g.line(58 + Math.cos(a * TAU / 8) * 13, y + 11 + Math.sin(a * TAU / 8) * 13, 58 + Math.cos(a * TAU / 8) * 17, y + 11 + Math.sin(a * TAU / 8) * 17, C.white); }
    },
  },
  {
    id: 'unlocked', title: 'The right key', tier: 'common', tools: ['unlock-pdf'], about: ['pdf'], seconds: 5.8,
    start: () => (g, t) => {
      const hole = stay(t, .2, 4.3, .4), kx = -34 + 58 * out(span(t, .6, 1.4)) - into(span(t, 3.4, 3.9)) * 60, turn = over(t, 1.8, 2.3), open = t - 2.4; g.word((x) => (open > 0 && Math.abs(Math.abs(x - 37) - open * 60) < 9 ? C.green : g.ink));
      if (hole > 0) { g.rect(33, 8, 8, 24, (x, y) => { const d = Math.hypot(x - 36.5, y - 15); return d < 3.6 || (y > 15 && y < 27 && Math.abs(x - 36.5) < 1.2 + (y - 15) * .17) || !dither(x, y, hole) ? NONE : mix(g.ink, C.gold, .8); }); }
      if (t > .6 && t < 4) { const y = 17, k = Math.max(.2, Math.abs(Math.cos(turn * Math.PI))); g.rect(kx - 23, y - 7, 15, 15, NONE); ring(g, kx - 16, y + .5, [7, 7 * k, 7], [3.5, 3.5 * k, 3.5], C.gold); g.rect(kx - 9, y - 2, 21, 5, NONE); g.rect(kx - 9, y - 1, 20, 3, C.gold); for (const x of [4, 8]) g.rect(kx + x, y + 1, 2, Math.round(5 * k) * (turn > .5 ? -1 : 1) + (turn > .5 ? 5 : 0), C.gold); }
      if (open > 0 && open < 1.4) for (let n = 0; n < 12; n++) { const a = n / 12 * TAU, r = 8 + out(open / 1.4) * 22; g.rect(37 + Math.cos(a) * r, 18 + Math.sin(a) * r * .8, 2, 2, n % 2 ? C.gold : C.green); }
    },
  },
  {
    id: 'mended', title: 'Mended', tier: 'common', tools: ['repair-pdf'], about: ['pdf'], seconds: 6.2,
    start: (seed) => {
      const crack = (y: number) => 62 + [0, 3, -2, 4, 1, 6, 0, -4, 2, -1][(Math.floor(y / 4) + seed) % 10];
      return (g, t) => {
        const split = over(t, .4, .65) * (1 - over(t, 3.9, 4.4)), weld = span(t, 1.6, 3.9) * 40, tilt = split * 5;
        for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) { const s = x < crack(y) ? -1 : 1, d = Math.round(s * tilt * (.6 + (s > 0 ? y : 40 - y) / 60)), dy = Math.round(split * (s < 0 ? 1.5 : -1.5)); g.dot(x + d, y + dy, y < weld && Math.abs(x - crack(y)) < 3 && t < 5.4 ? mix(C.orange, g.ink, clamp((weld - y) / 34 + over(t, 4.2, 5.4))) : g.ink); }
        if (t > .4 && t < .8) for (let n = 0; n < 12; n++) { const p = (t - .4) / .4; g.dot(crack(n * 3) + (rnd(n) - .5) * 40 * p, n * 3.3 + p * p * 14, g.soft); }
        if (t > 1.5 && t < 4) { const y = Math.min(38, weld), x = crack(Math.floor(y)); g.line(x + 4, y - 4, x + 18, y - 18, NONE, 6); g.line(x + 4, y - 4, x + 18, y - 18, 0x6f7f8c, 4); g.line(x + 1, y - 1, x + 4, y - 4, C.orange, 2); for (let n = 0; n < 11; n++) { const a = rnd(n, frameOf(t, 24)) * TAU, r = rnd(n, frameOf(t, 24) + 9) * 9; g.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, n % 3 ? C.gold : C.white); } g.disc(x, y, 1.6, C.white); }
        if (t > 4.4 && t < 5.5) { const p = back(span(t, 4.4, 4.7)) * (1 - over(t, 5.2, 5.5)); tick(g, 51, 20 - 7 * p, C.green, 2); }
      };
    },
  },
  {
    id: 'spot-it', title: 'Spot the difference', tier: 'common', tools: ['compare-pdfs'], about: ['pdf'], seconds: 6,
    start: () => (g, t) => {
      // The slider shows an older version on the left, in which three things are not right.
      const bar = t < 3 ? -4 + over(t, .3, 1.5) * 118 - over(t, 1.9, 2.8) * 56 : 58 - over(t, 4.7, 5.5) * 64, old = (x: number, y: number) => { if (x < 24) return letterAt(x, y) === 0 && !(y < 8 && x < 8); if (x >= 25 && x < 49) return letterAt(x, y) === 1 || (x > 32 && x < 41 && Math.abs(y - 20 + (x - 36.5) * 1.6) < 3); if (x >= 75 && x < 91) return letterAt(x, y) === 3 || (x < 91 && y > 15 && y < 24); return letterAt(x, y) >= 0; };
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (x < bar ? old(x, y) : letterAt(x, y) >= 0) g.dot(x, y, x < bar ? mix(g.ink, C.blue, .35) : g.ink);
      if (bar > -3) { g.rect(bar - 1, 0, 4, 40, NONE); g.rect(bar, 0, 2, 40, C.gold); g.rect(bar - 3, 16, 8, 8, NONE); g.rect(bar - 2, 17, 6, 6, C.gold); }
      for (const [k, x, y, w, h] of [[0, 0, 0, 9, 9], [1, 31, 9, 12, 22], [2, 81, 13, 11, 13]] as const) if (t > 1.9 && x + w < bar + 60 && bar > x + w && (frameOf(t, 5) + k) % 4 > 0) g.frame(x, y, w, h, C.red);
    },
  },
  {
    id: 'reading-machine', title: 'Reading machine', tier: 'common', tools: ['ocr-image-to-text'], about: ['pdf', 'text'], seconds: 6,
    start: (seed) => (g, t) => {
      const noisy = stay(t, .1, 5.2, .6), k = Math.floor((t - .8) / .7); g.word((x, y) => (noisy > 0 && rnd(x + frameOf(t, 8) * 3, y + seed) < noisy * .3 && !(letterAt(x, y) <= k - 1) ? g.faint : g.ink));
      for (let n = 0; n < 26 * noisy; n++) { const x = rnd(n, 3) * W, y = rnd(n, 5) * H; if (letterAt(Math.floor(x), Math.floor(y)) < 0 && x > (k > 0 ? L(clamp(k - 1, 0, 4)).x + L(clamp(k - 1, 0, 4)).w : 0)) g.dot(x, y, g.faint); }
      if (k >= 0 && k < 5) { const l = L(k), was = L(Math.max(0, k - 1)), p = over(t, .8 + k * .7, 1.02 + k * .7), x = was.x + (l.x - was.x) * p, w = was.w + (l.w - was.w) * p; for (const [i, j, a, b] of [[x, 0, 1, 1], [x + w - 1, 0, -1, 1], [x, 39, 1, -1], [x + w - 1, 39, -1, -1]]) { g.rect(Math.min(i, i + a * 5), j, 6, 1, C.green); g.rect(Math.min(i, i + a * 5), j + b, 6, 1, C.green); g.rect(i, Math.min(j, j + b * 5), 1, 6, C.green); g.rect(i + a, Math.min(j, j + b * 5), 1, 6, C.green); } const y = ((t - .8) % .7) / .7 * 40; g.rect(x, y, w, 1, C.green); }
      'TOOLS'.split('').forEach((c, i) => { const p = back(span(t, 1.35 + i * .7, 1.6 + i * .7)) * (1 - over(t, 5.1, 5.5)); if (p > .1) { g.rect(mid(i) - 5, 30 - 1, 11, 12, NONE); g.rect(mid(i) - 4, 40 - 10 * p, 9, 10, C.green); if (p > .9) text(g, c, mid(i) - 1, 32, C.black); } });
    },
  },
  {
    id: 'find-text', title: 'Searchable', tier: 'common', tools: ['ocr-searchable-pdf'], about: ['pdf', 'text'], seconds: 5.8,
    start: () => (g, t) => {
      // First it can only be looked at. Then it can be selected, like any text.
      const bar = over(t, .2, .7), sel = over(t, 1.7, 3) * 118, clear = over(t, 4.4, 5.2) * 118, on = (x: number) => x < sel && x >= clear;
      g.rect(0, 0, W, 40, (x) => (on(x) ? C.blue : NONE)); g.word((x) => (on(x) ? C.white : g.ink)); if (sel > 0 && clear < 117) { const x = clamp(sel, 0, 113); if (t < 4.4) { g.rect(x - 1, 0, 4, 40, NONE); g.rect(x, 0, 2, 40, C.gold); g.rect(x - 2, 0, 6, 1, C.gold); g.rect(x - 2, 39, 6, 1, C.gold); } }
      const up = bar * (1 - over(t, 4.6, 5.1)), y = 41 - 14 * up; if (up > 0) { g.rect(62, y - 1, 54, 15, NONE); g.rect(63, y, 52, 13, paper(g)); g.frame(63, y, 52, 13, C.black); const s = 'TOOLS'.slice(0, clamp(Math.floor((t - .8) / .16), 0, 5)); text(g, s, 67, y + 4, C.black); if (frameOf(t, 4) % 2 || t < 1.7) g.rect(68 + (s ? textWidth(s) : 0), y + 3, 1, 7, C.red); ring(g, 106, y + 6, [3.5, 3.5, 3.5], [2, 2, 2], C.red); g.line(108, y + 8, 111, y + 11, C.red, 2); if (t > 3) text(g, '1/1', 89, y + 4, C.leaf); }
    },
  },
];
