import { ignite, type FireSet } from '../fire/presets';
import { firm, room } from '../graph';
import type { ColourNode } from '../nodes';
import type { Track } from '../place';
import { placed, type Put } from '../tracks';
import { FALL_SETS } from '../physics/presets';
import { SPACE_SETS } from './presets';

/* Ready-made 3D scenes that stand in a film. The film is the floor then, so what was the floor only catches shadows, and the light around is not seen itself. */
const floors = (s: FireSet) => Object.entries(s.nodes).filter(([, p]) => p.op === 'object3d' && p.v?.kind === 6);
/** Scenes with a floor and nothing behind it. A fire has a button of its own there, which lights up the ground of the film. */
export const STANDING: FireSet[] = [...SPACE_SETS, ...FALL_SETS].filter((s) => floors(s).length && !Object.values(s.nodes).some((p) => p.op === 'firesim')).map((s) => {
  const down = Math.min(...floors(s).map(([, p]) => p.v?.['pos.y'] ?? 0)), pic = s.nodes.pic, grown = pic.v?.scale ?? 1;
  return { ...s, nodes: { ...s.nodes, ...Object.fromEntries(floors(s).map(([k, p]): [string, FireSet['nodes'][string]] => [k, { ...p, v: { ...p.v, as: 1 } }])), pic: { ...pic, v: { ...pic.v, behind: 0, 'place.y': (pic.v?.['place.y'] ?? 0) - down * grown } } } };
});
/** Puts a whole 3D scene on a place. It is seen through the camera of the film there. */
export function stoodOn(l: ColourNode[], t: Track, p: Put, set: FireSet, small: boolean): { list: ColourNode[]; id: string } {
  const made = ignite(l, set, small), a = placed(made.list, t, p); return { list: room(firm(a.list.map((n) => (n.within === made.id && n.op === 'scene3d' ? { ...n, ins: { ...n.ins, on: a.id } } : n.id === made.id ? { ...n, name: `${set.name} in the film` } : n)))), id: made.id };
}
