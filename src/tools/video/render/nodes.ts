import type { ColourNode } from '../nodes';
import type { Choice, Shader, Sock, SockKind } from '../shaders';
import type { V3 } from '../fire/grid';
import { spaceOf, turned } from '../fire/look';
import { LAMPS, bodyOf, cameraOf, learn, opt, plain, reader } from '../fire/nodes';
import type { Lamp, LookKind, Net, Room, Scene, Stuff, Thing } from './scene';
import { ball, block, cone, disc, plane, prism, ring, stretch, tube } from './shapes';

/** The nodes for things in space. A 3D Scene takes objects and simulations, lights and surroundings, and draws them in one of three looks. The picture that comes out has see-through parts like any other,
 *  so everything that works on pictures goes on top of it. Lights and the camera are those of fire. */
export const SPACE_GROUP = '3D scene';
type More = Partial<Pick<Sock, 'when' | 'fold' | 'step' | 'unit'>>;
const f = (id: string, name: string, def: number, min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'f', def: [def], min, max, ...more }), v = (id: string, name: string, def: number[], min: number, max: number, more: More = {}): Sock => ({ id, name, t: 'v', def, min, max, ...more }), c = (id: string, name: string, def: number[], more: More = {}): Sock => ({ id, name, t: 'c', def, min: 0, max: 1, ...more }), w = (id: string, name: string, t: SockKind, more: More = {}): Sock => ({ id, name, t, def: [], min: 0, max: 0, ...more });
const o = (id: string, name: string, names: string[], reset = 0, when?: Choice['when']): Choice => ({ id, name, names, reset, when });
const node = (id: string, name: string, ins: Sock[], outs: Sock[], opts: Choice[], help: string, keys = ''): Shader => ({ id, name, group: SPACE_GROUP, keys: `3d three dimensional space render blender ${keys}`, ins, outs, opts, help, code: () => Object.fromEntries(outs.map((x) => [x.id, x.t === 'c' ? 'vec3(0.)' : '0.'])) });
const THING = 'T', STUFF = 'M', ROOM = 'R', EYE = 'y', LAMP = 'u', CLOTH = 'z';
/** Things that a scene has room for, besides simulations. */
export const THINGS = 12;
export const LOOKS: LookKind[] = ['real', 'traced', 'toon', 'anime', 'painted'];
const toon = (q: Record<string, number>) => q.look === 2, drawn = (q: Record<string, number>) => q.look === 2 || q.look === 3, painted = (q: Record<string, number>) => q.look === 4, traced = (q: Record<string, number>) => q.look === 1;

export const SPACE_NODES: Shader[] = [
  node('scene3d', '3D Scene', [...Array.from({ length: THINGS }, (_, i) => w(`t${i + 1}`, `Thing ${i + 1}`, THING, i < 4 ? {} : { fold: 'More things' })), w('cloth', 'Cloth simulation', CLOTH), w('room', 'Surroundings', ROOM), w('lamp', 'Light', LAMP), ...LAMPS.slice(1).map((id, i) => w(id, `Light ${i + 2}`, LAMP, { fold: 'More lights' })), w('eye', 'Camera', EYE),
    f('expo', 'Exposure', 1, 0, 8), f('punch', 'Contrast', 0.4, 0, 1), f('soft', 'Softness of shadows', 3, 0, 20, { step: 0.1 }),
    f('caustics', 'Light gathered by glass', 1, 0, 3, { when: (q) => !drawn(q) }), f('rainbow', 'Rainbow', 0.35, 0, 1, { when: (q) => !drawn(q) && q.caustics !== 0 }),
    f('steps', 'Steps of light', 3, 2, 6, { step: 1, when: toon }), f('ink', 'Ink', 4.5, 0, 20, { step: 0.1, when: drawn }), c('line', 'Colour of the ink', [0.15, 0.13, 0.22], { when: drawn }), c('shade', 'Colour of shadows', [0.68, 0.64, 0.83], { when: drawn }), f('rim', 'Light along edges', 0.5, 0, 2, { when: toon }),
    f('smear', 'Smear when fast', 1, 0, 3, { when: (q) => q.look === 3 }), f('loose', 'Loose strokes', 1, 0, 2, { when: painted }), f('relief', 'Thick paint', 1, 0, 3, { when: painted }), f('passes', 'Passes', 96, 1, 1024, { step: 1, when: traced }), f('clean', 'Takes out grain', 1, 0, 1, { when: traced }), f('bounces', 'Light bounces', 4, 1, 8, { step: 1, when: traced }),
    v('size', 'Seen space', [2, 1.6, 2], 0.1, 50, { fold: 'In space', step: 0.1 }), v('place', 'Position', [0, 0, 0], -20, 20, { fold: 'In space' }), v('turn', 'Turn', [0, 0, 0], -360, 360, { fold: 'In space', unit: '°', step: 1 }), f('scale', 'Scale', 1, 0.05, 20, { fold: 'In space' }), f('above', 'Seen from above', 14, -80, 85, { fold: 'In space', unit: '°', step: 1 }), f('back', 'Seen from afar', 1.15, 0.1, 6, { fold: 'In space' })],
  [c('pic', 'Picture', [])], [o('look', 'Look', ['Realistic', 'Ray traced', 'Toon', 'Anime', 'Painted']), o('live', 'While it plays', ['Realistic', 'Ray traced'], 0, traced), o('behind', 'Surroundings', ['Only light it', 'Are seen too']), o('solids', 'Solids of simulations', ['Drawn', 'Not drawn'])], 'Draws things in space, with real light and shadows. Only what is wired in here is 3D: the layer below stays as it is. Light gathered by glass draws bright lines behind glass, water and metal, and Rainbow splits them into colours. Realistic keeps up with a film. Ray traced follows light as it bounces and gets cleaner while the film stands still. Toon draws with steps of light and ink. Anime leaves out small folds, like someone who draws by hand, and Painted is made of brush strokes that stay on their things. An empty scene has no floor, so add a Plane for shadows to fall on.', 'picture caustics dispersion prism eevee cycles raytracing path tracing pbr toon cel shading'),
  node('object3d', '3D Object', [w('stuff', 'Material', STUFF), v('pos', 'Stands at', [0, 0, 0], -50, 50), v('size', 'Size', [0.5, 0.5, 0.5], 0.001, 100), v('turn', 'Turn', [0, 0, 0], -360, 360, { unit: '°', step: 1 }), f('round', 'Round edges', 0.03, 0, 1, { when: (q) => q.kind < 1 || q.kind === 2 }), f('hole', 'Thickness', 0.25, 0.02, 0.5, { when: (q) => q.kind === 4 }), f('dark', 'How dark its shadows are', 0.75, 0, 1, { when: (q) => q.as === 1 })], [w('t', 'Thing', THING)], [o('kind', 'Shape', ['Box', 'Ball', 'Tube', 'Cone', 'Ring', 'Plane', 'Round plane', 'Prism']), o('as', 'It is there to', ['Be seen', 'Only catch shadows', 'Only throw shadows'])], 'A thing that stands in a 3D Scene, in metres. Shadows fall on it and it throws its own. Only catch shadows stands in for something in your film, like the ground or a table: it is not seen, but shadows on it are, and it hides what is behind it.', 'mesh cube box ball sphere cylinder cone torus prism plane floor wall ground shadow catcher holdout'),
  node('stuff3d', '3D Material', [c('col', 'Colour', [0.8, 0.8, 0.8]), f('rough', 'Dull', 0.5, 0, 1), f('metal', 'Metal', 0, 0, 1), f('coat', 'Clear coat', 0, 0, 1), f('clear', 'Glass', 0, 0, 1), f('bend', 'Bends light', 1.5, 1, 2.5), f('tint', 'Tint of glass', 1, 0, 10, { fold: 'More' }), f('fuzz', 'Fluff', 0, 0, 1, { fold: 'More' }), f('silk', 'Brushed', 0, 0, 1, { fold: 'More' }), f('glow', 'Glows', 0, 0, 50, { fold: 'Glows' }), c('glowc', 'Colour of its glow', [1, 0.8, 0.5], { fold: 'Glows' })], [w('m', 'Material', STUFF)], [], 'What a thing is made of. Metal shines in its own colour, everything else shines white. Dull 0 is a mirror. Start with a ready-made one and change what you like.', 'pbr principled gold steel glass plastic clay'),
  node('room3d', '3D Surroundings', [f('bright', 'Brightness', 1, 0, 10), f('turn', 'Turn', 0, -360, 360, { unit: '°', step: 1 }), c('col', 'Colour', [1, 1, 1])], [w('r', 'Surroundings', ROOM)], [o('kind', 'Surroundings', ['Studio', 'Daylight', 'Evening', 'Night', 'One colour'])], 'What is all around a 3D Scene. It gives light from every side and is mirrored in everything that shines. Without a Light in the scene it brings its own sun.', 'environment hdri world sky studio light'),
];
learn(SPACE_NODES);
export const isScenePicture = (n?: ColourNode) => n?.kind === 'shade' && n.op === 'scene3d';
const nodesOf = (l: ColourNode[]) => reader(new Map(l.map((n) => [n.id, n])));

/** How bright each of the surroundings is, and the sun that comes with it. */
const ROOMS: { kind: Room['kind']; bright: number; colour: V3; power: number; round: number; up: number }[] = [{ kind: 'studio', bright: 0.36, colour: [1, 0.96, 0.9], power: 0.95, round: -38, up: 46 }, { kind: 'day', bright: 0.5, colour: [1, 0.94, 0.82], power: 1.5, round: -44, up: 42 }, { kind: 'evening', bright: 0.62, colour: [1, 0.52, 0.2], power: 1.25, round: -58, up: 16 }, { kind: 'night', bright: 1.5, colour: [0.5, 0.66, 1], power: 0.5, round: 40, up: 50 }, { kind: 'plain', bright: 0.7, colour: [1, 1, 1], power: 0.9, round: -38, up: 46 }];
const PLASTER: Stuff = { colour: [0.6, 0.59, 0.57], rough: 0.6 };

/** Nets are made once for each shape and size. */
const nets = new Map<string, Net>();
const netOf = (kind: number, [a, b, q]: V3, round: number, hole: number): Net => {
  const key = [kind, a, b, q, kind < 1 || kind === 2 ? round : 0, kind === 4 ? hole : 0].map((x) => x.toFixed(4)).join('/'); let n = nets.get(key); if (n) { nets.delete(key); nets.set(key, n); return n; } const [x, y, z] = [a / 2, b / 2, q / 2], small = Math.min(x, y, z);
  n = kind === 0 ? block(x, y, z, Math.min(small * 0.98, Math.max(small * 0.004, round))) : kind === 1 ? stretch(ball(1), x, y, z) : kind === 2 ? stretch(tube(1, y / x, Math.min(0.98 * Math.min(1, y / x), Math.max(0.004, round / x))), x, x, z) : kind === 3 ? stretch(cone(1, y / x), x, x, z) : kind === 4 ? stretch(ring(1 - hole, hole), x, x * (y / (x * hole)) , z) : kind === 5 ? plane(x, z) : kind === 7 ? stretch(prism(1, y / x), x, x, z) : stretch(disc(1), x, 1, z);
  nets.set(key, n); if (nets.size > 96) nets.delete(nets.keys().next().value!); return n;
};
const stuffOf = (l: ColourNode[], n?: ColourNode): Stuff => { if (!n) return PLASTER; const r = nodesOf(l), glow = r.f(n, 'glow'); return { colour: r.c(n, 'col'), rough: r.f(n, 'rough'), metal: r.f(n, 'metal'), coat: r.f(n, 'coat'), clear: r.f(n, 'clear') > 0.5 ? 1 : 0, bend: r.f(n, 'bend'), deep: r.f(n, 'tint'), fuzz: r.f(n, 'fuzz'), silk: r.f(n, 'silk'), glow: glow > 0 ? (r.c(n, 'glowc').map((x) => x * glow) as V3) : undefined }; };
/** Where a thing stands, as twelve numbers. Its foot is at its place, and it is turned round its middle. */
export const standing = (pos: V3, turn: V3, half: number): Float32Array => { const m = turned(turn); return Float32Array.from([...m[0], ...m[1], ...m[2], pos[0], pos[1] + half, pos[2]]); };
/** Two of these, one after the other. */
export const both = (a: Float32Array, b: Float32Array): Float32Array => { const o_ = new Float32Array(12); for (let k = 0; k < 4; k++) for (let i = 0; i < 3; i++) o_[k * 3 + i] = a[i] * b[k * 3] + a[3 + i] * b[k * 3 + 1] + a[6 + i] * b[k * 3 + 2] + (k === 3 ? a[9 + i] : 0); return o_; };
export const heightOf = (l: ColourNode[], n: ColourNode) => (opt(n, 'kind') > 4 ? 0 : nodesOf(l).v(n, 'size')[1]);
/** The objects that are wired into a scene, in their order. */
export const objectsOf = (l: ColourNode[], id: string): ColourNode[] => { const r = nodesOf(l), n = l.find((x) => x.id === id); return n ? Array.from({ length: THINGS }, (_, i) => r.at(n, `t${i + 1}`, 'object3d')).filter((x, i, a): x is ColourNode => !!x && a.indexOf(x) === i) : []; };
const thingOf = (l: ColourNode[], n: ColourNode, all: Float32Array): Thing => {
  const r = nodesOf(l), kind = opt(n, 'kind'), size = r.v(n, 'size').map((x) => Math.max(1e-3, Math.abs(x))) as V3, flat = kind === 5 || kind === 6, as = opt(n, 'as'); return { id: n.id, net: netOf(kind, size, r.f(n, 'round'), r.f(n, 'hole')), stuff: stuffOf(l, r.at(n, 'stuff', 'stuff3d')), at: both(all, standing(r.v(n, 'pos'), r.v(n, 'turn'), flat ? 0 : size[1] / 2)), ...(flat ? { flat, thin: true } : {}), ...(kind === 1 ? { ball: size.map((x) => x / 2) as V3 } : {}), ...(kind !== 4 ? { convex: true } : {}), ...(as === 1 ? { catch: Math.max(1e-3, r.f(n, 'dark')) } : {}), ...(as === 2 ? { seen: false } : {}) };
};
/** The simulation of cloth that is wired into a scene. */
export const clothIn = (l: ColourNode[], id: string) => { const n = l.find((x) => x.id === id); return n && !n.off ? nodesOf(l).at(n, 'cloth', 'clothsim') : undefined; };
export interface Shown { scene: Scene; look: LookKind; loose: number; relief: number; smear: number; /** Traced also while the film plays. */ live: boolean; passes: number; clean: number; solids: boolean; /** Where the whole scene is. */ all: Float32Array }
/** The scene as it is at a moment, without what simulations bring. */
export const sceneIn = (l: ColourNode[], id: string): Shown => {
  const r = nodesOf(l), n = l.find((x) => x.id === id) ?? plain('scene3d'), g = r.at(n, 'room', 'room3d') ?? plain('room3d'), q = ROOMS[opt(g, 'kind')], size = r.v(n, 'size').map((x) => Math.max(0.05, x)) as V3, { out } = spaceOf(bodyOf(l, id), size), at = out([0, 0, 0]), all = Float32Array.from([...[[1, 0, 0], [0, 1, 0], [0, 0, 1]].flatMap((d) => out(d as V3).map((x, i) => x - at[i])), ...at]);
  const wired = LAMPS.flatMap((x) => r.at(n, x, 'firelamp') ?? []), soft = r.f(n, 'soft'), spin = r.f(g, 'turn'), glow = r.c(g, 'col'), bright = r.f(g, 'bright');
  const lamps: Lamp[] = wired.length || n.ins?.lamp ? wired.map((u) => ({ kind: (['sun', 'lamp', 'spot'] as const)[opt(u, 'kind')], round: r.f(u, 'round'), up: r.f(u, 'up'), pos: r.v(u, 'pos'), aim: r.v(u, 'aim'), cone: r.f(u, 'cone'), edge: r.f(u, 'soft'), colour: r.c(u, 'col'), power: r.f(u, 'power') * 0.6, wide: opt(u, 'kind') ? soft * 0.05 : soft })) : [{ kind: 'sun', round: q.round + spin, up: q.up, pos: [0, 0, 0], aim: [0, 0, 0], cone: 40, edge: 0.3, colour: q.colour.map((x, i) => x * glow[i]) as V3, power: q.power * bright, wide: soft }];
  return { scene: { things: objectsOf(l, id).map((x) => thingOf(l, x, all)), lamps, room: { kind: q.kind, turn: spin, bright: q.bright * bright, colour: glow }, ground: { kind: 'none', high: 0, stuff: PLASTER, shadow: 0.7 }, eye: cameraOf(l, id), stage: size, exposure: r.f(n, 'expo'), punch: r.f(n, 'punch'), toon: { steps: Math.round(r.f(n, 'steps')), soft: 0.06, shade: r.c(n, 'shade'), rim: r.f(n, 'rim'), ink: r.f(n, 'ink'), line: r.c(n, 'line'), inner: 0.6 }, behind: opt(n, 'behind') === 1, bounces: Math.round(r.f(n, 'bounces')), caustics: r.f(n, 'caustics'), rainbow: r.f(n, 'rainbow') },
    look: LOOKS[opt(n, 'look')], loose: r.f(n, 'loose'), relief: r.f(n, 'relief'), smear: r.f(n, 'smear'), live: opt(n, 'live') === 1, passes: Math.round(r.f(n, 'passes')), clean: r.f(n, 'clean'), solids: opt(n, 'solids') === 0, all };
};
export { PLASTER };
