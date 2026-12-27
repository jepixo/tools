import { uid } from '../../media/small';
import type { ColourNode } from '../nodes';
import { firm } from '../graph';

/** Whole fires, wired and ready to burn. A setting is written as the node knows it, without its `s.` and the name of the node. */
type Piece = { op: string; name?: string; v?: Record<string, number>; ins?: Record<string, string>; open?: boolean };
export interface FireSet { id: string; name: string; words: string; /** It is made of the picture it is put on. */ picture?: boolean; nodes: Record<string, Piece> }
const v3 = (id: string, [x, y, z]: number[]) => ({ [`${id}.x`]: x, [`${id}.y`]: y, [`${id}.z`]: z });
const rest = (sim: Piece, more: Record<string, Piece>, look: { dye?: Record<string, number>; lamp?: Record<string, number>; eye?: Record<string, number>; pic?: Record<string, number> } = {}): Record<string, Piece> => ({
  ...more, sim, dye: { op: 'firedye', v: look.dye }, lamp: { op: 'firelamp', v: look.lamp }, eye: { op: 'firecam', v: look.eye }, pic: { op: 'fire', v: look.pic, ins: { sim: 'sim', dye: 'dye', lamp: 'lamp', eye: 'eye' } },
});
export const FIRE_SETS: FireSet[] = [
  { id: 'camp', name: 'Campfire', words: 'camp bonfire flames', nodes: rest({ op: 'firesim', ins: { e1: 'emit' }, v: { curls: 0.3 } }, { shape: { op: 'fireshape' }, emit: { op: 'fireemit', ins: { shape: 'shape' } } }) },
  { id: 'torch', name: 'Torch in the wind', words: 'torch candle wind', nodes: rest({ op: 'firesim', ins: { e1: 'emit', o1: 'wind' }, v: { ...v3('size', [2, 2, 1]), lift: 13, shred: 12, life: 0.16, fade: 0.9, curls: 0.3 } }, { shape: { op: 'fireshape', v: { ...v3('pos', [-0.45, 0.35, 0]), ...v3('size', [0.12, 0.05, 0.12]), kind: 2 } }, emit: { op: 'fireemit', ins: { shape: 'shape' }, v: { fuel: 1 } }, wind: { op: 'fireforce', v: { ...v3('dir', [1, 0, 0]), power: 2.2 } } }, { eye: { far: 1.1 } }) },
  { id: 'blast', name: 'Explosion', words: 'explosion blast bomb fireball', nodes: rest({ op: 'firesim', ins: { e1: 'emit' }, v: { ...v3('size', [5, 5, 5]), burn: 3, warm: 1.5, soot: 2.5, gas: 2.5, cool: 2.2, life: 0.12, lift: 9, weight: 0.2, fade: 0.15, swirl: 0.8, shred: 14, drag: 0.6, curls: 0.7 } }, { shape: { op: 'fireshape', v: { kind: 0, ...v3('pos', [0, 0.7, 0]), ...v3('size', [0.42, 0.38, 0.42]), rough: 1.4, grain: 4 } }, emit: { op: 'fireemit', ins: { shape: 'shape' }, v: { time: 2, long: 0.12, fuel: 1.6, heat: 1.3, blast: 14 } } }, { dye: { kelvin: 3000, dense: 8, bright: 14, thick: 5, 'smoke.r': 0.2, 'smoke.g': 0.19, 'smoke.b': 0.18 }, lamp: { power: 3, glow: 0.12 }, eye: { up: 8 } }) },
  { id: 'smoke', name: 'Smoke column', words: 'smoke plume chimney steam', nodes: rest({ op: 'firesim', ins: { e1: 'emit', o1: 'stir' }, v: { ...v3('size', [2.6, 2.8, 2.6]), lift: 8, weight: -0.4, fade: 0.12, swirl: 1.4, shred: 0, cool: 0.6, curls: 0.8 } }, { shape: { op: 'fireshape', v: { kind: 2, ...v3('size', [0.2, 0.07, 0.2]), rough: 1.5, grain: 9 } }, stir: { op: 'fireforce', v: { kind: 3, power: 4.5, grain: 4, pace: 0.8 } }, emit: { op: 'fireemit', ins: { shape: 'shape' }, v: { fuel: 0, heat: 0.55, smoke: 1.1, ...v3('push', [0, 1.4, 0]) } } }, { dye: { dense: 14, 'smoke.r': 0.88, 'smoke.g': 0.88, 'smoke.b': 0.9 }, lamp: { power: 3, up: 40, round: 75, skypow: 0.25 }, pic: { bloom: 0 } }) },
  { id: 'burn', name: 'Set this layer on fire', words: 'burning text logo picture letters', picture: true, nodes: rest({ op: 'firesim', ins: { e1: 'emit' }, v: { ...v3('size', [3.36, 1.92, 0.72]), detail: 128, lift: 11, burn: 2.6, life: 0.16, shred: 14, soot: 0.06, before: 0.5, curls: 0.3 } }, { shape: { op: 'fireshape', ins: { pic: 'in' }, v: { kind: 5, deep: 0.04, soft: 0.02, rough: 0.6, grain: 14 } }, emit: { op: 'fireemit', ins: { shape: 'shape' }, v: { fuel: 0.7 } } }, { eye: { up: 0, far: 1.8 / (3.36 * 0.8) }, dye: { bright: 3, thick: 3 } }) },
];
/** Puts a fire into a graph, over what the layer showed. */
export function ignite(l: ColourNode[], set: FireSet): { list: ColourNode[]; id: string } {
  const w = firm(l), ids = new Map(Object.keys(set.nodes).map((k) => [k, uid()])), end = w.find((n) => n.out), last = end ? (end.kind === 'shade' && end.port ? `${end.id}:${end.port}` : end.id) : 'in', of = (x: string) => ids.get(x) ?? last;
  const made = Object.entries(set.nodes).map(([k, p]): ColourNode => ({ id: ids.get(k)!, kind: 'shade', op: p.op, v: Object.fromEntries(Object.entries(p.v ?? {}).map(([d, x]) => [`s.${p.op}.${d}`, x])), from: [], ins: Object.fromEntries(Object.entries(p.ins ?? {}).map(([i, x]) => [i, of(x)])), ...(k === 'pic' ? { seen: true } : {}) }));
  const over: ColourNode = { id: uid(), v: {}, kind: 'merge', how: 'over', from: [last, ids.get('pic')!], out: true }; return { list: firm([...w.map((n) => ({ ...n, out: undefined, port: undefined })), ...made, over]), id: ids.get('sim')! };
}
