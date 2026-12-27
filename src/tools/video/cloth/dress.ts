import type { Piece } from './mesh';
import type { Fabric, Scene, Seam } from './solver';

/** It weighs nothing until it is sewn, or it would fall off before. */
export const weigh = (t: number) => { const k = Math.min(1, Math.max(0, (t - 0.45) / 0.35)); return 9.81 * k * k * (3 - 2 * k); };
/** A sleeveless dress for `person.ts` out of a front and a back, sewn at the shoulders and below the arms. `long` is how far down it goes, 1 to the knees. */
export function dress(feel: Fabric, detail: number, long = 1): { pieces: Scene['pieces']; seams: Seam[] } {
  const high = 0.5 + 0.56 * long, top = 1.545, cut: NonNullable<Piece['cutout']> = { hem: 0.72 + 0.28 * long, waist: [0.45, 1 - 0.43 / high], chest: 0.55, at: 1 - 0.233 / high, top: 0.46, slope: 0.037 / high, neck: 0.5, dip: 0.03 }, piece = (z: number, dip: number): Piece => ({ kind: 'panel', size: [0.9, high], pos: [0, top - high / 2, z], turn: [0, 0, 0], detail, form: 'flat', much: 0, thick: 0.004, cutout: { ...cut, dip: dip / high } });
  const seam = (side: number, part: [number, number]): Seam => ({ a: 0, aSide: side, b: 1, bSide: side, flip: false, part, speed: 0.9, tear: 0, on: true }), fabric = { ...feel, tear: 0 }, arm = 1 - 0.233 / high;
  return { pieces: [{ piece: piece(0.19, 0.1), fabric, pins: [] }, { piece: piece(-0.17, 0.04), fabric, pins: [] }], seams: [seam(0, [0, 0.27]), seam(0, [0.73, 1]), seam(1, [0, arm]), seam(3, [0, arm])] };
}
