/** Reads the pictures of Xvid and DivX films (MPEG-4 part 2, simple and advanced simple). The code tables come from the standard. */

/* Reading bits */
export interface Table { max: number; at: Int16Array; codes: [number, number][] }
const table = (codes: [number, number][]): Table => { const max = Math.max(...codes.map((c) => c[1])), at = new Int16Array(1 << max).fill(-1); codes.forEach(([c, n], i) => { if (n) at.fill((i << 4) | n, c << (max - n), (c + 1) << (max - n)); }); return { max, at, codes }; };
export class Bits {
  p = 0; end: number; d: Uint8Array; constructor(d: Uint8Array) { this.d = d; this.end = d.length * 8; }
  peek(n: number, p = this.p) { const { d } = this, i = p >> 3, v = (((d[i] ?? 0) << 24) | ((d[i + 1] ?? 0) << 16) | ((d[i + 2] ?? 0) << 8) | (d[i + 3] ?? 0)) >>> 0; return n ? ((v << (p & 7)) >>> 0) >>> (32 - n) : 0; }
  get(n: number) { const v = this.peek(n); this.p += n; if (this.p > this.end + 32) throw new Error('A picture is cut off'); return v; }
  mark() { this.get(1); }
  code(t: Table) { const v = t.at[this.peek(t.max)]; if (v < 0) throw new Error('A picture is damaged'); this.p += v & 15; if (this.p > this.end) throw new Error('A picture is cut off'); return v >> 4; }
  /** A long number for what the tables have no code for. */
  long() { return (this.get(12) << 20) >> 20; }
  /** Leaves the current byte and says how many MBs were done, if a new packet starts here. */
  packet(zeros: number) { const k = 8 - (this.p & 7); if (this.peek(k) !== (1 << (k - 1)) - 1) return false; const q = this.p + k; for (let i = 0; i < zeros; i += 8) if (this.peek(Math.min(8, zeros - i), q + i)) return false; if (!this.peek(1, q + zeros) || q + zeros >= this.end) return false; this.p = q + zeros + 1; return true; }
  /** Goes on to the next packet after a fault. */
  seek(zeros: number) { for (let q = (this.p + 7) & ~7; q + zeros < this.end; q += 8) { if (this.peek(16, q)) continue; let k = 16; while (k < zeros && !this.peek(1, q + k)) k++; if (k === zeros && this.peek(1, q + k)) { this.p = q + zeros + 1; return true; } } return false; }
}

const pairs = (s: string): [number, number][] => s.split(' ').map((x) => { const [a, b] = x.split('/'); return [parseInt(a, 16), Number(b)]; }), nums = (s: string) => s.split(' ').flatMap((x) => { const [v, n = '1'] = x.split('*'), m = v.split('-').map(Number); return m.length > 1 ? Array.from({ length: m[1] - m[0] + 1 }, (_, i) => m[0] + i) : Array<number>(Number(n)).fill(m[0]); });
export const T = {
  dcY: table(pairs('3/3 3/2 2/2 2/3 1/3 1/4 1/5 1/6 1/7 1/8 1/9 1/10 1/11')), dcC: table(pairs('3/2 2/2 1/2 1/3 1/4 1/5 1/6 1/7 1/8 1/9 1/10 1/11 1/12')),
  kindI: table(pairs('1/1 1/3 2/3 3/3 1/4 1/6 2/6 3/6 1/9')), kindP: table(pairs('1/1 3/4 2/4 5/6 3/5 4/8 3/8 3/7 3/3 7/7 6/7 5/9 4/6 4/9 3/9 2/9 2/3 5/7 4/7 5/8 1/9 0/0 0/0 0/0 2/11 c/13 e/13 f/13')),
  which: table(pairs('3/4 5/5 4/5 9/4 3/5 7/4 2/6 b/4 2/5 3/6 5/4 a/4 4/4 8/4 6/4 3/2')), kindB: table(pairs('1/1 1/2 1/3 1/4')), length: table(pairs('0/2 2/3 3/3 4/3 5/3 6/3 e/4 1e/5 3e/6 7e/7 fe/8 1fe/9 3fe/10 7fe/11 ffe/12')),
  move: table(pairs('1/1 1/2 1/3 1/4 3/6 5/7 4/7 3/7 b/9 a/9 9/9 11/10 10/10 f/10 e/10 d/10 c/10 b/10 a/10 9/10 8/10 7/10 6/10 5/10 4/10 7/11 6/11 5/11 4/11 3/11 2/11 3/12 2/12')),
};
interface Runs { t: Table; run: number[]; level: number[]; last: number; /** The highest level for a run and the longest run for a level, for those that are not the last and those that are. */ top: number[][]; far: number[][] }
const runs = (codes: string, run: string, level: string, last: number): Runs => { const r = nums(run), l = nums(level), top = [[], []] as number[][], far = [[], []] as number[][]; r.forEach((x, i) => { const k = i >= last ? 1 : 0; top[k][x] = Math.max(top[k][x] ?? 0, l[i]); far[k][l[i]] = Math.max(far[k][l[i]] ?? 0, x); }); return { t: table(pairs(codes)), run: r, level: l, last, top, far }; };
export const INTER = runs('2/2 f/4 15/6 17/7 1f/8 25/9 24/9 21/10 20/10 7/11 6/11 20/11 6/3 14/6 1e/8 f/10 21/11 50/12 e/4 1d/8 e/10 51/12 d/5 23/9 d/10 c/5 22/9 52/12 b/5 c/10 53/12 13/6 b/10 54/12 12/6 a/10 11/6 9/10 10/6 8/10 16/7 55/12 15/7 14/7 1c/8 1b/8 21/9 20/9 1f/9 1e/9 1d/9 1c/9 1b/9 1a/9 22/11 23/11 56/12 57/12 7/4 19/9 5/11 f/6 4/11 e/6 d/6 c/6 13/7 12/7 11/7 10/7 1a/8 19/8 18/8 17/8 16/8 15/8 14/8 13/8 18/9 17/9 16/9 15/9 14/9 13/9 12/9 11/9 7/10 6/10 5/10 4/10 24/11 25/11 26/11 27/11 58/12 59/12 5a/12 5b/12 5c/12 5d/12 5e/12 5f/12 3/7', '0*12 1*6 2*4 3*3 4*3 5*3 6*3 7*2 8*2 9*2 10*2 11-26 0*3 1*2 2-40', '1-12 1-6 1-4 1-3 1-3 1-3 1-3 1-2 1-2 1-2 1-2 1*16 1-3 1-2 1*39', 58);
export const INTRA = runs('2/2 6/3 f/4 d/5 c/5 15/6 13/6 12/6 17/7 1f/8 1e/8 1d/8 25/9 24/9 23/9 21/9 21/10 20/10 f/10 e/10 7/11 6/11 20/11 21/11 50/12 51/12 52/12 e/4 14/6 16/7 1c/8 20/9 1f/9 d/10 22/11 53/12 55/12 b/5 15/7 1e/9 c/10 56/12 11/6 1b/8 1d/9 b/10 10/6 22/9 a/10 d/6 1c/9 8/10 12/7 1b/9 54/12 14/7 1a/9 57/12 19/8 9/10 18/8 23/11 17/8 19/9 18/9 7/10 58/12 7/4 c/6 16/8 17/9 6/10 5/11 4/11 59/12 f/6 16/9 5/10 e/6 4/10 11/7 24/11 10/7 25/11 13/7 5a/12 15/8 5b/12 14/8 13/8 1a/8 15/9 14/9 13/9 12/9 11/9 26/11 27/11 5c/12 5d/12 5e/12 5f/12 3/7', '0*27 1*10 2*5 3*4 4*3 5*3 6*3 7*3 8*2 9*2 10-14 0*8 1*3 2*2 3*2 4*2 5*2 6*2 7-20', '1-27 1-10 1-5 1-4 1-3 1-3 1-3 1-3 1-2 1-2 1*5 1-8 1-3 1-2 1-2 1-2 1-2 1-2 1*14', 67);
const ZIGZAG = nums('0 1 8 16 9 2 3 10 17 24 32 25 18 11 4 5 12 19 26 33 40 48 41 34 27 20 13 6 7 14 21 28 35 42 49 56 57 50 43 36 29 22 15 23 30 37 44 51 58 59 52 45 38 31 39 46 53 60 61 54 47 55 62 63'), ACROSS = nums('0 1 2 3 8 9 16 17 10 11 4 5 6 7 15 14 13 12 19 18 24 25 32 33 26 27 20 21 22 23 28 29 30 31 34 35 40 41 48 49 42 43 36 37 38 39 44 45 46 47 50 51 56 57 58 59 52 53 54 55 60 61 62 63'), DOWN = nums('0 8 16 24 1 9 2 10 17 25 32 40 48 56 57 49 41 33 26 18 3 11 4 12 19 27 34 42 50 58 35 43 51 59 20 28 5 13 6 14 21 29 36 44 52 60 37 45 53 61 22 30 7 15 23 31 38 46 54 62 39 47 55 63');
const OWN = nums('8 17 18 19 21 23 25 27 17 18 19 21 23 25 27 28 20 21 22 23 24 26 28 30 21 22 23 24 26 28 30 32 22 23 24 26 28 30 32 35 23 24 26 28 30 32 35 38 25 26 28 30 32 35 38 41 27 28 30 32 35 38 41 45'), MOVED = nums('16 17 18 19 20 21 22 23 17 18 19 20 21 22 23 24 18 19 20 21 22 23 24 25 19 20 21 22 23 24 26 27 20 21 22 23 25 26 27 28 21 22 23 24 26 27 28 30 22 23 24 26 27 28 30 31 23 24 25 27 28 30 31 33');
const STEP_Y = nums('0 8*4 10 12 14 16-32 34 36 38 40 42 44 46'), STEP_C = nums('0 8*4 9 9 10 10 11 11 12 12 13 13 14 14 15 15 16 16 17 17 18 18 19-25'), ROUND = nums('0*3 1*5 0*6 1*2'), BELOW = [99, 13, 15, 17, 19, 21, 23, 0], CHANGE = [-1, -2, 1, 2];
const half = (v: number) => (v >> 1) | (v & 1), quarter = (sum: number) => ROUND[sum & 15] + (sum >> 3), div = (a: number, b: number) => { const s = a < 0 !== b < 0 ? -1 : 1; return s * Math.floor((Math.abs(a) + (Math.abs(b) >> 1)) / Math.abs(b)); }, mid = (a: number, b: number, c: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));

/* What the film says about itself */
export interface Plan { w: number; h: number; par: number; ticks: number; laced: boolean; sprite: number; points: number; fine: number; mpeg: boolean; own: number[]; moved: number[]; quarter: boolean; packets: boolean }
export function planOf(b: Bits): Plan {
  b.get(1); b.get(8); let ver = 1; if (b.get(1)) { ver = b.get(4); b.get(3); } let par = 1; const ar = b.get(4); if (ar === 15) { const x = b.get(8), y = b.get(8); if (x && y) par = x / y; } else par = [1, 1, 12 / 11, 10 / 11, 16 / 11, 40 / 33][ar] ?? 1;
  if (b.get(1)) { b.get(3); if (b.get(1)) for (let i = 0; i < 79; i += 16) b.get(Math.min(16, 79 - i)); } if (b.get(2)) throw new Error('its pictures have a shape of their own'); b.mark(); const ticks = b.get(16) || 1; b.mark(); if (b.get(1)) b.get(Math.max(1, 32 - Math.clz32(ticks - 1)));
  b.mark(); const w = b.get(13); b.mark(); const h = b.get(13); b.mark(); const laced = !!b.get(1); b.get(1); const sprite = b.get(ver === 1 ? 1 : 2); if (sprite === 1) throw new Error('its pictures are made of a still background'); let points = 0, fine = 0; if (sprite) { points = b.get(6); fine = b.get(2); if (b.get(1) || points > 3) throw new Error('its camera moves are of an unknown kind'); } if (b.get(1)) throw new Error('its colours are deeper than 8 bits');
  const mpeg = !!b.get(1), matrix = (plain: number[]) => { if (!b.get(1)) return plain; const m = Array<number>(64); let last = 0, i = 0; for (; i < 64; i++) { const v = b.get(8); if (!v) break; m[ZIGZAG[i]] = last = v; } for (; i < 64; i++) m[ZIGZAG[i]] = last; return m; }; const own = mpeg ? matrix(OWN) : OWN, moved = mpeg ? matrix(MOVED) : MOVED, quarter_ = ver !== 1 && !!b.get(1);
  if (!b.get(1)) throw new Error('it is written in an unusual way'); const packets = !b.get(1); if (b.get(1)) throw new Error('its pictures are split into parts'); if (ver !== 1 && (b.get(1) || b.get(1))) throw new Error('it is written in an unusual way'); if (!w || !h) throw new Error('it has no size'); return { w, h, par, ticks, laced, sprite, points, fine, mpeg, own, moved, quarter: quarter_, packets };
}
/** Where the parts of the data start, each with its kind. */
export function* partsOf(d: Uint8Array) { for (let i = 0; i + 3 < d.length; i++) if (!d[i] && !d[i + 1] && d[i + 2] === 1) { yield { kind: d[i + 3], at: i + 4 }; i += 3; } }

/* Pictures */
const SKIP = 1, OWNED = 2, FIELDS = 4;
interface Pic { y: Uint8Array; u: Uint8Array; v: Uint8Array; /** Four moves for each square of 16. */ mv: Int16Array; how: Uint8Array; pair: Int16Array; side: Uint8Array }
const COS = Float64Array.from({ length: 64 }, (_, i) => (i >> 3 ? 0.5 : Math.SQRT1_2 / 2) * Math.cos(((2 * (i & 7) + 1) * (i >> 3) * Math.PI) / 16)), tmp = new Float64Array(64);
function idct(c: Int32Array) {
  let only = true; for (let i = 1; i < 64; i++) if (c[i]) { only = false; break; } if (only) { c.fill(Math.floor(c[0] / 8 + 0.5)); return; }
  for (let r = 0; r < 64; r += 8) { if (!(c[r] | c[r + 1] | c[r + 2] | c[r + 3] | c[r + 4] | c[r + 5] | c[r + 6] | c[r + 7])) { tmp.fill(0, r, r + 8); continue; } for (let x = 0; x < 4; x++) { const e = c[r] * COS[x] + c[r + 2] * COS[16 + x] + c[r + 4] * COS[32 + x] + c[r + 6] * COS[48 + x], o = c[r + 1] * COS[8 + x] + c[r + 3] * COS[24 + x] + c[r + 5] * COS[40 + x] + c[r + 7] * COS[56 + x]; tmp[r + x] = e + o; tmp[r + 7 - x] = e - o; } }
  for (let k = 0; k < 8; k++) for (let x = 0; x < 4; x++) { const e = tmp[k] * COS[x] + tmp[16 + k] * COS[16 + x] + tmp[32 + k] * COS[32 + x] + tmp[48 + k] * COS[48 + x], o = tmp[8 + k] * COS[8 + x] + tmp[24 + k] * COS[24 + x] + tmp[40 + k] * COS[40 + x] + tmp[56 + k] * COS[56 + x]; c[x * 8 + k] = Math.floor(e + o + 0.5); c[(7 - x) * 8 + k] = Math.floor(e - o + 0.5); }
}
const patch = new Uint8Array(17 * 17), mixed = new Uint8Array(17 * 17), clip = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
/** Copies a piece of a picture. Outside the picture its edge goes on; for every second line that is the edge of the whole picture. */
function cut(s: Uint8Array, base: number, stride: number, W: number, H: number, x: number, y: number, w: number, h: number) { if (x >= 0 && y >= 0 && x + w <= W && y + h <= H) for (let j = 0; j < h; j++) { const p = base + (y + j) * stride + x; for (let i = 0; i < w; i++) patch[j * 17 + i] = s[p + i]; } else for (let j = 0; j < h; j++) { const p = stride > W ? Math.max(0, Math.min(2 * H - 1, 2 * (y + j) + base / W)) * W : base + Math.max(0, Math.min(H - 1, y + j)) * stride; for (let i = 0; i < w; i++) patch[j * 17 + i] = s[p + Math.max(0, Math.min(W - 1, x + i))]; } }
/** One moved piece in steps of half a point, blended into what is there already for the second direction. */
function halfway(o: Uint8Array, op: number, os: number, both: boolean, s: Uint8Array, base: number, stride: number, W: number, H: number, x: number, y: number, w: number, h: number, r: number) {
  const fx = x & 1, fy = y & 1; cut(s, base, stride, W, H, x >> 1, y >> 1, w + fx, h + fy);
  for (let j = 0; j < h; j++) for (let i = 0, p = j * 17, q = op + j * os; i < w; i++, p++, q++) { const v = fx ? (fy ? (patch[p] + patch[p + 1] + patch[p + 17] + patch[p + 18] + 2 - r) >> 2 : (patch[p] + patch[p + 1] + 1 - r) >> 1) : fy ? (patch[p] + patch[p + 17] + 1 - r) >> 1 : patch[p]; o[q] = both ? (o[q] + v + 1) >> 1 : v; }
}
/** The same in steps of a quarter, with a longer filter that is mirrored at the edges of the piece. */
function fourths(o: Uint8Array, op: number, os: number, both: boolean, s: Uint8Array, base: number, stride: number, W: number, H: number, x: number, y: number, w: number, h: number, r: number) {
  const fx = x & 3, fy = y & 3; cut(s, base, stride, W, H, x >> 2, y >> 2, w + (fx ? 1 : 0), h + (fy ? 1 : 0)); let a: Uint8Array = patch, b: Uint8Array = mixed;
  const pass = (f: number, by: number, n: number, line: number, lines: number) => { const at = (k: number) => (k < 0 ? -1 - k : k > n ? 2 * n + 1 - k : k) * by; for (let i = 0; i < n; i++) { const i0 = i * by, i1 = i0 + by, h1 = at(i - 1), h2 = at(i + 2), g1 = at(i - 2), g2 = at(i + 3), e1 = at(i - 3), e2 = at(i + 4); for (let l = 0, p = 0; l < lines; l++, p += line) { const v = clip(((a[p + i0] + a[p + i1]) * 20 - (a[p + h1] + a[p + h2]) * 6 + (a[p + g1] + a[p + g2]) * 3 - a[p + e1] - a[p + e2] + 16 - r) >> 5); b[p + i0] = f === 2 ? v : (v + a[p + (f === 1 ? i0 : i1)] + 1 - r) >> 1; } } [a, b] = [b, a]; };
  if (fx) pass(fx, 1, w, 17, h + (fy ? 1 : 0)); if (fy) pass(fy, 17, h, 1, w); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = a[j * 17 + i], q = op + j * os + i; o[q] = both ? (o[q] + v + 1) >> 1 : v; }
}

export interface Film4 { w: number; h: number; data: Uint8Array }
export class Xvid {
  plan?: Plan; private W = 0; private H = 0; private mbs = 0; private cols = 0; private older?: Pic; private newer?: Pic; private held = false; private bad = false; private spare: Pic[] = [];
  /** Early DivX 5 leaves a mark out and counts camera moves in smaller steps. Early Xvid always says which way the lines of a square lie. */
  private early = false; private talks = false; private faults = 0;
  private base = 0; private lastBase = 0; private lastTime = 0; private pp = 0; private pb = 0; private ppf = 0; private pbf = 0; private frame = 0; private crowded = false;
  // One picture's worth of notes
  private b!: Bits; private cur!: Pic; private type = 0; private q = 1; private r = 0; private thr = 0; private ff = 1; private fb = 1; private top = false; private alt = false; private start = 0; private pack = 1; private owned = new Uint16Array(0); private qs = new Uint8Array(0); private dc = new Int16Array(0); private ac = new Int16Array(0); private before = new Int32Array(8);
  private off = [0, 0, 0, 0]; private slope = [0, 0, 0, 0]; private shift = 0; private c = new Int32Array(64); private guess = new Uint8Array(384); private mv = new Int32Array(16); private sel = [0, 0, 0, 0]; private px = 0; private py = 0;

  setup(d: Uint8Array) { for (const p of partsOf(d)) if (p.kind >= 0x20 && p.kind < 0x30) this.use(planOf(new Bits(d.subarray(p.at)))); }
  use(plan: Plan) { const same = this.plan && this.plan.w === plan.w && this.plan.h === plan.h; this.plan = plan; if (same) return; this.cols = (plan.w + 15) >> 4; this.W = this.cols * 16; this.H = ((plan.h + 15) >> 4) * 16; this.mbs = (this.W * this.H) >> 8; this.older = this.newer = undefined; this.spare = []; this.held = false; this.owned = new Uint16Array(this.mbs); this.qs = new Uint8Array(this.mbs); this.dc = new Int16Array(this.mbs * 6); this.ac = new Int16Array(this.mbs * 84); }
  private fresh(): Pic { const s = this.spare.pop(); if (s) { s.how.fill(0); return s; } const n = this.W * this.H; return { y: new Uint8Array(n), u: new Uint8Array(n >> 2).fill(128), v: new Uint8Array(n >> 2).fill(128), mv: new Int16Array(this.mbs * 8), how: new Uint8Array(this.mbs), pair: new Int16Array(this.mbs * 4), side: new Uint8Array(this.mbs) }; }
  private give(p: Pic): Film4 { const { w, h } = this.plan!, cw = (w + 1) >> 1, ch = (h + 1) >> 1, data = new Uint8Array(w * h + cw * ch * 2); let o = 0; for (const [s, W, a, b] of [[p.y, this.W, w, h], [p.u, this.W >> 1, cw, ch], [p.v, this.W >> 1, cw, ch]] as const) for (let y = 0; y < b; y++, o += a) data.set(s.subarray(y * W, y * W + a), o); return { w, h, data }; }

  /** Takes one piece of the file and gives the pictures that can be shown now, in order. */
  feed(d: Uint8Array): Film4[] {
    const out: Film4[] = []; let count = 0;
    for (const p of partsOf(d)) { if (p.kind === 0xb2) this.madeBy(d.subarray(p.at, p.at + 24)); else if (p.kind >= 0x20 && p.kind < 0x30) { try { this.use(planOf(new Bits(d.subarray(p.at)))); } catch (e) { if (!this.plan) throw e; } } else if (p.kind === 0xb6 && this.plan) { count++; let end = d.length; for (const n of partsOf(d.subarray(p.at))) { end = p.at + n.at - 4; break; } this.picture(new Bits(d.subarray(p.at, end)), out, count); } }
    this.crowded = count > 1; return out;
  }
  private madeBy(d: Uint8Array) { const m = /^DivX(\d+)(?:Build|b)(\d+)/.exec(String.fromCharCode(...d)); if (m) this.early = m[1] === '500' && m[2] === '413'; }
  flush(): Film4[] { const l = this.held && this.newer ? [this.give(this.newer)] : []; this.held = false; return l; }

  private picture(b: Bits, out: Film4[], count: number) {
    const pl = this.plan!, type = (this.type = b.get(2)); let secs = 0; while (b.get(1)) secs++; b.mark(); const inc = b.get(Math.max(1, 32 - Math.clz32(pl.ticks - 1))); b.mark();
    if (type !== 2) { this.lastBase = this.base; this.base += secs; const time = this.base * pl.ticks + inc; this.pp = time - this.lastTime; this.lastTime = time; } else { const time = (this.lastBase + secs) * pl.ticks + inc; this.pb = this.pp - (this.lastTime - time); if (this.pp <= this.pb || this.pb <= 0) { this.pp = 2; this.pb = 1; } this.frame ||= this.pb; const near = (v: number) => Math.round(v / this.frame), from = this.lastTime - this.pp; this.ppf = (near(this.lastTime) - near(from)) * 2; this.pbf = (near(time) - near(from)) * 2; if (this.ppf <= this.pbf || this.pbf <= 1) { this.ppf = 4; this.pbf = 2; } }
    // A picture without content repeats the last one. After a piece with two pictures it only fills the gap.
    if (!b.get(1)) { if (!this.newer || (count === 1 && this.crowded)) return; if (this.held) out.push(this.give(this.newer)); this.held = true; return; }
    if (type === 1 || (type === 3 && pl.sprite === 2)) this.r = b.get(1); else this.r = 0; this.thr = BELOW[b.get(3)]; this.top = this.alt = false; if (pl.laced) { this.top = !!b.get(1); this.alt = !!b.get(1); } if (type === 3) this.camera(b); this.q = Math.max(1, b.get(5)); this.ff = this.fb = 1; if (type) this.ff = b.get(3) || 1; if (type === 2) this.fb = b.get(3) || 1;
    if (type === 2 ? !this.older || !this.newer : type && !this.newer) { if (type === 2 && this.newer) out.push(this.give(this.newer)); return; }
    const cur = (this.cur = this.fresh()), { p, end } = b, { q } = this, read = () => { b.p = p; b.end = end; this.q = q; cur.how.fill(0); this.faults = 0; this.squares(b); return !this.faults; }; if (!read() && pl.laced && type === 1) { this.talks = !this.talks; if (!read()) { this.talks = !this.talks; read(); } } if (type === 2) { out.push(this.give(cur)); this.spare.push(cur); return; } if (this.held && this.newer) out.push(this.give(this.newer)); if (this.older) this.spare.push(this.older); this.older = this.newer; this.newer = cur; this.held = true;
  }

  /** All squares of 16 of one picture. */
  squares(b: Bits) {
    this.b = b; this.owned.fill(0); this.pack = 1; this.start = 0; this.before.fill(0); const zeros = this.type === 0 ? 16 : this.type === 2 ? Math.max(this.ff, this.fb, 2) + 15 : this.ff + 15, many = Math.max(1, 32 - Math.clz32(this.mbs - 1)); let n = 0;
    const head = () => { const at = b.get(many), q = b.get(5); if (q) this.q = q; if (b.get(1)) { while (b.get(1)); b.mark(); b.get(Math.max(1, 32 - Math.clz32(this.plan!.ticks - 1))); b.mark(); b.get(2); b.get(3); if (this.type === 3) this.camera(b); if (this.type) b.get(3); if (this.type === 2) b.get(3); } this.pack++; this.before.fill(0); return at; };
    while (n < this.mbs) {
      try { this.square(n); n++; if (n < this.mbs && this.plan!.packets && b.packet(zeros)) { const at = head(); if (at !== n) { if (at < n || at >= this.mbs) throw new Error('A packet is damaged'); this.copy(n, at); n = at; } this.start = n; } }
      catch (e) { this.faults++; if (!this.bad) { this.bad = true; console.warn('Part of a picture is damaged', e); } let to = this.mbs; while (this.plan!.packets && b.seek(zeros)) { let at = 0; try { at = head(); } catch { continue; } if (at > n && at < this.mbs) { to = at; break; } } this.copy(n, to); n = to; this.start = n; }
    }
  }
  /** Where nothing could be read the last picture stays. */
  private copy(from: number, to: number) { const ref = this.newer; for (let n = from; n < to; n++) { this.cur.mv.fill(0, n * 8, n * 8 + 8); this.cur.how[n] = 0; if (!ref) continue; const x = (n % this.cols) * 16, y = Math.floor(n / this.cols) * 16; for (let j = 0; j < 16; j++) { const p = (y + j) * this.W + x; this.cur.y.set(ref.y.subarray(p, p + 16), p); } for (let j = 0; j < 8; j++) { const p = ((y >> 1) + j) * (this.W >> 1) + (x >> 1); this.cur.u.set(ref.u.subarray(p, p + 8), p); this.cur.v.set(ref.v.subarray(p, p + 8), p); } } }

  private square(n: number) {
    const { b, cur, type } = this, pl = this.plan!; let cbp = 0, own = type === 0, change = false, dctF = false; this.px = n % this.cols; this.py = Math.floor(n / this.cols);
    if (type === 2) return this.between(n);
    if (!own) {
      if (b.get(1)) { if (type === 3) { this.warp(); this.amv(n); this.put(n, 0, false); } else { cur.mv.fill(0, n * 8, n * 8 + 8); cur.how[n] = SKIP; this.mv.fill(0, 0, 8); this.whole(0, this.newer!, false); this.put(n, 0, false); } return; }
      let k = b.code(T.kindP); while (k === 20) { if (b.get(1)) { cur.mv.fill(0, n * 8, n * 8 + 8); cur.how[n] = SKIP; this.mv.fill(0, 0, 8); this.whole(0, this.newer!, false); this.put(n, 0, false); return; } k = b.code(T.kindP); } own = !!(k & 4); change = !!(k & 8); const four = !!(k & 16); cbp = k & 3;
      if (!own) {
        const cam = type === 3 && !four && !!b.get(1); cbp |= (b.code(T.which) ^ 15) << 2; if (change) this.q = Math.max(1, Math.min(31, this.q + CHANGE[b.get(2)])); if (pl.laced && (cbp || this.talks)) dctF = !!b.get(1); const m = this.mv;
        if (four) { for (let i = 0; i < 4; i++) { const [x, y] = this.expect(n, i); m[i * 2] = this.move(x, this.ff); m[i * 2 + 1] = this.move(y, this.ff); cur.mv[n * 8 + i * 2] = m[i * 2]; cur.mv[n * 8 + i * 2 + 1] = m[i * 2 + 1]; } this.parts(0, this.newer!, false); }
        else if (cam) { this.warp(); this.amv(n); }
        else if (pl.laced && b.get(1)) { this.sel[0] = b.get(1); this.sel[1] = b.get(1); const [x, y] = this.expect(n, 0); for (let i = 0; i < 2; i++) { m[i * 2] = this.move(x, this.ff); m[i * 2 + 1] = this.move(Math.trunc(y / 2), this.ff); } cur.pair.set(m.subarray(0, 4), n * 4); cur.side[n] = this.sel[0] | (this.sel[1] << 1); cur.how[n] = FIELDS; const sx = half(m[0] + m[2]), sy = m[1] + m[3]; for (let i = 0; i < 4; i++) { cur.mv[n * 8 + i * 2] = sx; cur.mv[n * 8 + i * 2 + 1] = sy; } this.fields(0, this.newer!, false); }
        else { const [x, y] = this.expect(n, 0); m[0] = this.move(x, this.ff); m[1] = this.move(y, this.ff); for (let i = 0; i < 4; i++) { cur.mv[n * 8 + i * 2] = m[0]; cur.mv[n * 8 + i * 2 + 1] = m[1]; } this.whole(0, this.newer!, false); }
        this.put(n, cbp, dctF); return;
      }
    } else { let k = b.code(T.kindI); while (k === 8) k = b.code(T.kindI); cbp = k & 3; change = !!(k & 4); }
    // A picture of its own
    const guess = !!b.get(1); cbp |= b.code(T.which) << 2; const plainDc = this.q < this.thr; if (change) this.q = Math.max(1, Math.min(31, this.q + CHANGE[b.get(2)])); if (pl.laced) dctF = !!b.get(1);
    cur.mv.fill(0, n * 8, n * 8 + 8); cur.how[n] = OWNED; this.owned[n] = this.pack; this.qs[n] = this.q; for (let i = 0; i < 6; i++) { this.alone(n, i, !!(cbp & (32 >> i)), guess, plainDc); this.store(i, dctF, false); }
  }

  /** Middle one of the three neighbours' moves. */
  private expect(n: number, i: number): [number, number] {
    const m = this.cur.mv, { cols, px } = this, see = (d: number, ok: boolean, k: number) => (ok && n + d >= this.start && n + d >= 0 ? (n + d) * 8 + k * 2 : -1);
    const a = i & 1 ? n * 8 + (i - 1) * 2 : see(-1, px > 0, i + 1), b = i > 1 ? n * 8 + (i - 2) * 2 : see(-cols, true, i + 2), c = i > 1 ? n * 8 + (i === 2 ? 2 : 0) : see(1 - cols, px < cols - 1, 2), l = [a, i === 3 ? n * 8 + 2 : b, c].filter((x) => x >= 0); if (!l.length) return [0, 0]; if (l.length === 1) return [m[l[0]], m[l[0] + 1]];
    const at = (k: number, j: number) => (l[k] === undefined ? 0 : m[l[k] + j]); return [mid(at(0, 0), at(1, 0), at(2, 0)), mid(at(0, 1), at(1, 1), at(2, 1))];
  }
  private move(from: number, f: number) { const { b } = this; let v = b.code(T.move); if (v) { const neg = b.get(1); if (f > 1) v = (((v - 1) << (f - 1)) | b.get(f - 1)) + 1; if (neg) v = -v; } const s = 27 - f; return ((from + v) << s) >> s; }

  /** A square of a picture that lies between two others. */
  private between(n: number) {
    const { b, before: l, mv: m } = this, pl = this.plan!, next = this.newer!; if (!this.px) l.fill(0); if (next.how[n] & SKIP) { m.fill(0, 0, 2); this.whole(0, this.older!, false); this.put(n, 0, false); return; }
    let kind = 0, cbp = 0, dx = 0, dy = 0, fields = false, dctF = false; const still = b.get(1); if (!still) { const none = b.get(1); kind = b.code(T.kindB); cbp = none ? 0 : b.get(6); if (kind && cbp && b.get(1)) this.q = Math.max(1, Math.min(31, this.q + (b.get(1) ? 2 : -2))); if (pl.laced) { if (cbp) dctF = !!b.get(1); if (kind && b.get(1)) { fields = true; if (kind !== 2) { this.sel[0] = b.get(1); this.sel[1] = b.get(1); } if (kind !== 3) { this.sel[2] = b.get(1); this.sel[3] = b.get(1); } } } }
    if (kind) for (let dir = 0; dir < 2; dir++) {
      if (dir ? kind === 3 : kind === 2) continue; const f = dir ? this.fb : this.ff, o = dir * 4, k = dir * 8, both = dir === 1 && kind === 1, ref = dir ? next : this.older!;
      if (fields) { for (let i = 0; i < 2; i++) { m[k + i * 2] = l[o + i * 2] = this.move(l[o + i * 2], f); m[k + i * 2 + 1] = this.move(Math.trunc(l[o + i * 2 + 1] / 2), f); l[o + i * 2 + 1] = m[k + i * 2 + 1] * 2; } this.fields(dir, ref, both); }
      else { m[k] = l[o] = l[o + 2] = this.move(l[o], f); m[k + 1] = l[o + 1] = l[o + 3] = this.move(l[o + 1], f); this.whole(dir, ref, both); }
    } else {
      if (!still) { dx = this.move(0, 1); dy = this.move(0, 1); }
      if (next.how[n] & FIELDS) { for (let i = 0; i < 2; i++) { const s = (next.side[n] >> i) & 1, by = this.top ? i - s : s - i, tp = this.ppf + by, tb = this.pbf + by; this.sel[i] = s; this.sel[2 + i] = i; for (let j = 0; j < 2; j++) { const p = next.pair[n * 4 + i * 2 + j], d = j ? dy : dx, v = Math.trunc((p * tb) / tp) + d; m[i * 2 + j] = v; m[8 + i * 2 + j] = d ? v - p : Math.trunc((p * (tb - tp)) / tp); } } this.fields(0, this.older!, false); this.fields(1, next, true); }
      else { for (let i = 0; i < 8; i++) { const p = next.mv[n * 8 + i], d = i & 1 ? dy : dx, v = Math.trunc((p * this.pb) / this.pp) + d; m[i] = v; m[8 + i] = d ? v - p : Math.trunc((p * (this.pb - this.pp)) / this.pp); } this.parts(0, this.older!, false); this.parts(1, next, true); }
    }
    this.put(n, cbp, dctF);
  }

  /* Moving */
  private chroma(ref: Pic, x: number, y: number, both: boolean) { const { W, H, px, py, r, guess } = this; halfway(guess, 256, 8, both, ref.u, 0, W >> 1, W >> 1, H >> 1, px * 16 + x, py * 16 + y, 8, 8, r); halfway(guess, 320, 8, both, ref.v, 0, W >> 1, W >> 1, H >> 1, px * 16 + x, py * 16 + y, 8, 8, r); }
  private whole(dir: number, ref: Pic, both: boolean) { const { W, H, px, py, r, guess, mv } = this, x = mv[dir * 8], y = mv[dir * 8 + 1]; if (this.plan!.quarter) { fourths(guess, 0, 16, both, ref.y, 0, W, W, H, px * 64 + x, py * 64 + y, 16, 16, r); this.chroma(ref, half(Math.trunc(x / 2)), half(Math.trunc(y / 2)), both); } else { halfway(guess, 0, 16, both, ref.y, 0, W, W, H, px * 32 + x, py * 32 + y, 16, 16, r); this.chroma(ref, half(x), half(y), both); } }
  private parts(dir: number, ref: Pic, both: boolean) { const { W, H, px, py, r, guess, mv } = this, qp = this.plan!.quarter; let sx = 0, sy = 0; for (let i = 0; i < 4; i++) { const x = mv[dir * 8 + i * 2], y = mv[dir * 8 + i * 2 + 1], ox = px * 16 + (i & 1) * 8, oy = py * 16 + (i >> 1) * 8, o = (i & 1) * 8 + (i >> 1) * 128; if (qp) { fourths(guess, o, 16, both, ref.y, 0, W, W, H, ox * 4 + x, oy * 4 + y, 8, 8, r); sx += Math.trunc(x / 2); sy += Math.trunc(y / 2); } else { halfway(guess, o, 16, both, ref.y, 0, W, W, H, ox * 2 + x, oy * 2 + y, 8, 8, r); sx += x; sy += y; } } this.chroma(ref, quarter(sx), quarter(sy), both); }
  private fields(dir: number, ref: Pic, both: boolean) {
    const { W, H, px, py, r, guess, mv } = this, qp = this.plan!.quarter;
    for (let i = 0; i < 2; i++) { const x = mv[dir * 8 + i * 2], y = mv[dir * 8 + i * 2 + 1], s = this.sel[dir * 2 + i]; if (qp) fourths(guess, i * 16, 32, both, ref.y, s * W, W * 2, W, H >> 1, px * 64 + x, py * 32 + y, 16, 8, r); else halfway(guess, i * 16, 32, both, ref.y, s * W, W * 2, W, H >> 1, px * 32 + x, py * 16 + y, 16, 8, r); const cx = half(qp ? Math.trunc(x / 2) : x), cy = half(qp ? y >> 1 : y); halfway(guess, 256 + i * 8, 16, both, ref.u, s * (W >> 1), W, W >> 1, H >> 2, px * 16 + cx, py * 8 + cy, 8, 4, r); halfway(guess, 320 + i * 8, 16, both, ref.v, s * (W >> 1), W, W >> 1, H >> 2, px * 16 + cx, py * 8 + cy, 8, 4, r); }
  }

  /* The camera's own move */
  camera(b: Bits) {
    const { w, h, points, fine } = this.plan!, d = [0, 0, 0, 0, 0, 0], num = (open = false) => { const n = b.code(T.length); let v = 0; if (n) { v = b.get(n); if (!(v >> (n - 1))) v -= (1 << n) - 1; } if (!open) b.mark(); return v; }; for (let i = 0; i < points; i++) { d[i * 2] = num(this.early); d[i * 2 + 1] = num(); } this.sprite(w, h, points, fine, d);
  }
  private sprite(w: number, h: number, points: number, fine: number, d: number[]) {
    const a = 2 << fine, rho = 3 - fine, r = 16 / a; let al = 1, be = 0; while (1 << al < w) al++; while (1 << be < h) be++; const w2 = 1 << al, h2 = 1 << be, s = this.early ? 1 : a >> 1, sx = s * d[0], sy = s * d[1], tx = a * w + s * (d[0] + d[2]), ty = s * (d[1] + d[3]), ux = s * (d[0] + d[4]), uy = a * h + s * (d[1] + d[5]);
    if (points < 2) { this.off = points ? [sx, sy, half(sx), half(sy)] : [0, 0, 0, 0]; this.slope = [a, 0, 0, a]; this.shift = 0; return; }
    const v0x = 16 * w2 + div((w - w2) * r * sx + w2 * (r * tx - 16 * w), w) - r * sx, v0y = div((w - w2) * r * sy + w2 * r * ty, w) - r * sy; let m: number[], k: number, sh: number;
    if (points === 2) { m = [v0x, -v0y, v0y, v0x]; k = w2; sh = al + rho; } else { const v1x = div((h - h2) * r * sx + h2 * r * ux, h) - r * sx, v1y = 16 * h2 + div((h - h2) * r * sy + h2 * (r * uy - 16 * h), h) - r * sy, low = Math.min(al, be), w3 = w2 >> low, h3 = h2 >> low; m = [v0x * h3, v1x * w3, v0y * h3, v1y * w3]; k = w2 * h3; sh = al + be + rho - low; }
    const one = 2 ** sh; this.off = [sx * one + one / 2, sy * one + one / 2, m[0] + m[1] + 2 * k * r * sx - 16 * k + one * 2, m[2] + m[3] + 2 * k * r * sy - 16 * k + one * 2]; this.slope = m; this.shift = sh;
  }
  private warp() {
    const { off, slope, shift, W, H, r, guess } = this, ref = this.newer!, bits = this.plan!.fine + 1, one = 1 << bits, add = (1 << (2 * bits - 1)) - r;
    for (let k = 0; k < 3; k++) { const n = k ? 8 : 16, s = k === 0 ? ref.y : k === 1 ? ref.u : ref.v, w = k ? W >> 1 : W, h = k ? H >> 1 : H, x0 = this.px * n, y0 = this.py * n, m = k && shift ? 4 : 1, by = 2 ** (k && shift ? shift + 2 : shift), ox = off[k ? 2 : 0], oy = off[k ? 3 : 1]; let o = k ? 192 + k * 64 : 0;
      for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) { const X = Math.floor((ox + m * (slope[0] * x + slope[1] * y)) / by), Y = Math.floor((oy + m * (slope[2] * x + slope[3] * y)) / by), fx = X & (one - 1), fy = Y & (one - 1), ix = X >> bits, iy = Y >> bits, a = Math.max(0, Math.min(w - 1, ix)), b = Math.max(0, Math.min(w - 1, ix + 1)), c = Math.max(0, Math.min(h - 1, iy)) * w, d = Math.max(0, Math.min(h - 1, iy + 1)) * w; guess[o++] = ((s[c + a] * (one - fx) + s[c + b] * fx) * (one - fy) + (s[d + a] * (one - fx) + s[d + b] * fx) * fy + add) >> (2 * bits); } }
  }
  /** The middle move of a square that follows the camera, for its neighbours. */
  private amv(n: number) {
    const { off, slope, shift } = this, a = this.plan!.fine, qp = this.plan!.quarter ? 1 : 0, len = 16 << this.ff, round = (v: number, b: number) => { if (b <= 0) return v * 2 ** -b; const h = 2 ** (b - 1); return Math.floor((v > 0 ? v + h : v + h - 1) / 2 ** b); }, by = 2 ** shift;
    for (let j = 0; j < 2; j++) { let v = 0; if (!shift) v = this.early ? Math.trunc(off[j] / 2 ** (a - qp)) : round(off[j], a - qp); else { const dx = slope[j * 2] - (j ? 0 : by * (2 << a)), dy = slope[j * 2 + 1] - (j ? by * (2 << a) : 0), from = off[j] + (dx * this.px + dy * this.py) * 16; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) v += Math.floor((from + dx * x + dy * y) / by); v = round(v, a + 8 - qp); } v = Math.max(-len, Math.min(len - 1, v)); for (let i = 0; i < 4; i++) this.cur.mv[n * 8 + i * 2 + j] = v; }
  }

  /* What is left over after moving */
  private coefs(R: Runs, i: number, scan: number[]) {
    const { b, c } = this; for (;;) {
      let k = b.code(R.t), run = 0, level = 0, last = false;
      if (k < 102) { run = R.run[k]; level = R.level[k]; last = k >= R.last; if (b.get(1)) level = -level; }
      else if (!b.get(1)) { k = b.code(R.t); if (k > 101) throw new Error('A picture is damaged'); last = k >= R.last; run = R.run[k]; level = R.level[k] + R.top[last ? 1 : 0][run]; if (b.get(1)) level = -level; }
      else if (!b.get(1)) { k = b.code(R.t); if (k > 101) throw new Error('A picture is damaged'); last = k >= R.last; level = R.level[k]; run = R.run[k] + R.far[last ? 1 : 0][level] + 1; if (b.get(1)) level = -level; }
      else { last = !!b.get(1); run = b.get(6); b.mark(); level = b.long(); b.mark(); }
      i += run + 1; if (i > 63) throw new Error('A picture is damaged'); c[scan[i]] = level; if (last) return;
    }
  }
  private alone(n: number, i: number, coded: boolean, guess: boolean, plainDc: boolean) {
    const { b, c, cols, px, dc, ac, q, pack } = this, step = (i < 4 ? STEP_Y : STEP_C)[q], pl = this.plan!; c.fill(0);
    const see = (d: number, ok: boolean, k: number) => (ok && n + d >= 0 && this.owned[n + d] === pack ? (n + d) * 6 + k : -1), left = i < 4 && i & 1 ? n * 6 + i - 1 : see(-1, px > 0, i < 4 ? i + 1 : i), up = i === 2 || i === 3 ? n * 6 + i - 2 : see(-cols, true, i < 4 ? i + 2 : i), corner = i === 3 ? n * 6 : i === 2 ? see(-1, px > 0, 1) : i === 1 ? see(-cols, true, 2) : see(-cols - 1, px > 0, i < 4 ? 3 : i);
    const at = (k: number) => (k < 0 ? 1024 : dc[k]), A = at(left), B = at(corner), C = at(up), over = Math.abs(A - B) < Math.abs(B - C), want = Math.floor(((over ? C : A) + (step >> 1)) / step);
    let from = -1; if (plainDc) { const s = b.code(i < 4 ? T.dcY : T.dcC); if (s) { let v = b.get(s); if (!(v >> (s - 1))) v -= (1 << s) - 1; if (s > 8) b.mark(); c[0] = v; } from = 0; }
    if (coded) this.coefs(INTRA, from, this.alt ? DOWN : guess ? (over ? ACROSS : DOWN) : ZIGZAG); c[0] += want; const me = n * 6 + i; dc[me] = Math.max(0, Math.min(2047, c[0] * step));
    if (guess) { const k = over ? up : left; if (k >= 0) { const oq = this.qs[Math.floor(k / 6)]; for (let j = 1; j < 8; j++) { const v = ac[k * 14 + (over ? j + 6 : j - 1)]; if (v) c[over ? j : j * 8] += oq === q ? v : div(v * oq, q); } } } for (let j = 1; j < 8; j++) { ac[me * 14 + j - 1] = c[j * 8]; ac[me * 14 + j + 6] = c[j]; }
    c[0] = Math.max(-2048, Math.min(2047, c[0] * step)); if (pl.mpeg) { for (let j = 1; j < 64; j++) if (c[j]) { const v = (Math.abs(c[j]) * q * pl.own[j]) >> 3; c[j] = c[j] < 0 ? Math.max(-2048, -v) : Math.min(2047, v); } } else this.plainStep(1); idct(c);
  }
  private plainStep(from: number) { const { c, q } = this, add = (q - 1) | 1; for (let j = from; j < 64; j++) if (c[j]) c[j] = c[j] < 0 ? Math.max(-2048, c[j] * 2 * q - add) : Math.min(2047, c[j] * 2 * q + add); }
  private put(_n: number, cbp: number, dctF: boolean) {
    const { cur, guess, W, px, py, c, q } = this, pl = this.plan!; for (let j = 0; j < 16; j++) cur.y.set(guess.subarray(j * 16, j * 16 + 16), (py * 16 + j) * W + px * 16); for (let j = 0; j < 8; j++) { const p = (py * 8 + j) * (W >> 1) + px * 8; cur.u.set(guess.subarray(256 + j * 8, 264 + j * 8), p); cur.v.set(guess.subarray(320 + j * 8, 328 + j * 8), p); }
    for (let i = 0; i < 6; i++) if (cbp & (32 >> i)) { c.fill(0); this.coefs(INTER, -1, this.alt ? DOWN : ZIGZAG); if (pl.mpeg) { let sum = 0; for (let j = 0; j < 64; j++) if (c[j]) { const v = ((2 * Math.abs(c[j]) + 1) * q * pl.moved[j]) >> 4; c[j] = c[j] < 0 ? Math.max(-2048, -v) : Math.min(2047, v); sum ^= c[j]; } if (!(sum & 1)) c[63] ^= 1; } else this.plainStep(0); idct(c); this.store(i, dctF, true); }
  }
  private store(i: number, dctF: boolean, add: boolean) { const { cur, W, px, py, c } = this, luma = i < 4, s = luma ? cur.y : i === 4 ? cur.u : cur.v, w = luma ? W : W >> 1, by = luma && dctF ? w * 2 : w; let p = luma ? (py * 16 + (dctF ? i >> 1 : (i >> 1) * 8)) * w + px * 16 + (i & 1) * 8 : py * 8 * w + px * 8; for (let y = 0, k = 0; y < 8; y++, p += by) for (let x = 0; x < 8; x++, k++) s[p + x] = clip(add ? s[p + x] + c[k] : c[k]); }
}
