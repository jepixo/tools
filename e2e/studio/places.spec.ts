import { expect, test } from '@playwright/test';
import { onPicture, project, shotAt, solvedLike, turned, times, type M3, type Shot, type Solved, type V3 } from '../../src/tools/video/camera';
import { follow, isTracking, settle } from '../../src/tools/video/follow';
import { BLANK, WHOLE, newClip, still, type Asset, type Clip, type Project, type TextItem } from '../../src/tools/video/model';
import { cameraIn, kept, spotAt, written, chainOf, type Side, type Track } from '../../src/tools/video/place';
import { ignite, FIRE_SETS } from '../../src/tools/video/fire/presets';
import { seen } from '../../src/tools/video/fire/handles';
import { spaceOf, viewOf } from '../../src/tools/video/fire/look';
import { bodyOf, cameraOf, isFire } from '../../src/tools/video/fire/nodes';
import { fullOf } from '../../src/tools/video/model';
import type { ColourNode } from '../../src/tools/video/nodes';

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
test('places: on a thing that moves by itself', () => {
  const list = Array.from({ length: N }, (_, i) => { const x = 0.2 + i * 0.005, s = 0.1 + i * 0.001; return { t: i / 30, p: [[x, 0.4], [x + s, 0.4], [x + s, 0.4 + s], [x, 0.4 + s]] as [number, number][] }; }), t: Track = { ...trackOf(), cam: undefined, ground: undefined, things: [null, { list, every: 1 / 30, at: 0, sure: 1 }] }, c = chainOf([tracker, { ...place({}, 't:thing2'), v: { 's.place.u': 0.25, 's.place.w': 0.45, 's.place.t': 0, 's.place.wide': 0.05 } }], 'p')!, s = spotAt(t, c, 1)!; near(s.at, [0.35 + 0.065, 0.4 + 0.065], 1e-3); expect(s.size).toBeCloseTo(1.3, 2); near(s.quad![0], [0.415 - 0.0325, 0.465 - 0.0325 / HIGH], 2e-3);
});
test('places: walls keep their numbers when the film is tracked again', () => {
  const a: Side = { o: [-3, -1, 8], n: [1, 0, 0], right: [0, 0, 1], wide: 1, tall: 1, sure: 1 }, b: Side = { ...a, o: [3, -1, 9] }, c: Side = { ...a, o: [0, -2, 14] }, s = solved(); expect(kept([a, b], s, [c, b, a], s)).toEqual([a, b, c]); expect(kept([a, b], s, [b], s)).toEqual([null, b]); expect(kept([], undefined, [b], s)).toEqual([b]);
});
