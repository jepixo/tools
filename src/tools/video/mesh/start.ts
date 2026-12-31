import type { ColourNode } from '../nodes';
import type { Layer } from '../model';
import { run } from './commands';
import { FRESH, Work } from './work';

/** What a new scene begins with: a cube, a light and a camera, as everyone who has opened a 3D program knows it. The numbers are inner ones, with Y up. */
export const startNodes = (): ColourNode[] => {
  const layer = { id: 'new', asset: '', from: 0, to: 1, speed: 1, nodes: [{ id: 'sc', kind: 'shade', op: 'scene3d', name: 'Scene Collection', v: { 's.scene3d.behind': 1 }, ins: {}, from: [] }, { id: 'end', v: {}, from: ['sc'], out: true }] } as unknown as Layer, w = new Work(layer, 'sc', FRESH, 0), id = () => Math.random().toString(36).slice(2, 10);
  const world = w.add('room3d', { kind: 4, 'col.r': 0.235, 'col.g': 0.235, 'col.b': 0.235 }, { name: 'World' }); w.wire('sc', 'room', `${world.id}:r`);
  run(w, 'object.camera_add', { name: 'Camera', lens: 50, at: [7.36, 4.96, 6.93], turn: [-26.44, 46.69, 0] }); run(w, 'object.light_point_add', { name: 'Light', at: [4.08, 5.9, -1.01], power: 40 }); run(w, 'mesh.primitive_cube_add', { name: 'Cube' }); run(w, 'material.new', { like: 'Plain', name: 'Material' });
  const names = new Map([['sc', `sc${id()}`], ['end', `o${id()}`]]), to = (r: string) => { const [a, ...rest] = r.split(':'); return [names.get(a) ?? a, ...rest].join(':'); }; return w.nodes.map((n) => ({ ...n, id: to(n.id), ...(n.from && { from: n.from.map(to) }), ...(n.ins && { ins: Object.fromEntries(Object.entries(n.ins).map(([k, r]) => [k, to(r)])) }) }));
};
/** Scenes that nobody has touched yet are not worth keeping. */
export const untouched = new WeakSet<object>();
