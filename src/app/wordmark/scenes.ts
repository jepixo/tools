import { BASE, Bits, BLUE, boing, BOX, CELLS, DARK, Draw, ease, GH, GREEN, GREY, GW, H, HUES, inside, PALE, ramp, RED, rnd, SIDE, TOP, U, W, YELLOW } from './draw';

/**
 * Something that happens to the letters. They keep their colour and are what moves; the site's other colours are for what comes to them.
 * Each scene starts and ends with the plain word, so it can take the place of the text unnoticed. `start` sets it up afresh, and what it returns draws one frame; there are 14 a second.
 */
export interface Scene { id: string; secs: number; start: () => (d: Draw, t: number) => void }
const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
/** The tops of the letters, where things can stand. */
const LEDGES = CELLS.filter((c) => !inside(c.x, c.y - 1));

/** Falls past the letters, lies on them, and is shaken off at `off` seconds. */
function snowfall(rate: number, off: number) {
  const at: (string | undefined)[] = Array(GW * GH).fill(undefined), bits = new Bits(); let shaken = false;
  const free = (x: number, y: number) => x >= 0 && x < GW && (y >= GH || (!at[y * GW + x] && !inside(x - SIDE, y - TOP)));
  return {
    pose: (t: number) => (n: number) => ({ dx: t > off && t < off + 0.9 ? Math.round(Math.sin(t * 44 + n * 2) * 2.2) : 0, dy: -4 * Math.max(0, Math.sin(ramp(t, off - 0.35, off) * Math.PI)) }),
    draw(d: Draw, t: number) {
      if (t < off) {
        for (let i = 0; i < rate; i++) if (Math.random() < 0.8) at[Math.floor(Math.random() * GW)] = Math.random() < 0.7 ? BLUE : PALE;
        for (let turn = 0; turn < 2; turn++) for (let y = GH - 1; y >= 0; y--) for (let k = 0; k < GW; k++) {
          const x = turn ? k : GW - 1 - k, i = y * GW + x, ink = at[i]; if (!ink || Math.random() < 0.2) continue;
          const side = Math.random() < 0.5 ? 1 : -1, to = free(x, y + 1) ? (Math.random() < 0.25 && free(x + side, y + 1) ? x + side : x) : free(x + side, y + 1) ? x + side : free(x - side, y + 1) ? x - side : -1;
          if (to >= 0) { at[i] = undefined; if (y + 1 < GH) at[(y + 1) * GW + to] = ink; }
        }
        at.forEach((ink, i) => { if (ink) d.dot((i % GW) - SIDE, Math.floor(i / GW) - TOP, ink); });
      } else if (!shaken) { shaken = true; at.forEach((ink, i) => { if (ink) bits.add((i % GW) - SIDE, Math.floor(i / GW) - TOP, (Math.random() - 0.5) * 60, -Math.random() * 34, ink); }); }
      bits.draw(d);
    },
  };
}
const snow: Scene = { id: 'snow', secs: 13, start: () => { const fall = snowfall(4, 10.8); return (d, t) => { d.word(fall.pose(t)); fall.draw(d, t); }; } };

const HAT = ['........ww..', '......rrww..', '....rrrrr...', '...rrrrrr...', '..rrrrrrrr..', '.wwwwwwwwww.', '.wwwwwwwwww.'];
/** Fairy lights go up, a hat comes down, and it snows a little. */
const christmas: Scene = { id: 'christmas', secs: 13.5, start: () => { const fall = snowfall(2, 10.4); return (d, t) => {
  d.word(fall.pose(t)); fall.draw(d, t);
  const put = ramp(t, 0.3, 2.3) * W, gone = ramp(t, 11.6, 12.8) * W;
  for (let x = Math.ceil(gone); x < put; x++) { const top = x < 83 ? 0 : 8, y = top + 1 + Math.round(Math.sin(((x % 13) / 13) * Math.PI) * 3); d.dot(x, y, GREEN); if (x % 6 === 3) { const n = Math.floor(x / 6), lit = t < 2.6 || (n + Math.floor(t * 2)) % 4 !== 0; d.rect(x, y + 1, 2, 3, lit ? HUES[n % 4] : GREY); } }
  const down = ramp(t, 2.8, 3.4), hop = t > 10 && t < 11.4 ? Math.sin(ramp(t, 10.05, 11.3) * Math.PI) * 9 : 0;
  if (t > 2.8 && t < 13.2) d.art(HAT, 73, -5 - 26 * (1 - down * down) - hop - 34 * ramp(t, 12.5, 13.2) ** 2, { r: RED, w: PALE });
}; } };

/** It rains, and the ledges come into flower. */
const spring: Scene = { id: 'spring', secs: 13, start: () => {
  const bits = new Bits(), drops = Array.from({ length: 22 }, () => ({ x: Math.floor(Math.random() * W), y: -TOP - Math.random() * 70 }));
  const plants = LEDGES.flatMap(({ x, y }, i) => (rnd(i + 4) < 0.25 ? [] : [2, 6].slice(0, rnd(i) < 0.5 ? 1 : 2).map((o, k) => ({ x: x + o, y, tall: 3 + Math.floor(rnd(i * 3 + k) * (y > 8 ? 9 : 6)), ink: [YELLOW, RED, BLUE, YELLOW][(i + k) % 4], from: 2.6 + rnd(i * 2 + k) * 3, side: k ? 1 : -1 }))));
  return (d, t) => {
    d.word();
    for (const p of drops) { p.y += 5; for (let k = 0; k < 5; k++) if (inside(p.x, Math.round(p.y) - k) && !inside(p.x, Math.round(p.y) - k - 1)) { const y = Math.round(p.y) - k - 1; bits.add(p.x, y, -14, -18, BLUE, 1, 0.45); bits.add(p.x, y, 14, -18, BLUE, 1, 0.45); p.y = H + BASE + 1; break; } if (p.y > H + BASE) { p.x = Math.floor(Math.random() * W); p.y = t < 5.5 ? -TOP - Math.random() * 40 : 999; } else d.rect(p.x, p.y - 3, 1, 3, BLUE); }
    bits.draw(d);
    for (const { x, y, tall, ink, from, side } of plants) { const n = Math.round(tall * ramp(t, from, from + 2) * (1 - ramp(t, 11.4, 12.7))), sway = n > 3 ? Math.round(Math.sin(t * 2 + x) * 0.7) : 0; if (!n) continue;
      for (let j = 1; j <= n; j++) d.dot(x + (j > 3 ? sway : 0), y - j, GREEN); if (n > 2) d.dot(x + side, y - 2, GREEN);
      if (n === tall) { const fx = x + sway, fy = y - n - 1, open = t > from + 2.3; if (open) { d.rect(fx - 1, fy, 3, 1, ink); d.rect(fx, fy - 1, 1, 3, ink); d.dot(fx, fy, PALE); } else d.dot(fx, fy, ink); } }
  };
} };

const BALL = [['..rrr..', '.rrrpp.', 'bbrpppp', 'bbbyppp', 'bbppyyy', '.ppyyy.', '..pyy..'], ['..pbb..', '.ppbbb.', 'pppbbrr', 'pppyrrr', 'yyyprrr', '.yyppr.', '..ypp..'], ['..yyp..', '.yyypp.', 'yyyppbb', 'pppybbb', 'pppprbb', '.pprrr.', '..rrr..'], ['..ppy..', '.rppyy.', 'rrrpyyy', 'rrryppp', 'rrbbppp', '.bbbpp.', '..bbp..']];
/** A beach ball goes along the word and back, and each letter gives under it. */
const summer: Scene = { id: 'summer', secs: 11, start: () => {
  const stops = [-22, ...[0, 1, 2, 3, 4, 3, 2, 1, 0].map((n) => (n === 3 ? 79 : BOX[n].x + 12)), -22], hit = [0, 1, 2, 3, 4, 3, 2, 1, 0], every = 0.92;
  return (d, t) => {
    const s = (t - 0.4) / every, i = Math.floor(s), k = s - i, top = (x: number) => (x === 104 ? 8 : x < 0 ? 12 : 0);
    d.word((n) => { let sy = 1; hit.forEach((own, j) => { if (own === n) sy -= 0.34 * boing(t - 0.4 - (j + 1) * every); }); return { sy, sx: 1 + (1 - sy) * 0.25 }; });
    if (s >= 0 && i < stops.length - 1) { const a = stops[i], b = stops[i + 1], x = a + (b - a) * k, y = top(a) + (top(b) - top(a)) * k - 4 * 17 * k * (1 - k); d.art(BALL[(Math.floor(t * 7) * (i < 5 ? 1 : 3)) % 4], x - 3, y - 7, { r: RED, b: BLUE, y: YELLOW, p: PALE }); }
  };
} };

/** Wind. The letters lean into it, and leaves that had come to rest go with the gusts. */
const leaves: Scene = { id: 'leaves', secs: 12, start: () => {
  const all = Array.from({ length: 34 }, (_, i) => ({ x: -SIDE - Math.random() * 150, y: Math.random() * 50 - 14, ink: [YELLOW, RED, YELLOW, GREEN][i % 4], held: false, own: Math.random() * 6 }));
  return (d, t) => {
    const gust = (ramp(t, 1, 2) - ramp(t, 3, 4) + ramp(t, 5, 6) - ramp(t, 7, 7.8) + (ramp(t, 8.8, 9.4) - ramp(t, 10.4, 11.4)) * 1.7) * (0.85 + 0.15 * Math.sin(t * 11));
    d.word((n) => ({ lean: 5 * Math.max(0, gust) * (0.8 + 0.2 * Math.sin(t * 6 + n)) }));
    for (const l of all) {
      if (l.held && gust > 0.75) l.held = false;
      if (!l.held) { const was = l.y; l.x += 1 + gust * 5; l.y += 0.9 - gust * 0.5 + Math.sin(t * 5 + l.own) * 0.9; const x = Math.round(l.x); if (gust < 0.45) for (let y = Math.floor(was); y <= l.y + 1; y++) if (inside(x, y) && !inside(x, y - 1)) { l.held = true; l.y = y; break; } if (l.y > H + BASE || l.x > W + SIDE) { l.x = t < 8.6 ? -SIDE - Math.random() * 60 : 999; l.y = Math.random() * 40 - 16; } }
      const flat = l.held || Math.floor(t * 6 + l.own) % 2; d.rect(l.x, l.y - (flat ? 2 : 3), flat ? 3 : 2, flat ? 2 : 3, l.ink); d.dot(l.x + (flat ? 3 : 0), l.y - 1, l.ink);
    }
  };
} };

/** Oil lamps along the ledges, lit one after another. */
const diwali: Scene = { id: 'diwali', secs: 12, start: () => {
  const bits = new Bits(), lamps = LEDGES.filter((c, i) => c.n === 3 || i % 2 === 0).map(({ x, y }) => ({ x, y })).sort((a, b) => a.x - b.x);
  return (d, t) => { d.word(); lamps.forEach(({ x, y }, i) => {
    const up = ramp(t, 0.2 + i * 0.08, 0.6 + i * 0.08) * (1 - ramp(t, 10.8 + i * 0.06, 11.1 + i * 0.06)), lit = t > 2 + i * 0.3 && t < 10.6; if (!up) return;
    d.rect(x + 1, y - 2 * up, 6, 1, RED); if (up === 1) d.rect(x + 2, y - 1, 4, 1, RED); if (!lit) return;
    const tip = Math.floor(t * 9 + i * 1.7) % 3; d.rect(x + 3, y - 5, 2, 3, YELLOW); d.dot(x + 3 + (tip === 1 ? 1 : 0), y - 6 - (tip === 2 ? 1 : 0), YELLOW); d.dot(x + 3, y - 3, RED); if (Math.random() < 0.05) bits.add(x + 4, y - 7, (Math.random() - 0.5) * 14, -10, YELLOW, 1, 0.8);
  }); bits.draw(d, 5); };
} };

/* The rest of the year: what the tools do. */

const NEAR = new Map<number, { x: number; y: number }>(); // four small pixels to a step, and the gaps between the letters do not count
for (const { x, y, col, row } of CELLS) for (let q = 0; q < 4; q++) NEAR.set((row * 2 + (q >> 1)) * 100 + col * 2 + (q % 2), { x: x + (q % 2) * 4, y: y + (q >> 1) * 4 });
/** Snakes that eat the word as they go after the fruit on it, and take on the colour of what they have had. Then it grows back. */
const snakes = (id: string, secs: number, heads: { at: number[]; ink: string }[], pace: number): Scene => ({ id, secs, start: () => {
  const beside = (k: number) => [k + 1, k - 1, k + 100, k - 100].filter((n) => NEAR.has(n)), reach = new Set([0]); for (const k of reach) beside(k).forEach((n) => reach.add(n));
  const eaten: number[] = [], gone = new Set<number>(), end = secs - 3; let count = 0;
  const lay = () => { const whole = [...reach].filter((k) => !gone.has(k)); return any(whole.length ? whole : [...reach]); };
  const all = heads.map(({ at, ink }) => ({ body: at.map((k) => ({ k, ink })), ink, food: lay(), fruit: HUES.filter((h) => h !== ink)[count++ % 3], owed: [] as string[] }));
  type Snake = (typeof all)[0];
  const step = (s: Snake) => {
    const own = new Set(s.body.map((b) => b.k)), head = s.body[0].k, from = new Map<number, number>([[head, -1]]); let to: number | undefined;
    for (const k of from.keys()) { if (k === s.food && k !== head) { to = k; while (from.get(to) !== head) to = from.get(to)!; break; } for (const n of beside(k)) if (!from.has(n) && !own.has(n)) from.set(n, k); }
    to ??= beside(head).find((n) => !own.has(n)); if (to === undefined) { s.body.splice(Math.max(3, s.body.length >> 1)); return; }
    const inks = s.body.map((b) => b.ink), last = s.body[s.body.length - 1].k; s.body = [to, ...s.body.slice(0, -1).map((b) => b.k)].map((k, i) => ({ k, ink: inks[i] }));
    const more = s.owed.shift(); if (more) s.body.push({ k: last, ink: more });
    if (!gone.has(to)) { gone.add(to); eaten.push(to); } if (to === s.food) { s.owed.push(s.fruit, s.fruit, s.fruit); s.fruit = HUES.filter((h) => h !== s.ink)[count++ % 3]; s.food = lay(); }
  };
  return (d, t) => {
    if (t > 0.7 && t < end) for (let n = 0; n < pace; n++) all.forEach(step); if (t >= end) all.forEach((s) => s.body.splice(Math.max(0, s.body.length - 2)));
    const back = Math.floor(ramp(t, end + 0.6, secs - 0.4) * eaten.length), fresh = new Map(eaten.slice(Math.max(0, back - 5), back).map((k, i) => [k, HUES[i % 4]])); if (back === eaten.length) fresh.clear(); eaten.slice(0, back).forEach((k) => gone.delete(k));
    d.word(); for (const [k, { x, y }] of NEAR) { if (gone.has(k)) d.wipe(x, y, 4, 4); else if (fresh.has(k)) d.rect(x, y, 4, 4, fresh.get(k)); }
    for (const s of all) {
      if (t > 0.5 && t < end) { const f = NEAR.get(s.food)!; d.wipe(f.x, f.y, 4, 4); d.rect(f.x, f.y + 1, 3, 3, s.fruit); d.dot(f.x + 2, f.y, GREEN); }
      s.body.forEach(({ k, ink }, i) => { if (t < 0.3) return; const p = NEAR.get(k)!, q = s.body[i + 1] && NEAR.get(s.body[i + 1].k)!; if (!gone.has(k)) d.wipe(p.x, p.y, 4, 4); d.rect(p.x, p.y, 3, 3, ink); if (q && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 6) d.rect(Math.min(p.x, q.x), Math.min(p.y, q.y), Math.abs(q.x - p.x) + 3, Math.abs(q.y - p.y) + 3, ink); });
      if (s.body.length && t >= 0.3) { const h = NEAR.get(s.body[0].k)!; d.dot(h.x + 1, h.y + 1, DARK); }
    }
  };
} });
const snake = snakes('snake', 16, [{ at: [2, 1, 0], ink: BLUE }], 1);

/** Too big to send, so it goes under the press. */
const press: Scene = { id: 'press', secs: 9, start: () => {
  const bits = new Bits(), hits = [1.4, 2.4, 3.4], depth = [0.68, 0.38, 0.14]; let done = 0;
  return (d, t) => {
    let k = 1; hits.forEach((at, i) => { k += (depth[i] - (i ? depth[i - 1] : 1)) * ramp(t, at, at + 0.14); }); const loose = t > 5.2, plate = loose ? H * (1 - k) - 70 * ramp(t, 5.2, 5.7) ** 2 : -26 + 26 * ease(ramp(t, 0.3, 1.1)) + H * (1 - k);
    d.word((n) => { const flat = Math.min(1, (H * k) / (H - BOX[n].y)); return loose ? { sy: 1 - (1 - flat) * boing(t - 5.3 - n * 0.09) * (t < 5.3 + n * 0.09 ? 0 : 1) - (t < 5.3 + n * 0.09 ? 1 - flat : 0) } : { sy: flat, dx: hits.some((at) => t > at && t < at + 0.25) ? Math.round(Math.random() * 2 - 1) : 0 }; });
    if (done < 3 && t > hits[done] + 0.1) { done++; for (let i = 0; i < 16; i++) bits.add(i % 2 ? -1 : W, H - 3 - Math.random() * 8, (i % 2 ? -1 : 1) * (10 + Math.random() * 26), -Math.random() * 30, i % 3 ? YELLOW : GREY, 1, 0.9); }
    if (t < 5.8 && t > 0.3) { d.rect(-4, plate - 9, W + 8, 9, RED); for (let x = -4; x < W + 4; x += 8) d.rect(x, plate - 2, 4, 2, YELLOW); d.rect(48, plate - 24, 4, 15, GREY); d.rect(64, plate - 24, 4, 15, GREY); d.text(['40MB', '27MB', '15MB', '4MB'][done], done === 3 ? 53 : 51, plate - 8, PALE); }
    bits.draw(d);
  };
} };

const CURSOR = ['p......', 'pp.....', 'pdp....', 'pddp...', 'pdddp..', 'pddddp.', 'pdddddp', 'pdddppp', 'pdpdp..', 'pp.pdp.', 'p..pdp.', '....p..'];
/** Someone takes an O by its handle, and thinks better of it. */
const resize: Scene = { id: 'resize', secs: 10, start: () => (d, t) => {
  const wide = ease(ramp(t, 2, 3.2)), low = ease(ramp(t, 3.9, 5)), undone = t > 7.1, back = undone ? boing(t - 7.1) : 1, e = wide * back, f = low * back, picked = t > 1.2 && t < 8.3;
  const x1 = 74 + 19 * e, y0 = 24 * f;
  d.word((n) => (n < 2 ? {} : n === 2 ? { sx: (x1 - 50) / 24, dx: (x1 - 74) / 2, sy: 1 - y0 / H } : n === 3 ? { sx: 1 - 0.5 * e, dx: 15 * e } : { sx: 1 - 0.42 * e, dx: 5 * e }));
  if (picked) { const box = [49, y0 - 1, x1 + 1, H + 1]; d.span(box[0], box[1], box[2], box[1] + 1, BLUE); d.span(box[0], box[3] - 1, box[2], box[3], BLUE); d.span(box[0], box[1], box[0] + 1, box[3], BLUE); d.span(box[2] - 1, box[1], box[2], box[3], BLUE); for (const x of [box[0], (box[0] + box[2]) / 2, box[2]]) for (const y of [box[1], (box[1] + box[3]) / 2, box[3]]) if (x !== (box[0] + box[2]) / 2 || y !== (box[1] + box[3]) / 2) { d.rect(x - 2, y - 2, 4, 4, BLUE); d.rect(x - 1, y - 1, 2, 2, PALE); } }
  const come = ease(ramp(t, 0.2, 1.1)), leave = ease(ramp(t, 5.6, 6.7)), cx = 140 - 66 * come + 19 * wide + 60 * leave, cy = 30 - 30 * come + 24 * low - 20 * leave; if (t > 0.2 && t < 6.7) d.art(CURSOR, cx, cy, { p: PALE, d: DARK });
} };

/** The word on a cutting table: cut on the beat, put in the wrong order, and put right. */
const cut: Scene = { id: 'cut', secs: 11, start: () => {
  const ends = [0, 20, 44, 70, 95, W], wrong = [3, 1, 4, 0, 2], place = (order: number[]) => { const at: number[] = []; let x = -4; for (const i of order) { at[i] = x - ends[i]; x += ends[i + 1] - ends[i] + 2; } return at; }, apart = place([0, 1, 2, 3, 4]), mixed = place(wrong);
  return (d, t) => {
    const head = -6 + ramp(t, 0.5, 3.3) * (W + 14), close = ease(ramp(t, 9, 9.7));
    for (let i = 0; i < 5; i++) { const done = ramp(head, ends[i + 1], ends[i + 1] + 12), swap = ease(ramp(t, 4 + i * 0.12, 5 + i * 0.12)), home = ease(ramp(t, 6.8 + i * 0.12, 7.8 + i * 0.12)), dx = (apart[i] * done + (mixed[i] - apart[i]) * (swap - home)) * (1 - close), hop = (Math.sin(swap * Math.PI) + Math.sin(home * Math.PI)) * (i % 2 ? 7 : -9);
      d.piece(ends[i], ends[i + 1], dx, hop); const shown = Math.min(ends[i + 1], head), out = 1 - ramp(t, 9.8, 10.6); if (shown > ends[i]) d.rect(ends[i] + dx, H + 3 + hop, (shown - ends[i]) * out, 3, [BLUE, YELLOW, GREEN, RED, BLUE][i]); }
    if (head > -6 && head < W + 8) { d.rect(head, -5, 1, H + 12, RED); d.rect(head - 2, -8, 5, 3, RED); d.rect(head - 1, -5, 3, 1, RED); }
  };
} };

/** The word comes down in blocks and is stacked again. */
const rebuild: Scene = { id: 'rebuild', secs: 11, start: () => {
  const bits = new Bits(), blocks = CELLS.map((c, i) => ({ ...c, i, low: H - U * (1 + CELLS.filter((o) => o.col === c.col && o.row > c.row).length) })).filter((c) => c.low !== c.y), still = CELLS.filter((c) => !blocks.some((b) => b.x === c.x && b.y === c.y)), landed = new Set<number>();
  // The lowest goes back first, or it would pass through the others.
  const order = [...blocks].sort((a, b) => b.row - a.row || a.col - b.col), every = 4.6 / order.length;
  return (d, t) => {
    const shake = t > 0.5 && t < 1.3 ? Math.round(Math.random() * 2 - 1) : 0; still.forEach((c) => d.rect(c.x + shake, c.y, U, U));
    order.forEach((b, i) => {
      const go = 1.3 + rnd(b.i) * 0.5, s = Math.max(0, t - go), y = Math.min(b.low, b.y + 110 * s * s), bump = y === b.low ? -3 * Math.abs(boing(s - Math.sqrt((b.low - b.y) / 110) - 0.1)) : 0, up = ramp(t, 4.4 + i * every, 4.4 + i * every + 0.55);
      if (y === b.low && !landed.has(b.i)) { landed.add(b.i); for (let n = 0; n < 5; n++) bits.add(b.x + Math.random() * U, b.y + (b.low - b.y) + U, (Math.random() - 0.5) * 40, -Math.random() * 26, GREY, 1, 0.6); }
      const at = up ? b.low + (b.y - b.low) * ease(up) : y + bump, side = up ? Math.sin(up * Math.PI) * (b.col % 2 ? 3 : -3) : shake; d.rect(b.x + side, at, U, U, t > 4.4 + i * every - 0.12 && t < 4.4 + i * every + 0.72 ? HUES[i % 4] : d.ink);
    }); bits.draw(d);
  };
} };

/** The letters are the bars of a level meter, and throw their peaks up. */
const levels: Scene = { id: 'levels', secs: 10, start: () => { const now = [1, 1, 1, 1, 1], caps = Array<number>(14).fill(0); return (d, t) => {
  const on = ramp(t, 0.4, 1.2) * (1 - ramp(t, 8.6, 9.4)), beat = (t * 2) % 1;
  now.forEach((v, n) => { const kick = Math.max(0, 1 - ((beat + n * 0.23) % 1) * 1.5), aim = 1 - on + on * (0.3 + 0.95 * kick * (0.65 + 0.35 * rnd(n + Math.floor(t * 2) * 5))); now[n] = aim > v ? aim : Math.max(aim, v - 0.13); });
  d.word((n) => ({ sy: now[n] }));
  caps.forEach((v, i) => { const cell = CELLS.find((c) => c.col === i)!, high = (H - cell.y) * now[cell.n], top = Math.max(high, v - 1.4); caps[i] = top; if (t > 0.6 && t < 9.4 && top > high + 0.8) d.rect(cell.x, H - top - 4, 7, 2, top > 38 ? RED : top > 26 ? YELLOW : GREEN); });
}; } };

/** Something has got in, and the two Os keep an eye on it. */
const eyes: Scene = { id: 'eyes', secs: 12, start: () => { let x = -12, y = -10, px = 0, py = 0; return (d, t) => {
  const shut = (a: number) => Math.max(0, 1 - Math.abs(t - a) / 0.22), lid = Math.max(shut(0.8), shut(3.4), shut(6.2), shut(6.7), shut(11.2)), awake = t > 0.8 && t < 11.2, sits = t > 7.4 && t < 9.4;
  const gx = sits ? 104 : t >= 9.4 ? 104 + (t - 9.4) * 40 : -10 + t * 15 + Math.sin(t * 2.1) * 20, gy = sits ? 6 : t >= 9.4 ? 6 - (t - 9.4) * 24 : 8 + Math.sin(t * 3.3) * 14; x += (gx - x) * 0.45; y += (gy - y) * 0.45;
  d.word((n) => ({ dy: n === 4 && t > 9.4 && t < 9.7 ? -2 : 0 }));
  for (const [n, left] of [[1, 33], [2, 58]]) { if (awake) { d.rect(left, 8, 8, 24, YELLOW); px = Math.max(0, Math.min(4, 2 + (x - left - 4) / 9)); py = Math.max(9, Math.min(24, 16 + (y - 18) * 0.5)); d.rect(left + px, py, 4, 7, DARK); d.rect(left + px, py + 1, 1, 2, PALE); } if (lid) { d.rect(left, 8, 8, 12 * lid); d.rect(left, 32 - 12 * lid, 8, 12 * lid); } if (n === 2 && t > 7.6 && t < 9.2) d.rect(left, 8, 8, 7); }
  const flap = !sits && Math.floor(t * 14) % 2; d.rect(x, y, 3, 2, RED); d.rect(x - (flap ? 1 : 0), y - (flap ? 2 : 1), 2, flap ? 2 : 1, BLUE); d.rect(x + 2, y - (flap ? 2 : 1), 2, flap ? 2 : 1, BLUE);
}; } };

/* The ones that go all out. They hardly ever come up. */

/** Each letter goes off like a rocket and comes back together. */
const fireworks: Scene = { id: 'fireworks', secs: 12, start: () => {
  const bits = new Bits(), order = [1, 4, 0, 3, 2], went = new Set<number>(), at = (n: number) => 0.9 + order.indexOf(n) * 1.25;
  return (d, t) => {
    BOX.forEach((b, n) => {
      // One after another, then all of them together.
      const twice = t > 8.2, from = twice ? 8.6 : at(n), s = t - from, k = ramp(s, 0, twice ? 2.4 : 2.1), cx = b.x + b.w / 2, cy = (b.y + H) / 2, id = n + (twice ? 5 : 0);
      if (s > -0.5 && s < 0) { const up = 1 + s / 0.5; d.rect(cx - 1, H + 10 - (H + 10 - cy) * up, 2, 4, HUES[id % 4]); d.letter(n, { sy: 1 - 0.18 * up, sx: 1 + 0.08 * up }); return; }
      if (k <= 0 || k >= 1) { d.letter(n); return; }
      if (!went.has(id)) { went.add(id); for (let a = 0; a < 34; a++) { const v = 24 + rnd(a + id * 40) * 46; bits.add(cx, cy, Math.cos(a * 0.37) * v, Math.sin(a * 0.37) * v - 12, HUES[(id + (a % 3 ? 0 : 1)) % 4], a % 3 ? 1 : 2, 0.9 + rnd(a) * 0.8); } }
      const far = Math.sin(Math.PI * k ** 0.45), turn = Math.sin(k * Math.PI) * 0.7 * (n % 2 ? 1 : -1);
      for (const c of CELLS) if (c.n === n) { const ox = c.x + 4 - cx, oy = c.y + 4 - cy, grow = 1 + far * 1.1, x = cx + (ox * Math.cos(turn) - oy * Math.sin(turn)) * grow, y = cy + (ox * Math.sin(turn) + oy * Math.cos(turn)) * grow, half = 4 - far * 1.8; if (far < 0.05) d.rect(c.x, c.y, U, U); else d.span(x - half, y - half, x + half, y + half, k < 0.12 ? HUES[id % 4] : d.ink); }
    }); bits.draw(d, 34);
  };
} };

/** Burning letters. Every pixel takes the heat of the one below it, a little cooler and a little to the side. */
const fire: Scene = { id: 'fire', secs: 11, start: () => {
  const heat = new Float32Array(GW * GH), bits = new Bits();
  return (d, t) => {
    const lit = ramp(t, 0.4, 3) * (W + 10), power = 1 - ramp(t, 8.8, 9.6);
    for (let y = 0; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) { const gx = x - SIDE, gy = y - TOP; if (inside(gx, gy)) heat[y * GW + x] = gx < lit ? (0.45 + Math.random() * 0.7) * power : 0; else heat[y * GW + x] = Math.max(0, heat[(y + 1) * GW + x + Math.floor(Math.random() * 3) - 1] - Math.random() * 0.13); }
    d.word(); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = heat[y * GW + x], gx = x - SIDE, gy = y - TOP; if (v < 0.12) continue; if (!inside(gx, gy)) d.dot(gx, gy, v > 0.62 ? PALE : v > 0.34 ? YELLOW : RED); else if (!inside(gx, gy - 1) || (!inside(gx, gy - 2) && v > 0.7)) d.dot(gx, gy, v > 0.8 ? YELLOW : RED); }
    if (power === 1 && lit > 10 && Math.random() < 0.6) bits.add(Math.random() * Math.min(W, lit), 2, (Math.random() - 0.5) * 12, -22, any([YELLOW, RED]), 1, 1.1); bits.draw(d, -6);
  };
} };

/** Four of them at once. There is not much left. */
const feast = snakes('feast', 14, [{ at: [2, 1, 0], ink: BLUE }, { at: [9 * 100 + 27, 9 * 100 + 26, 9 * 100 + 25], ink: RED }, { at: [6, 7, 8], ink: GREEN }, { at: [9 * 100 + 13, 9 * 100 + 14, 9 * 100 + 15], ink: YELLOW }], 2);

const EVERYDAY = [snake, press, resize, cut, rebuild, levels, eyes], RARE = [fireworks, fire, feast];
export const SCENES = [christmas, snow, spring, summer, leaves, diwali, ...EVERYDAY, ...RARE];

/** Diwali follows the moon, so its days are listed. */
const DIWALI: Record<number, [number, number]> = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26] };
function seasonal(now: Date): Scene {
  const m = now.getMonth() + 1, day = now.getDate(), lamps = DIWALI[now.getFullYear()];
  if (lamps && Math.abs(now.getTime() - new Date(now.getFullYear(), lamps[0] - 1, lamps[1], 12).getTime()) < 3 * 864e5) return diwali;
  if ((m === 12 && day >= 30) || (m === 1 && day <= 3)) return fireworks;
  if (m === 12) return day <= 27 ? christmas : snow;
  if (m <= 2) return snow;
  if (m === 10 && day >= 29) return fire;
  return m <= 5 ? spring : m <= 8 ? summer : leaves;
}

/** What to show on this day, in order: the season first, and again after every two of the rest, which are shuffled. One place in twelve goes to a rare one instead. */
export function playlist(now = new Date()): Scene[] {
  const rest = EVERYDAY.map((s) => ({ s, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ s }) => s);
  return rest.flatMap((s, i) => (i % 2 ? [s] : [seasonal(now), s])).map((s) => (Math.random() < 1 / 12 ? any(RARE) : s));
}
