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
/** A stage of dark, shiny floor with bars of light behind it. */
const STAGE: FireSet = { id: 'livestage', name: '3D stage', words: 'stage studio live set', look: ['pic', 'pic'], nodes: {
  dark: matter('1b1f2a', { rough: 0.35, coat: 1 }), wall: matter('2a3040', { rough: 0.7 }), red: lamp('ff4238', 5), cool: lamp('5fb4ff', 4), round: { op: 'object3d', name: 'Floor', v: { kind: 2, ...v3('pos', [0, -0.1, 0]), ...v3('size', [2.4, 0.1, 2.4]), round: 0.02 }, ins: { stuff: 'dark' } }, ring: { op: 'object3d', name: 'Ring of light', v: { kind: 2, ...v3('pos', [0, -0.13, 0]), ...v3('size', [2.5, 0.05, 2.5]), round: 0.01 }, ins: { stuff: 'cool' } },
  back: box([0, 0, -1.15], [2.6, 1.3, 0.06], 'wall'), b1: box([-1.05, 0.05, -1.05], [0.045, 1.2, 0.045], 'red'), b2: box([-0.8, 0.05, -1.05], [0.045, 0.95, 0.045], 'cool'), b3: box([0.8, 0.05, -1.05], [0.045, 0.95, 0.045], 'cool'), b4: box([1.05, 0.05, -1.05], [0.045, 1.2, 0.045], 'red'),
  eye: { op: 'firecam', v: { round: 0, up: 8, far: 1.5, wide: 32, ...v3('aim', [0, 0.45, 0]) } }, room: { op: 'room3d', v: { kind: 3, bright: 0.5 } }, pic: { op: 'scene3d', v: { behind: 0, ...v3('size', [2.6, 1.5, 2.6]) }, ins: { t1: 'round', t2: 'ring', t3: 'back', t4: 'b1', t5: 'b2', t6: 'b3', t7: 'b4', eye: 'eye', room: 'room' } },
}, knobs: [] };
export const PLACES: Place[] = [
  { id: 'soft', name: 'Soft colours', back: [{ name: 'Colours', list: [['mesh', { h1: 215, h2: 265, h3: 330, sat: 0.75, size: 1.6, pick: 7 }]], deep: -0.8 }, { name: 'Lights', list: [['spots', { size: 0.34, big: 0.42, mess: 0.9, soft: 0.55 }]], deep: -0.35, more: { opacity: 0.22 } }], who: { scale: 0.92, y: 0.05 } },
  { id: 'news', name: 'News wall', back: [{ name: 'Wall', list: [['ramp', { hue: 216, sat: 0.85, lit: 0.32, hue2: 205, sat2: 0.7, lit2: 0.85, kind: 1, wide: 1.5, cy: -0.1 }], ['grid', { size: 0.13, kind: 0, wide: 0.02, sat: 0.4, hue: 205, lit: 0.9 }]], deep: -0.8 }, { name: 'Bands', list: [['stripe', { size: 0.42, angle: 24, big: 0.3, soft: 0.05, hue: 205, sat: 0.5 }]], deep: -0.4, more: { opacity: 0.16 } }], who: { scale: 0.9, x: 0.14, y: 0.06 } },
  { id: 'burst', name: 'Sunburst', back: [{ name: 'Glow', list: [['ramp', { hue: 42, sat: 0.75, lit: 1, hue2: 12, sat2: 0.9, lit2: 0.8, kind: 1, wide: 1.6 }]], deep: -0.8 }, { name: 'Rays', list: [['burst', { count: 18, big: 0.5, fade: 0.7 }]], deep: -0.5, more: { opacity: 0.35 } }], who: { scale: 0.95, y: 0.04 } },
  { id: 'stage', name: '3D stage', back: [], scene: STAGE, who: { scale: 0.78, y: 0.1 }, stage: { sway: 0 } },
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
/** Takes the colour of a green wall out. */
export const greenOut = (nodes: ColourNode[] | undefined): ColourNode[] => [...(nodes ?? []), { ...fx('chroma', { hue: 135, sat: 0.8, lit: 0.68, near: 0.24, soft: 0.12, spill: 0.9 }), name: 'Green screen' }];
export const isGreen = (c?: Clip) => !!c?.nodes?.some((n) => n.fx === 'chroma' || n.fx === 'green' || n.fx === 'screen');
