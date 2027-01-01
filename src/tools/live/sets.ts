import { uid } from '../media/small';
import type { FireSet } from '../video/fire/presets';
import { STAND, newClip, type Asset, type Clip, type Project } from '../video/model';
import { newNode, type ColourNode } from '../video/nodes';

/* Places to stand in. The plain ones are pictures at different distances: they shift against each other as the camera drifts, which looks like space and costs next to nothing. The last ones are real 3D scenes with a camera that can fly. */

const fx = (id: string, v: Record<string, number>): ColourNode => ({ ...newNode(), fx: id, v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`f.${id}.${k}`, x])) });
interface Sheet { name: string; list: [string, Record<string, number>][]; deep: number; more?: Partial<Clip> }
export interface Place { id: string; name: string; back: Sheet[]; front?: Sheet[]; scene?: FireSet; who?: Partial<Clip>; stage?: Partial<typeof STAND> }

const v3 = (id: string, [x, y, z]: number[]) => ({ [`${id}.x`]: x, [`${id}.y`]: y, [`${id}.z`]: z }), tint = (k: string, hex: string) => Object.fromEntries(['r', 'g', 'b'].map((c, i) => [`${k}.${c}`, parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255]));
type Piece = FireSet['nodes'][string]; const matter = (hex: string, v: Record<string, number>): Piece => ({ op: 'stuff3d', v: { ...tint('col', hex), ...v } }), lamp = (hex: string, glow: number): Piece => ({ op: 'stuff3d', v: { ...tint('col', hex), ...tint('glowc', hex), rough: 0.6, glow } }), box = (pos: number[], size: number[], stuff: string, more: Record<string, number> = {}): Piece => ({ op: 'object3d', v: { kind: 0, ...v3('pos', pos), ...v3('size', size), round: 0.01, ...more }, ins: { stuff } });
/** A stage in a dark hall: a shiny floor, a round platform and bars of light before a wall that is wide enough for every camera. */
const STAGE: FireSet = { id: 'livestage', name: '3D stage', words: 'stage studio live set', look: ['pic', 'pic'], nodes: {
  dark: matter('20242e', { rough: 0.3, coat: 0.8 }), wall: matter('3a4664', { rough: 0.75 }), panel: matter('56648a', { rough: 0.55 }), top: matter('c9cfdb', { rough: 0.35, coat: 0.6 }), red: lamp('ff2a20', 1.7), cool: lamp('2f8dff', 1.9),
  floor: { op: 'object3d', name: 'Floor', v: { kind: 6, ...v3('pos', [0, 0, 0]), ...v3('size', [14, 1, 14]) }, ins: { stuff: 'dark' } }, ring: { op: 'object3d', name: 'Ring of light', v: { kind: 2, ...v3('pos', [0, 0, 0]), ...v3('size', [2.06, 0.05, 2.06]), round: 0.01 }, ins: { stuff: 'cool' } }, round: { op: 'object3d', name: 'Platform', v: { kind: 2, ...v3('pos', [0, 0.03, 0]), ...v3('size', [1.96, 0.1, 1.96]), round: 0.02 }, ins: { stuff: 'top' } },
  back: box([0, 0, -1.7], [12, 3.4, 0.1], 'wall'), left: box([-1.55, 0.12, -1.45], [1.0, 1.5, 0.08], 'panel', { 'turn.y': 18 }), right: box([1.55, 0.12, -1.45], [1.0, 1.5, 0.08], 'panel', { 'turn.y': -18 }),
  b1: box([-0.86, 0, -1.4], [0.05, 1.75, 0.05], 'red'), b2: box([-0.72, 0, -1.4], [0.05, 1.45, 0.05], 'cool'), b3: box([0.72, 0, -1.4], [0.05, 1.45, 0.05], 'cool'), b4: box([0.86, 0, -1.4], [0.05, 1.75, 0.05], 'red'), b5: box([-2.35, 0, -1.3], [0.05, 1.9, 0.05], 'cool'), b6: box([2.35, 0, -1.3], [0.05, 1.9, 0.05], 'cool'),
  eye: { op: 'firecam', v: { round: 0, up: 5, far: 0.8, wide: 34, ...v3('aim', [0, 0, 0]) } }, room: { op: 'room3d', v: { kind: 0, bright: 0.7 } }, pic: { op: 'scene3d', v: { /* There is no glass here to gather light, and looking for it takes long. */ caustics: 0, behind: 1, ...v3('size', [2.6, 1.5, 2.6]) }, ins: { t1: 'floor', t2: 'ring', t3: 'round', t4: 'back', t5: 'left', t6: 'right', t7: 'b1', t8: 'b2', t9: 'b3', t10: 'b4', t11: 'b5', t12: 'b6', eye: 'eye', room: 'room' } },
}, knobs: [] };
/** Where the cameras of the stage stand, and where somebody stands in their pictures. Each new shot of the stage takes the next one, and Move flies from one to the other. */
const EYES: { eye: Record<string, number>; who: Partial<Clip> }[] = [
  { eye: { round: 0, up: 5, far: 0.8 }, who: { x: 0, y: 0.11, scale: 0.8 } }, { eye: { round: -26, up: 8, far: 0.95 }, who: { x: 0.04, y: 0.18, scale: 0.66 } }, { eye: { round: 24, up: 3, far: 0.62 }, who: { x: -0.05, y: 0.02, scale: 0.98 } }, { eye: { round: 6, up: 16, far: 1.25 }, who: { x: 0, y: 0.235, scale: 0.55 } },
];
export const PLACES: Place[] = [
  { id: 'soft', name: 'Soft colours', back: [{ name: 'Colours', list: [['mesh', { h1: 230, h2: 268, h3: 214, sat: 0.8, size: 1.5, pick: 7, grain: 0 }]], deep: -0.8 }, { name: 'Lights', list: [['spots', { size: 0.34, big: 0.42, mess: 0.9, soft: 0.55 }]], deep: -0.35, more: { opacity: 0.22 } }], who: { scale: 0.92, y: 0.05 } },
  { id: 'news', name: 'News wall', back: [{ name: 'Wall', list: [['ramp', { hue: 216, sat: 0.85, lit: 0.32, hue2: 205, sat2: 0.7, lit2: 0.85, kind: 1, wide: 1.5, cy: -0.1 }], ['grid', { size: 0.13, kind: 0, wide: 0.02, sat: 0.4, hue: 205, lit: 0.9 }]], deep: -0.8 }, { name: 'Bands', list: [['stripe', { size: 0.42, angle: 24, big: 0.3, soft: 0.05, hue: 205, sat: 0.5 }]], deep: -0.4, more: { opacity: 0.16 } }], who: { scale: 0.9, x: 0.14, y: 0.06 } },
  { id: 'burst', name: 'Sunburst', back: [{ name: 'Glow', list: [['ramp', { hue: 42, sat: 0.75, lit: 1, hue2: 12, sat2: 0.9, lit2: 0.8, kind: 1, wide: 1.6 }]], deep: -0.8 }, { name: 'Rays', list: [['burst', { count: 18, big: 0.5, fade: 0.7 }]], deep: -0.5, more: { opacity: 0.35 } }], who: { scale: 0.95, y: 0.04 } },
  { id: 'stage', name: '3D stage', back: [], scene: STAGE, who: EYES[0].who, stage: { sway: 0 } },
];
/** The see-through sheet a layer is drawn on. Its colours come from its nodes. */
export type Blank = (name: string) => Asset;
/** A shot in one of these places, with `who` standing in it. New sheets go into the library. */
export async function placed(p: Project, place: Place, blank: Blank, who?: { a: Asset; looks?: Clip }): Promise<{ project: Project; assets: Asset[] }> {
  const { FOREVER } = await import('./show'), { room } = await import('../video/graph'), { ignite, handheld } = await import('../video/fire/presets'), made: Asset[] = [];
  const sheet = (s: Sheet): Clip => { const a = { ...blank(`${place.name}, ${s.name.toLowerCase()}`), hidden: true }; made.push(a); return { ...newClip(a), id: uid(), name: s.name, fill: true, over: 0, to: FOREVER, scale: 1.12, deep: s.deep, nodes: room(s.list.map(([id, v]) => fx(id, v))), ...s.more }; };
  const clips = place.back.map(sheet); if (place.scene) { const a = { ...blank(place.name), hidden: true }; made.push(a); clips.push({ ...newClip(a), name: place.name, fill: true, over: 0, to: FOREVER, nodes: room(ignite([newNode()], place.scene, handheld()).list) }); }
  if (who) clips.push({ ...newClip(who.a), fill: true, over: 0, to: FOREVER, deep: 0.3, ...(who.looks && { nodes: who.looks.nodes, comp: who.looks.comp, nums: who.looks.nums, drives: who.looks.drives, grade: who.looks.grade }), ...place.who }); clips.push(...(place.front ?? []).map(sheet));
  return { project: { ...p, clips, stage: { ...STAND, near: 0, sway: 0.5, shade: 0.35, ...place.stage } }, assets: made };
}
/** The same 3D place seen by its next camera, when a shot of it is there already. */
export function nextEye(p: Project, place: Place, named: (asset: string) => string | undefined): Project | undefined {
  if (!place.scene) return undefined; const l = (p.lines ?? []).filter((x) => x.project.clips.some((c) => named(c.asset) === place.name)), was = l[0]?.project; if (!was) return undefined; const at = EYES[l.length % EYES.length];
  return { ...was, clips: was.clips.map((c) => (named(c.asset) !== place.name ? (c.deep ? { ...c, ...at.who } : c) : { ...c, nodes: c.nodes?.map((n) => (n.op === 'firecam' ? { ...n, v: { ...n.v, ...Object.fromEntries(Object.entries(at.eye).map(([k, x]) => [`s.firecam.${k}`, x])) } } : n)) })) };
}
/** Takes the colour of a green wall out. */
export const greenOut = (nodes: ColourNode[] | undefined): ColourNode[] => [...(nodes ?? []), { ...fx('chroma', { hue: 135, sat: 0.8, lit: 0.68, near: 0.24, soft: 0.12, spill: 0.9 }), name: 'Green screen' }];
export const isGreen = (c?: Clip) => !!c?.nodes?.some((n) => n.fx === 'chroma' || n.fx === 'green' || n.fx === 'screen');
