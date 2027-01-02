/** Plays a game by itself: goes from place to place as the camera sees it, and jumps where it is told. Made of plain code, so that it can be handed to a page as text. */
export type Stop = [number, number, string?];
export const WAYS: Record<string, Stop[]> = {
  islands: [[0, -3], [2.2, -5], [-2.2, -5], [0, -5.4], [0, -10.2, 'far'], [0.7, -10.9], [4.4, -13.8, 'far'], [4.6, -14.9, 'wait'], [4.6, -17.6, 'lift'], [4.6, -21.6, 'ride'], [0.5, -24, 'far'], [-3, -26], [-1, -27]],
  fire: [[1.5, 2.6], [5, -2.6], [1.7, -0.9], [1.9, -7.4], [0.5, -1.7], [-1.6, -1.2], [-5.6, -3.9], [-1.5, -1], [-2, 2], [-3.4, 6]],
  '2d': [0.2, 6.4, -10.9, 12.4, 15.1, -20.6, 22, 25, 27.4, 29.6, 34.2, 37.5, 40.2, 44, 46.5].map((x): Stop => [x, 0, 'hop']),
  '2dtop': [[-1.5, -4.8], [-1.5, 0.5], [10, 0.5], [11.5, -0.4], [10.5, 0.6], [10.5, 3.6], [9.4, 4], [10.5, 3.6], [10.5, 0.6], [5.5, 0.5], [5.5, -4.4]],
  hunt: [[2.5, 8.6], [5, 3.2], [7.6, 3], [10, 2.3], [10.6, 5.5], [9.4, 9.6], [7.2, 10.9], [3, 10.6], [-3, 9.2], [-10.5, 9], [-11.6, 6]],
};
export const pilot = (WAY: Stop[], p: { at: () => number[]; lift: () => number[]; ahead: () => number[]; stick: (x: number, y: number) => void; jump: (on: boolean) => void; run: (on: boolean) => void }) => { let i = 0, air = 0; if (WAY[0][2] === 'hop') return () => { const x = p.at()[0]; p.stick(1, 0); if (air > 0 && --air === 0) p.jump(false); else if (i < WAY.length && !air && x >= Math.abs(WAY[i][0])) { p.jump(true); air = WAY[i][0] < 0 ? 8 : 22; i++; } return false; }; return () => { const w = WAY[i]; if (!w) { p.stick(0, 0); return true; }
  const go = (x: number, z: number) => { const f = p.ahead(), n = Math.hypot(f[0], f[2]) || 1, fx = f[0] / n, fz = f[2] / n; p.stick(-fz * x + fx * z, -(fx * x + fz * z)); };
  const a = p.at(); if (a[1] < -3) i = 0; const moved = w[2] === 'lift' || w[2] === 'ride', l = moved || w[2] === 'wait' ? p.lift() : [0, 0, 0], aim = moved ? [l[0], l[2]] : [w[0], w[1]], dx = aim[0] - a[0], dz = aim[1] - a[2], d = Math.hypot(dx, dz), one = (v: number) => Math.max(-1, Math.min(1, v));
  if (w[2] === 'wait' && !(l[2] > -17.8)) { go(one(dx * 2), one(dz * 2)); return false; }
  if (w[2] === 'ride') { go(one(dx), one(dz)); if (l[2] < -22) i++; return false; }
  if (d < (w[2] === 'far' || w[2] === 'lift' ? 0.7 : 0.35)) { i++; air = 0; return i >= WAY.length; }
  const jumps = w[2] === 'far' || w[2] === 'lift'; if (jumps) { air++; p.run(w[2] === 'far' && d > 1.6); p.jump((air > 0 && air < 7) || (air > 21 && air < 28)); } else { p.run(d > 3); p.jump(false); }
  const k = jumps && d < 1.6 ? 0.35 : 1; go((dx / d) * k, (dz / d) * k); return false; }; };
