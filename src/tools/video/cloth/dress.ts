import type { Piece } from './mesh';
import type { Fabric, Scene, Seam } from './solver';

/** It weighs nothing until it is sewn, or it would fall off before. */
export const weigh = (t: number) => { const k = Math.min(1, Math.max(0, (t - 0.45) / 0.35)); return 9.81 * k * k * (3 - 2 * k); };
/** How a panel of a dress is cut that is `high` metres long. */
export const cutOf = (high: number, front: boolean): NonNullable<Piece['cutout']> => { const long = Math.min(1.2, Math.max(0, (high - 0.5) / 0.56)); return { hem: 0.72 + 0.28 * Math.min(1, long), waist: [0.45, Math.max(0.05, 1 - 0.43 / high)], chest: 0.55, at: Math.max(0.1, 1 - 0.233 / high), top: 0.46, slope: 0.037 / high, neck: 0.5, dip: (front ? 0.1 : 0.04) / high }; };
/** How a panel of a shirt is cut, `wide` from cuff to cuff and `high` metres long. */
export const shirtOf = (wide: number, high: number, front: boolean): NonNullable<Piece['cutout']> => ({ hem: 1, waist: [0.94, 0.35], chest: 1, at: 1, top: 1, slope: 0.012 / high, neck: 0.19 / wide, dip: (front ? 0.085 : 0.025) / high, sleeve: { body: Math.min(0.95, 0.5 / wide), under: Math.max(0.2, 1 - 0.215 / high), drop: (Math.max(0, wide / 2 - 0.15) * 0.22) / high, taper: Math.min(0.45, Math.max(0, wide - 0.66) * 0.7) } });
/** The parts of its edges that get sewn: shoulders and arms, below the arms, and its sides. */
export const sewShirt = (wide: number, high: number): [side: number, from: number, till: number][] => { const c = shirtOf(wide, high, true), a = (1 - c.neck) / 2, b = (1 - c.sleeve!.body) / 2, r = (x: number) => +x.toFixed(3); return [[0, 0, r(a)], [0, r(1 - a), 1], [2, 0, r(b)], [2, r(1 - b), 1], [1, 0, r(c.sleeve!.under)], [3, 0, r(c.sleeve!.under)]]; };
/** A sleeveless dress for `person.ts` out of a front and a back, sewn at the shoulders and below the arms. `long` is how far down it goes, 1 to the knees. */
export function dress(feel: Fabric, detail: number, long = 1): { pieces: Scene['pieces']; seams: Seam[] } {
  const high = 0.5 + 0.56 * long, top = 1.545, piece = (front: boolean): Piece => ({ kind: 'panel', size: [0.9, high], pos: [0, top - high / 2, front ? 0.19 : -0.17], turn: [0, 0, 0], detail, form: 'flat', much: 0, thick: 0.004, cutout: cutOf(high, front) });
  const seam = (side: number, part: [number, number]): Seam => ({ a: 0, aSide: side, b: 1, bSide: side, flip: false, part, speed: 0.9, tear: 0, on: true }), fabric = { ...feel, tear: 0 }, arm = 1 - 0.233 / high;
  return { pieces: [{ piece: piece(true), fabric, pins: [] }, { piece: piece(false), fabric, pins: [] }], seams: [seam(0, [0, 0.27]), seam(0, [0.73, 1]), seam(1, [0, arm]), seam(3, [0, arm])] };
}
