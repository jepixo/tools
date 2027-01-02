import type { ColourNode } from '../nodes';
import type { Dial } from '../model';
import type { Choice, Shader, Sock, SockKind } from '../shaders';
import { towards, type View } from '../fire/look';
import { hidesBy, learn, lensBy, mapped, opt, reader, solidsBy, SPEED, type Hide } from '../fire/nodes';
import type { Net } from '../render/scene';
import { STILL, carries, degreesOf, goes, points, posed, skinned, times, turnedBy, undo, type Bone, type M34, type Pose } from './bones';
import { FALLS } from './edit';
import { MAKES, making, turnedRound } from './make';
import { EMPTY, countOf, cross, drawn, joined, len, placed, sub, unit, type Mesh, type V3 } from './mesh';
import { bentBy, bumped, casts, combined, fewer, mirrored, rounder, rows, shadeByAngle, smooth, chooseAll, softened, strewn, subdivide, thicker, triangles, waves, wired, wrapped } from './mods';
import { weld } from './edit';
import { scripted } from '../script/node';
import { FLAT_NODES, FLAT_OPS, flatMesh } from './sprite';

/** The nodes that make and change meshes, skeletons that move them, and cameras that stand in a scene. They are wired like all others: a mesh goes through its changes one after the other into a 3D Object, which stands in a 3D Scene. */
export const MESH_GROUP = '3D mesh', MOD_GROUP = '3D modifier', RIG_GROUP = '3D rig';
type More = Partial<Pick<Sock, 'when' | 'fold' | 'step' | 'unit' | 'many'>>;
const f = (id: string, name: string, def: number, min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'f', def: [def], min, max, ...more }), v = (id: string, name: string, def: number[], min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'v', def, min, max, ...more }), w = (id: string, name: string, t: SockKind, more: More = {}): Sock => ({ id, name, t, def: [], min: 0, max: 0, ...more }), o = (id: string, name: string, names: string[], reset = 0, when?: Choice['when']): Choice => ({ id, name, names, reset, when });
const GEO = 'G', RIG = 'B', THING = 'T', deg = { unit: '°', step: 1 }, whole = { step: 1 };
const node = (group: string, id: string, name: string, ins: Sock[], outs: Sock[], opts: Choice[], help: string, keys = ''): Shader => ({ id, name, group, keys: `3d three dimensional mesh geometry ${keys}`, ins, outs, opts, help, code: () => Object.fromEntries(outs.map((x) => [x.id, '0.'])) });
const mod = (id: string, name: string, ins: Sock[], opts: Choice[], help: string, keys = '') => node(MOD_GROUP, id, name, [w('g', 'Mesh', GEO), ...ins], [w('g', 'Mesh', GEO)], opts, help, `modifier ${keys}`);
const AXIS = ['X', 'Y', 'Z'];
const round = (q: Record<string, number>) => [2, 3, 4, 6, 7, 8].includes(q.kind), up = (q: Record<string, number>) => [2, 4, 5, 6, 7, 8, 9].includes(q.kind);
/** What a new script does until something else is written: it lifts the mesh in a wave. */
export const PLAIN_CODE = 'param height: f64 = 0.2 in 0..2\nparam waves: f64 = 3 in 0..20\n\nfn point(p: vec3, i: i32) -> vec3 {\n  p + vec3(0, 0, sin(p.x * waves + time * 3) * height)\n}\n';
const codes = new Map<string, number>(), codeOf = (c: string) => { let k = codes.get(c); if (!k) codes.set(c, (k = codes.size + 1)); return k; };
export const MESH_NODES: Shader[] = [
  ...FLAT_NODES,
  node(MESH_GROUP, 'mesh3d', '3D Mesh', [f('size', 'Size', 2, 0.001, 100, { when: (q) => q.kind !== 10 }), f('high', 'Height', 2, 0.001, 100, { when: (q) => [6, 7, 9].includes(q.kind) }), f('thin', 'Top', 0, 0, 50, { when: (q) => q.kind === 7 }), f('tube', 'Thickness', 0.25, 0.001, 50, { when: (q) => q.kind === 8 }), f('round', 'Segments', 32, 3, 256, { ...whole, when: round }), f('up', 'Rings', 16, 1, 128, { ...whole, when: up })], [w('g', 'Mesh', GEO)], [o('kind', 'Shape', [...MAKES]), o('lids', 'Ends', ['Closed', 'Open'], 0, (q) => [3, 6, 7, 9].includes(q.kind)), o('soft', 'Shading', ['As it is', 'Flat', 'Smooth'])], 'A mesh of points, edges and faces. It begins as a shape, and once you change it by hand in the viewport it is your own.', 'primitive cube plane grid circle uv sphere icosphere cylinder cone torus vertex'),
  mod('geosub', 'Subdivision Surface', [f('times', 'Levels', 2, 0, 6, whole)], [o('how', 'Type', ['Catmull-Clark', 'Simple'])], 'Cuts every face into four and rounds the form off, once for each round. Edges with a crease stay sharp.', 'subdivision surface subsurf catmull clark smooth'),
  mod('geomirror', 'Mirror', [f('merge', 'Merge distance', 0.001, 0, 1, { step: 0.001 })], [o('x', 'Axis X', ['No', 'Yes'], 1), o('y', 'Axis Y', ['No', 'Yes']), o('z', 'Axis Z', ['No', 'Yes']), o('cut', 'Bisect', ['Off', 'On']), o('flip', 'Keeps', ['The positive side', 'The negative side'], 0, (q) => q.cut === 1)], 'Shows the other half as in a mirror. Points close to the middle become one.', 'mirror symmetry'),
  mod('georows', 'Array', [f('many', 'Count', 3, 1, 1000, whole), v('by', 'Offset', [1.2, 0, 0], -100, 100), v('turn', 'Rotation', [0, 0, 0], -360, 360, { ...deg, fold: 'Turned and scaled' }), f('size', 'Scale', 1, 0.1, 2, { fold: 'Turned and scaled' }), f('merge', 'Merge distance', 0, 0, 1, { step: 0.001, fold: 'Turned and scaled' })], [o('own', 'Offset', ['Relative', 'Constant'])], 'Copies in a row, a ring or a spiral.', 'array repeat copies duplicate spiral stairs'),
  mod('geobevel', 'Bevel', [f('by', 'Amount', 0.05, 0, 10, { step: 0.001 }), f('steps', 'Segments', 3, 1, 24, whole), f('angle', 'Angle limit', 30, 0, 180, { ...deg, when: (q) => q.on === 0 })], [o('on', 'Limit', ['Angle', 'None'])], 'Rounds edges off.', 'bevel round corner chamfer'),
  mod('geothick', 'Solidify', [f('by', 'Thickness', 0.05, -10, 10, { step: 0.001 }), f('side', 'Offset', -1, -1, 1)], [o('rim', 'Fill rim', ['Yes', 'No'])], 'Gives a thin skin a thickness.', 'solidify shell thickness'),
  mod('geobool', 'Boolean', [w('with', 'Operand mesh', GEO), w('obj', 'Object', THING)], [o('how', 'Operation', ['Difference', 'Union', 'Intersect'])], 'Cuts another mesh out, joins the two, or keeps only what both hold. Wire in a mesh, or a 3D Object to use it where it stands.', 'boolean difference union intersect csg'),
  mod('geobump', 'Displace', [f('by', 'Strength', 0.2, -20, 20), f('size', 'Size', 0.5, 0.01, 50), f('go', 'Evolution', 0, -1000, 1000), f('rough', 'Detail', 3, 1, 8, { ...whole, when: (q) => q.how < 3 }), f('seed', 'Seed', 0, 0, 999, { ...whole, when: (q) => q.how < 3 })], [o('how', 'Pattern', ['Clouds', 'Billows', 'Ridges', 'Rings']), o('axis', 'Direction', ['Normal', 'X', 'Y', 'Z'])], 'Pushes points in and out by a pattern. It needs enough points, so put a Subdivision Surface in front.', 'displace noise terrain mountain'),
  mod('geobend', 'Simple Deform', [f('by', 'Angle or factor', 45, -1080, 1080, { step: 1 }), f('from', 'Limit from', 0, 0, 1), f('to', 'Limit to', 1, 0, 1)], [o('how', 'Mode', ['Twist', 'Bend', 'Taper', 'Stretch']), o('axis', 'Axis', AXIS, 1)], 'Twists, bends, narrows or stretches it along a line. Twist and bend count in degrees, the others in percent.', 'simple deform twist bend taper stretch'),
  mod('geofew', 'Decimate', [f('share', 'Ratio', 0.5, 0.01, 1)], [], 'Leaves out points where they are missed least.', 'decimate reduce lowpoly simplify'),
  mod('geosoft', 'Smooth', [f('by', 'Factor', 0.5, -1, 1), f('times', 'Repeat', 5, 1, 100, whole)], [], 'Lets every point sink towards those round it.', 'smooth laplacian relax'),
  mod('geoweld', 'Weld', [f('by', 'Distance', 0.001, 0, 10, { step: 0.001 })], [], 'Points that lie close together become one.', 'weld merge by distance remove doubles'),
  mod('geoshade', 'Smooth by Angle', [f('angle', 'Angle', 30, 0, 180, deg)], [], 'Shades it smoothly, except where faces meet at more than this.', 'shade smooth auto normals flat'),
  mod('geowire', 'Wireframe', [f('by', 'Thickness', 0.03, 0.001, 10, { step: 0.001 })], [], 'Thin bars where the edges are.', 'wireframe lattice cage'),
  mod('geotri', 'Triangulate', [], [], 'Cuts all faces into triangles.', 'triangulate'),
  mod('geoturn', 'Screw', [f('angle', 'Angle', 360, -3600, 3600, deg), f('steps', 'Steps', 32, 2, 512, whole), f('rise', 'Screw', 0, -100, 100)], [o('soft', 'Shading', ['Smooth', 'Flat'])], 'Turns an outline of edges round the upright axis: a vase from a line, or a screw if it rises.', 'screw lathe spin revolve'),
  mod('geocast', 'Cast', [f('by', 'Factor', 0.5, -5, 5), f('size', 'Size', 0, 0, 100)], [o('to', 'Shape', ['Ball', 'Tube', 'Box'])], 'Pulls it towards a ball, a tube or a box. Size 0 takes its own.', 'cast sphere'),
  mod('geowave', 'Wave', [f('high', 'Height', 0.1, -10, 10), f('long', 'Length', 1, 0.01, 100), f('time', 'Time', 0, -1000, 1000)], [o('axis', 'Goes', ['Outwards', 'Along X', 'Along Z'])], 'Waves that run over it. Key Time, or drive it with a number.', 'wave ripple'),
  mod('geowrap', 'Shrinkwrap', [w('with', 'Operand mesh', GEO), w('obj', 'Object', THING), f('off', 'Offset', 0.01, -10, 10, { step: 0.001 })], [], 'Lays every point onto the closest place of another mesh.', 'shrinkwrap project'),
  mod('geostrew', 'Scatter on Faces', [w('what', 'Instance', GEO), f('many', 'Count', 100, 0, 20000, whole), f('size', 'Size', 0.1, 0.001, 100, { step: 0.001 }), f('vary', 'Scale randomness', 0.3, 0, 1), f('turn', 'Rotation randomness', 1, 0, 1), f('stand', 'Align to normal', 1, 0, 1), f('seed', 'Seed', 0, 0, 9999, whole)], [o('whole', 'Keep the surface', ['Yes', 'No'])], 'Puts copies of a mesh all over the faces of this one: grass, stones, trees.', 'scatter distribute points instances geometry nodes hair particles'),
  mod('geomove', 'Transform Mesh', [v('pos', 'Location', [0, 0, 0], -1000, 1000), v('turn', 'Rotation', [0, 0, 0], -3600, 3600, deg), v('size', 'Scale', [1, 1, 1], -100, 100)], [], 'Moves, turns and scales a mesh before it goes on.', 'transform geometry'),
  mod('geojoin', 'Join Meshes', [w('g2', 'Mesh 2', GEO), w('g3', 'Mesh 3', GEO), w('g4', 'Mesh 4', GEO)], [], 'Makes one mesh of several.', 'join geometry merge combine'),
  { ...mod('geocode', 'Script', [f('a', 'A', 0, -1e4, 1e4), f('b', 'B', 0, -1e4, 1e4), f('c', 'C', 0, -1e4, 1e4), f('d', 'D', 0, -1e4, 1e4), f('time', 'Time', 0, -1000, 1000)], [o('up', 'Counts with', ['Y up', 'Z up'])], 'Changes a mesh with code of your own, in Blood. fn point says where each point goes, fn bend has all of them at once, and fn build makes a new mesh. A to D are its first four sliders. Key Time to let it move.', 'code blood program script'), show: 'code', says: [['code', 'Code', PLAIN_CODE]] },
  mod('georig', 'Armature', [w('rig', 'Armature', RIG)], [], 'Lets a skeleton move the mesh. How much each bone counts is painted or worked out in the viewport.', 'armature skin deform bones weights'),
  node(RIG_GROUP, 'rig3d', '3D Armature', [v('pos', 'Location', [0, 0, 0], -1000, 1000), v('turn', 'Rotation', [0, 0, 0], -3600, 3600, deg), v('size', 'Scale', [1, 1, 1], -100, 100), w('up', 'Parent', THING)], [w('b', 'Armature', RIG), w('t', 'Thing', THING)], [o('look', 'Display as', ['Octahedral', 'Stick', 'B-Bone'])], 'Bones that move a mesh. Draw them in the viewport, then pose them. Every bone can be keyed.', 'armature rig bone skeleton pose ik'),
  node(RIG_GROUP, 'cam3d', '3D Camera', [v('pos', 'Location', [0, 1.6, 6], -1000, 1000), v('turn', 'Rotation', [0, 0, 0], -3600, 3600, deg), f('lens', 'Focal length', 35, 4, 600, { unit: ' mm', step: 0.5, when: (q) => q.sees !== 1 }), f('high', 'Sees this much', 10, 0.1, 10000, { unit: ' m', step: 0.1, when: (q) => q.sees === 1 }), w('aim', 'Track to', THING), w('up', 'Parent', THING), w('arm', 'Follows', 'A')], [w('y', 'Camera', 'y'), w('t', 'Thing', THING)], [o('sees', 'Sees things', ['As an eye does', 'All the same size'])], 'A camera that stands in the scene. Without turning it looks along Z, away from you. Wire a thing into Track to, and it stays in the middle.', 'camera lens focal length track to view'),
];
learn(MESH_NODES);
export const MESH_OPS = new Set(MESH_NODES.map((x) => x.id)), MODS = MESH_NODES.filter((x) => x.group === MOD_GROUP);
/** Everything that a 3D scene is made of. */
export const isSolid = (n: ColourNode) => n.kind === 'shade' && (MESH_OPS.has(n.op!) || ['object3d', 'stuff3d', 'room3d', 'scene3d', 'firelamp', 'firecam'].includes(n.op!));

/* ---------- sliders that a skeleton and a mesh make themselves ---------- */
const CH: [string, string, number, number, number, Partial<Dial>][] = [['px', 'Place X', -50, 50, 0, {}], ['py', 'Place Y', -50, 50, 0, {}], ['pz', 'Place Z', -50, 50, 0, {}], ['rx', 'Turn X', -3600, 3600, 0, { unit: '°', step: 1, digits: 1 }], ['ry', 'Turn Y', -3600, 3600, 0, { unit: '°', step: 1, digits: 1 }], ['rz', 'Turn Z', -3600, 3600, 0, { unit: '°', step: 1, digits: 1 }], ['sx', 'Size X', -10, 10, 1, {}], ['sy', 'Size Y', -10, 10, 1, {}], ['sz', 'Size Z', -10, 10, 1, {}]];
export const POSES = CH.map((x) => x[0]);
/** `b.<bone>.<what>` for how a bone is posed, `k.<name>` for how much of a shape is blended in. */
export const ownDial = (id: string): Dial => { if (id.startsWith('k.')) return { id, name: id.slice(2), min: 0, max: 1, step: 0.01, digits: 2, reset: 0 }; const c = CH.find((x) => x[0] === id.slice(id.lastIndexOf('.') + 1)) ?? CH[0]; return { id, name: c[1], min: c[2], max: c[3], step: 0.01, digits: 2, reset: c[4], ...c[5] }; };
export const boneDial = (bone: string, what: string) => `b.${bone}.${what}`;
export const poseIn = (n: ColourNode, id: string): Pose => { const g = (k: string, d: number) => n.v[`b.${id}.${k}`] ?? d; return { place: [g('px', 0), g('py', 0), g('pz', 0)], turn: [g('rx', 0), g('ry', 0), g('rz', 0)], size: [g('sx', 1), g('sy', 1), g('sz', 1)] }; };

/* ---------- working it out ---------- */
export type List = ColourNode[];
export const mapOf: (l: List) => Map<string, ColourNode> = mapped;
const bare = (r: string) => r.split(':')[0], from = (l: List, n: ColourNode, id: string) => { const r = n.ins?.[id], m = r ? mapOf(l).get(bare(r)) : undefined; return m?.kind === 'shade' ? m : undefined; };
const words = new WeakMap<object, number>(); let count = 0; const wordOf = (x: object) => { let k = words.get(x); if (!k) words.set(x, (k = ++count)); return k; };
/** A mesh or a skeleton in a node, as a word that is short and changes with it. */
export const own = (n: ColourNode) => (n.mesh || n.bones ? [n.mesh ? wordOf(n.mesh) : 0, n.bones ? wordOf(n.bones) : 0] : 0);
const made = new Map<string, Mesh>(); let weight = 0;
const keep = (key: string, make: () => Mesh): Mesh => { const had = made.get(key); if (had) { made.delete(key); made.set(key, had); return had; } const m = make(); made.set(key, m); weight += m.v.length + 60; while (weight > 1.2e7 && made.size > 1) { const [k, x] = made.entries().next().value!; made.delete(k); weight -= x.v.length + 60; } return m; };
/** Very dense meshes are typed arrays in a file of the project, which `asset` of a 3D Mesh names. Whoever knows how to read them says so here: `mesh` is the same for changes that need points and faces, or nothing if there are too many. */
export interface Dense { /** Changes when the mesh does. */ is: string; net: Net; mesh?: () => Mesh | undefined; /** How many faces. */ many: number }
let dense: ((asset: string) => Dense | undefined) | undefined; export const denseBy = (f: typeof dense) => { dense = f; }; export const denseOf = (n?: ColourNode) => (n?.op === 'mesh3d' && n.asset ? dense?.(n.asset) : undefined);
/** Where a thing stands, with everything it hangs on. */
export const matrixOf = (pos: V3, turn: V3, size: V3): M34 => { const [a, b, c] = turnedBy(turn); const m = new Float64Array(12), [x, y, z] = size; m[0] = a[0] * x; m[1] = a[1] * x; m[2] = a[2] * x; m[3] = b[0] * y; m[4] = b[1] * y; m[5] = b[2] * y; m[6] = c[0] * z; m[7] = c[1] * z; m[8] = c[2] * z; m[9] = pos[0]; m[10] = pos[1]; m[11] = pos[2]; return m; };
/** The matrix that looks from one place at another. Z points away from what is looked at when `back`. */
const looking = (at: V3, to: V3, back: boolean): [V3, V3, V3] => { const d = unit(sub(to, at)), z: V3 = back ? [-d[0], -d[1], -d[2]] : d, x0 = cross([0, 1, 0], z), x = len(x0) > 1e-6 ? unit(x0) : [1, 0, 0] as V3; return [x, cross(z, x), z]; };
/** Ready-made things stand on their foot and are turned round their middle, which is this much higher. */
export const footOf = (l: List, n: ColourNode) => (n.op !== 'object3d' || opt(n, 'kind') > 4 ? 0 : reader(mapOf(l)).v(n, 'size')[1] / 2);
/** Things that hang on nothing stand where their own sliders say, so that is worked out once. */
const stands = new WeakMap<ColourNode, M34>(), alone = (n: ColourNode) => { for (const k in n.ins) if (k !== 'geo' && !k.startsWith('stuff')) return false; return true; };
export const worldOf = (l: List, n: ColourNode, deep = 0): M34 => { if (!alone(n)) return standing(l, n, deep); let m = stands.get(n); if (!m) stands.set(n, (m = standing(l, n, deep))); return m; };
const standing = (l: List, n: ColourNode, deep = 0): M34 => {
  const r = reader(mapOf(l)); if (n.op === 'firelamp') { const at = r.v(n, 'pos'), z = opt(n, 'kind') ? unit(sub(at, opt(n, 'kind') === 2 ? r.v(n, 'aim') : [at[0], at[1] - 1, at[2]])) : towards(r.f(n, 'round'), r.f(n, 'up')) as V3, [x, y] = looking([0, 0, 0], z, false); return Float64Array.from([...x, ...y, ...z, ...at]); } if (!['object3d', 'rig3d', 'cam3d'].includes(n.op!)) return matrixOf([0, 0, 0], [0, 0, 0], [1, 1, 1]);
  const size: V3 = n.op === 'cam3d' ? [1, 1, 1] : n.op === 'object3d' ? (opt(n, 'kind') === 8 ? r.v(n, 'scale') : [1, 1, 1]) : r.v(n, 'size'), at = r.v(n, 'pos'), m = matrixOf([at[0], at[1] + footOf(l, n), at[2]], r.v(n, 'turn'), size), u = deep < 64 ? from(l, n, 'up') : undefined; let out = m; if (u && !u.off) { let p = worldOf(l, u, deep + 1); const bone = u.op === 'rig3d' && n.say?.bone ? u.bones?.find((b) => b.id === n.say!.bone) : undefined; if (bone) { const q = poseNow(l, u, deep + 1).get(bone.id); if (q) p = times(p, times(q, [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, len(sub(bone.tail, bone.head)), 0])); } out = times(p, times(hung(n), m)); }
  const a = deep < 64 && n.op !== 'rig3d' ? from(l, n, 'aim') : undefined; if (a && a.id !== n.id) { const t = worldOf(l, a, deep + 1), at: V3 = [out[9], out[10], out[11]], [x, y, z] = looking(at, [t[9], t[10], t[11]], n.op === 'cam3d'), s = [0, 3, 6].map((i) => len([out[i], out[i + 1], out[i + 2]])); if (len(sub(at, [t[9], t[10], t[11]])) > 1e-6) out = Float64Array.from([...x.map((q) => q * s[0]), ...y.map((q) => q * s[1]), ...z.map((q) => q * s[2]), ...at]); } return out;
};
/** A thing that was hung on another one stays where it was: this undoes how the other one stood at that moment. */
export const HUNG = Array.from({ length: 12 }, (_, i) => `s.hung.${i}`);
const hung = (n: ColourNode): ArrayLike<number> => (n.v[HUNG[0]] === undefined ? [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] : HUNG.map((k) => n.v[k]));
/** Every bone of a skeleton as it is now, in its own space. */
export const poseNow = (l: List, n: ColourNode, deep = 0): Map<string, M34> => { const back = { m: undefined as M34 | undefined }; return posed(n.bones ?? [], (b) => poseIn(n, b.id), (id) => { const t = mapOf(l).get(id); if (!t || deep > 8) return undefined; const q = worldOf(l, t, deep + 1); return goes((back.m ??= undo(worldOf(l, n, deep + 1))), [q[9], q[10], q[11]]); }); };
export interface Got { key: string; mesh: Mesh; /** It is too dense for a mesh: this is its net as it is. Modifiers let it through. */ dense?: Dense }
/** The mesh that comes out of a node. `home` is where the thing stands that it is for, which bones and other things have to know. */
export const meshFrom = (l: List, ref: string | undefined, home?: M34, deep = 0): Got | undefined => {
  const n = ref ? mapOf(l).get(bare(ref)) : undefined; if (!n || n.kind !== 'shade' || !MESH_OPS.has(n.op!) || deep > 200) return undefined; const r = reader(mapOf(l)), F = (k: string) => r.f(n, k), V = (k: string) => r.v(n, k), O = (k: string) => opt(n, k);
  if (n.op === 'mesh3d') {
    if (n.off) return { key: '-', mesh: EMPTY }; const thick = denseOf(n); if (thick) { const mesh = thick.mesh?.(); return { key: `d${thick.is}`, mesh: mesh ?? EMPTY, ...(!mesh && { dense: thick }) }; } let key: string, base: Mesh; const soft = O('soft'); if (n.mesh) { base = n.mesh; key = `m${wordOf(n.mesh)}`; const s = (n.mesh.shapes ?? []).map((x) => [x, n.v[`k.${x.name}`] ?? 0] as const).filter((x) => x[1]); if (s.length) { key += `k${JSON.stringify(s.map(([x, k]) => [x.name, k]))}`; const b = n.mesh; base = keep(key, () => { const p = b.v.slice(); for (const [x, k] of s) for (let i = 0; i < p.length; i++) p[i] += (x.v[i] - b.v[i]) * k; return { ...b, v: p }; }); } }
    else { const q = { kind: O('kind'), size: F('size'), round: F('round'), up: O('kind') === 5 ? Math.min(6, Math.max(1, Math.round(F('up') / 5))) : [6, 7, 9].includes(O('kind')) && n.v['s.mesh3d.up'] === undefined ? 1 : F('up'), high: F('high'), thin: O('kind') === 8 ? F('tube') : F('thin'), lids: O('lids') === 0 }; key = JSON.stringify(q); base = keep(key, () => making(q)); }
    if (soft) { const b = base; key += `s${soft}`; base = keep(key, () => ({ ...b, smooth: soft === 2 ? b.f.map(() => 1) : undefined })); } return { key, mesh: base };
  }
  if (FLAT_OPS.has(n.op!)) { if (n.off) return { key: '-', mesh: EMPTY }; const { key, make } = flatMesh(n, r); return { key, mesh: keep(key, make) }; }
  const g = meshFrom(l, n.ins?.g, home, deep + 1); if (n.off || g?.dense) return g; const get = (id: string) => meshFrom(l, n.ins?.[id], home, deep + 1);
  if (n.op === 'geojoin') { const all = [g, get('g2'), get('g3'), get('g4')].filter((x): x is Got => !!x); if (!all.length) return undefined; const key = `join(${all.map((x) => x.key).join()})`; return { key, mesh: keep(key, () => joined(all.map((x) => x.mesh))) }; }
  if (!g) return undefined; const on = (k: string, make: (m: Mesh) => Mesh): Got => { const key = `${n.op}[${k}](${g.key})`; return { key, mesh: keep(key, () => make(g.mesh)) }; }, J = (...x: unknown[]) => JSON.stringify(x);
  /** Another mesh, or another thing where it stands, seen from here. */
  const other = (): Got | undefined => { const m = get('with'); if (m) return m; const t = from(l, n, 'obj'); if (!t || t.op !== 'object3d') return undefined; const x = shapeOf(l, t, deep + 1); if (!x) return undefined; const rel = times(undo(home ?? matrixOf([0, 0, 0], [0, 0, 0], [1, 1, 1])), worldOf(l, t)), key = `at[${[...rel].map((q) => q.toFixed(6)).join()}](${x.key})`; return { key, mesh: keep(key, () => placed(x.mesh, rel)) }; };
  switch (n.op) {
    case 'geosub': { const t = Math.round(F('times')), how = O('how'); return t < 1 ? g : on(J(t, how), (m) => (how ? subdivide(m, chooseAll(m, 'f'), 2 ** t - 1).mesh : rounder(m, t))); }
    case 'geomirror': { const q = ['x', 'y', 'z'].map((k) => O(k) === 1), p = { merge: F('merge'), cut: O('cut') === 1, flip: O('flip') === 1 }; return on(J(q, p), (m) => mirrored(m, q, p)); }
    case 'georows': { const p = { many: F('many'), by: V('by'), own: O('own') === 0, turn: V('turn'), size: F('size'), merge: F('merge') }; return on(J(p), (m) => rows(m, p)); }
    case 'geobevel': return on(J(F('by'), F('steps'), F('angle'), O('on')), (m) => softened(m, F('by'), F('steps'), F('angle'), O('on') === 1));
    case 'geothick': return on(J(F('by'), F('side'), O('rim')), (m) => thicker(m, F('by'), F('side'), O('rim') === 0));
    case 'geobool': { const b = other(); return b ? on(`${O('how')},${b.key}`, (m) => combined(m, b.mesh, O('how'))) : g; }
    case 'geobump': { const p = { by: F('by'), size: F('size'), how: O('how'), axis: O('axis'), seed: F('seed'), rough: Math.round(F('rough')), go: F('go') }; return on(J(p), (m) => bumped(m, p)); }
    case 'geobend': { const p = { how: O('how'), by: F('by'), axis: O('axis'), from: F('from'), to: F('to') }; return on(J(p), (m) => bentBy(m, p)); }
    case 'geofew': return on(J(F('share')), (m) => fewer(m, F('share')));
    case 'geosoft': return on(J(F('by'), F('times')), (m) => smooth(m, chooseAll(m, 'v'), F('by'), Math.round(F('times'))).mesh);
    case 'geoweld': return on(J(F('by')), (m) => weld(m, undefined, F('by')).mesh);
    case 'geoshade': return on(J(F('angle')), (m) => shadeByAngle(m, F('angle')));
    case 'geowire': return on(J(F('by')), (m) => wired(m, F('by')));
    case 'geotri': return on('', (m) => triangles(m).mesh);
    case 'geoturn': { const p = { angle: F('angle'), steps: F('steps'), rise: F('rise'), soft: O('soft') === 0 }; return on(J(p), (m) => turnedRound(m, p)); }
    case 'geocast': { const p = { to: O('to'), by: F('by'), size: F('size') }; return on(J(p), (m) => casts(m, p)); }
    case 'geowave': { const p = { high: F('high'), long: F('long'), time: F('time'), axis: O('axis') }; return on(J(p), (m) => waves(m, p)); }
    case 'geowrap': { const b = other(); return b ? on(`${F('off')},${b.key}`, (m) => wrapped(m, b.mesh, F('off'))) : g; }
    case 'geostrew': { const b = get('what'), p = { many: F('many'), seed: F('seed'), size: F('size'), vary: F('vary'), turn: F('turn'), stand: F('stand'), whole: O('whole') === 0 }; return b ? on(`${J(p)},${b.key}`, (m) => strewn(m, b.mesh, p)) : g; }
    case 'geomove': { const t = matrixOf(V('pos'), V('turn'), V('size')); return on(J([...t]), (m) => placed(m, t)); }
    case 'geocode': { const code = n.say?.code ?? PLAIN_CODE, v = ['a', 'b', 'c', 'd'].map(F), t = F('time'), up = O('up') === 1; return on(`${codeOf(code)}${J(v, t, up)}`, (m) => scripted(m, code, v, t, 30, up)); }
    case 'georig': { const s = from(l, n, 'rig'); if (!s?.bones?.length || s.op !== 'rig3d' || s.off || !g.mesh.weights) return g; const to = home ? times(undo(worldOf(l, s)), home) : matrixOf([0, 0, 0], [0, 0, 0], [1, 1, 1]), does = carries(s.bones, poseNow(l, s)); return on(`${wordOf(s.bones)},${[...does.values(), to].map((q) => Array.from(q, (x) => Math.round(x * 1e6)).join()).join('/')}`, (m) => skinned(m, does, to)); }
  } return g;
};
/** The mesh of a 3D Object, in its own space. */
export const shapeOf = (l: List, n: ColourNode, deep = 0): Got | undefined => (opt(n, 'kind') === 8 ? meshFrom(l, n.ins?.geo, worldOf(l, n), deep) : readyMade(l, n));
/** A box, a ball and so on, as a mesh round its middle. */
const readyMade = (l: List, n: ColourNode): Got => { const r = reader(mapOf(l)), kind = opt(n, 'kind'), size = r.v(n, 'size'), hole = r.f(n, 'hole'), soft = kind < 1 || kind === 2 ? r.f(n, 'round') : 0, key = JSON.stringify(['ready', kind, size, hole, soft]); return { key, mesh: keep(key, () => {
  const small = Math.min(...size), base = making({ kind: [0, 4, 6, 7, 8, 1, 3, 9][kind], size: 1, round: kind === 7 ? 3 : 48, up: kind === 1 ? 24 : kind === 4 ? 16 : 1, high: 1, thin: kind === 4 ? hole / 2 : 0, lids: true }), t = [size[0], 0, 0, 0, kind === 4 ? size[1] / hole : kind > 4 && kind < 7 ? 1 : size[1], 0, 0, 0, size[2], 0, 0, 0], m = placed(base, t); return soft > small * 0.004 ? softened(m, Math.min(soft, small * 0.49), 3, 40) : m; }) }; };
/** The changes that stand between a mesh and its object, the first one first, and the mesh itself at the start. */
export const chainOf = (l: List, n: ColourNode): { base?: ColourNode; mods: ColourNode[] } => { const mods: ColourNode[] = []; let x = from(l, n, 'geo'); while (x && x.op !== 'mesh3d' && !FLAT_OPS.has(x.op!) && MESH_OPS.has(x.op!) && mods.length < 200) { mods.unshift(x); x = from(l, x, 'g'); } return { base: x?.op === 'mesh3d' ? x : undefined, mods }; };
/** What a camera in the scene sees. Its picture is as high as film of 24 mm. */
/** A camera that sees everything the same size, near or far, stands very far back with a very long lens. `back` is how much further it is than where it was put. */
export const lensOf = (l: List, n: ColourNode): View => { const m = worldOf(l, n), x = unit([m[0], m[1], m[2]]), y = unit([m[3], m[4], m[5]]), z = unit([m[6], m[7], m[8]]), r = reader(mapOf(l)), way: V3 = [-z[0], -z[1], -z[2]]; if (opt(n, 'sees') === 1) { const high = r.f(n, 'high'), back = high * 100; return { eye: [m[9] + z[0] * back, m[10] + z[1] * back, m[11] + z[2] * back], x, y, z: way, tall: 0.005, back }; } return { eye: [m[9], m[10], m[11]], x, y, z: way, tall: 12 / Math.max(1, r.f(n, 'lens')) }; };
lensBy(lensOf);
export { SPEED };
/** Everything that stands in a scene, in the order it was put there: objects, skeletons and cameras. */
export const standsIn = (l: List, id: string): ColourNode[] => { const n = mapOf(l).get(id); return [...new Set(Object.entries(n?.ins ?? {}).filter(([k]) => /^t\d+$/.test(k) || k === 'eye').sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)) || 0).map(([, r]) => mapOf(l).get(bare(r))))].filter((x): x is ColourNode => !!x && ['object3d', 'rig3d', 'cam3d'].includes(x.op!)); };
export { FALLS, STILL, degreesOf, goes, points, times, undo, countOf, type Bone, type M34, type Mesh, type V3 };
const fits = new WeakMap<Mesh, { kind: 'ball' | 'box' | 'tube' | 'ring' | 'cone'; mid: V3; half: V3; /** It says all there is to say. */ sure: boolean }>();
/** The plain shape that fits a mesh best. Simulations collide with shapes, and not with every triangle. */
const fitOf = (m: Mesh, base?: number) => { let f = fits.get(m); if (f) return f; const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9], n = m.v.length; for (let i = 0; i < n; i++) { const k = i % 3; lo[k] = Math.min(lo[k], m.v[i]); hi[k] = Math.max(hi[k], m.v[i]); } const mid = lo.map((x, k) => (x + hi[k]) / 2) as V3, half = lo.map((x, k) => Math.max(5e-4, (hi[k] - x) / 2)) as V3; let round = n > 3 * 11, tube = n > 3 * 11, box = true, ring = n > 3 * 23 && half[0] > half[1] * 1.5 && Math.abs(half[0] / half[2] - 1) < 0.03; const far = half[0] - half[1]; for (let i = 0; i < n && (round || tube || box || ring); i += 3) { if (ring && Math.abs(Math.hypot(Math.hypot(m.v[i] - mid[0], m.v[i + 2] - mid[2]) - far, m.v[i + 1] - mid[1]) / half[1] - 1) > 0.08) ring = false; const x = (m.v[i] - mid[0]) / half[0], y = (m.v[i + 1] - mid[1]) / half[1], z = (m.v[i + 2] - mid[2]) / half[2], flat = Math.hypot(x, z); if (Math.abs(Math.hypot(x, y, z) - 1) > 0.05) round = false; if (flat < 0.94 && Math.abs(y) < 0.97) tube = false; if (flat > 1.06) tube = false; if ([x, y, z].filter((q) => Math.abs(q) > 0.97).length < (half.some((h) => h < 1e-3) ? 1 : 2)) box = false; }
  f = round ? { kind: 'ball', mid, half, sure: true } : ring || base === 8 ? { kind: 'ring', mid, half: [half[0] - half[1], half[1], half[2] - half[1]], sure: true } : base === 7 ? { kind: 'cone', mid, half, sure: true } : { kind: tube ? 'tube' : 'box', mid, half, sure: tube || box }; fits.set(m, f); return f; };
const plainOf = (l: List, n: ColourNode, g: Mesh) => { const { base, mods } = opt(n, 'kind') === 8 ? chainOf(l, n) : { base: undefined, mods: [] as ColourNode[] }; return fitOf(g, base && !base.mesh && !mods.some((m) => !['geobevel', 'geosub', 'geoshade'].includes(m.op!)) ? opt(base, 'kind') : undefined); };
/** One that is too dense for a mesh, as the points of its net. */
const skins = new WeakMap<Dense, Mesh>(), skinOf = (d: Dense): Mesh => { let m = skins.get(d); if (!m) skins.set(d, (m = { ...EMPTY, v: d.net.x as unknown as number[] })); return m; };
solidsBy((l, n, thick) => {
  const got = shapeOf(l, n), g = got?.dense ? skinOf(got.dense) : got?.mesh; if (!g?.v.length) return undefined; const { kind, mid: mid_, half: half_ } = plainOf(l, n, g), sheet = thick && half_[1] < 0.002, half: V3 = sheet ? [half_[0], 0.03, half_[2]] : half_, mid: V3 = sheet ? [mid_[0], mid_[1] - 0.03, mid_[2]] : mid_, m = worldOf(l, n), x: V3 = [m[0], m[1], m[2]], y: V3 = [m[3], m[4], m[5]], z: V3 = [m[6], m[7], m[8]], s = [len(x), len(y), len(z)], pos = points(m, mid), c = unit(cross(unit(x), unit(y)));
  return { kind, pos: [pos[0] + m[9], pos[1] + m[10], pos[2] + m[11]], turn: degreesOf(unit(x), unit(y), c), size: half.map((h, k) => Math.max(5e-4, h * s[k])) as V3 };
});
/** Points spread over the skin of a mesh, each as a share of three corners. */
interface Spread { at: Uint32Array; share: Float32Array; n: number }
const spreads = new WeakMap<object, Spread | null>(), hides = new WeakMap<Mesh, { is: string; hide: Hide }>(), ROOM = 40000;
const spread = (g: Mesh, scale: number): Spread | null => { const key = g.f, had = spreads.get(key); if (had !== undefined) return had; const d = drawn(g), { tris, x } = d; let area = 0; const size = (t: number) => { const [a, b, c] = [tris[t] * 4, tris[t + 1] * 4, tris[t + 2] * 4], u: V3 = [x[b] - x[a], x[b + 1] - x[a + 1], x[b + 2] - x[a + 2]], w: V3 = [x[c] - x[a], x[c + 1] - x[a + 1], x[c + 2] - x[a + 2]]; return { u: len(u) * scale, w: len(w) * scale, e: len(sub(u, w)) * scale, area: (len(cross(u, w)) / 2) * scale * scale }; }; for (let t = 0; t < tris.length; t += 3) area += size(t).area; const step = Math.max(0.022, Math.sqrt(area / ROOM) * 1.4); if (step > 0.06 || !(area > 0)) { spreads.set(key, null); return null; }
  const at: number[] = [], share: number[] = []; for (let t = 0; t < tris.length; t += 3) { const q = size(t), k = Math.max(1, Math.min(400, Math.ceil(Math.max(q.u, q.w, q.e) / step))); for (let i = 0; i < k; i++) for (let j = 0; j < k - i; j++) { const a = (i + 1 / 3) / k, b = (j + 1 / 3) / k; at.push(tris[t], tris[t + 1], tris[t + 2]); share.push(1 - a - b, a, b); } } const out = at.length / 3 > ROOM * 3 ? null : { at: Uint32Array.from(at), share: Float32Array.from(share), n: at.length / 3 }; spreads.set(key, out); return out; };
hidesBy((l, n) => {
  const g = shapeOf(l, n)?.mesh; if (!g?.f.length || plainOf(l, n, g).sure) return undefined; const m = worldOf(l, n), s = [0, 3, 6].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2])), is = Array.from(m, (q) => q.toFixed(5)).join(), had = hides.get(g); if (had?.is === is) return had.hide; const p = spread(g, Math.max(...s)); if (!p) return undefined;
  /* Ways turn with the thing, and lean where it is stretched. */ const d = drawn(g), x = new Float32Array(p.n * 3), w = new Float32Array(p.n * 3), c0 = cross([m[3], m[4], m[5]], [m[6], m[7], m[8]]), c1 = cross([m[6], m[7], m[8]], [m[0], m[1], m[2]]), c2 = cross([m[0], m[1], m[2]], [m[3], m[4], m[5]]), turn = c0[0] * m[0] + c0[1] * m[1] + c0[2] * m[2] < 0 ? -1 : 1; for (let i = 0; i < p.n; i++) { const a: V3 = [0, 0, 0], f: V3 = [0, 0, 0]; for (let e = 0; e < 3; e++) { const q = p.at[i * 3 + e] * 4, k = p.share[i * 3 + e]; for (let r = 0; r < 3; r++) { a[r] += d.x[q + r] * k; f[r] += d.face[q + r] * k; } } const o = points(m, a), v = unit([0, 1, 2].map((r) => turn * (c0[r] * f[0] + c1[r] * f[1] + c2[r] * f[2])) as V3); for (let r = 0; r < 3; r++) { x[i * 3 + r] = o[r] + m[9 + r]; w[i * 3 + r] = v[r]; } }
  const hide: Hide = { x, n: w, firm: Uint32Array.from({ length: p.n }, (_, i) => i), rough: 0.5 }; hides.set(g, { is, hide }); return hide;
});
