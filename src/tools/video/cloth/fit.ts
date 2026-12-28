import type { V3 } from '../fire/grid';
import { dents, posed, type Shape } from './things';

/** Where clothes are made tighter, in the order of the menu. */
export const FITTED = ['waist', 'chest', 'sleeves', 'thighs', 'calves', 'hem', 'all', 'shape'] as const;
/** A place on a piece where it is taken in. */
export interface Fit { piece: number; at: (typeof FITTED)[number]; /** Which threads: 0 those that go around, 1 those along, 2 both. */ way: number; /** How much shorter they get, as a share. Less than 0 lets it out. */ much: number; /** Metres in which it fades out. */ soft: number; shape?: Shape }

const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Heights on the mannequin, in metres. */
const BANDS: Partial<Record<Fit['at'], [number, number]>> = { waist: [0.95, 1.12], chest: [1.18, 1.36], thighs: [0.52, 0.8], calves: [-1, 0.46] };
/** An arm that is held out, from the shoulder to the wrist. */
const ARM: V3 = [0.937, -0.349, 0.048];
/** How far out on an arm a place is. Below the armpits nothing is an arm. */
const onArm = ([x, y]: V3) => ease((Math.abs(x) - 0.2) / 0.05) * ease((y - 1.08) / 0.05);

/** How much of a fit a place gets, from 0 to 1. `low` is where the lowest point of the piece is, without its sleeves. Places are those before anything moved. */
export function fitAt(q: Fit): (p: V3, low: number) => number {
  if (q.at === 'all') return () => 1; if (q.at === 'shape') { const s = q.shape!, to = posed(s); return (p) => 1 - ease(Math.max(0, dents(s, to, p).d) / q.soft); } if (q.at === 'sleeves') return onArm;
  return (p, low) => { const [a, b] = BANDS[q.at] ?? [-10, low + 0.05]; return ease((p[1] - a) / q.soft + 1) * ease((b - p[1]) / q.soft + 1) * (1 - onArm(p)); };
}
/** How much a thread from `a` to `b` belongs to those that a fit pulls in. */
export function along(q: Fit, a: V3, b: V3): number {
  if (q.way === 2) return 1; const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], arm = onArm(a), s = a[0] < 0 ? -1 : 1, up: V3 = arm > 0.5 ? [ARM[0] * s, ARM[1], ARM[2]] : [0, 1, 0], l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] + 1e-12, k = d[0] * up[0] + d[1] * up[1] + d[2] * up[2], share = (k * k) / l; return q.way === 1 ? share : 1 - share;
}
