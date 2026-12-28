import type { V3 } from '../fire/grid';
import type { Flow as PoolFlow, Source } from './solver';

/** A stream or a drip as a thread of its own: slices of water, each with a thickness, that surface tension pulls together while they fall. It is far finer than the cubes of the simulation and costs next to nothing, so a thin stream
 *  stays a smooth thread that gets thinner as it falls and breaks into drops where a real one does, and a tap that is nearly closed drips. Slices keep their water, so a stretch gets thinner by itself. What pulls at them is how their surface
 *  grows and shrinks (after Fuchikami, Ishioka and Kiyono, 1999, who worked out a dripping tap this way; the equations go back to Eggers and Dupont, 1994).
 *
 *  Metres and seconds. `z` is how far below the mouth, `u` how fast down, `v` how much water. */
export interface Piece { /** Ends of the slices, one more than there are slices. */ z: number[]; u: number[]; v: number[]; /** Whether its upper end hangs on the mouth. */ held: boolean; /** How many of its ends are still inside the mouth, where nothing but the flow moves them. */ in: number; age: number }
/** A drop on its own: `long` is how much longer than round it is just now, and `swing` how fast that changes. */
export interface Ball { z: number; u: number; r: number; long: number; swing: number; age: number }
export interface Flow { /** How wide the mouth is, from its middle. */ r: number; /** How fast water comes, on the average across the mouth. */ speed: number; gravity: number; /** Pull of the surface, and how thick it is, both for a kilogram a cubic metre: 7.2e-5 and 1e-6 for water. */ tension: number; thick: number; /** How unsteady it comes. */ rough: number }

const PI = Math.PI, HARD = 0.05;
/** The same noise every time, smooth over about one step. */
const wave = (t: number, seed: number) => { const i = Math.floor(t), f = t - i, h = (n: number) => { const x = Math.sin((n + seed * 57.31) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }, s = f * f * (3 - 2 * f); return h(i) * (1 - s) + h(i + 1) * s; };

/** What has left the thread: a slice, or a whole drop. */
interface Slip { z: number; u: number; r: number; v: number; ball?: boolean }
export class Thread {
  pieces: Piece[] = []; balls: Ball[] = []; time = 0; /** How long a slice is at the least, as a share of the mouth. Shorter ones follow a neck closer and take more turns. */ least = 0.22; /** How thin a neck may get before it breaks, as a share of the mouth. */ hair = 0.06; turns = 0;
  /** `turns` counts how many slices were moved, how often. */
  reset() { this.pieces = []; this.balls = []; this.time = 0; }
  /** How thick slice `i` is. */
  static thick(p: Piece, i: number) { return Math.sqrt(p.v[i] / (PI * Math.max(p.z[i + 1] - p.z[i], 1e-7))); }
  /** Each piece takes turns as long as it can bear. A long thread goes in few, and only the small drops that shake need many. */
  step(f: Flow, dt: number) {
    const parts = Math.max(1, Math.ceil(dt * 480)), t = dt / parts; for (let k = 0; k < parts; k++) {
      if (f.speed > 0 && !this.pieces.some((p) => p.held)) this.pieces.unshift(this.mouth(f)); const done: Piece[] = [], todo = this.pieces.map((p) => ({ p, left: t }));
      for (let q = todo.pop(); q; q = todo.pop()) { let { p, left } = q, k = 0; while (left > 1e-9) { const h = Math.min(left, this.calm(p, f)); if (p.held) this.feed(p, f); this.pull(p, f, h, f.speed * (1 + f.rough * wave(((this.time + t - left) * f.speed) / (f.r * 2.2), 3))); p.age += h; left -= h; this.turns += p.v.length; if (++k % 3 && left > 1e-9) continue; this.even(p, f); const l = this.cut(p, f); p = l[0]; for (const x of l.slice(1)) todo.push({ p: x, left }); } done.push(p); }
      this.pieces = this.meet(done); this.time += t; for (const b of this.balls) { b.u += f.gravity * t; b.z += b.u * t; b.age += t; const w = Math.sqrt((8 * f.tension) / b.r ** 3), m = Math.max(1, Math.ceil(w * t * 3)), h = t / m; for (let i = 0; i < m; i++) { b.swing += (-w * w * b.long - ((10 * f.thick) / b.r ** 2 + 3) * b.swing) * h; b.long += b.swing * h; } }
    }
  }
  private mouth(f: Flow): Piece { const each = f.r * 0.32, whole = PI * f.r * f.r * each, u = f.speed; return { z: [-2 * each, -each, 0, each * 0.5], u: [u, u, u, u], v: [whole, whole, whole / 2], held: true, in: 3, age: 0 }; }
  /** New slices come from inside the mouth, all equally long, so that nothing but the flow itself unsettles the thread. */
  private feed(p: Piece, f: Flow) { const each = f.r * 0.32; while (p.z[0] > -each) { p.z.unshift(p.z[0] - each); p.u.unshift(f.speed); p.v.unshift(PI * f.r * f.r * each); p.in++; } while (p.in > 1 && p.z[p.in - 1] > 0) p.in--; }
  /** The longest turn that stays calm, by the quickest ripple that slices of this length can carry. */
  private calm(p: Piece, f: Flow) {
    /* All of it squared, to need only one root. No slice may lose more than a third of its length in one turn. */
    let m = 1e-6; const { z, u, v } = p, n = v.length; let l0 = 1, a = 0, b = 0, v0 = v[0]; for (let i = 0; i < n; i++) { const l = z[i + 1] - z[i], c = v[i] / (PI * l), q = Math.max(c, l * l * 0.09), shut = u[i] - u[i + 1], e = l * l; m = Math.min(m, (0.02 * e * e) / (f.tension * Math.sqrt(q)), (0.013 * Math.min(l, l0) * (v[i] + v0)) / (f.tension * Math.sqrt(Math.max(a, b, c)))); if (shut > 0) m = Math.min(m, (0.1 * e) / (shut * shut)); a = b; b = c; l0 = l; v0 = v[i]; }
    return Math.sqrt(Math.max(m, 4e-12));
  }
  private g = new Float64Array(64); private rr = new Float64Array(64);
  /** One turn: how the surface pulls, how the inside resists, and the fall. */
  private pull(p: Piece, f: Flow, h: number, comes: number) {
    const n = p.v.length, { z, u, v } = p; if (this.g.length < n) { this.g = new Float64Array(n * 2); this.rr = new Float64Array(n * 2); } const { g, rr } = this; for (let j = 0; j < p.in; j++) u[j] = comes;
    for (let i = 0; i < n; i++) { rr[i] = Math.sqrt(v[i] / (PI * Math.max(z[i + 1] - z[i], 1e-7))); g[i] = 0; }
    // How the surface grows with the length of each slice. Each half of a slice is a piece of a cone that reaches to where it meets the next. Longer slices have more to say there: like this a straight thread stays at rest, though slices are not all equally long.
    for (let i = 0; i + 1 < n; i++) { const a = rr[i], b = rr[i + 1], l = z[i + 1] - z[i], m = z[i + 2] - z[i + 1], w = l + m, c = (a * l + b * m) / w, s = Math.sqrt((a - c) ** 2 + (l * l) / 4), t = Math.sqrt((b - c) ** 2 + (m * m) / 4), x = ((a + c) * (a - c)) / s, y = ((b + c) * (b - c)) / t, k = s - x + t - y;
      g[i] += PI * (((a + c) * l) / (4 * s) + (k * (a - c)) / w - (a / (2 * l)) * (s + x + (k * l) / w)); g[i + 1] += PI * (((b + c) * m) / (4 * t) + (k * (b - c)) / w - (b / (2 * m)) * (t + y + (k * m) / w)); }
    const end = (i: number) => { const l = z[i + 1] - z[i], r = rr[i], s = Math.sqrt(r * r + (l * l) / 4); g[i] += PI * ((r * l) / (4 * s) - (r / (2 * l)) * (s + (r * r) / s)); }; end(n - 1); if (!p.held) end(0);
    // Pulls inside: the surface, water's own thickness, and a little more of it for ripples as short as a slice.
    for (let i = 0; i < n; i++) { const l = z[i + 1] - z[i], r = rr[i]; g[i] = f.tension * g[i] + (3 * f.thick + HARD * l * Math.sqrt(f.tension / r)) * PI * r * r * ((u[i + 1] - u[i]) / l); }
    for (let j = p.in; j <= n; j++) { const m = ((j ? v[j - 1] : 0) + (j < n ? v[j] : 0)) / 2; u[j] += (f.gravity + ((j < n ? g[j] : 0) - (j ? g[j - 1] : 0)) / m) * h; }
    for (let j = 0; j <= n; j++) z[j] += u[j] * h; for (let j = Math.max(1, p.in); j <= n; j++) if (z[j] < z[j - 1] + 1e-6) { const w = (u[j] + u[j - 1]) / 2; if (j > p.in) { z[j - 1] = (z[j] + z[j - 1]) / 2 - 5e-7; u[j - 1] = w; } z[j] = z[j - 1] + 1e-6; u[j] = Math.max(w, u[j - 1]); }
  }
  /** Keeps slices about as long as they should be: those that got long are halved, those that got short are joined. Water and its push stay the same. */
  private even(p: Piece, f: Flow) {
    const { z, u, v } = p; /* A hair at an end is drawn into what it hangs on. */ for (const top of [false, true]) while (v.length > 1 + p.in && !(top && p.held) && Thread.thick(p, top ? 0 : v.length - 1) < 0.5 * Thread.thick(p, top ? 1 : v.length - 2)) { const k = top ? 1 : v.length - 1, e = top ? 0 : v.length, o = top ? 1 : v.length - 2, w = top ? v[0] : v[e - 1]; z.splice(k, 1); u.splice(k, 1); v[o] += w; v.splice(top ? 0 : e - 1, 1); const i = top ? 0 : z.length - 1, far = top ? 1 : z.length - 2; u[i] = u[far] + (u[i] - u[far]) * Math.min(1, w / v[top ? 0 : v.length - 1]); }
    const want = (i: number) => Math.min(0.45 * f.r, Math.max(0.4 * Thread.thick(p, i), this.least * f.r)); for (let i = Math.max(0, p.in - 1); i < v.length; i++) { const l = z[i + 1] - z[i], w = want(i);
      if (l > w * 1.5) { const a = i ? Thread.thick(p, i - 1) ** 2 : 0, b = i + 1 < v.length ? Thread.thick(p, i + 1) ** 2 : 0, own = Thread.thick(p, i) ** 2, s = i && i + 1 < v.length ? Math.max(-0.4, Math.min(0.4, (b - a) / (8 * own))) : i ? -0.1 : 0; z.splice(i + 1, 0, (z[i] + z[i + 1]) / 2); u.splice(i + 1, 0, (u[i] + u[i + 1]) / 2); const all = v[i]; v.splice(i, 1, (all * (1 - s)) / 2, (all * (1 + s)) / 2); i++; }
      else if (l < w * 0.45 && v.length > 4 + p.in) { const k = i + 1 < v.length && (i <= p.in || z[i + 2] - z[i + 1] < z[i] - z[i - 1]) ? i + 1 : i; if (k < Math.max(1, p.in) || k >= v.length) continue; const mass = (j: number) => ((j ? v[j - 1] : 0) + (j < v.length ? v[j] : 0)) / 2, m = mass(k), a = mass(k - 1), b = mass(k + 1), push = m * u[k], sa = v[k - 1] / 2, sb = v[k] / 2, pa = push * (sb / (sa + sb)), pb = push - pa; void m; const na = a + sb, nb = b + sa; if (k - 1 >= p.in) u[k - 1] = (a * u[k - 1] + pa) / na; u[k + 1] = (b * u[k + 1] + pb) / nb; v[k - 1] += v[k]; v.splice(k, 1); z.splice(k, 1); u.splice(k, 1); i = Math.max(p.in - 1, 0, i - 1) - 1; }
    }
  }
  /** Where a neck has become thinner than a hair it breaks. */
  private cut(p: Piece, f: Flow): Piece[] {
    const least = Math.min(2e-4, Math.max(2e-5, this.hair * f.r)), out: Piece[] = []; let from = 0; const n = p.v.length;
    for (let i = 2 + p.in; i < n - 2; i++) { if (i - from < 2) continue; const r = Thread.thick(p, i); if (r > least || r > Thread.thick(p, i - 1) || r > Thread.thick(p, i + 1)) continue; p.v[i - 1] += p.v[i] / 2; p.v[i + 1] += p.v[i] / 2; out.push({ z: p.z.slice(from, i + 1), u: p.u.slice(from, i + 1), v: p.v.slice(from, i), held: p.held && from === 0, in: from ? 0 : p.in, age: from ? 0 : p.age }); from = i + 1; }
    if (!from) return [p]; out.push({ z: p.z.slice(from), u: p.u.slice(from), v: p.v.slice(from), held: false, in: 0, age: 0 }); return out;
  }
  /** Pieces that touch become one, and those that have pulled themselves together go on as drops. */
  private meet(l: Piece[]): Piece[] {
    l.sort((a, b) => a.z[0] - b.z[0]); const out: Piece[] = []; for (const p of l) { const q = out.at(-1); if (q && q.z.at(-1)! > p.z[0]) {
      /* What lies inside the other already is taken up by it, slice by slice. */
      const join = (Math.min(q.z.at(-1)!, p.z.at(-1)!) + Math.max(p.z[0], q.z[0])) / 2, most = 1e-5; while (p.v.length > 1 && p.z[1] < join + most) { p.v[1] += p.v[0]; p.v.shift(); p.z.shift(); p.u.shift(); } while (q.v.length > 1 + q.in && q.z[q.z.length - 2] > join - most) { const w = q.v.pop()!; q.v[q.v.length - 1] += w; q.z.pop(); q.u.pop(); }
      const a = q.v.at(-1)!, b = p.v[0], at = Math.max(join, q.z[q.z.length - 2] + most); q.z[q.z.length - 1] = at; q.u[q.u.length - 1] = (q.u.at(-1)! * a + p.u[0] * b) / (a + b); for (let k = 1; k < p.z.length; k++) p.z[k] = Math.max(p.z[k], at + most * k); q.z.push(...p.z.slice(1)); q.u.push(...p.u.slice(1)); q.v.push(...p.v);
    } else out.push(p); }
    return out.filter((p) => { if (p.held) return true; const all = p.v.reduce((a, x) => a + x, 0), r = Math.cbrt((3 * all) / (4 * PI)), long = p.z.at(-1)! - p.z[0]; if (long > 3.2 * r && r > 3e-4) return true; let z = 0, u = 0; for (let i = 0; i < p.v.length; i++) { z += (p.v[i] * (p.z[i] + p.z[i + 1])) / 2; u += (p.v[i] * (p.u[i] + p.u[i + 1])) / 2; } if (r > 5e-5) this.balls.push({ z: z / all, u: u / all, r, long: Math.max(-0.5, Math.min(0.6, long / (2 * r) - 1)), swing: 0, age: 0 }); return false; });
  }
  /** Takes out all that has fallen further than `z`, and says what it was: how far, how fast, how thick and how much. */
  below(z: number): Slip[] {
    const out: Slip[] = []; this.balls = this.balls.filter((b) => { if (b.z < z) return true; out.push({ z: b.z, u: b.u, r: b.r, v: (4 / 3) * PI * b.r ** 3, ball: true }); return false; });
    this.pieces = this.pieces.filter((p) => { while (p.v.length > 3 + p.in && p.z[p.z.length - 2] > z) { const i = p.v.length - 1; out.push({ z: (p.z[i] + p.z[i + 1]) / 2, u: (p.u[i] + p.u[i + 1]) / 2, r: Thread.thick(p, i), v: p.v[i] }); p.v.pop(); p.z.pop(); p.u.pop(); } if (!p.held && p.z[0] > z) { for (let i = 0; i < p.v.length; i++) out.push({ z: (p.z[i] + p.z[i + 1]) / 2, u: (p.u[i] + p.u[i + 1]) / 2, r: Thread.thick(p, i), v: p.v[i] }); return false; } return true; }); return out;
  }
}

/** How many heights the shape of a stream is told at. */
export const LINES = 1024;
/** Water that leaves the thread to join the rest: where in the box, how fast, and how much. */
export interface Join { x: V3; v: V3; much: number; /** How thick the thread is there. */ r: number }
/** A stream from a mouth that points down, from there to just above what it falls into. Its thickness comes from the thread. What pushes it sideways, the swirls from the pipe, only shows on the way: it drifts a little, and its oval turns and swings through round and back, as fast as surface tension lets it (Rayleigh, 1879). */
export class Stream {
  readonly thread = new Thread(); private launched = 0; /** What has joined the rest already is still drawn until it is under water, for the cubes show so little water badly. */ private last: Slip[] = [];
  constructor(readonly fine: boolean) { if (!fine) { this.thread.least = 0.5; this.thread.hair = 0.2; } }
  /** Whether a source is one: round, pointing down, of something as runny as water, and too thin for the cubes to follow it well. */
  static fits(q: Source, f: PoolFlow, h: number) { const { shape: s, push: p } = q, down = -p[1]; return q.kind === 'flow' && s.kind === 'tube' && !s.turn.some((x) => Math.abs(x) > 1) && Math.abs(s.size[0] - s.size[2]) < 0.05 * s.size[0] && s.size[0] < 6 * h && down > 0 && Math.hypot(p[0], p[2]) < 0.2 * down && f.gravity > 0 && f.thick < 1e-4 && f.tension > 0 && !(q.air ?? 0); }
  /** In a thin or slow stream nothing swirls: it is as smooth as glass below a Reynolds number of about 2000, and swirls all through above 4000. */
  private static unrest(q: Source, f: PoolFlow) { const x = Math.min(1, Math.max(0, ((-q.push[1] * q.much * 2 * q.shape.size[0]) / Math.max(1e-6, f.thick) - 1500) / 3000)); return (q.wild ?? 0) * (0.12 + 0.88 * x * x * (3 - 2 * x)); }
  private flow(q: Source, f: PoolFlow): Flow { const w = Stream.unrest(q, f); return { r: q.shape.size[0], speed: -q.push[1] * q.much, gravity: f.gravity, tension: f.tension, thick: Math.max(1e-6, f.thick), rough: Math.min(0.03, 2e-5 * 10 ** (2.5 * w)) }; }
  /** Where the thread is that falls at `u`: how far aside, and how oval it is, along x and along the diagonal. All of it follows from when that water left the mouth. */
  private aside(q: Source, f: Flow, wild: number, u: number): [number, number, number, number] {
    const fall = Math.max(0, (u - f.speed) / f.gravity), left = this.launched - fall, w = Math.min(2, wild), beat = (left * Math.max(f.speed, 0.05)) / (9 * f.r), swing = 0.045 * w * f.speed * fall, turn = beat * 1.7, k = Math.sqrt((6 * f.tension) / f.r ** 3), oval = 0.16 * w * Math.sin(Math.min(k * fall, 40)) * Math.exp(-fall * 2) * (0.7 + 0.3 * wave(beat * 1.3, 9));
    return [q.push[0] * fall + swing * wave(beat, 5), q.push[2] * fall + swing * wave(beat, 6), oval * Math.cos(turn), oval * Math.sin(turn)];
  }
  /** Goes on by `dt`, and gives what has come down to `floor` metres above the floor. */
  step(q: Source, pool: PoolFlow, dt: number, floor: number, /** How much further down it is still drawn. */ under: number): Join[] {
    const f = this.flow(q, pool), w = Stream.unrest(q, pool), mouth = q.shape.pos[1] - q.shape.size[1], deep = mouth - floor; if (deep <= 0) return []; if (q.on) this.thread.step(f, dt); else { this.thread.step({ ...f, speed: 0 }, dt); } this.launched += dt; const out: Join[] = [];
    for (const x of this.last) { x.z += (x.u + (f.gravity * dt) / 2) * dt; x.u += f.gravity * dt; } this.last = this.last.filter((x) => x.z < deep + under);
    for (const x of this.thread.below(deep)) { this.last.push({ ...x }); const [ax, az] = this.aside(q, f, w, x.u); out.push({ x: [q.shape.pos[0] + ax, mouth - x.z, q.shape.pos[2] + az], v: [q.push[0], -x.u, q.push[2]], much: x.v, r: Math.min(x.r, 0.02) }); } return out;
  }
  /** Its shape for whoever draws it: at each of `LINES` heights of the box how thick it is, how far aside, and how oval, eight numbers each, in small cubes. `h` is how wide one of those is, `high` the height of the box in them. The first two of them are walls. */
  shape(q: Source, pool: PoolFlow, h: number, high: number, middle: [number, number], to: Float32Array, /** As it was so many seconds ago. */ back = 0): { r: number; low: number } {
    to.fill(0); const f = this.flow(q, pool), wild = Stream.unrest(q, pool), mouth = q.shape.pos[1] - q.shape.size[1], each = high / LINES, line = (z: number) => ((mouth - z) / h + 2) / each - 0.5, was = (z: number[], u: number[], held: boolean) => (back ? z.map((x, i) => (held && x < 0 ? x : Math.max(held ? 0 : -9, x - u[i] * back))) : z); let most = 0, low = high;
    const put = (z: number, r: number, u: number) => { const i = Math.round(line(z)); if (i < 0 || i >= LINES || to[i * 8] >= r / h) return; const [x, y, a, b] = this.aside(q, f, wild, u); to[i * 8] = r / h; to[i * 8 + 1] = middle[0] + x / h; to[i * 8 + 2] = middle[1] + y / h; to[i * 8 + 4] = a; to[i * 8 + 5] = b; most = Math.max(most, (Math.hypot(x, y) + r * 1.3) / h); low = Math.min(low, i * each); }, zOf = (i: number) => mouth - ((i + 0.5) * each - 2) * h;
    for (const p of this.thread.pieces) {
      const n = p.v.length, pz = was(p.z, p.u, p.held), mid = (i: number) => (pz[i] + pz[i + 1]) / 2, from = Math.ceil(line(pz[n])), end = Math.floor(line(Math.max(pz[0], p.held ? 0 : -1))); let i = n - 1;
      for (let k = Math.max(0, from); k <= Math.min(LINES - 1, end); k++) { const z = zOf(k); while (i > 0 && mid(i) > z) i--; const a = Thread.thick(p, i), c = mid(i); let r = a; if (z >= c) { if (i + 1 < n) { const w = (z - c) / (mid(i + 1) - c); r = a * (1 - w) + Thread.thick(p, i + 1) * w; } else r = a * Math.sqrt(Math.max(0, 1 - ((z - c) / (pz[n] - c)) ** 2)); } else if (!p.held) r = a * Math.sqrt(Math.max(0, 1 - ((c - z) / (c - pz[0])) ** 2)); const w = Math.min(1, Math.max(0, (z - pz[i]) / Math.max(1e-7, pz[i + 1] - pz[i]))); put(z, r, p.u[i] * (1 - w) + p.u[i + 1] * w); }
    }
    const ball = (z0: number, u: number, l: number, w: number) => { for (let k = Math.max(0, Math.ceil(line(z0 + l))); k <= Math.min(LINES - 1, Math.floor(line(z0 - l))); k++) { const z = zOf(k); put(z, w * Math.sqrt(Math.max(0, 1 - ((z - z0) / l) ** 2)), u); } };
    for (const b of this.thread.balls) { const long = Math.min(0.6, Math.max(-0.5, b.long)); ball(b.z - b.u * back, b.u, b.r * (1 + long), b.r / Math.sqrt(1 + long)); }
    const gone = this.last.map((x) => ({ ...x, z: x.z - x.u * back })).filter((x) => !x.ball).sort((a, b) => a.z - b.z), tail = this.thread.pieces.reduce<Piece | undefined>((a, p) => (!a || p.z.at(-1)! > a.z.at(-1)! ? p : a), undefined); if (tail && gone.length) { const i = tail.v.length - 1; gone.unshift({ z: (tail.z[i] + tail.z[i + 1]) / 2 - tail.u[i] * back, u: tail.u[i], r: Thread.thick(tail, i), v: 0 }); }
    gone.forEach((a, i) => { const b = gone[i + 1]; if (!b || b.z - a.z > 8 * Math.max(a.r, b.r)) return; for (let k = Math.max(0, Math.ceil(line(b.z))); k <= Math.min(LINES - 1, Math.floor(line(a.z))); k++) { const z = zOf(k), w = Math.min(1, Math.max(0, (z - a.z) / Math.max(1e-7, b.z - a.z))); put(z, a.r * (1 - w) + b.r * w, a.u * (1 - w) + b.u * w); } }); for (const x of this.last) if (x.ball) ball(x.z - x.u * back, x.u, x.r, x.r);
    // Inside the mouth it is as wide as that.
    if (this.thread.pieces.some((p) => p.held)) for (let k = Math.max(0, Math.ceil(line(0))); k <= Math.min(LINES - 1, Math.floor(line(-2 * q.shape.size[1]))); k++) put(zOf(k), f.r, f.speed); return { r: most, low };
  }
  reset() { this.thread.reset(); this.launched = 0; this.last = []; }
  /** The same stream once more, to go on from here later. */
  copy(): Stream { const x = new Stream(this.fine), { pieces, balls, time, turns } = this.thread; Object.assign(x.thread, structuredClone({ pieces, balls, time, turns })); x.launched = this.launched; x.last = structuredClone(this.last); return x; }
}
