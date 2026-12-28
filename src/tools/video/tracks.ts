import { uid } from '../media/small';
import { cross, dense, dot, minus, onPicture, rayAt, sheet, shotAt, times, turned, unit, type Shot, type Solved, type V3 } from './camera';
import type { Followed } from './flat';
import { ignite, type FireSet } from './fire/presets';
import { follow, isTracking, tied } from './follow';
import { after, firm, outOf, room } from './graph';
import { inside, selOf, still, valueOf, type Layer, type Project, type Selection } from './model';
import { named, newNode, type ColourNode, type Pt } from './nodes';
import { cameraIn, kept, whole, written, type Held, type Side, type Track } from './place';
import { SIDES } from './placing';
import { layout, type Plane } from './planes';
import { keysOf, thinned } from './steady';
import type { Key } from '../media/keys';

/* Writes what was tracked into the project, and hangs things on it. */

const eyeOf = (q: Shot) => turned([q.r[0], q.r[3], q.r[6], q.r[1], q.r[4], q.r[7], q.r[2], q.r[5], q.r[8]], [-q.t[0], -q.t[1], -q.t[2]]), wayOf = (s: Solved, a: number, b: number) => { let l = 0, was: V3 | undefined; s.times.forEach((t, i) => { if (t < a - 1e-3 || t > b + 1e-3) return; const e = eyeOf(s.shots[i]); if (was) l += Math.hypot(...minus(e, was)); was = e; }); return l; };
/** How one solve of a film lies against another one: what is at `p` in the first is there in the second. Nothing where they do not show the same part. */
export function between(a: Solved, b: Solved): { to: (p: V3) => V3; way: (d: V3) => V3; big: number } | undefined {
  const from = Math.max(a.times[0], b.times[0]), end = Math.min(a.times.at(-1)!, b.times.at(-1)!); if (end - from < 0.2 || a.turns || b.turns) return undefined; const la = wayOf(a, from, end), lb = wayOf(b, from, end); if (!(la > 0 && lb > 0)) return undefined; const big = lb / la, mid = (from + end) / 2, sa = shotAt(a, mid), sb = shotAt(b, mid), q = sb.r, r = times([q[0], q[3], q[6], q[1], q[4], q[7], q[2], q[5], q[8]], sa.r), ea = eyeOf(sa), eb = eyeOf(sb), way = (d: V3) => turned(r, d);
  return { big, way, to: (p) => { const d = way(minus(p, ea)); return [0, 1, 2].map((i) => eb[i] + d[i] * big) as V3; } };
}
/** The tracks of a file that cover the same part of it. */
export const trackFor = (p: Project, file: string, from: number, to: number): Track | undefined => p.tracks?.filter((t) => t.file === file && Math.min(t.to, to) - Math.max(t.from, from) > 0.05).sort((a, b) => Math.min(b.to, to) - Math.max(b.from, from) - Math.min(a.to, to) + Math.max(a.from, from))[0];
const blank = (file: string, from: number, to: number, high: number): Track => ({ id: uid(), file, from, to, made: 0, high, metre: 1, walls: [], things: [] });
const side = (p: Plane, all: number): Side => ({ o: p.o, n: p.n, right: p.right, wide: p.wide, tall: p.tall, sure: Math.round(Math.min(1, (p.ids.length / Math.max(40, all * 0.25)) ** 0.5) * 100) / 100 });
/** A track with a new camera in it. The ground, walls and things keep their names, and what was set by hand stays where it was in the scene. */
export function solvedIn(was: Track | undefined, file: string, from: number, to: number, s: Solved): Track {
  const t = was ?? blank(file, from, to, s.high), l = layout(s), old = was && cameraIn(was), re = old && between(old, s), all = dense(s), hand = (x?: Side | null) => (x?.hand && re ? { ...x, o: re.to(x.o), n: re.way(x.n), right: re.way(x.right), wide: x.wide * re.big, tall: x.tall * re.big } : undefined), ground = hand(t.ground) ?? (l.ground && side(l.ground, all.length)), mine = t.walls.map(hand), found = kept(t.walls.map((x) => (x?.hand ? null : x)), old, l.walls.map((w) => side(w, all.length)), s), walls = Array.from({ length: Math.max(mine.length, found.length) }, (_, i) => mine[i] ?? found[i] ?? null);
  // A wall that was found, but whose number is taken by one set by hand.
  found.forEach((x, i) => { if (!x || !mine[i]) return; const k = walls.indexOf(null); if (k >= 0) walls[k] = x; else if (walls.length < SIDES) walls.push(x); });
  const near = l.ground ? median(s.shots.map((q) => Math.abs(dot(minus(eyeOf(q), l.ground!.o), l.ground!.n)))) : 0, deep = median(all.map((x) => onPicture(s, s.shots[s.shots.length >> 1], x.p)[2]).filter((z) => z > 0)), metre = t.real && re ? t.metre / re.big : near > 0 ? 1.5 / near : 5 / (deep || 5);
  const cam = written(s, all); whole.set(cam, s); return { ...t, from: was ? Math.min(t.from, from) : from, to: was ? Math.max(t.to, to) : to, made: Date.now(), high: s.high, metre, real: !!t.real && !!re, cam, ground, walls: walls.slice(0, SIDES) };
}
const median = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0;
/** A track with something in it that was followed by itself. `at`: it is a new try at this one. */
export function heldIn(was: Track | undefined, file: string, from: number, to: number, high: number, r: Omit<Followed, 'lost'>, every: number | undefined, at?: number): { track: Track; at: number } {
  const t = was ?? blank(file, from, to, high), one: Held = { list: r.list, at: r.at, ...(r.shape && { shape: r.shape }), ...(every && { every }), sure: 1 }, mid = (l: Held['list'], k: number) => { const x = l.reduce((a, b) => (Math.abs(b.t - k) < Math.abs(a.t - k) ? b : a)); return [0, 1].map((i) => x.p.reduce((a, p) => a + p[i] / 4, 0)); }, k = r.list[r.at].t;
  // The same thing again keeps its number.
  let i = at ?? t.things.findIndex((x) => { if (!x) return false; const a = mid(x.list, k), b = mid(r.list, k), w = Math.hypot(r.list[r.at].p[1][0] - r.list[r.at].p[0][0], r.list[r.at].p[1][1] - r.list[r.at].p[0][1]); return Math.hypot(a[0] - b[0], a[1] - b[1]) < w * 0.5; }); if (i < 0) i = t.things.indexOf(null); if (i < 0) i = Math.min(SIDES - 1, t.things.length); const things = t.things.slice(); while (things.length <= i) things.push(null); things[i] = one; return { track: { ...t, made: Date.now(), things }, at: i };
}
/** The spots of a track that lie on one of its sides. */
export const spotsOn = (s: Solved, x: Side) => s.points.filter((q) => Math.abs(dot(minus(q.p, x.o), x.n)) < Math.hypot(...minus(q.p, eyeOf(s.shots[s.shots.length >> 1]))) * 0.012 && Math.abs(dot(minus(q.p, x.o), x.right)) < x.wide * 0.6 + 1e-6);
/** A wall that was drawn: two spots along the line where it meets the ground, and one at its top. A plain wall has nothing on it that could be followed, so it can't be found by itself. */
export function wallOf(t: Track, now: number, [a, b, top]: Pt[]): Side | null {
  const s = cameraIn(t), g = t.ground; if (!s || s.turns || !g) return null; const eye = eyeOf(shotAt(s, now)), up = (dot(minus(eye, g.o), g.n) < 0 ? g.n.map((x) => -x) : g.n) as V3, hit = (at: Pt, o: V3, n: V3): V3 | null => { const { way } = rayAt(s, now, at), k = dot(minus(o, eye), n) / dot(way, n); return k > 0 && k < 1e4 * Math.abs(dot(minus(eye, g.o), up)) ? (eye.map((x, i) => x + way[i] * k) as V3) : null; };
  const A = hit(a, g.o, up), B = hit(b, g.o, up); if (!A || !B) return null; const right = unit(minus(B, A)), n0 = unit(cross(right, up)), n = (dot(n0, minus(eye, A)) < 0 ? n0.map((x) => -x) : n0) as V3, T = hit(top, A, n), tall = T ? dot(minus(T, A), up) : 0; if (!(tall > 0) || !(Math.hypot(...minus(B, A)) > 0)) return null;
  return { o: A.map((x, i) => (x + B[i]) / 2 + (up[i] * tall) / 2) as V3, n, right, wide: Math.hypot(...minus(B, A)), tall, sure: 1, hand: true, drawn: true };
}
/** Whether a spot of the picture is on a wall that was drawn. A little further along it still is. */
const onDrawn = (s: Solved, now: number, at: Pt, x: Side) => { const { eye, way } = rayAt(s, now, at), k = dot(minus(x.o, eye), x.n) / dot(way, x.n), d = minus(eye.map((e, i) => e + way[i] * k) as V3, x.o), along = dot(d, x.right), h = dot(d, unit(cross(x.right, x.n))); return k > 0 && Math.abs(along) < x.wide * 0.8 && Math.abs(h) < x.tall * 0.52 ? k : Infinity; };
/** What a place in the picture is on: the output of the tracker that most of the spots around it belong to. */
export function outAt(t: Track, now: number, at: Pt): string {
  const s = cameraIn(t); if (!s || s.turns) return 'cloud'; const drawn = t.walls.map((w, i) => ({ i, k: w?.drawn ? onDrawn(s, now, at, w) : Infinity })).sort((a, b) => a.k - b.k)[0]; if (drawn && drawn.k < Infinity) return `wall${drawn.i + 1}`; const shot = shotAt(s, now), eye = eyeOf(shot), near = s.points.flatMap((q) => { const [x, y, z] = onPicture(s, shot, q.p); return z > 0 && x > -0.1 && x < 1.1 ? [{ p: q.p, d: Math.hypot(x - at[0], (y - at[1]) * t.high) }] : []; }).sort((a, b) => a.d - b.d).slice(0, 9), /* Far spots say little. On a bare road there are no others, and what lies under the horizon there is the ground. */ weight = (q: { d: number }, i: number) => Math.min(1, (0.05 / q.d) ** 2) / (2 + i), floor = t.ground && sheet(s, now, at, [], 'on', 0.1, 0, 1, t.ground) ? 0.25 : 0, sum = near.reduce((n, q, i) => n + weight(q, i), floor);
  const all = [['ground', t.ground] as const, ...t.walls.map((w, i) => [`wall${i + 1}`, w] as const)].flatMap(([id, x]) => (x ? [{ id, n: x.hand && id === 'ground' ? sum : near.reduce((n, q, i) => n + (Math.abs(dot(minus(q.p, x.o), x.n)) < Math.hypot(...minus(q.p, eye)) * 0.012 ? weight(q, i) : 0), id === 'ground' ? floor : 0) }] : [])).sort((a, b) => b.n - a.n); return all[0] && all[0].n > sum * 0.4 ? all[0].id : 'cloud';
}
/** A surface set by hand, through three corners of a sheet that lies on it. */
export const byHand = (q: V3[]): Side => { const x = minus(q[1], q[0]), y = minus(q[0], q[3]); return { o: [0, 1, 2].map((j) => (q[0][j] + q[2][j]) / 2) as V3, n: unit(cross(x, y)), right: unit(x), wide: Math.hypot(...x), tall: Math.hypot(...y), sure: 1, hand: true }; };

/** Which outputs a Tracker shows for a track. */
export const shows = (t: Track): Record<string, number> => Object.fromEntries([['cam', t.cam && !t.cam.turns], ['ground', t.ground], ...Array.from({ length: SIDES }, (_, i) => [[`wall${i + 1}`, t.walls[i]], [`thing${i + 1}`, t.things[i]]]).flat()].map(([k, on]) => [`s.tracker.${k}`, on ? 1 : 0]));
/** Puts a track into a project, in the place of the one that had its name, and tells every Tracker about it. */
export function noted(p: Project, t: Track): Project {
  const v = shows(t), on = <T extends Layer>(x: T): T => (x.nodes?.some((n) => n.op === 'tracker' && n.say?.track === t.id) ? { ...x, nodes: x.nodes.map((n) => (n.op === 'tracker' && n.say?.track === t.id ? { ...n, v: { ...n.v, ...v } } : n)) } : x);
  return { ...p, tracks: p.tracks?.some((x) => x.id === t.id) ? p.tracks.map((x) => (x.id === t.id ? t : x)) : [...(p.tracks ?? []), t], clips: p.clips.map(on), texts: p.texts.map(on), ...(p.whole && { whole: on(p.whole) }) };
}

/** Where something is to go: an output of the tracker, the moment and the spot in the picture where it is put, and how wide it is there. */
export interface Put { out: string; at: Pt; t: number; wide: number; how: number; turn: number }
const near = (x: number, d = 1e5) => Math.round(x * d) / d;
/** Adds a Place to a graph, and a Tracker if there is none for that film yet. */
export function placed(l: ColourNode[], t: Track, p: Put, name?: string): { list: ColourNode[]; id: string; tracker: string } {
  const had = l.find((n) => n.op === 'tracker' && n.say?.track === t.id), tr: ColourNode = had ?? { ...newNode(), kind: 'shade', op: 'tracker', from: [], v: shows(t), say: { track: t.id } }, k = 's.place.', n: ColourNode = { ...newNode(), kind: 'shade', op: 'place', from: [], ...(name && { name }), ins: { on: `${tr.id}:${p.out}` }, v: { [`${k}u`]: near(p.at[0]), [`${k}w`]: near(p.at[1]), [`${k}t`]: near(p.t), [`${k}wide`]: near(p.wide), ...(p.how && { [`${k}how`]: p.how }), ...(p.turn && { [`${k}turn`]: p.turn }) } };
  return { list: [...(had ? [] : [tr]), n, ...l], id: n.id, tracker: tr.id };
}
/** Lays a file on a place, over what the graph shows. */
export function laidOn(l: ColourNode[], t: Track, p: Put, asset: string, /** Just into the corners of what was followed. */ straight = false): { list: ColourNode[]; id: string } {
  const w = firm(l), b = placed(w, t, p), a = straight ? { ...b, list: b.list.filter((n) => n.id !== b.id), id: `${b.tracker}:${p.out}` } : b, src: ColourNode = { ...newNode(), kind: 'source', asset, from: [], v: { 's.fit': 2 } }, pin: ColourNode = { ...newNode(), kind: 'shade', op: 'pinned', from: [], ins: { pic: src.id, on: a.id } }, over: ColourNode = { ...newNode(), kind: 'merge', how: 'over' }, end = outOf(w);
  return { list: room(firm([src, pin, ...a.list.filter((n) => isTracking(n) && !w.some((x) => x.id === n.id)), ...after(w, end, over).map((n) => (n.id === over.id ? { ...n, from: [n.from![0], pin.id] } : n))])), id: straight ? pin.id : a.id };
}
/** Lets a whole layer go along with a place. What it went along with before is taken off. */
export function tiedTo(l: ColourNode[], t: Track, p: Put): { list: ColourNode[]; id: string } { const w = loose(l), a = placed(w, t, p), go: ColourNode = { ...newNode(), kind: 'shade', op: 'goes', from: [], ins: { on: a.id } }; return { list: room(firm([...a.list, go])), id: a.id }; }
/** A graph without `Goes with`, and without places and trackers that nothing hangs on any more. */
export function loose(l: ColourNode[], all = false): ColourNode[] { let out = l.filter((n) => n.op !== 'goes' && !(all && isTracking(n))); for (;;) { const used = new Set(out.flatMap((n) => Object.values(n.ins ?? {}).map((x) => x.split(':')[0]))), next = out.filter((n) => !(n.kind === 'shade' && (n.op === 'place' || n.op === 'tracker')) || used.has(n.id)); if (next.length === out.length) return out.length ? out : [newNode()]; out = next; } }
/** Puts a whole fire on a place. It feels how it is carried, so its flames trail behind, and its box is wide enough for that. */
export function litOn(l: ColourNode[], t: Track, p: Put, set: FireSet, small: boolean): { list: ColourNode[]; id: string; fire: string } {
  const made = ignite(l, set, small), a = placed(made.list, t, p), eye = !p.out.startsWith('thing') && p.how !== 2 && !!t.cam && !t.cam.turns, mine = made.list.filter((n) => n.within === made.id), pic = mine.find((n) => n.op === 'fire')!, sim = mine.find((n) => n.op === 'firesim')!, size = (k: string, or: number) => sim.v[`s.firesim.size.${k}`] ?? or, wide = Math.max(size('x', 1.6), size('y', 2.4) * 1.1);
  // Where the ground is known, the fire lights up what is round it. The group gets a dial for that.
  const over = mine.find((n) => n.kind === 'merge' && n.from?.[1] === pic.id), glow: ColourNode | undefined = over && eye && set.nodes.dye?.v?.bright !== 0 ? { ...newNode(), kind: 'shade', op: 'firelight', from: [], ins: { pic: over.from![0], fire: pic.id, on: a.id }, within: made.id } : undefined;
  if (glow) a.list = [glow, ...a.list.map((n) => (n.id === over!.id ? { ...n, from: [glow.id, ...n.from!.slice(1)] } : n.id === made.id ? { ...n, face: { ...n.face, ins: [`${glow.id}|ins:pic|0`], knobs: [...(n.face?.knobs ?? []), { id: 'g.around', to: [{ node: glow.id, dial: 's.firelight.strength', at: [[0, 0], [1, 1]] as Pt[] }] }] } } : n))];
  return { list: room(firm(a.list.map((n) => (n.id === sim.id ? { ...n, v: { ...n.v, 's.firesim.size.x': wide, /* It burned there before the film came by. Only an explosion begins with the clip. */ ...(set.id !== 'blast' && n.v['s.firesim.before'] === undefined && { 's.firesim.before': 2 }) } } : n.id === pic.id ? { ...n, ins: { ...n.ins, on: a.id, ...(eye ? { eye: `${a.tracker}:cam` } : {}) } } : n.id === made.id ? { ...n, name: `${set.name} on the move` } : n)))), id: a.id, fire: made.id };
}

/** The nodes of tracking as they are added by hand: a Tracker for a film that was tracked, a Place at what the film shows now. */
export const freshTracker = (t: Track): Partial<ColourNode> => ({ kind: 'shade', op: 'tracker', v: shows(t), say: { track: t.id } });
/** What a layer looks like once everything that hangs on a track is written out as keyframes, and the track is let go of. */
export function baked<T extends Layer>(p: Project, sel: NonNullable<Selection>, x: T): T {
  const its = inside(p, sel); if (!its || !tied(x)) return x; const a = its.of(its.from), b = its.of(its.to), track = p.tracks?.find((t) => x.nodes!.some((n) => n.op === 'tracker' && n.say?.track === t.id)), every = track?.cam?.every ?? track?.things.find((h) => h?.every)?.every, own = 'asset' in x && x.asset === track?.file, step = own && every ? every : 1 / 30, first = own && every ? (track!.cam?.times ?? track!.things.find((h) => h)!.list.map((q) => q.t)).find((t) => t >= a - step) ?? a : a, times_: number[] = []; for (let t = first; t <= b + 1e-6 && times_.length < 4000; t += step) times_.push(Math.max(a, Math.min(b, t + (own ? step * 0.2 : 0))));
  const at = times_.map((t) => follow(still(x, t, true), x, t) as T), base = at[0], nodes = base.nodes ?? [newNode()], ids: string[] = [...('x' in x ? ['x', 'y', 'rotation', 'text' in x ? 'size' : 'scale', 'opacity'] : []), ...nodes.filter((n) => n.fx === 'pin' || n.fx === 'xform' || n.op === 'fire' || n.op === 'firecam' || n.op === 'firelight').flatMap((n) => Object.keys(n.v).map((k) => named(n.id, k)))], keys: Record<string, Key[]> = {}; let out: Layer = { ...x, nodes };
  for (const id of ids) { const v = at.map((y) => valueOf(y as Layer, id)), was = still(x, times_[0], true), lo = Math.min(...v), hi = Math.max(...v); if (hi - lo < 1e-6) { if (!id.startsWith('n:') && Math.abs(v[0] - valueOf(was as Layer, id)) > 1e-6) out = { ...out, [id]: v[0] } as Layer; continue; } const big = Math.max(1e-6, hi - lo) * 0.0004, l = thinned(times_.map((t, i) => ({ t: t - (own ? step * 0.2 : 0), v: [v[i] / big] })), 1).map((q) => ({ t: q.t, v: [q.v[0] * big] })); keys[id] = keysOf(l, 0, own ? every : undefined); }
  return { ...out, keys: { ...Object.fromEntries(Object.entries(x.keys ?? {}).filter(([k]) => !k.startsWith('n:') || nodes.some((n) => n.id === k.split(':')[1]))), ...keys } } as T;
}
/** Lets go of the track of a layer, and leaves keyframes that do the same. */
export const keyed = (s: { onAll: (fn: (p: Project) => Project) => void }, x: Layer) => s.onAll((p) => { const on = <T extends Layer>(y: T): T => (y.id === x.id ? baked(p, selOf(y), y) : y); return { ...p, clips: p.clips.map(on), texts: p.texts.map(on), ...(p.whole && { whole: on(p.whole) }) }; });
