/** Plays Island run by itself: goes from place to place, and jumps where it is told. */
export const WAY: [number, number, (string | undefined)?][] = [[0, -3], [2.2, -5], [-2.2, -5], [0, -5.4], [0, -10.2, 'far'], [0.7, -10.9], [4.4, -13.8, 'far'], [4.6, -14.9, 'wait'], [4.6, -17.6, 'lift'], [4.6, -21.6, 'ride'], [0.5, -24, 'far'], [-3, -26], [-1, -27]];
export const pilot = (p: { at: () => number[]; lift: () => number[]; stick: (x: number, y: number) => void; jump: (on: boolean) => void; run: (on: boolean) => void }) => { let i = 0, air = 0; return () => { const w = WAY[i]; if (!w) { p.stick(0, 0); return true; } const a = p.at(); if (a[1] < -3) i = 0; const l = p.lift(), aim = w[2] === 'ride' ? [l[0], l[2]] : w[2] === 'lift' ? [l[0], l[2]] : [w[0], w[1]], dx = aim[0] - a[0], dz = aim[1] - a[2], d = Math.hypot(dx, dz);
  if (w[2] === 'wait' && !(l[2] > -17.8)) { p.stick(dx * 2 > 1 ? 1 : dx * 2, dz * 2 < -1 ? -1 : dz * 2); return false; }
  if (w[2] === 'ride') { p.stick(Math.max(-1, Math.min(1, dx)), Math.max(-1, Math.min(1, dz))); if (l[2] < -22) i++; return false; }
  if (d < (w[2] === 'far' || w[2] === 'lift' ? 0.7 : 0.35)) { i++; air = 0; return i >= WAY.length; }
  const jumps = w[2] === 'far' || w[2] === 'lift'; if (jumps) { air++; p.run(w[2] === 'far' && d > 1.6); p.jump((air > 0 && air < 7) || (air > 21 && air < 28)); } else { p.run(false); p.jump(false); }
  const k = jumps && d < 1.6 ? 0.35 : 1; p.stick((dx / d) * k, (dz / d) * k); return false; }; };
