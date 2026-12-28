import { trace } from '../../../studio/curves';

import { asName } from './fitted';
import type { Laid } from './ropes';
import type { Dot, Join, Own, Part, Place, Stretch } from './own';
import { flatten, seamsOf, sideOf, type Edge, type P2, type Side } from './pattern';
import { jacket, trousers } from './wear';

/* A ready-made garment as a pattern that is drawn: the same pieces with free outlines, and the same seams. */

/** Where a piece lies on the body, from where its points are. */
function placeOf(l: Laid, k: number, long: number, arm: boolean, leg: boolean): Place {
  const g = l.panels![k], n = (g.nx + 1) * (g.ny + 1); let x = 0, y = 0, z = 0, low = Infinity, top = -Infinity; for (let i = 0; i < n; i++) { const h = l.x[(g.o + i) * 3 + 1]; low = Math.min(low, h); top = Math.max(top, h); x += l.x[(g.o + i) * 3] / n; y += l.x[(g.o + i) * 3 + 1] / n; z += l.x[(g.o + i) * 3 + 2] / n; } const side = x > 0 ? 'left' : 'right';
  if (arm) return { on: `${side} arm`, turn: 0, high: long / 2 - 0.02 }; if (leg) return { on: `${side} leg`, turn: z > 0.02 ? 0 : 180, high: top - long / 2 }; const turn = Math.abs(x) < 0.02 ? (z > 0 ? 0 : 180) : (Math.atan2(x, z) * 180) / Math.PI; return { on: 'body', turn: ((Math.round(turn) % 360) + 360) % 360, high: (low + top) / 2 };
}
/** The pattern of a ready-made garment: its pieces as they are cut, and as they lie on the body. */
export const readyMade = (kind: 'trousers' | 'jacket', dials: number[]): Own => opened(kind === 'trousers' ? trousers(dials[0], dials[1], dials[2], 40) : jacket(dials[0], dials[1], dials[2], dials[3], 40, dials[4], dials[5] > 0), (k) => asName(kind, dials, k)) ?? { parts: [], seams: [] };
/** What a pattern can begin as. */
export const READY: Record<string, () => Own> = { jeans: () => readyMade('trousers', [1, 1, 0]), jacket: () => readyMade('jacket', [1, 1, 0.85, 0, 1, 0]) };
export function opened(l: Laid, as?: (k: number) => string): Own | undefined {
  const all = flatten(l); if (!all.length) return undefined; const seams = seamsOf(l), sorted = (e: Edge): [number, number] => [Math.min(e.from, e.to), Math.max(e.from, e.to)], leg = all.length === 4;
  /** The one before it that a piece mirrors, and where a place on its rim is there. */ const before = (k: number) => { const j = all.findIndex((q) => q.name === all[k].twin?.name); return j >= 0 && j < k ? j : -1; }, over = (side: Side, t: number): [Side, number] => (side % 2 ? [(4 - side) as Side, t] : [side, 1 - t]);
  const spots = new Map<string, number>(), key = (name: string, side: Side, t: number) => `${name}/${side}/${t.toFixed(3)}`, parts: Part[] = []; all.forEach((p, k) => parts.push(((): Part => { const o = before(k), place = (pts: Dot[]): Place => { const ys = pts.map((q) => q.y); return { ...placeOf(l, k, (Math.max(...ys) - Math.min(...ys)) / 100, /sleeve/i.test(p.name), leg), ...(as && { as: as(k) }) }; };
    if (o >= 0) { const s = parts[o], turned = (v?: number) => (v === undefined ? undefined : -v), pts = s.lines[0].pts.map((q): Dot => ({ x: -q.x, y: q.y, ...(q.ix !== undefined && { ix: turned(q.ix), iy: q.iy }), ...(q.ox !== undefined && { ox: turned(q.ox), oy: q.oy }) })); for (const [id, i] of [...spots]) { const [n, a, t] = id.split('/'); if (n !== s.name) continue; const [side, u] = over(Number(a) as Side, Number(t)); spots.set(key(p.name, side, u), i); } return { ...s, name: p.name, title: p.name, twin: s.name, lines: [{ kind: 'edge', pts }], place: place(pts) }; }
    // A pattern has few points: the small unevenness of the cloth that it is taken from goes, up to 5 mm.
    // Around the piece: along the hem, up one side, back along the top and down the other.
    const ends = [0, 1, 2, 3].map((side) => { const cut = new Set([0, 1]); for (const q of seams) for (const e of [q.a, q.b]) for (const t of sorted(e)) { if (e.name === p.name && e.side === side) cut.add(+t.toFixed(3)); else if (e.name !== p.name && e.name === p.twin?.name) { const [s, u] = over(e.side, t); if (s === side) cut.add(+u.toFixed(3)); } } for (const g of p.grips) if (g.side === side && g.sharp) cut.add(+g.t.toFixed(3)); return [...cut].sort((a, b) => a - b); }), pts: Dot[] = [];
    for (const side of [0, 1, 2, 3] as Side[]) {
      const ids = sideOf(p, side), at = (i: number): P2 => [p.at[ids[i] * 2] * 100, -p.at[ids[i] * 2 + 1] * 100], N = ids.length - 1, cuts = side < 2 ? ends[side] : [...ends[side]].reverse();
      for (let c = 0; c < cuts.length; c++) { spots.set(key(p.name, side, cuts[c]), pts.length + (c ? -1 : pts.length ? -1 : 0)); if (c === cuts.length - 1) break; const a = Math.round(cuts[c] * N), b = Math.round(cuts[c + 1] * N), run: P2[] = []; for (let i = a; ; i += Math.sign(b - a)) { run.push(at(i)); if (i === b) break; } for (let r = 0; r < (leg ? 12 : Math.min(12, run.length >> 2)); r++) { const was = run.map((q): P2 => [...q]); for (let i = 1; i < run.length - 1; i++) run[i] = [0, 1].map((e) => (was[i - 1][e] + 2 * was[i][e] + was[i + 1][e]) / 4) as P2; } const s = trace(run, false, 0.5).pts; if (!pts.length) pts.push(...s); else { const last = pts[pts.length - 1]; if (s[0].ox !== undefined) { last.ox = s[0].ox; last.oy = s[0].oy; } pts.push(...s.slice(1)); } spots.set(key(p.name, side, cuts[c + 1]), pts.length - 1); }
    }
    const end = pts.pop()!; if (end.ix !== undefined) { pts[0].ix = end.ix; pts[0].iy = end.iy; } const M = pts.length; for (const [id, i] of spots) if (id.startsWith(`${p.name}/`) && i >= M) spots.set(id, 0);
    const top = leg ? [spots.get(key(p.name, 2, 1))!, spots.get(key(p.name, 2, 0))!] : [], knit = Math.min(1, ...Object.values(p.drawn)), low = Object.keys(p.drawn).some((j) => +j === 0) ? 0 : 2; /* Trousers are held at the waist, and cuffs are knitted. */ const band = leg ? { line: 0, from: top[0], to: top[1], share: 0.94 } : knit < 0.95 ? { line: 0, from: spots.get(key(p.name, low as Side, low ? 1 : 0))!, to: spots.get(key(p.name, low as Side, low ? 0 : 1))!, share: knit } : undefined; return { name: p.name, title: p.name, lines: [{ kind: 'edge', pts }], ...(band && { bands: [band] }), place: place(pts) };
  })()));
  /** A stretch from its first point to its last, along the way the outline runs or against it. */
  const way = (e: Edge): Stretch => { const from = spots.get(key(e.name, e.side, e.from))!, to = spots.get(key(e.name, e.side, e.to))!, twin = parts.find((p) => p.name === e.name)!.twin, along = (e.from < e.to === e.side < 2) === !twin; return { part: e.name, line: 0, from, to, ...(!along && { back: true }) }; };
  // Between two pieces that both have a mirror, one seam stands for its counterpart as well.
  const sewn = seams.map((q) => ({ q, id: [q.a, q.b].map((e) => { const k = all.findIndex((p) => p.name === e.name), o = before(k), t = o >= 0 ? all[o].name : all.slice(k + 1).some((p) => p.twin?.name === e.name) ? e.name : ''; if (!t) return ''; const at = sorted(e), own = o < 0; const lies = at.map((x) => (own ? [e.side, x] : over(e.side, x))).map(([s, x]) => `${s}/${x.toFixed(2)}`).sort(); return `${t}/${own ? 'o' : 't'}/${lies.join('/')}`; }) }));
  const mirror = (s: string) => s.replace(/\/(o|t)\//, (_, c: string) => (c === 'o' ? '/t/' : '/o/')), had = new Set<string>(), once = sewn.filter(({ id: [a, b] }) => { if (!a || !b) return true; const t = [mirror(a), mirror(b)].sort().join('+'); if (had.has(t)) return false; had.add([a, b].sort().join('+')); return true; }).map((x) => x.q);
  return { parts, seams: once.map((q, i): Join => ({ id: `r${i}`, a: way(q.a), b: way(q.b) })) };
}
