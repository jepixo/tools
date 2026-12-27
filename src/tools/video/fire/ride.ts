import type { ColourNode } from '../nodes';
import { seen, under } from './handles';
import { spaceOf, viewOf } from './look';
import { bodyOf, cameraOf, reader, simOf } from './nodes';
import type { V3 } from './grid';

/** Where something on the picture is at a moment: its place, how wide it is, both as shares of the picture, and how far it is turned, in degrees with the clock. */
export interface Carry { t: number; at: [number, number]; wide: number; turn: number }
/** The sliders of a Fire Picture, in the order that `ride` gives them. */
export const RIDE = ['place.x', 'place.y', 'place.z', 'scale', 'turn.z'] as const;
/** Fires are made about this wide at their foot, in metres. */
const FOOT = 0.8;

/** Lets a fire stand on something that moves over the picture: for each moment, where it is in space and how big. It stays as far from the camera as it is and grows instead, which looks the same. `shape` is how much wider than high the picture is. */
export function ride(l: ColourNode[], pic: string, path: Carry[], shape: number): { t: number; v: number[] }[] {
  const sim = simOf(l, pic); if (!sim) return []; const size = reader(new Map(l.map((n) => [n.id, n]))).v(sim, 'size').map((x) => Math.max(0.1, x)) as V3, view = viewOf(cameraOf(l, pic), size), body = { ...bodyOf(l, pic), place: [0, 0, 0] as V3 }, deep = seen(view, [0, 0, 0], shape).far, whole = 2 * view.tall * deep * shape;
  return path.map(({ t, at, wide, turn }) => { const scale = Math.min(20, Math.max(0.05, (wide * whole) / FOOT)), z = -turn, foot = spaceOf({ ...body, turn: [body.turn[0], body.turn[1], z], scale }, size).out([0, 0, 0]), to = under(view, at[0], at[1], deep, shape); return { t, v: [...to.map((x, i) => Math.min(20, Math.max(-20, x - foot[i]))), scale, z] }; });
}
