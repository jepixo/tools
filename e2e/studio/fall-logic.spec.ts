// Physics of 3D scenes, worked out without a browser: things fall, stop, push and hold on to each other, and any moment looks the same however one gets there.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { split, still, type Clip, type Project, type Whole } from '../../src/tools/video/model';
import { drop, fallen, falls } from '../../src/tools/video/physics/falls';
import { forget, knocks, ready } from '../../src/tools/video/physics/film';
import { sceneOf } from '../../src/tools/video/fire/nodes';
import { poolAt } from '../../src/tools/video/water/nodes';
import { run } from '../../src/tools/video/mesh/commands';
import '../../src/tools/video/physics/acts';
import { FRESH, Work } from '../../src/tools/video/mesh/work';
import { mapOf, meshFrom, worldOf } from '../../src/tools/video/mesh/nodes';
import { sceneIn } from '../../src/tools/video/render/nodes';
import type { ColourNode } from '../../src/tools/video/nodes';
import { SHADERS } from '../../src/tools/video/shaders';

type V = Record<string, number | number[]>;
const flat = (op: string, v: V = {}) => Object.fromEntries(Object.entries(v).flatMap(([k, x]) => (Array.isArray(x) ? ['x', 'y', 'z'].map((c, i) => [`s.${op}.${k}.${c}`, x[i]]) : [[`s.${op}.${k}`, x]]))) as Record<string, number>;
const node = (id: string, op: string, v: V = {}, ins: Record<string, string> = {}, more: Partial<ColourNode> = {}): ColourNode => ({ id, kind: 'shade', op, from: [], v: flat(op, v), ins, ...more });
const thing = (id: string, v: V, ins: Record<string, string> = {}) => node(id, 'object3d', v, ins);
const FLOOR = thing('floor', { kind: 5, size: [90, 1, 90] });
/** A whole layer with one scene in it. */
const film = (list: ColourNode[], ins: Record<string, string> = {}, more: Partial<Whole> = {}) => ({ id: 'whole', nodes: [...list, node('scene', 'scene3d', {}, { ...Object.fromEntries(list.filter((n) => ['object3d', 'rig3d'].includes(n.op!)).map((n, i) => [`t${i + 1}`, `${n.id}:t`])), ...ins }, { out: true })], ...more }) as unknown as Whole;
const at = (x: Whole, t: number, id: string) => { const l = still(x as unknown as Clip, t).nodes!, m = worldOf(l, mapOf(l).get(id)!); return [m[9], m[10], m[11]]; };
test.describe.configure({ mode: 'default' });
test.beforeAll(async () => { await ready(readFileSync('src/tools/video/physics/world.wasm')); });
test.beforeEach(() => { forget(); drop.exact = true; });

test('a box falls and comes to rest on the floor', () => {
  const x = film([FLOOR, thing('box', { pos: [0, 3, 0], size: [0.5, 0.5, 0.5] }, { body: 'b:b' }), node('b', 'body3d')]); expect(falls(x)).toBe(true);
  expect(at(x, 0, 'box')[1]).toBeCloseTo(3.25, 5); expect(at(x, 0.5, 'box')[1]).toBeCloseTo(3.25 - 0.5 * 9.81 * 0.25, 1); expect(at(x, 4, 'box')[1]).toBeCloseTo(0.25, 1); expect(at(x, 4, 'floor')).toEqual([0, 0, 0]);
  const was = at(x, 0.4, 'box'); forget(); expect(at(x, 0.4, 'box')).toEqual(was); forget(); at(x, 3, 'box'); expect(at(x, 0.4, 'box')).toEqual(was);
});
test('the renderer is given the thing where it fell', () => { const x = film([FLOOR, thing('box', { pos: [0, 3, 0] }, { body: 'b:b' }), node('b', 'body3d')]), l = still(x as unknown as Clip, 3).nodes!, s = sceneIn(l, 'scene').scene.things.find((y) => y.id === 'box')!; expect(s.at![10]).toBeCloseTo(0.25, 1); });
test('sliders show where things begin, not where they fell', () => { const x = film([FLOOR, thing('box', { pos: [0, 3, 0] }, { body: 'b:b' }), node('b', 'body3d')]); expect(still(x as unknown as Clip, 3, true).nodes!.find((n) => n.id === 'box')!.v['s.object3d.pos.y']).toBe(3); });
test('what has keyframes pushes, and what is hung on a falling thing goes along', () => {
  const x = film([FLOOR, thing('ram', { pos: [-3, 0, 0], size: [0.5, 1, 1] }), thing('ball', { kind: 1, pos: [0, 0, 0] }, { body: 'b:b' }), thing('hat', { kind: 8, pos: [0, 0.5, 0] }, { up: 'ball:t' }), node('b', 'body3d', { grip: 1 })], {}, { keys: { 'n:ram:s.object3d.pos.x': [{ t: 0, v: -3 }, { t: 2, v: 1 }] } } as never);
  expect(at(x, 0.9, 'ball')[0]).toBeCloseTo(0, 1); expect(at(x, 2.5, 'ball')[0]).toBeGreaterThan(1.3); const b = at(x, 2.5, 'ball'), h = at(x, 2.5, 'hat'); expect(Math.hypot(h[0] - b[0], h[1] - b[1], h[2] - b[2])).toBeCloseTo(0.5, 1);
});
test('let go after some time, a thing flies on as its keyframes moved it', () => {
  const x = film([FLOOR, thing('box', { pos: [-4, 3, 0] }, { body: 'b:b' }), node('b', 'body3d', { late: 1, slows: 0 })], {}, { keys: { 'n:box:s.object3d.pos.x': [{ t: 0, v: -4 }, { t: 2, v: 4 }] } } as never);
  expect(at(x, 0.5, 'box')[0]).toBeCloseTo(-2, 3); expect(at(x, 0.98, 'box')[1]).toBeCloseTo(3.25, 3); expect(at(x, 1.5, 'box')[0]).toBeCloseTo(2, 0); expect(at(x, 1.5, 'box')[1]).toBeLessThan(2.4);
});
test('joints hold: a hinge with a motor turns, a rope is only so long, and a weak one breaks', () => {
  const x = film([thing('post', { pos: [0, 2, 0], size: [0.1, 0.1, 0.1] }), thing('wheel', { kind: 2, pos: [0, 3, 0], size: [1, 0.2, 1], turn: [90, 0, 0] }, { body: 'b:b' }), thing('lamp', { kind: 1, pos: [1, 2, 0], size: [0.2, 0.2, 0.2] }, { body: 'b:b' }), thing('weak', { pos: [4, 5, 0] }, { body: 'heavy:b' }), node('b', 'body3d'), node('heavy', 'body3d', { mass: 50 }),
    node('hinge', 'joint3d', { kind: 2, axis: 2, motor: 1, turns: 180, power: 1000 }, { a: 'wheel:t' }), node('rope', 'joint3d', { kind: 4 }, { a: 'post:t', b: 'lamp:t' }), node('glue', 'joint3d', { kind: 0, breaks: 100 }, { a: 'weak:t' }), node('w', 'world3d', {}, { j1: 'hinge:j', j2: 'rope:j', j3: 'glue:j' })], { fall: 'w:q' });
  expect(at(x, 2, 'wheel')[1]).toBeCloseTo(3.1, 1); expect(fallen(x, 1)!.motion('wheel', 1)).toBeGreaterThan(150); const p = at(x, 1, 'post'), l = at(x, 1.3, 'lamp'); expect(Math.hypot(...l.map((q, i) => q - p[i]))).toBeLessThan(1.1); expect(l[1]).toBeLessThan(2); expect(at(x, 2, 'weak')[1]).toBeLessThan(3);
});
test('every loose part of an array falls by itself', () => {
  const x = film([FLOOR, thing('wall', { kind: 8, pos: [0, 0.26, 0] }, { geo: 'rows:g', body: 'b:b' }), node('cube', 'mesh3d', { size: 0.5 }), node('rows', 'geoarr', {}, {}), node('b', 'body3d', { parts: 1 }), thing('ball', { kind: 1, pos: [0, 0.2, 5], size: [0.8, 0.8, 0.8] }, { body: 'shot:b' }), node('shot', 'body3d', { mass: 20, speed: [0, 0, -20] })]);
  const l = x.nodes!.map((n) => (n.id === 'rows' ? node('rows', 'georows', { many: 5, by: [0, 1.02, 0] }, { g: 'cube:g' }) : n)), y = { ...x, nodes: l } as Whole, now = still(y as unknown as Clip, 2).nodes!, w = now.find((n) => n.id === 'wall')!, g = meshFrom(now, w.ins!.geo)!.mesh; expect(g.v.length).toBe(5 * 8 * 3);
  const mids = Array.from({ length: 5 }, (_, i) => [0, 1, 2].map((c) => g.v.slice(i * 24, i * 24 + 24).filter((_, k) => k % 3 === c).reduce((a, q) => a + q, 0) / 8)); expect(Math.max(...mids.map((m) => m[1]))).toBeLessThan(2.3); expect(mids.some((m) => Math.abs(m[2]) > 0.5)).toBe(true); for (const m of mids) expect(m[1]).toBeGreaterThan(0.2);
});
test('wind blows it away, water holds it up, slow motion is slow', () => {
  const base = (w: V, ins: Record<string, string> = {}, more: ColourNode[] = []) => film([FLOOR, thing('box', { pos: [0, 2, 0] }, { body: 'b:b' }), node('b', 'body3d'), node('w', 'world3d', w, ins), ...more], { fall: 'w:q' });
  expect(at(base({}, { o1: 'f:o' }, [node('f', 'fireforce', { power: 20 })]), 1.5, 'box')[0]).toBeGreaterThan(2); const y = at(base({ sea: 1, level: 1 }), 8, 'box')[1]; expect(y).toBeGreaterThan(0.8); expect(y).toBeLessThan(1.4); expect(at(base({ speed: 0.25 }), 2, 'box')[1]).toBeCloseTo(2.25 - 0.5 * 9.81 * 0.25, 1);
});
test('an area counts, hits are told, and a number can drive anything', () => {
  const x = film([FLOOR, thing('box', { pos: [0, 3, 0] }, { body: 'b:b' }), thing('gate', { pos: [0, 0, 0], size: [1, 1, 1] }, { body: 'area:b' }), node('b', 'body3d', { bounce: 0.5 }), node('area', 'body3d', { kind: 3 })], {}, { nums: [{ id: 'm', num: 'motion', v: { 'u.motion.what': 8, 'u.motion.by': 100 }, say: { thing: 'gate' } }], drives: { 'n:scene:s.scene3d.expo': 'm' } } as never);
  expect(fallen(x, 0.2)!.motion('gate', 8)).toBe(0); expect(fallen(x, 2)!.motion('gate', 8)).toBe(1); const h = knocks(x as never, 3).filter((k) => [k.a, k.b].includes('box')); expect(h[0].hard).toBeGreaterThan(6); expect(h[0].t).toBeCloseTo(Math.sqrt(6 / 9.81), 1); expect(fallen(x, 3)!.motion('box', 7)).toBeGreaterThan(1); expect(still(x as unknown as Clip, 2).nodes!.find((n) => n.id === 'scene')!.v['s.scene3d.expo']).toBe(8);
});
test('moving a colour keeps what was worked out, moving a thing does not', () => { const x = film([FLOOR, thing('box', { pos: [0, 3, 0] }, { body: 'b:b', stuff: 's:m' }), node('b', 'body3d'), node('s', 'stuff3d')]); at(x, 2, 'box'); const k = performance.now(); const y = { ...x, nodes: x.nodes!.map((n) => (n.id === 's' ? { ...n, v: { 's.stuff3d.rough': 0.1 } } : n)) } as Whole; at(y, 2, 'box'); expect(performance.now() - k).toBeLessThan(5); const z = { ...x, nodes: x.nodes!.map((n) => (n.id === 'box' ? { ...n, v: { ...n.v, 's.object3d.pos.x': 2 } } : n)) } as Whole; expect(at(z, 2, 'box')[0]).toBeCloseTo(2, 1); });
test('a layer that is cut in two falls on in its second half', () => { const w = film([FLOOR, thing('box', { pos: [0, 3, 0] }, { body: 'b:b' }), node('b', 'body3d')]), c = { ...w, id: 'c', asset: 'a', from: 0, to: 4, speed: 1 } as unknown as Clip, two = split({ clips: [c], texts: [], audios: [] } as unknown as Project, { kind: 'clip', id: 'c' }, 0.4)!.project.clips; expect(two[1].from).toBeCloseTo(0.4, 5); expect(at(two[1] as never, 0.6, 'box')[1]).toBeCloseTo(at(c as never, 0.6, 'box')[1], 5); });
test('fire and water meet things where they are, and calm water carries what is light', () => {
  const x = film([FLOOR, thing('box', { pos: [0, 1.4, 0], size: [0.2, 0.2, 0.2] }, { body: 'b:b' }), node('b', 'body3d', { mass: 2 }), node('still', 'wateremit', { kind: 3, high: 0.5 }), node('sim', 'watersim', { size: [2, 1, 2] }, { e1: 'still', x1: 'box:x' }), node('burn', 'firesim', {}, { x1: 'box:x' }), node('w', 'world3d', {}, { pool: 'sim:m' })], { fall: 'w:q', water: 'sim:m' }), l = (t: number) => still(x as unknown as Clip, t).nodes!, sim = (q: ColourNode[], id: string) => q.find((n) => n.id === id)!, view = { half: [1, 1] as [number, number], at: [0, 1, 0] as [number, number, number] };
  const fast = l(0.3), pool = poolAt(fast, sim(fast, 'sim'), 0.3, false, 1 / 60, view), fire = sceneOf(fast, sim(fast, 'burn'), 0.3, view); expect(pool.blocks[0].shape.pos[1]).toBeCloseTo(at(x, 0.3, 'box')[1], 5); expect(pool.blocks[0].shape.size[0]).toBeCloseTo(0.1, 5); expect(fire.solids[0].vel[1]).toBeCloseTo(-9.81 * 0.3, 0); expect(at(x, 9, 'box')[1]).toBeGreaterThan(0.4); expect(at(x, 9, 'box')[1]).toBeLessThan(0.6);
});
test('the 3D studio adds bodies, joints and wind by name, and bakes what happens into keyframes', () => {
  const w = new Work({ id: 'w', asset: '', from: 0, to: 2, speed: 1, nodes: [{ id: 'sc', kind: 'shade', op: 'scene3d', v: {}, ins: {}, from: [] }] } as never, 'sc', FRESH, 0), go = (id: string, a = {}) => expect(run(w, id, a), id).toBe('');
  go('mesh.primitive_plane_add', { name: 'Ground', size: [10, 10, 10] }); go('mesh.primitive_cube_add', { name: 'A', at: [0, 3, 0] }); go('rigidbody.object_add', { mass: 3 }); go('mesh.primitive_cube_add', { name: 'B', at: [2.5, 3, 0] }); go('select.object', { names: ['B', 'A'] }); go('rigidbody.copy'); go('rigidbody.constraint_add', { type: 'Fixed' }); go('object.effector_add', { type: 'Wind', strength: 12 });
  expect(w.nodes.filter((n) => n.op === 'body3d').length).toBe(1); expect(w.nodes.filter((n) => ['joint3d', 'world3d', 'fireforce'].includes(n.op!)).length).toBe(3); const a = w.things.find((n) => n.name === 'A')!.id, b = w.things.find((n) => n.name === 'B')!.id, was = [0.4, 1.1, 2].map((t) => at(w.layer as never, t, a)); expect(was[2][1]).toBeLessThan(1.3); expect(Math.hypot(...at(w.layer as never, 2, b).map((q, i) => q - was[2][i]))).toBeCloseTo(2.5, 1);
  go('rigidbody.bake_to_keyframes'); expect(w.nodes.some((n) => n.op === 'body3d')).toBe(false); expect(Object.keys(w.layer.keys!).length).toBeGreaterThan(1); [0.4, 1.1, 2].forEach((t, i) => { const p = at(w.layer as never, t, a); expect(Math.hypot(...p.map((q, k) => q - was[i][k]))).toBeLessThan(0.02); });
});
test('every node of physics is in the list, and says what it is', () => { for (const id of ['body3d', 'joint3d', 'world3d']) { const s = SHADERS.find((x) => x.id === id)!; expect(s.help!.length).toBeGreaterThan(60); expect(s.group).toBe('3D physics'); } });
test('a character walks, jumps as high as it says, climbs a slope and is stopped by a wall', () => {
  const hero = (v: V, keys: Record<string, { t: number; v: number }[]> = {}, more: ColourNode[] = []) => film([FLOOR, thing('hero', { kind: 8, pos: [0, 0, 0] }, { body: 'go:b' }), thing('skin', { pos: [0, 0, 0], size: [0.6, 1.8, 0.6] }, { up: 'hero:t' }), node('go', 'walker3d', { by: 1, way: 2, ...v }), ...more], {}, { keys: Object.fromEntries(Object.entries(keys).map(([k, l]) => [`n:go:s.walker3d.${k}`, l])) } as never);
  const x = hero({ ahead: 1, speed: 3 }); expect(at(x, 2, 'hero')[2]).toBeCloseTo(-5.85, 0); expect(at(x, 2, 'hero')[1]).toBeCloseTo(0, 1); expect(at(x, 2, 'skin')[1]).toBeCloseTo(0.9, 1);
  const j = hero({ high: 1.5 }, { jump: [{ t: 0, v: 0 }, { t: 0.5, v: 0 }, { t: 0.51, v: 1 }, { t: 3, v: 1 }] }), top = Math.max(...Array.from({ length: 120 }, (_, i) => at(j, i / 60, 'hero')[1])); expect(top).toBeGreaterThan(1.35); expect(top).toBeLessThan(1.6); expect(at(j, 3, 'hero')[1]).toBeCloseTo(0, 1);
  const w = hero({ ahead: 1 }, {}, [thing('wall', { pos: [0, 0, -3], size: [6, 3, 0.4] })]); expect(at(w, 4, 'hero')[2]).toBeCloseTo(-3 + 0.2 + 0.3, 1);
  const s = hero({ ahead: 1 }, {}, [thing('ramp', { pos: [0, -2, -6], size: [6, 1, 12], turn: [25, 0, 0] })]); expect(at(s, 2.8, 'hero')[1]).toBeGreaterThan(1);
});
test('a camera follows a thing, stays before walls, and is where the picture is taken from', () => {
  const l = [FLOOR, thing('ball', { kind: 1, pos: [0, 0, 0] }, { body: 'b:b' }), node('b', 'body3d', { speed: [0, 0, -4], tires: 0, slows: 0 }), node('cam', 'cam3d', {}, { arm: 'f:a' }), node('f', 'chase3d', { far: 4, up: 20, high: 0.5, how: 2, slow: 0 }, { of: 'ball:t' })], x = film(l, { eye: 'cam:y' });
  const b = at(x, 2, 'ball'), c = at(x, 2, 'cam'); expect(b[2]).toBeLessThan(-4); expect(Math.hypot(...c.map((q, i) => q - b[i] - (i === 1 ? 0.5 : 0)))).toBeCloseTo(4, 1); expect(c[2]).toBeGreaterThan(b[2] + 3); expect(c[1]).toBeGreaterThan(b[1] + 1.5);
  const e = sceneIn(still(x as unknown as Clip, 2).nodes!, 'scene').scene.eye.full!; expect(e.eye[2]).toBeCloseTo(c[2], 3); expect(e.z[2]).toBeLessThan(-0.9);
  const y = film([...l.map((n) => (n.id === 'b' ? node('b', 'body3d', { kind: 1 }) : n)), thing('wall', { pos: [0, 0, 2], size: [8, 8, 0.2] })], { eye: 'cam:y' }); expect(at(y, 1, 'cam')[2]).toBeLessThan(1.9);
});
