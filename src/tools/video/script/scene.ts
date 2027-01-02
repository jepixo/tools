import { COMMANDS } from '../mesh/commands';
import type { Args } from '../mesh/commands';
import { BOOL, F64, I32, SHAPE, STR, VEC3, VOID, compile, listOf, type Built, type Named, type Native, type T } from './blood';
import { start, type Running } from './run';
import type { Session } from './session';
import type { V3 } from '../mesh/mesh';
import { SEEN } from './scene-seen';

/** Blood with the scene at hand: every command of the studio under its own name, and a few functions to read and to change what is there. */
const LISTS: Record<string, T> = { names: listOf(STR), which: listOf(STR), points: listOf(VEC3), faces: listOf(listOf(I32)), to: STR };
export const named = (s?: () => Session): Named[] => COMMANDS.map((c) => ({ id: c.id, about: c.about, args: c.args.map((p) => ({ id: p.id, t: p.t === 'f' ? F64 : p.t === 'i' ? I32 : p.t === 'v' ? VEC3 : p.t === 'b' ? BOOL : p.t === 'list' ? LISTS[p.id] ?? listOf(STR) : STR, names: p.names })), run: (a) => s!().run(c.id, a as Args) }));
export const natives = (s?: () => Session): Native[] => [
  { name: 'scene.names', about: 'What everything in the scene is called.', args: [], ret: listOf(STR), run: () => s!().names() }, { name: 'scene.chosen', about: 'What is chosen.', args: [], ret: listOf(STR), run: () => s!().chosen() },
  { name: 'scene.at', about: 'Where a thing stands.', args: [['name', STR]], ret: VEC3, run: (n: string) => s!().thing(n).at }, { name: 'scene.has', about: 'Whether there is something of that name.', args: [['name', STR]], ret: BOOL, run: (n: string) => s!().names().includes(n) },
  { name: 'scene.points', about: 'The points of a mesh, in its own space.', args: [['name', STR]], ret: listOf(VEC3), run: (n: string) => { const p = s!().points(n); return Array.from({ length: p.length / 3 }, (_, i) => p.subarray(i * 3, i * 3 + 3)); } },
  { name: 'scene.faces', about: 'The faces of a mesh, each as the numbers of its points.', args: [['name', STR]], ret: listOf(listOf(I32)), run: (n: string) => s!().faces(n) },
  { name: 'scene.set_points', about: 'Puts the points of a mesh somewhere else.', args: [['name', STR], ['points', listOf(VEC3)]], ret: VOID, run: (n: string, p: V3[]) => s!().setPoints(n, p.flat()) },
  { name: 'scene.make', about: 'Makes a mesh from points and faces, and gives back its name.', args: [['name', STR], ['shape', SHAPE]], ret: STR, run: (name: string, m: { points: V3[]; faces: number[][] }) => s!().run('mesh.from_data', { name, points: m.points as never, faces: m.faces as never, at: [0, 0, 0] }) },
  { name: 'scene.frame', about: 'The picture that is shown, counted from 1.', args: [], ret: I32, run: () => s!().frame }, { name: 'scene.go', about: 'Goes to a picture.', args: [['frame', I32]], ret: VOID, run: (n: number) => { s!().frame = n; } }, { name: 'scene.fps', about: 'Pictures a second.', args: [], ret: F64, run: () => s!().rate },
];

export { SEEN };
export type Fits = 'main' | 'mesh' | 'both' | 'none';
/** Whether it is run once, changes a mesh as a modifier, or both. */
export const fits = (b: Built): Fits => { const main = 'main' in b.fns, mesh = 'point' in b.fns || 'bend' in b.fns || 'build' in b.fns; return main && mesh ? 'both' : main ? 'main' : mesh ? 'mesh' : 'none'; };
export const runBlood = (code: string, session: () => Session, print: (t: string) => void, values: Record<string, number | boolean | ArrayLike<number>> = {}): void => { const b = compile(code, natives(session), named(session), SEEN), r: Running = start(b, { print }); if (!r.has('main')) throw new Error('This script has no fn main(), which is what Run begins with. With fn point, fn bend or fn build it is a modifier: use Put on.'); for (const [k, v] of Object.entries(values)) if (b.params.some((p) => p.name === k)) r.set(k, v); const s = session(); r.set('frame', s.frame); r.set('time', (s.frame - 1) / s.rate); r.call('main'); };
