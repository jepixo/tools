import { opt, reader } from '../fire/nodes';
import { mapOf, type List } from '../mesh/nodes';
import type { ColourNode } from '../nodes';
import type { Q4, V3, Walked, Walks } from './solver';

/** How characters want to go and where a camera that follows wants to be. The solver then says what comes of it. Ways are told as an angle round, in radians: 0 is towards you, along Z, and half a turn is away from you. */
type R = ReturnType<typeof reader>; const RAD = Math.PI / 180;
export interface Steer { ahead: number; aside: number; jump: boolean; fast: number; /** A way over the ground, at most 1 long, in place of the first two. */ to?: [number, number] }
/** What the hand did since the last step, in degrees. */ export interface Look { round: number; up: number }
export interface Walk { /** Its number among the characters of the solver. */ i: number; v: V3; /** The way it faces. */ face: number; /** Seconds since it stood on something. */ off: number; /** Seconds since a jump was asked for. */ asked: number; /** Jumps that are left in the air. */ left: number; held: boolean; floor: boolean; rises: boolean; /** A script moved it in this step. */ own?: boolean; /** The corners it still goes to, and how many steps that holds. */ path?: V3[]; holds?: number; got?: Walked }
export const ways = (a: number): { to: V3; right: V3 } => ({ to: [Math.sin(a), 0, Math.cos(a)], right: [-Math.cos(a), 0, Math.sin(a)] });
/** From one angle towards another, the short way round. */ const apart = (from: number, to: number) => { const d = (to - from) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d; };
const near = (from: number, to: number, by: number) => { const d = apart(from, to); return Math.abs(d) <= by ? to : from + Math.sign(d) * by; };
/** Half the length between the round ends of a capsule, and how thick it is. */
export const pillOf = (half: V3): [number, number] => { const r = Math.min(half[1], Math.max(0.02, (half[0] + half[2]) / 2)); return [Math.max(0.001, half[1] - r), r]; };
export const pace = (r: R, b: ColourNode): Walks => ({ steep: r.f(b, 'steep') * RAD, snap: r.f(b, 'snap'), ...(opt(b, 'flat') === 1 && { locks: 4 }) });

/** The speed a character wants for its next step. */
export function wayOf(r: R, b: ColourNode, W: Walk, s: Steer, eye: number, pull: number, dt: number): V3 {
  const flat = opt(b, 'flat') === 1, way = opt(b, 'way'), look = flat ? Math.PI : way === 0 ? eye : way === 1 ? W.face : Math.PI, { to, right } = ways(look); let ahead = flat ? 0 : s.ahead, aside = s.aside; const m = Math.hypot(ahead, aside); if (m > 1) { ahead /= m; aside /= m; }
  const most = r.f(b, 'speed') + (r.f(b, 'run') - r.f(b, 'speed')) * Math.min(1, Math.max(0, s.fast)), want = [0, 2].map((k) => (s.to ? s.to[k / 2] : to[k] * ahead + right[k] * aside) * most), going = Math.hypot(want[0], want[1]) > 0.05, dx = want[0] - W.v[0], dz = want[1] - W.v[2], d = Math.hypot(dx, dz), by = (going ? r.f(b, 'quick') : r.f(b, 'stops')) * (W.floor ? 1 : r.f(b, 'air')) * dt, k = d > by ? by / d : 1;
  const faces = opt(b, 'faces'); if (faces === 2) W.face = eye; else if (faces === 0 && going) W.face = near(W.face, Math.atan2(want[0], want[1]), r.f(b, 'turns') * RAD * dt);
  const g = pull * r.f(b, 'falls'); let y = W.v[1]; if (W.floor) { W.off = 0; W.left = Math.round(r.f(b, 'again')); if (y < 0) y = 0; W.rises = false; } else W.off += dt; W.asked = s.jump && !W.held ? 0 : W.asked + dt; W.held = s.jump;
  if (W.asked <= r.f(b, 'soon') && g > 0) { const ground = W.off <= r.f(b, 'late'); if (ground || (W.left > 0 && W.asked === 0)) { if (!ground) W.left--; y = Math.sqrt(2 * g * r.f(b, 'high')); W.asked = W.off = Infinity; W.rises = true; } }
  /* Let go early, it jumps less high. */ if (!(W.floor && !W.rises)) y -= g * (W.rises && y > 0 && !s.jump ? 2.2 : 1) * dt; return [W.v[0] + dx * k, Math.max(-100, y), W.v[2] + dz * k];
}

export interface Arm { cam: string; chase: string; of: string; /** Where it looks, round and down. */ yaw: number; pitch: number; /** What it looks at, a little late. */ on: V3; at: V3; /** Of its whole length, before a wall. */ share: number; fresh: boolean; ball?: number; hand: { round: number; up: number } }
/** The camera of a scene, if it follows something. */
export const armOf = (l: List, scene: string): Arm | undefined => { const m = mapOf(l), eye = m.get(m.get(scene)?.ins?.eye?.split(':')[0] ?? ''), chase = eye?.op === 'cam3d' && !eye.off ? m.get(eye.ins?.arm?.split(':')[0] ?? '') : undefined, of = chase?.op === 'chase3d' && !chase.off ? chase.ins?.of?.split(':')[0] : undefined; return of && m.has(of) ? { cam: eye!.id, chase: chase!.id, of, yaw: Math.PI, pitch: 0, on: [0, 0, 0], at: [0, 0, 0], share: 1, fresh: true, hand: { round: 0, up: 0 } } : undefined; };
/** Brings it on by one step. */
export function lead(a: Arm, r: R, n: ColourNode, base: V3, heading: number, dt: number, look: Look | undefined, free: (from: V3, way: V3) => number) {
  const how = opt(n, 'how'), hand = !!look && opt(n, 'turns') === 0, up = r.f(n, 'up') * RAD, round = r.f(n, 'round') * RAD, slow = r.f(n, 'slow'), soft = (s: number) => (a.fresh || s <= 0 ? 1 : 1 - Math.exp(-dt / s)), eyes = how === 1, to: V3 = [base[0], base[1] + r.f(n, 'high'), base[2]];
  if (a.fresh) { a.yaw = (how === 2 ? Math.PI : heading) + round; a.hand = { round: 0, up: 0 }; a.on = to; }
  if (hand) { const f = r.f(n, 'feel') * RAD, low = r.f(n, 'low') * RAD, top = r.f(n, 'top') * RAD, first = eyes ? 0 : up; a.yaw -= look!.round * f; a.hand.up = Math.min(top - first, Math.max(low - first, a.hand.up + look!.up * f)); a.pitch = first + a.hand.up; } else { a.pitch = up; const goal = (how === 2 ? Math.PI : heading) + round; a.yaw += apart(a.yaw, goal) * (eyes ? 1 : soft(Math.max(0.02, slow * 2))); }
  const k = eyes ? 1 : soft(slow); a.on = a.on.map((q, i) => q + (to[i] - q) * k) as V3; const { to: w, right } = ways(a.yaw), c = Math.cos(a.pitch), way: V3 = [w[0] * c, -Math.sin(a.pitch), w[2] * c]; if (eyes) { a.at = a.on; a.fresh = false; return; }
  const far = r.f(n, 'far'), side = how === 0 ? r.f(n, 'side') : 0, back = way.map((q, i) => right[i] * side - q * far) as V3; let share = 1; if (opt(n, 'walls') === 0 && far > 0.2) share = Math.max(0.04, free(a.on, back)); a.share = share < a.share || a.fresh ? share : a.share + (share - a.share) * (1 - Math.exp(-dt / 0.18)); a.at = a.on.map((q, i) => q + back[i] * a.share) as V3; a.fresh = false;
}
/** How a camera is turned that looks this way. */
export const camTurn = (yaw: number, pitch: number): Q4 => { const a = (yaw - Math.PI) / 2, b = -pitch / 2, [sy, cy, sx, cx] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)]; return [cy * sx, sy * cx, -sy * sx, cy * cx]; };
