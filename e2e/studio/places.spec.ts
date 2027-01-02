import { expect, test } from '@playwright/test';
import { onPicture, project, shotAt, solvedLike, turned, times, type M3, type Shot, type Solved, type V3 } from '../../src/tools/video/camera';
import { follow, isTracking, settle } from '../../src/tools/video/follow';
import { BLANK, WHOLE, newClip, still, type Asset, type Clip, type Project, type TextItem } from '../../src/tools/video/model';
import { cameraIn, kept, spotAt, written, chainOf, type Side, type Track } from '../../src/tools/video/place';
import { ignite, FIRE_SETS } from '../../src/tools/video/fire/presets';
import { seen } from '../../src/tools/video/fire/handles';
import { spaceOf, viewOf } from '../../src/tools/video/fire/look';
import { bodyOf, cameraOf, isFire } from '../../src/tools/video/fire/nodes';
import { STANDING, stoodOn } from '../../src/tools/video/render/onfilm';
import { sceneIn } from '../../src/tools/video/render/nodes';
import { fullOf } from '../../src/tools/video/model';
import { newNode, type ColourNode } from '../../src/tools/video/nodes';
import { baked, between, byHand, heldIn, laidOn, litOn, loose, noted, outAt, solvedIn, tiedTo, trackFor, wallOf, type Put } from '../../src/tools/video/tracks';
import { solve, type Path } from '../../src/tools/video/camera';

/* What hangs on a place in a tracked film goes where that place goes. The film is made up, so it is known where that is. */
const N = 61, HIGH = 0.5625, F = 0.9, spin = (a: number): M3 => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], cam = (k: number, big = 1): Shot => { const r = spin(0.15 * k), c: V3 = [0.8 * k * big, -1.4 * big, 4 * k * big]; return { r, t: turned(r, [-c[0], -c[1], -c[2]]) }; };
/** The same drive, seen in steps of another size and turned round: what another solve of the same film may give. */
const solved = (big = 1, round = 0): Solved => { const q = spin(round), back: M3 = [q[0], q[3], q[6], q[1], q[4], q[7], q[2], q[5], q[8]], pts = Array.from({ length: 300 }, (_, i): V3 => [((i * 7919) % 100) / 10 - 5, 0, 1 + ((i * 104729) % 200) / 10]).map((p) => turned(q, p.map((x) => x * big) as V3)); return solvedLike({ times: Array.from({ length: N }, (_, i) => i / 30), every: 1 / 30, shots: Array.from({ length: N }, (_, i) => { const s = cam(i / (N - 1), big); return { r: times(s.r, back), t: s.t }; }), points: pts.map((p, id) => ({ id, p })), focal: F, bend: 0, high: HIGH, error: 0.2, turns: false, told: true }); };
const up = (round: number): Side => ({ o: [0, 0, 0], n: turned(spin(round), [0, -1, 0]), right: turned(spin(round), [1, 0, 0]), wide: 10, tall: 20, sure: 1 });
const trackOf = (big = 1, round = 0, made = 1): Track => { const s = solved(big, round); return { id: 'T', file: 'film', from: 0, to: 2, made, high: HIGH, metre: 1 / big, cam: written(s, s.points), ground: up(round), walls: [], things: [] }; };
const film: Asset = { id: 'film', kind: 'video', name: 'film', url: 'x', duration: 2, w: 1920, h: 1080 }, sign: Asset = { ...film, id: 'sign', kind: 'image', w: 800, h: 400 }, assets = new Map([film, sign].map((a) => [a.id, a]));
/** A spot on the ground, 6 m ahead, and where it is in the picture. */
const SPOT: V3 = [0.5, 0, 6], where = (t: number, p: V3 = SPOT) => { const [x, y, z] = project(cam((t * 30) / (N - 1)), p, F); return { at: [x + 0.5, y / HIGH + 0.5], z }; }, AT = 0.5, a0 = where(AT);
const tracker: ColourNode = { id: 't', kind: 'shade', op: 'tracker', v: { 's.tracker.cam': 1, 's.tracker.ground': 1 }, say: { track: 'T' }, from: [] }, place = (more: Record<string, number> = {}, on = 't:ground'): ColourNode => ({ id: 'p', kind: 'shade', op: 'place', from: [], ins: { on }, v: { 's.place.u': a0.at[0], 's.place.w': a0.at[1], 's.place.t': AT, 's.place.wide': 0.2, ...more } });
const text: TextItem = { id: 'x', text: 'Hi', start: 0, duration: 2, x: 0.1, y: -0.2, size: 50, rotation: 0, font: 'Lexend', color: '#fff', box: '', outline: '', align: 'center', motion: 'none', nodes: [{ id: 'n', v: {} }, tracker, place(), { id: 'g', kind: 'shade', op: 'goes', v: {}, ins: { on: 'p' }, from: [] }] };
const clip = (nodes?: ColourNode[]): Clip => ({ ...newClip(film), id: 'c', nodes }), put = (more: Partial<Project>, track = trackOf()): Project => { const p = { ...BLANK, clips: [clip()], ...more, tracks: [track] }; settle({ project: p, assets }); return p; };
const near = (a: number[], b: number[], off: number) => a.forEach((x, i) => expect(Math.abs(x - b[i]), `${a} is not ${b}`).toBeLessThan(off));

test('places: a spot on the ground is found again in every picture', () => {
  const t = trackOf(), c = chainOf([tracker, place()], 'p')!; expect(c).toMatchObject({ track: 'T', out: 'ground' }); expect(cameraIn(t)).toBe(cameraIn(t));
  for (const now of [0, 0.5, 1, 1.4]) { const s = spotAt(t, c, now)!, w = where(now); near(s.at, w.at, 1e-4); expect(s.size).toBeCloseTo(a0.z / w.z, 3); expect(s.wide).toBeCloseTo((0.2 * a0.z) / w.z, 3); }
  const s = spotAt(t, c, 1)!, half = (0.1 * a0.z) / F, r = cam((AT * 30) / (N - 1)).r, right: V3 = [r[0], 0, r[2]], l = Math.hypot(...right); near(s.quad![2], where(1, [0, 1, 2].map((i) => SPOT[i] + ((right[i] + [-r[2], 0, r[0]][i] * -1) / l) * half) as V3).at, 2e-3); expect(s.eye!.up).toBeGreaterThan(spotAt(t, c, 0)!.eye!.up); expect(Math.abs(spotAt(t, c, AT)!.eye!.round)).toBeLessThan(0.01);
});
test('places: a text goes along, and is where its sliders say at the moment it was hung there', () => {
  put({ texts: [text] }); const at = (t: number) => still(text, t); near([at(AT).x, at(AT).y, at(AT).size], [0.1, -0.2, 50], 1e-3); expect(at(AT).nodes).toBeUndefined();
  for (const t of [0, 1, 1.4]) { const x = at(t), w = where(t), k = a0.z / w.z; near([x.x, x.y, x.size / 50], [w.at[0] - 0.5 + (0.1 - a0.at[0] + 0.5) * k, w.at[1] - 0.5 + (-0.2 - a0.at[1] + 0.5) * k, k], 0.004); }
  expect(still(text, 1, true)).toBe(text); const free = { ...text, id: 'y', nodes: undefined }; expect(still(free, 1)).toBe(free);
});
test('places: when the film is tracked again, everything goes to the new track', () => {
  const p = put({ texts: [text] }), was = [0.2, 1, 1.5].map((t) => still(text, t)); settle({ project: { ...p, tracks: [trackOf(3.7, 0.8, 2)] }, assets }); [0.2, 1, 1.5].forEach((t, i) => { const x = still(text, t); near([x.x, x.y, x.size / 50, x.rotation / 50], [was[i].x, was[i].y, was[i].size / 50, was[i].rotation / 50], 2e-3); });
  // Metres stay metres.
  const moved = { ...text, id: 'z', nodes: text.nodes!.map((n) => (n.id === 'p' ? place({ 's.place.side': 2 }) : n)) }; put({ texts: [moved] }); const a = still(moved, 1); put({ texts: [moved] }, trackOf(3.7, 0.8, 2)); const b = still(moved, 1); near([a.x, a.y], [b.x, b.y], 2e-3); expect(a.x).toBeGreaterThan(was[1].x + 0.1);
});
test('places: without its track a layer stays where its sliders say', () => { settle({ project: { ...BLANK, clips: [clip()], texts: [text] }, assets }); const x = still({ ...text, nodes: text.nodes!.map((n) => (n.id === 't' ? { ...n, say: { track: 'gone' } } : n)) }, 1); expect([x.x, x.y, x.size, x.nodes]).toEqual([0.1, -0.2, 50, undefined]); });
test('places: a place on a place, its size, and a picture lying on it', () => {
  const on: ColourNode[] = [{ id: 'n', v: {} }, tracker, place(), { ...place({}, 'p'), id: 'q', v: { 's.place.ahead': 2, 's.place.size': 2 } }, { id: 's', kind: 'source', asset: 'sign', from: [], v: { 's.fit': 2 } }, { id: 'k', kind: 'shade', op: 'pinned', v: {}, from: [], ins: { pic: 's', on: 'q' } }, { id: 'm', kind: 'merge', how: 'over', from: ['n', 'k'], v: {}, out: true }], c = clip(on); put({ clips: [c] }); const l = still(c, 1).nodes!, k = l.find((n) => n.id === 'k')!;
  expect(l.map((n) => n.id)).toEqual(['n', 's', 'k', 'm']); expect(k.fx).toBe('pin'); expect(k.from).toEqual(['s']); expect(l.some(isTracking)).toBe(false); const mid = spotAt(trackOf(), chainOf(on, 'q')!, 1)!; near(mid.at, where(1, [SPOT[0] - 2 * Math.sin(0.15 * 0.25), 0, 6 + 2 * Math.cos(0.15 * 0.25)]).at, 0.02); expect(mid.wide).toBeGreaterThan(0.2 * 1.2);
  const v = (q: string) => k.v[`f.pin.${q}`]; expect(v('ay')).toBeLessThan(v('dy')); expect(v('bx') - v('ax')).toBeLessThan(v('cx') - v('dx')); // further back is smaller
  // The same picture on a layer of its own that covers the whole film.
  const t = { ...text, id: 'w', x: 0, y: 0, nodes: on }; const p = { ...BLANK, clips: [clip()], texts: [t], tracks: [trackOf()] }; settle({ project: p, assets, size: (_, w, h) => ({ w, h }) }); const k2 = still(t, 1).nodes!.find((n) => n.id === 'k')!; near(['ax', 'ay', 'cx', 'cy'].map((q) => k2.v[`f.pin.${q}`]), ['ax', 'ay', 'cx', 'cy'].map(v), 1e-6);
});
test('places: a fire stands on it, and goes by what its own sliders add', () => {
  for (const set of FIRE_SETS.filter((x) => !x.picture)) for (const eye of [false, true]) {
    const made = ignite([{ id: 'n', v: {} }], set, true), pic = made.list.find((n) => n.op === 'fire')!, list = [...made.list.map((n) => (n === pic ? { ...n, ins: { ...n.ins, on: 'p', ...(eye ? { eye: 't:cam' } : {}) } } : n)), tracker, place()], c = clip(list); put({ clips: [c] });
    for (const t of [0.5, 1, 1.4]) { const l = fullOf(still(c, t)), sim = l.find((n) => n.op === 'firesim')!, size = (['x', 'y', 'z'] as const).map((k, i) => sim.v[`s.firesim.size.${k}`] ?? [1.6, 2.4, 1.6][i]) as V3, body = bodyOf(l, pic.id), view = viewOf(cameraOf(l, pic.id), size), foot = seen(view, spaceOf(body, size).out([0, 0, 0]), 16 / 9); expect(l.some(isTracking)).toBe(false); expect(l.filter(isFire).length).toBeGreaterThan(1); near([foot.x, foot.y], where(t).at, 0.003); if (eye) expect(cameraOf(l, pic.id).up).toBeGreaterThan(5); }
  }
});
test('places: a 3D scene stands on it, and every corner of it is seen where the camera of the film would see it', () => {
  const on = [{ id: 'n', v: {} }, { id: 's3', kind: 'shade', op: 'scene3d', from: [], ins: { on: 'p' }, v: { 's.scene3d.size.x': 3 } }, tracker, place()] as ColourNode[], c = clip(on); put({ clips: [c] }); const half = (0.1 * a0.z) / F, r = cam((AT * 30) / (N - 1)).r, l = Math.hypot(r[0], r[2]), right: V3 = [r[0] / l, 0, r[2] / l], ahead: V3 = [-right[2], 0, right[0]];
  for (const x of [c, { ...c, x: 0.1, y: -0.05, scale: 1.4, rotation: 20 }]) for (const t of [0, 0.5, 1, 1.4]) {
    put({ clips: [x] }); const n = still(x, t).nodes!.find((q) => q.id === 's3')!, v = sceneIn([n], 's3').scene.eye.full!; expect(n.ins).toEqual({}); for (const a of [v.x, v.y]) expect(Math.hypot(...a)).toBeCloseTo(1, 4); expect(v.x[0] * v.y[0] + v.x[1] * v.y[1] + v.x[2] * v.y[2]).toBeCloseTo(0, 4);
    const F0 = v.z.map((q, i) => q - v.x[i] * (v.z[0] * v.x[0] + v.z[1] * v.x[1] + v.z[2] * v.x[2]) - v.y[i] * (v.z[0] * v.y[0] + v.z[1] * v.y[1] + v.z[2] * v.y[2])) as V3, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // Three units of the scene are as wide as the place.
    for (const q of [[0, 0, 0], [1.5, 0, 0], [0, 0, -1.5], [-1, 0.8, 1]] as V3[]) { const d = q.map((e, i) => e - v.eye[i]) as V3, far = dot(d, F0), at = [0.5 + (dot(d, v.x) / far - dot(v.z, v.x)) / (2 * v.tall * (16 / 9)), 0.5 - (dot(d, v.y) / far - dot(v.z, v.y)) / (2 * v.tall)], k = half / 1.5, w = where(t, [0, 1, 2].map((i) => SPOT[i] + right[i] * q[0] * k - ahead[i] * q[2] * k - (i === 1 ? q[1] * k : 0)) as V3).at; near(at, w, 0.004); }
  }
  // Without its track it is a scene like any other.
  const gone = clip(on.map((q) => (q.id === 't' ? { ...q, say: { track: 'gone' } } : q))); put({ clips: [gone] }); const n = still(gone, 1).nodes!.find((q) => q.id === 's3')!; expect(n.ins).toEqual({}); expect(sceneIn([n], 's3').scene.eye.full).toBeUndefined();
});
test('places: every ready-made 3D scene that can stand in a film stands there, and only its shadow falls on the ground', () => {
  expect(STANDING.length).toBeGreaterThan(8); for (const set of STANDING) {
    const made = stoodOn([newNode()], trackOf(), { ...PUT, wide: 0.2 }, set, true), c = clip(made.list); put({ clips: [c] }); const l = fullOf(still(c, 1)), pic = l.find((n) => n.op === 'scene3d')!, { scene } = sceneIn(l, pic.id), ground = scene.things.filter((t) => t.flat && t.catch);
    expect(l.some(isTracking)).toBe(false); expect(scene.eye.full, set.id).toBeTruthy(); expect(ground.length, set.id).toBeGreaterThan(0); for (const t of ground) expect(Math.abs(t.at![10]), set.id).toBeLessThan(0.01); expect(scene.behind).toBe(false);
  }
});
test('places: on a thing that moves by itself', () => {
  const list = Array.from({ length: N }, (_, i) => { const x = 0.2 + i * 0.005, s = 0.1 + i * 0.001; return { t: i / 30, p: [[x, 0.4], [x + s, 0.4], [x + s, 0.4 + s], [x, 0.4 + s]] as [number, number][] }; }), t: Track = { ...trackOf(), cam: undefined, ground: undefined, things: [null, { list, every: 1 / 30, at: 0, sure: 1 }] }, c = chainOf([tracker, { ...place({}, 't:thing2'), v: { 's.place.u': 0.25, 's.place.w': 0.45, 's.place.t': 0, 's.place.wide': 0.05 } }], 'p')!, s = spotAt(t, c, 1)!; near(s.at, [0.35 + 0.065, 0.4 + 0.065], 1e-3); expect(s.size).toBeCloseTo(1.3, 2); near(s.quad![0], [0.415 - 0.0325, 0.465 - 0.0325 / HIGH], 2e-3);
});
test('places: a picture that was missed while a thing was followed does not make it stop', () => {
  const list = Array.from({ length: N }, (_, i) => { const x = 0.2 + i * 0.005; return { t: i / 30, p: [[x, 0.4], [x + 0.1, 0.4], [x + 0.1, 0.5], [x, 0.5]] as [number, number][] }; }), of = (l: typeof list): Track => ({ ...trackOf(), cam: undefined, ground: undefined, things: [{ list: l, every: 1 / 30, at: 0, sure: 1 }] }), all = of(list), some = of(list.filter((_, i) => i % 7 !== 3 && i !== 11)), c = chainOf([tracker, { ...place({}, 't:thing1'), v: { 's.place.u': 0.25, 's.place.w': 0.45, 's.place.t': 0, 's.place.wide': 0.05 } }], 'p')!;
  for (let i = 0; i < N - 1; i++) for (const part of [0.05, 0.5, 0.9]) near(spotAt(some, c, (i + part) / 30)!.at, spotAt(all, c, (i + part) / 30)!.at, 1e-4);
});
test('places: walls keep their numbers when the film is tracked again', () => {
  const a: Side = { o: [-3, -1, 8], n: [1, 0, 0], right: [0, 0, 1], wide: 1, tall: 1, sure: 1 }, b: Side = { ...a, o: [3, -1, 9] }, c: Side = { ...a, o: [0, -2, 14] }, s = solved(); expect(kept([a, b], s, [c, b, a], s)).toEqual([a, b, c]); expect(kept([a, b], s, [b], s)).toEqual([null, b]); expect(kept([], undefined, [b], s)).toEqual([b]);
});

const PUT: Put = { out: 'ground', at: a0.at as [number, number], t: AT, wide: 0.2, how: 0, turn: 0 };
test('places: one tap makes the nodes, and they stay out of the picture', () => {
  const t = trackOf(), l = [newNode()], a = laidOn(l, t, PUT, 'sign'), b = laidOn(a.list, t, { ...PUT, how: 1 }, 'sign'); expect(a.list.map((n) => n.op ?? n.fx ?? n.how ?? n.kind ?? 'plain').sort()).toEqual(['over', 'pinned', 'place', 'plain', 'source', 'tracker']); expect(b.list.filter((n) => n.op === 'tracker')).toHaveLength(1); expect(b.list.filter((n) => n.op === 'place')).toHaveLength(2);
  const c = clip(b.list); put({ clips: [c] }); const now = still(c, 1).nodes!; expect(now.filter((n) => n.fx === 'pin')).toHaveLength(2); expect(now.some(isTracking)).toBe(false); expect(now.every((n) => (n.from ?? []).every((x) => x === 'in' || now.some((m) => m.id === x)))).toBe(true); expect(now.filter((n) => n.out)).toHaveLength(1);
  const one = tiedTo(l, t, PUT), two = tiedTo(one.list, t, PUT); expect(two.list.filter((n) => n.op === 'goes')).toHaveLength(1); expect(two.list.filter((n) => n.op === 'place')).toHaveLength(1); expect(loose(two.list).some(isTracking)).toBe(false);
});
test('places: turned into keyframes it all stays where it was', () => {
  const t = trackOf(), c = clip(litOn(laidOn([newNode()], t, PUT, 'sign').list, t, { ...PUT, wide: 0.1 }, FIRE_SETS[0], true).list), x: TextItem = { ...text, id: 'k', nodes: tiedTo([newNode()], t, PUT).list }, p = put({ clips: [c], texts: [x] }), c1 = baked(p, { kind: 'clip', id: 'c' }, c), x1 = baked(p, { kind: 'text', id: 'k' }, x); expect([c1, x1].some((y) => y.nodes?.some((n) => isTracking(n) || n.ins?.on))).toBe(false); expect(c1.keys).toBeTruthy(); expect(baked(p, { kind: 'clip', id: 'c' }, c1)).toBe(c1);
  for (const k of [0, 9, 22, 41, 60]) { const at = k / 30 + 0.005, a = still(c, at).nodes!, b = still(c1, at).nodes!; for (const n of a) { const m = b.find((y) => y.id === n.id)!; expect(m, n.id).toBeTruthy(); for (const [id, v] of Object.entries(n.v)) if (n.fx === 'pin' || n.op === 'fire' || n.op === 'firecam') expect(Math.abs((m.v[id] ?? 0) - v), `${id} at ${at}`).toBeLessThan(id.includes('firecam') ? 0.05 : 0.004); } const u = still(x, k / 30), w = still(x1, k / 30); near([u.x, u.y, u.size / 50], [w.x, w.y, w.size / 50], 0.003); }
});
test('places: a fire on the ground lights up the ground where it stands', () => {
  const t = { ...trackOf(), walls: [{ o: [3, 0, 6], n: [-1, 0, 0], right: [0, 0, 1], wide: 9, tall: 3, sure: 1 } as Side] }, made = litOn([newNode()], t, { ...PUT, wide: 0.1 }, FIRE_SETS[0], true).list, c = clip(made), light = made.find((n) => n.op === 'firelight')!; expect(light.within).toBeTruthy(); expect(made.find((n) => n.kind === 'merge')!.from![0]).toBe(light.id); expect(made.find((n) => n.kind === 'group')!.face!.knobs!.some((k) => k.id === 'g.around')).toBe(true);
  const p = put({ clips: [c] }); settle({ project: { ...p, tracks: [t] }, assets });
  for (const now of [0, 0.5, 1.2]) {
    const x = still(c, now), n = x.nodes!.find((y) => y.op === 'firelight')!, g = (k: string) => n.v[`s.firelight.${k}`], [X, Y] = where(now).at, ray: V3 = [g('rox') + g('rux') * X + g('rvx') * Y, g('roy') + g('ruy') * X + g('rvy') * Y, 1], side = (i: number) => [g(`s${i}x`), g(`s${i}y`), g(`s${i}z`)], far = (i: number) => g(`s${i}d`) / side(i).reduce((a, q, k) => a + q * ray[k], 0); expect(n.ins!.on).toBeUndefined(); expect(x.nodes!.some(isTracking)).toBe(false);
    // The pixel at the fire's foot looks at the ground just there, and the light hangs 0.9 of its width over that. The wall is on the other side of it.
    const hit = ray.map((q) => q * far(0)), up = [g('ax') - hit[0], g('ay') - hit[1], g('az') - hit[2]]; expect(Math.hypot(...up)).toBeCloseTo(0.9, 2); expect(Math.abs(up.reduce((a, q, k) => a + q * side(0)[k], 0))).toBeCloseTo(0.9, 2); expect(far(1) < 0 || far(1) > far(0)).toBe(true); expect(g('bx')).toBeCloseTo(X, 2);
  }
  // Without a camera that was solved, nothing is added that would do nothing.
  expect(litOn([newNode()], { ...t, cam: undefined }, { ...PUT, wide: 0.1 }, FIRE_SETS[0], true).list.some((n) => n.op === 'firelight')).toBe(false);
});
test('places: a plain wall is drawn in three taps, and stays where it is', () => {
  const t = trackOf(), up = (x: number, y: number, z: number, now = AT) => where(now, [x, y, z]).at as [number, number], w = wallOf(t, AT, [up(3, 0, 6), up(3, 0, 12), up(3, -2, 9)])!; expect(w.tall).toBeCloseTo(2, 2); expect(w.wide).toBeCloseTo(6, 1); near(w.o, [3, -1, 9], 0.02); near(w.n, [-1, 0, 0], 0.01);
  const on = { ...t, walls: [null, w] }; expect(outAt(on, AT, up(3, -1, 8))).toBe('wall2'); expect(outAt(on, 0.2, up(3, -1, 8, 0.2))).toBe('wall2'); expect(outAt(on, AT, up(2, 0, 8))).toBe('ground'); expect(outAt(on, AT, up(3, -2.6, 9))).not.toBe('wall2');
  // Above the ground on both ends, or a top under the foot, is no wall.
  expect(wallOf(t, AT, [up(3, 0, 6), up(3, 0, 12), up(2, 0, 7)])).toBeNull(); expect(wallOf(t, AT, [[0.2, 0.05], [0.5, 0.05], [0.3, 0.01]])).toBeNull();
});
test('places: what was set by hand stays when the film is tracked again', () => {
  const a = solved(), b = solved(2.5, 1.1), m = between(a, b)!; expect(m.big).toBeCloseTo(2.5, 3); near(m.to([1, 0, 5]), turned(spin(1.1), [2.5, 0, 12.5]), 1e-3);
  const x = (s: Solved, big: number, r: number) => [[-1, 5], [1, 5], [1, 3], [-1, 3]].map(([u, v]) => turned(spin(r), [u * big, 0, v * big])) as V3[], mine = byHand(x(a, 1, 0)); expect(Math.abs(mine.n[1])).toBeCloseTo(1, 6); const t = { ...trackOf(), ground: mine, walls: [null, { ...mine, o: [3, -1, 6] as V3, n: [-1, 0, 0] as V3 }], real: true, metre: 0.7 };
  const now = solvedIn(t, 'film', 0, 2, { ...b, paths: b.points.map(() => ({ from: 0, at: [] })) }); expect(now.id).toBe('T'); expect(now.made).toBeGreaterThan(1); expect(now.metre).toBeCloseTo(0.7 / 2.5, 4); near(now.ground!.n, mine.n, 1e-6); near(now.walls[1]!.o, turned(spin(1.1), [7.5, -2.5, 15]), 1e-3); expect(now.walls[1]!.hand).toBe(true);
});
test('places: a followed thing keeps its number, and every Tracker hears of it', () => {
  const list = (x: number) => Array.from({ length: 10 }, (_, i) => ({ t: i / 30, p: [[x, 0.4], [x + 0.1, 0.4], [x + 0.1, 0.5], [x, 0.5]] as [number, number][] })), a = heldIn(undefined, 'film', 0, 2, HIGH, { list: list(0.2), at: 0 }, 1 / 30), b = heldIn(a.track, 'film', 0, 2, HIGH, { list: list(0.6), at: 0 }, 1 / 30), c = heldIn(b.track, 'film', 0, 2, HIGH, { list: list(0.21), at: 0 }, 1 / 30); expect([a.at, b.at, c.at]).toEqual([0, 1, 0]); expect(c.track.things).toHaveLength(2);
  const n: ColourNode = { ...tracker, say: { track: a.track.id }, v: {} }, p = noted({ ...BLANK, clips: [clip([newNode(), n])] }, b.track); expect(p.clips[0].nodes![1].v).toMatchObject({ 's.tracker.thing1': 1, 's.tracker.thing2': 1, 's.tracker.thing3': 0, 's.tracker.ground': 0 }); expect(trackFor(p, 'film', 1, 5)?.id).toBe(a.track.id); expect(trackFor(p, 'film', 3, 5)).toBeUndefined(); expect(noted(p, c.track).tracks).toHaveLength(1);
});
test('places: a drive that is worked out twice puts everything in the same spots', async () => {
  test.setTimeout(90_000); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.283 * rnd()), pts = Array.from({ length: 420 }, (_, i): V3 => (i % 2 ? [rnd() * 9 - 4, 0, 1 + rnd() * 22] : [i % 4 ? -5 : 5.5, -rnd() * 4, 2 + rnd() * 24]));
  const once = async () => { const paths: Path[] = []; for (const p of pts) { let cur: Path | null = null; for (let k = 0; k < N; k++) { const [u, v, z] = project(cam(k / (N - 1)), p, F); if (!(z > 0.1 && Math.abs(u) < 0.49 && Math.abs(v) < 0.275)) { cur = null; continue; } if (!cur) paths.push((cur = { from: k, at: [] })); cur.at.push(u + noise() * 0.0002, v + noise() * 0.0002); } } return { ...(await solve(paths, N, () => true, HIGH, F))!, paths, high: HIGH, times: Array.from({ length: N }, (_, i) => i / 30), every: 1 / 30 }; };
  const a = solvedIn(undefined, 'film', 0, 2, await once()); expect(a.ground).toBeTruthy(); expect(a.walls.filter(Boolean).length).toBeGreaterThan(0); expect(outAt(a, AT, PUT.at)).toBe('ground'); expect(JSON.stringify(a).length).toBeLessThan(120_000); const c = clip(litOn(laidOn([newNode()], a, PUT, 'sign').list, a, PUT, FIRE_SETS[0], true).list), x = { ...text, nodes: tiedTo([newNode()], a, PUT).list }, look = () => [0, 0.6, 1.2].map((t) => { const l = still(c, t).nodes!, y = still(x, t), pin = l.find((n) => n.fx === 'pin')!; return [...Object.values(pin.v), y.x, y.y, y.size / 100]; }); put({ clips: [c], texts: [x] }, a); const was = look(), b = solvedIn(a, 'film', 0, 2, await once()); expect(b.id).toBe(a.id); put({ clips: [c], texts: [x] }, b); look().forEach((l, i) => near(l, was[i], 0.004)); for (const t of [0, 1.2]) near(spotAt(b, chainOf(x.nodes, x.nodes.find((n) => n.op === 'place')!.id)!, t)!.at, where(t).at, 0.004);
});
