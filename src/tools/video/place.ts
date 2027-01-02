import { cross, dot, lensAt, minus, onPicture, sheet, shotAt, solvedLike, unit, type Shot, type Solved, type V3 } from './camera';
import { along, goer, type Shape } from './flat';
import type { ColourNode, Pt } from './nodes';
import { SIDES } from './placing';
import { bare, portOf } from './shade';

/* Tracks as part of a project, and places on them. A place says where something is that was found in a film: on the ground, on a wall, on a car. What hangs on it is worked out anew for every picture, so nothing has to be placed again when the film is tracked again. */

/** The ground or a wall. */
export interface Side { o: V3; n: V3; right: V3; wide: number; tall: number; /** How sure it is, 0 to 1. */ sure: number; /** Somebody set it by hand, so that tracking again leaves it alone. */ hand?: boolean; /** Somebody drew it from where it meets the ground up to its top, so it is known where it ends. */ drawn?: boolean }
/** Something flat that was followed, or a thing that moves by itself. */
export interface Held { list: { t: number; p: Pt[] }[]; /** How long a picture of the film lasts, where every one of them was looked at. */ every?: number; at: number; shape?: Shape; sure: number; hand?: boolean }
export interface Track {
  id: string; /** The file it is about, and which seconds of it. */ file: string; from: number; to: number; /** Goes up with every change, so that whoever kept something that depends on it knows. */ made: number; /** Height against width. */ high: number;
  /** One step of the scene in metres, as far as is known: from what somebody said, or from a camera held at about the height of a chest. */ metre: number; real?: boolean;
  cam?: { times: number[]; every?: number; /** Turn and position of the camera, twelve numbers for each picture, and a thirteenth for the length of the lens in a film with a zoom. */ shots: number[][]; /** Number and place of the spots. */ points: [number, number, number, number][]; focal: number; bend: number; error: number; turns: boolean; told: boolean; sure: number };
  ground?: Side; walls: (Side | null)[]; things: (Held | null)[];
}
const near = (x: number, d: number) => { const k = 10 ** d; return Math.round(x * k) / k; }, near3 = (p: V3, d: number) => p.map((x) => near(x, d)) as V3;

/** The camera of a track, as the rest of the studio knows it. */
const opened = new WeakMap<NonNullable<Track['cam']>, Solved>();
export const cameraIn = (t: Track): Solved | undefined => { const c = t.cam; if (!c) return undefined; let s = opened.get(c); if (!s) opened.set(c, (s = solvedLike({ times: c.times, every: c.every, shots: c.shots.map((q): Shot => ({ r: q.slice(0, 9) as Shot['r'], t: q.slice(9, 12) as V3, ...(q.length > 12 && { z: q[12] }) })), points: c.points.map(([id, ...p]) => ({ id, p })), focal: c.focal, bend: c.bend, high: t.high, error: c.error, turns: c.turns, told: c.told }))); return s; };

/** All that is known of a camera that was solved since the studio was opened: also the ways of its spots over the picture, which are not written down. */
export const whole = new WeakMap<NonNullable<Track['cam']>, Solved>();
/** What is written down of a solved camera. Not every spot is needed to put things into the scene. */
export function written(s: Solved, all: { id: number; p: V3 }[], most = 500): NonNullable<Track['cam']> {
  const step = Math.max(1, all.length / most), points = Array.from({ length: Math.min(most, all.length) }, (_, i) => all[Math.floor(i * step)]).map(({ id, p }): [number, number, number, number] => [id, ...near3(p, 5)]);
  return { times: s.times.map((t) => near(t, 5)), every: s.every, shots: s.shots.map((x) => [...x.r.map((v) => near(v, 7)), ...x.t.map((v) => near(v, 7)), ...(x.z ? [near(x.z, 5)] : [])]), points, focal: near(s.focal, 5), bend: near(s.bend ?? 0, 5), error: near(s.error, 3), turns: !!s.turns, told: !!s.told, sure: near(Math.max(0.05, Math.min(1, (3 - s.error) / 2.2) * Math.min(1, s.points.length / 120)), 2) };
}
/** Sides of a new solve under the names that they had: the one that is where a former one was takes its number. Those that are gone leave their number free, and those set by hand stay. */
export function kept(was: (Side | null)[], old: Solved | undefined, now: (Side | null)[], s: Solved): (Side | null)[] {
  if (!old) return now.slice(0, SIDES); const t = s.times[s.times.length >> 1], at = (c: Solved, x: Side) => onPicture(c, shotAt(c, t), x.o), left = now.filter((x): x is Side => !!x), out: (Side | null)[] = was.map((x) => { if (!x) return null; const [u, v, z] = at(old, x); let best = -1, far = 0.2; left.forEach((y, i) => { const [a, b, c] = at(s, y), d = Math.hypot(a - u, b - v); if (z > 0 && c > 0 && d < far) { far = d; best = i; } }); return best < 0 ? null : left.splice(best, 1)[0]; });
  for (const x of left) { const i = out.indexOf(null); if (i >= 0 && !was[i]) out[i] = x; else if (out.length < SIDES) out.push(x); } return out;
}

/** Where a place is and how it lies: its middle and three directions of length one, along, ahead and away from what it lies on. */
interface Frame { o: V3; x: V3; y: V3; n: V3; /** Half as wide as it is, in steps of the scene. */ half: number; /** How far it was when it was put there. */ far: number }
export interface Spot {
  /** The middle, in shares of the picture. */ at: Pt; /** Against the moment when it was put there. */ size: number; turn: number; /** Degrees that its own sliders turn it. */ spin: number; /** From where the camera sees it, for what stands there in space: round it, against where the camera was at first, and up. */ eye?: { round: number; up: number }; /** Its corners: top left, top right, bottom right, bottom left. Gone while a corner is behind the camera. */ quad?: Pt[]; /** How wide it is, as a share of the picture. */ wide: number; /** Where a point that far along and down from its middle is, counted in widths of the picture at that moment. */ lay: (x: number, y: number) => Pt | undefined; /** It is behind the camera. */ behind?: boolean;
}
/** How wide a thing that moves is taken to be, in metres, about as wide as a car. */
const WIDE = 1.8;
const D = (n: ColourNode, k: string, rest: number) => n.v[`s.place.${k}`] ?? rest;
/** The moment a place was put there, the spot in the picture and how wide it is there. */
export const anchorOf = (n: ColourNode) => ({ at: [D(n, 'u', 0.5), D(n, 'w', 0.6)] as Pt, t: D(n, 't', 0), wide: D(n, 'wide', 0.3), how: Math.round(D(n, 'how', 0)) });
const add = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k], spun = (x: V3, y: V3, deg: number): [V3, V3] => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return [add([x[0] * c, x[1] * c, x[2] * c], y, s), add([y[0] * c, y[1] * c, y[2] * c], x, -s)]; };
const HOW = ['on', 'up', 'face'] as const;

/** What a wire comes from: an output of a tracker, and the places it goes through, the first one first. */
export interface Chain { track: string; out: string; places: ColourNode[] }
export function chainOf(l: ColourNode[], ref: string | undefined): Chain | undefined { const by = new Map(l.map((n) => [n.id, n])), places: ColourNode[] = []; let at = ref; for (let i = 0; at && i < 24; i++) { const n = by.get(bare(at)); if (!n) return undefined; if (n.op === 'tracker') return n.off || !n.say?.track ? undefined : { track: n.say.track, out: portOf(at) || 'ground', places: places.reverse() }; if (n.op !== 'place') return undefined; if (!n.off) places.push(n); at = n.ins?.on; } return undefined; }

const frames = new WeakMap<Track, Map<string, Frame | null>>();
/** Where the first place of a chain was put, before its sliders. */
function rooted(t: Track, out: string, n: ColourNode | undefined): Frame | null {
  const s = cameraIn(t); if (!s) return null; const a = n ? anchorOf(n) : { at: [0.5, 0.6] as Pt, t: s.times[0], wide: 0.3, how: 0 }, key = `${out}/${a.at}/${a.t}/${a.wide}/${a.how}`; let m = frames.get(t); if (!m) frames.set(t, (m = new Map())); const had = m.get(key); if (had !== undefined) return had;
  const side = out === 'ground' ? t.ground : out.startsWith('wall') ? t.walls[+out.slice(4) - 1] ?? undefined : undefined, how = HOW[a.how] ?? 'on'; let f: Frame | null = null;
  // Where its own side was not found, it goes by what is near the place.
  const q = sheet(s, a.t, a.at, [], how, a.wide, 0, 1, side) ?? sheet(s, a.t, a.at, [], how, a.wide, 0, 1) ?? sheet(s, a.t, a.at, [], 'face', a.wide, 0, 1);
  if (q) { const mid = [0, 1, 2].map((j) => (q[0][j] + q[1][j] + q[2][j] + q[3][j]) / 4) as V3, half = Math.hypot(...minus(q[1], q[0])) / 2, x = unit(minus(q[1], q[0])), y = unit(minus(q[0], q[3])), o = how === 'up' ? add(mid, y, -half) : mid; f = { o, x, y, n: how === 'up' ? y : unit(cross(x, y)), half, far: onPicture(s, shotAt(s, a.t), o)[2] / (shotAt(s, a.t).z ?? 1) }; const eye = (() => { const c = shotAt(s, a.t); return [0, 1, 2].map((i) => -(c.r[i] * c.t[0] + c.r[3 + i] * c.t[1] + c.r[6 + i] * c.t[2])) as V3; })(); if (how !== 'up' && dot(f.n, minus(eye, o)) < 0) f.n = [-f.n[0], -f.n[1], -f.n[2]]; }
  if (m.size > 200) m.clear(); m.set(key, f); return f;
}
/** The same with the sliders of all places on the way. `bare` leaves out what moves the last one away from where it was put. */
function framed(t: Track, c: Chain): { f: Frame; up: boolean; size: number } | null {
  const first = c.places[0], f0 = rooted(t, c.out, first); if (!f0) return null; let f = f0, up = !!first && anchorOf(first).how === 1, size = 1; const step = 1 / (t.metre || 1);
  c.places.forEach((n, i) => { const how = anchorOf(n).how; if (i) { up = how === 1; f = { ...f, half: f.half * (D(n, 'wide', 0.3) / 0.3) }; } const ahead = up ? unit(cross(f.x, f.n)) : f.y, o = add(add(add(f.o, f.x, D(n, 'side', 0) * step), ahead, D(n, 'ahead', 0) * step * (up ? -1 : 1)), f.n, D(n, 'off', 0) * step), k = D(n, 'size', 1), turn = D(n, 'turn', 0); size *= k; const [x, y] = up ? spun(f.x, ahead, turn) : spun(f.x, f.y, -turn); f = { ...f, o, x, y: up ? f.n : y, half: f.half * k }; }); return { f, up, size };
}
/** Which picture a moment falls on, and how far it is on the way to the next. A film that was followed picture by picture stands still between two. */
const held = (h: Held, t: number): [number, number] => { const l = h.list, i = l.findIndex((x) => x.t > t + (h.every ?? 0) * 0.05); if (i < 0) return [l.length - 1, 0]; if (!i) return [0, 0]; const gap = l[i].t - l[i - 1].t || 1, e = h.every; /* A picture that was missed when it was followed lies between its neighbours. */ return [i - 1, e ? (gap > e * 1.5 ? Math.min(1, (Math.floor((t - l[i - 1].t) / e + 0.05) * e) / gap) : 0) : Math.min(1, Math.max(0, (t - l[i - 1].t) / gap))]; };
const mixed = (a: Pt[], b: Pt[], k: number) => (k ? a.map((p, i): Pt => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]) : a), cornersOf = (h: Held, t: number) => { const [i, k] = held(h, t); return mixed(h.list[i].p, (h.list[i + 1] ?? h.list[i]).p, k); };
const ways = new WeakMap<Held, Map<string, ReturnType<typeof along>>>();

const eyeOf = (q: Shot): V3 => [0, 1, 2].map((i) => -(q.r[i] * q.t[0] + q.r[3 + i] * q.t[1] + q.r[6 + i] * q.t[2])) as V3, dial = (l: ColourNode[], k: string) => l.reduce((a, n) => a + D(n, k, 0), 0), within = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** The same places before anything was changed on their sliders. */
export const untouched = (c: Chain): Chain => ({ ...c, places: c.places.slice(0, 1).map((n) => ({ ...n, v: Object.fromEntries(Object.entries(n.v).filter(([k]) => !SLIDERS.some((x) => k === `s.place.${x}`))) })) });
const SLIDERS = ['side', 'ahead', 'off', 'turn', 'size'];

/** Where a place is on the picture of the film at a moment of it. Outside the part that was tracked it stays where it was last. `tall` is how high against its width what lies there is. */
export function spotAt(t: Track, c: Chain, now: number, tall = 1): Spot | undefined {
  if (c.out.startsWith('thing')) return onThing(t, c, now, tall); const s = cameraIn(t), g = s && framed(t, c); if (!s || !g) return undefined; const { f, up, size } = g, t0 = c.places[0] ? anchorOf(c.places[0]).t : s.times[0], shot = shotAt(s, now), first = shotAt(s, t0), see = (p: V3, q = shot) => onPicture(s, q, p), mid = see(f.o), spin = dial(c.places, 'turn');
  // How the camera is tilted against that moment: which way something points there that was upright then, or level where it is seen from above.
  const sky = t.ground?.n ?? (c.out.startsWith('wall') ? undefined : f.n), rise = (q: Shot) => (sky && !s.turns ? dot(unit(minus(eyeOf(q), f.o)), sky) : 1), side = add(f.o, rise(first) < 0.85 ? sky! : [first.r[0], first.r[1], first.r[2]], f.far * 0.05), lean = (q: Shot) => { const a = see(f.o, q), b = see(side, q); return (Math.atan2((b[1] - a[1]) * t.high, b[0] - a[0]) * 180) / Math.PI; };
  if (!(mid[2] > f.far * 0.02)) return { at: [(mid[0] - 0.5) * mid[2] < 0 ? -9 : 10, 1], size: 1, turn: 0, spin, wide: 0.3, lay: () => undefined, behind: true };
  const half = f.half, low = up ? 0 : -half * tall, top = up ? 2 * half * tall : half * tall, corner = (x: number, y: number) => see(add(add(f.o, f.x, x), f.y, y)), q = [corner(-half, top), corner(half, top), corner(half, low), corner(-half, low)], ok = (p: V3) => p[2] > f.far * 0.02, one = f.far / s.focal, long = shot.z ?? 1;
  // Seen round it and from above. Up is away from the ground, also for what hangs on a wall.
  const eye = !s.turns && sky ? (() => { const d = unit(minus(eyeOf(shot), f.o)), d0 = unit(minus(eyeOf(first), f.o)), flat = (v: V3) => unit(add(v, sky, -dot(v, sky))), z = flat(d0), x = unit(cross(sky, z)), h = flat(d); return { round: (Math.atan2(dot(h, x), dot(h, z)) * 180) / Math.PI, up: (Math.asin(within(dot(d, sky), -1, 1)) * 180) / Math.PI }; })() : undefined;
  return { at: [mid[0], mid[1]], size: (size * f.far * long) / mid[2], turn: lean(shot) - lean(first), spin, eye, wide: (2 * half * s.focal * long) / mid[2], quad: q.every(ok) ? q.map((p): Pt => [p[0], p[1]]) : undefined, lay: (x, y) => { const p = corner(x * one * size, -y * one * size); return ok(p) ? [p[0], p[1]] : undefined; } };
}
/** What a fire on a place shines on, as the camera sees it at a moment: ahead is z, down is y, and one step is as long as the place is wide. `lens` is how far away one step is that fills the width of the picture. The sides are the ground and the walls, each as a direction and how far along it they lie. */
export interface Around { lens: number; at: V3; up: V3; /** Which way its width goes. */ side: V3; sides: [number, number, number, number, /** How high it goes, along `up`. */ number][] }
export function aroundAt(t: Track, c: Chain, now: number): Around | undefined {
  const s = cameraIn(t), g = s && !c.out.startsWith('thing') ? framed(t, c) : null, sides = [t.ground, ...t.walls].filter((x): x is Side => !!x);
  // Without a space of which something is known it shines on a wall just behind it, straight across.
  if (!s || !g || s.turns || !sides.length) { const p = spotAt(t, c, now); return p && !p.behind ? { lens: 1, at: [(p.at[0] - 0.5) / p.wide, ((p.at[1] - 0.5) * t.high) / p.wide, 1 / p.wide], up: [0, -1, 0], side: [1, 0, 0], sides: [[0, 0, -1, -1 / p.wide - 0.6, 1e4]] } : undefined; }
  const shot = shotAt(s, now), one = 2 * g.f.half, way = (d: V3): V3 => [0, 1, 2].map((i) => shot.r[i * 3] * d[0] + shot.r[i * 3 + 1] * d[1] + shot.r[i * 3 + 2] * d[2]) as V3, up = way(t.ground?.n ?? g.f.n), put = (p: V3): V3 => { const q = way(p); return [0, 1, 2].map((i) => (q[i] + shot.t[i]) / one) as V3; };
  return { lens: lensAt(s, shot), at: put(g.f.o), up, side: way(g.f.x), sides: sides.map((x) => { const n = way(x.n), o = put(x.o); return [...n, dot(n, o), x.drawn ? dot(up, o) + x.tall / 2 / one : 1e4]; }) };
}
/** On something that was followed by itself. It has no space around it that is known, only its surface, and how far back its parts are. */
function onThing(t: Track, c: Chain, now: number, tall: number): Spot | undefined {
  const h = t.things[+c.out.slice(5) - 1]; if (!h?.list.length) return undefined; const n = c.places[0], a = n ? anchorOf(n) : { at: h.list[h.at].p.reduce((q, p) => [q[0] + p[0] / 4, q[1] + p[1] / 4], [0, 0]) as Pt, t: h.list[h.at].t, wide: 0.3, how: 0 }, p0 = cornersOf(h, a.t), step = Math.hypot(p0[1][0] - p0[0][0], (p0[1][1] - p0[0][1]) * t.high) / WIDE;
  // Straight on it, without a place: just what lies between its corners.
  if (!n) { const p = cornersOf(h, now), mid = (l: Pt[]): Pt => l.reduce((q, x) => [q[0] + x[0] / 4, q[1] + x[1] / 4], [0, 0] as Pt), long = (l: Pt[]) => Math.hypot(l[1][0] - l[0][0], (l[1][1] - l[0][1]) * t.high), lean = (l: Pt[]) => (Math.atan2((l[1][1] - l[0][1]) * t.high, l[1][0] - l[0][0]) * 180) / Math.PI; return { at: mid(p), size: long(p) / (long(p0) || 1), turn: lean(p) - lean(p0), spin: 0, wide: long(p), quad: p, lay: () => undefined }; }
  // What the sliders move is counted on the thing itself, as it was seen at that moment.
  let at = a.at, size = 1, turn = 0, wide = a.wide; c.places.forEach((x, i) => { const r = (turn * Math.PI) / 180, X = D(x, 'side', 0) * step * size, Y = -(D(x, 'ahead', 0) + D(x, 'off', 0)) * step * size; at = [at[0] + X * Math.cos(r) - Y * Math.sin(r), at[1] + (X * Math.sin(r) + Y * Math.cos(r)) / t.high]; size *= D(x, 'size', 1); turn += D(x, 'turn', 0); if (i) wide *= D(x, 'wide', 0.3) / 0.3; });
  const key = `${at.map((v) => v.toFixed(5))}/${a.t}`; let m = ways.get(h); if (!m) ways.set(h, (m = new Map())); let way = m.get(key); if (!way) { if (m.size > 60) m.clear(); m.set(key, (way = along(h, t.high, a.t, at))); } const [k, part] = held(h, now), w0 = way[k], w1 = way[k + 1] ?? w0; if (!w0) return undefined; const mix = (p: number, q: number) => p + (q - p) * part, w = { at: [mix(w0.at[0], w1.at[0]), mix(w0.at[1], w1.at[1])] as Pt, size: mix(w0.size, w1.size), turn: mix(w0.turn, w1.turn) };
  // Flat on it: as the corners went from that moment to this one.
  const W = 1000, big = (p: Pt[]) => p.map(([x, y]): Pt => [x * W, y * W * t.high]), go = goer(big(p0), big(cornersOf(h, now))), mid = go.put(at[0] * W, at[1] * W * t.high), dx = w.at[0] - mid[0] / W, dy = w.at[1] - mid[1] / W / t.high, r = (turn * Math.PI) / 180, up = a.how === 1, face = a.how === 2, put = (x: number, y: number): Pt => { const X = x * Math.cos(r) - y * Math.sin(r), Y = x * Math.sin(r) + y * Math.cos(r); if (face) { const q = (w.turn * Math.PI) / 180; return [w.at[0] + (X * Math.cos(q) - Y * Math.sin(q)) * w.size, w.at[1] + ((X * Math.sin(q) + Y * Math.cos(q)) * w.size) / t.high]; } const p = go.put((at[0] + X) * W, (at[1] * t.high + Y) * W); return [p[0] / W + dx, p[1] / W / t.high + dy]; }, half = (wide * size) / 2, low = up ? 0 : half * tall, top = up ? -2 * half * tall : -half * tall;
  return { at: w.at, size: w.size * size, turn: w.turn, spin: turn, wide: wide * size * w.size, quad: [put(-half, top), put(half, top), put(half, low), put(-half, low)], lay: (x, y) => put(x * size, y * size) };
}
