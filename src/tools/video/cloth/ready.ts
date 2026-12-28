import { trace } from '../../../studio/paths';

import type { Laid } from './ropes';
import type { Dot, Join, Own, Part, Place, Stretch } from './own';
import { flatten, seamsOf, sideOf, type Edge, type P2, type Side } from './pattern';

/* A ready-made garment as a pattern that is drawn: the same pieces with free outlines, and the same seams. */

/** Where a piece lies on the body, from where its points are. */
function placeOf(l: Laid, k: number, long: number, arm: boolean, leg: boolean): Place {
  const g = l.panels![k], n = (g.nx + 1) * (g.ny + 1); let x = 0, y = 0, z = 0, low = Infinity, top = -Infinity; for (let i = 0; i < n; i++) { const h = l.x[(g.o + i) * 3 + 1]; low = Math.min(low, h); top = Math.max(top, h); x += l.x[(g.o + i) * 3] / n; y += l.x[(g.o + i) * 3 + 1] / n; z += l.x[(g.o + i) * 3 + 2] / n; } const side = x > 0 ? 'left' : 'right';
  if (arm) return { on: `${side} arm`, turn: 0, high: long / 2 - 0.02 }; if (leg) return { on: `${side} leg`, turn: z > 0.02 ? 0 : 180, high: top - long / 2 }; const turn = Math.abs(x) < 0.02 ? (z > 0 ? 0 : 180) : (Math.atan2(x, z) * 180) / Math.PI; return { on: 'body', turn: ((Math.round(turn) % 360) + 360) % 360, high: (low + top) / 2 };
}
export function opened(l: Laid): Own | undefined {
  const all = flatten(l); if (!all.length) return undefined; const seams = seamsOf(l), sorted = (e: Edge): [number, number] => [Math.min(e.from, e.to), Math.max(e.from, e.to)], leg = all.length === 4;
  const spots = new Map<string, number>(), key = (name: string, side: Side, t: number) => `${name}/${side}/${t.toFixed(3)}`, parts = all.map((p, k): Part => {
    // Around the piece: along the hem, up one side, back along the top and down the other.
    const ends = [0, 1, 2, 3].map((side) => { const cut = new Set([0, 1]); for (const q of seams) for (const e of [q.a, q.b]) if (e.name === p.name && e.side === side) for (const t of sorted(e)) cut.add(+t.toFixed(3)); for (const g of p.grips) if (g.side === side && g.sharp) cut.add(+g.t.toFixed(3)); return [...cut].sort((a, b) => a - b); }), pts: Dot[] = [];
    for (const side of [0, 1, 2, 3] as Side[]) {
      const ids = sideOf(p, side), at = (i: number): P2 => [p.at[ids[i] * 2] * 100, -p.at[ids[i] * 2 + 1] * 100], N = ids.length - 1, cuts = side < 2 ? ends[side] : [...ends[side]].reverse();
      for (let c = 0; c < cuts.length; c++) { spots.set(key(p.name, side, cuts[c]), pts.length + (c ? -1 : pts.length ? -1 : 0)); if (c === cuts.length - 1) break; const a = Math.round(cuts[c] * N), b = Math.round(cuts[c + 1] * N), run: P2[] = []; for (let i = a; ; i += Math.sign(b - a)) { run.push(at(i)); if (i === b) break; } const s = trace(run, false, 0.12).pts; if (!pts.length) pts.push(...s); else { const last = pts[pts.length - 1]; if (s[0].ox !== undefined) { last.ox = s[0].ox; last.oy = s[0].oy; } pts.push(...s.slice(1)); } spots.set(key(p.name, side, cuts[c + 1]), pts.length - 1); }
    }
    const end = pts.pop()!; if (end.ix !== undefined) { pts[0].ix = end.ix; pts[0].iy = end.iy; } const M = pts.length; for (const [id, i] of spots) if (id.startsWith(`${p.name}/`) && i >= M) spots.set(id, 0);
    const ys = pts.map((q) => q.y), top = leg ? [spots.get(key(p.name, 2, 1))!, spots.get(key(p.name, 2, 0))!] : [], knit = Math.min(1, ...Object.values(p.drawn)), low = Object.keys(p.drawn).some((j) => +j === 0) ? 0 : 2; /* Trousers are held at the waist, and cuffs are knitted. */ const band = leg ? { line: 0, from: top[0], to: top[1], share: 0.8 } : knit < 0.95 ? { line: 0, from: spots.get(key(p.name, low as Side, low ? 1 : 0))!, to: spots.get(key(p.name, low as Side, low ? 0 : 1))!, share: knit } : undefined; return { name: p.name, title: p.name, lines: [{ kind: 'edge', pts }], ...(band && { bands: [band] }), place: placeOf(l, k, (Math.max(...ys) - Math.min(...ys)) / 100, /sleeve/i.test(p.name), leg) };
  });
  /** A stretch from its first point to its last, along the way the outline runs or against it. */
  const way = (e: Edge): Stretch => { const from = spots.get(key(e.name, e.side, e.from))!, to = spots.get(key(e.name, e.side, e.to))!, along = e.from < e.to === e.side < 2; return { part: e.name, line: 0, from, to, ...(!along && { back: true }) }; };
  return { parts, seams: seams.map((q, i): Join => ({ id: `r${i}`, a: way(q.a), b: way(q.b) })) };
}
