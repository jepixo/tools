import { rebox, toPath } from '../commands';
import { boxOf, mapNodes, pathFrom, uid, type Edge, type Node, type Page, type PathNode, type Pt, type Seam, type Sub } from '../model';
import { along, edgeAt, inNode, longOf, parted, roomIn, spotOn, steps, type XY } from '../points';
import { asOne, edit, get, set, setPage } from '../store';
import { across, twinOf } from '../twins';
import { foldOn, linesOf, openOn, piecesOf, sewnOn, side, wholePage, type Way } from './pieces';

/* What lies on a piece of a pattern: lines that it is folded or stitched along, pockets, and what is sewn to its neck. */

const pageOf = (id: string) => get().doc.pages.find((p) => p.id === id)!;
const change = (page: string, f: (p: Page) => Page, key = '', extra = {}) => edit((d) => setPage(d, page, f), key, extra);
/** Whether a place on the page lies in a piece. */
export function within(n: Node, x: number, y: number): boolean { const { s } = outer(n); if (!s) return false; const l = s.pts.flatMap((_, i) => steps(s, i, 12)); let is = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, ay] = l[i], [bx, by] = l[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) is = !is; } return is; }
const outer = (n: Node): { s?: Sub; sub: number } => { let sub = -1, most = 0; linesOf(n).forEach((s, i) => { const r = s.closed ? Math.abs(roomIn(s)) : 0; if (r > most) { most = r; sub = i; } }); return { s: linesOf(n)[sub], sub }; };
const roomOf = (n: Node) => { const { s } = outer(n); return s ? Math.abs(roomIn(s)) : 0; };
/** The piece that a layer lies on, the uppermost one if there are several. A line lies on what is under most of it. */
export function below(p: Page, n: Node): Node | undefined {
  const l = linesOf(n), open = l.every((s) => !s.closed), all = piecesOf(p).filter((q) => q.id !== n.id); if (!open) { const b = boxOf(n); return all.filter((q) => within(q, b.x + b.w / 2, b.y + b.h / 2) && roomOf(q) > roomOf(n) * 1.2).pop(); }
  const line = l[0] ? along(l[0], 0, l[0].pts.length - 1) : [], spots = Array.from({ length: 9 }, (_, i) => middle(line, (i + 1) / 10)); let best: { q: Node; in: number } | undefined; for (const q of all) { const k = spots.filter((s) => within(q, ...s)).length; if (k > 3 && k >= (best?.in ?? 0)) best = { q, in: k }; } return best?.q;
}
const middle = (l: XY[], share = 0.5): XY => { let left = longOf(l) * share; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (d >= left && d) return [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * left) / d, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * left) / d]; left -= d; } return l[0] ?? [0, 0]; };

type Cloth = NonNullable<PathNode['cloth']>;
const clothed = (n: PathNode, c: Partial<Cloth>): PathNode => { const all = Object.fromEntries(Object.entries({ ...n.cloth, ...c }).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))) as Cloth; return { ...n, cloth: Object.keys(all).length ? all : undefined }; };
/** Draws a line on a piece, from one place on the page to another. */
const drawn = (n: Node, l: Pt[], as: 'fold' | 'stitch'): PathNode => {
  const q = toPath(n), put = (x: number, y: number) => inNode(n, x, y), pts = l.map((p, i): Pt => { const [x, y] = put(p.x, p.y), o: Pt = { x, y }; if (p.ix !== undefined) [o.ix, o.iy] = put(p.ix, p.iy!); if (p.ox !== undefined) [o.ox, o.oy] = put(p.ox, p.oy!); return !i || i === l.length - 1 ? { ...o, id: uid('p') } : o; }), s: Sub = { closed: false, pts };
  // It is drawn the same way round as the outline, so that filling it takes nothing out of the piece.
  const most = q.subs.reduce((m, x) => (x.closed && Math.abs(roomIn(x)) > Math.abs(m) ? roomIn(x) : m), 0), turn = Math.sign(roomIn(s)) === -Math.sign(most) ? { closed: false, pts: [...pts].reverse().map(({ ix, iy, ox, oy, ...p }) => ({ ...p, ...(ox !== undefined && { ix: ox, iy: oy }), ...(ix !== undefined && { ox: ix, oy: iy }) })) } : s, line = { from: turn.pts[0].id!, to: turn.pts[turn.pts.length - 1].id!, as }; return clothed(rebox(q, [...q.subs, turn]), { lines: [...(q.cloth?.lines ?? []), line] });
};
/** What was said about one of two that mirror each other is said about the other. */
const both = (p: Page, id: string, f: (n: PathNode, to: (id: string) => string) => PathNode): Page => { const one = piecesOf(p).find((n) => n.id === id), t = one && twinOf(p.nodes, one); return { ...p, nodes: mapNodes(p.nodes, (n) => (n.id === id ? f(toPath(n), (x) => x) : n.id === t?.id && n.type === 'path' ? f(n, across) : n)) }; };
/** Lays lines that were drawn on a piece into it, so that it is folded over or stitched along them. */
export function layLine(page: string, id: string, as: 'fold' | 'stitch') {
  const p = pageOf(page), line = p.nodes.find((n) => n.id === id), n = line && below(p, line); if (!line || !n) return; const l = linesOf(line).filter((s) => !s.closed && s.pts.length > 1);
  asOne(() => { change(page, (q) => ({ ...q, nodes: mapNodes(q.nodes, (x) => (x.id === n.id ? l.reduce<Node>((m, s) => drawn(m, s.pts, as), x) : x)).filter((x) => x.id !== id) }), '', { sel: [n.id] }); const t = twinOf(pageOf(page).nodes, pageOf(page).nodes.find((x) => x.id === n.id) ?? n), made = pageOf(page).nodes.find((x) => x.id === n.id); if (t && made?.type === 'path') { const lines = made.cloth?.lines?.map((e) => ({ ...e, from: across(e.from), to: across(e.to) })); change(page, (q) => ({ ...q, nodes: mapNodes(q.nodes, (x) => (x.id === t.id && x.type === 'path' ? clothed(x, { lines }) : x)) })); } });
}
/** Folds a piece over along the straight line between two of its points. */
export function foldBetween(page: string, n: PathNode, a: [number, number], b: [number, number]) { const l = linesOf(n), p = l[a[0]].pts[a[1]], q = l[b[0]].pts[b[1]]; asOne(() => { const id = uid(); change(page, (g) => ({ ...g, nodes: [...g.nodes, { ...pathFrom([{ closed: false, pts: [{ x: p.x, y: p.y }, { x: q.x, y: q.y }] }]), id }] })); layLine(page, id, 'fold'); }); set({ tool: 'nodes', sel: [n.id] }); }
/** Says what is done along a line of a piece, or that it is only a mark. */
export function lineAs(page: string, n: PathNode, sub: number, as?: 'fold' | 'stitch') {
  const s = n.subs[sub]; if (!s || s.closed) return; change(page, (p) => both(p, n.id, (x, to) => { const subs = x.subs.map((q, i) => (i !== sub || (q.pts[0].id && q.pts[q.pts.length - 1].id) ? q : { ...q, pts: q.pts.map((r, k) => (k && k < q.pts.length - 1 ? r : { ...r, id: r.id ?? uid('p') })) })), from = (to(s.pts[0].id ?? '') && s.pts[0].id && to(s.pts[0].id)) || subs[sub].pts[0].id!, end = s.pts[s.pts.length - 1].id, last = (end && to(end)) || subs[sub].pts[s.pts.length - 1].id!, rest = (x.cloth?.lines ?? []).filter((e) => !([from, last].includes(e.from) && [from, last].includes(e.to))); return clothed({ ...x, subs }, { lines: as ? [...rest, { from, to: last, as }] : rest }); }));
}

/** Takes lines off a piece: one of them, or all that are stitched. */
export const dropLines = (page: string, id: string, sub?: number) => change(page, (p) => both(p, id, (n) => { const names = (n.cloth?.lines ?? []).filter((e) => e.as === 'stitch').flatMap((e) => [e.from, e.to]), gone = (s: Sub, i: number) => !s.closed && (sub !== undefined ? i === sub : names.includes(s.pts[0].id ?? '')), subs = n.subs.filter((s, i) => !gone(s, i)), left = new Set(subs.flatMap((s) => (s.closed ? [] : [s.pts[0].id]))); return clothed(rebox(n, subs), { lines: n.cloth?.lines?.filter((e) => left.has(e.from) || left.has(e.to)) }); }));
/** Rows of stitches all over a piece, so far apart, in place of those that it had: straight across, or crossing each other as diamonds. */
export function addRows(page: string, id: string, every: number, diamonds = false) {
  asOne(() => {
    dropLines(page, id); const n = piecesOf(pageOf(page)).find((x) => x.id === id), { s } = n ? outer(n) : { s: undefined }; if (!n || !s) return; const l = s.pts.flatMap((_, i) => steps(s, i, 12)), lines: Pt[][] = [];
    for (const turn of diamonds ? [Math.PI / 4, -Math.PI / 4] : [0]) { const c = Math.cos(turn), z = Math.sin(turn), at = l.map(([x, y]): XY => [x * c + y * z, y * c - x * z]), ys = at.map((q) => q[1]), top = Math.min(...ys), tall = Math.max(...ys) - top, rows = Math.max(1, Math.round(tall / every) - 1); for (let k = 1; k <= rows; k++) { const y = top + (tall * k) / (rows + 1), cuts = at.flatMap((a, i) => { const b = at[(i + 1) % at.length]; return a[1] > y !== b[1] > y ? [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])] : []; }).sort((a, b) => a - b); for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > every * 0.15) lines.push([cuts[i], cuts[i + 1]].map((x) => ({ x: x * c - y * z, y: x * z + y * c }))); } }
    const t = twinOf(pageOf(page).nodes, n); change(page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (x) => (x.id === id ? lines.reduce<Node>((m, q) => drawn(m, q, 'stitch'), x) : x)) })); const made = piecesOf(pageOf(page)).find((x) => x.id === id); if (t && made?.type === 'path') { const same = made.cloth?.lines?.map((e) => ({ ...e, from: across(e.from), to: across(e.to) })); change(page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (x) => (x.id === t.id && x.type === 'path' ? clothed(x, { lines: same }) : x)) })); }
  });
}
/** The edge of a piece that is highest on the page. */
const topEdge = (n: Node): [number, number] | undefined => { const { s } = outer(n); if (!s) return undefined; let best: { e: [number, number]; y: number } | undefined; const seen = new Set<number>(); for (let i = 0; i < s.pts.length; i++) { const e = edgeAt(s, i); if (seen.has(e[0])) continue; seen.add(e[0]); const l = along(s, ...e), y = middle(l)[1]; if (!best || y < best.y - 1) best = { e, y }; } return best?.e; };
const callAll = (n: PathNode, sub: number, at: number[]): PathNode => ({ ...n, subs: n.subs.map((s, i) => (i !== sub ? s : { ...s, pts: s.pts.map((p, j) => (at.includes(j) && !p.id ? { ...p, id: uid('p') } : p)) })) });
/** Sews a piece onto the one it lies on, as a pocket: its upper edge stays open. Or takes it off again. */
export function sewOnto(page: string, id: string, on: boolean) {
  const p = pageOf(page), n = piecesOf(p).find((x) => x.id === id), base = n && below(p, n); if (!n || (on && !base)) return; const { sub } = outer(n), top = topEdge(n);
  change(page, (q) => ({ ...q, nodes: mapNodes(q.nodes, (x) => { if (x.id !== id) return x; const m = toPath(x); if (!on) return clothed(m, { on: undefined, open: undefined }); if (!top) return clothed(m, { on: base!.id }); const k = callAll(m, sub, top); return clothed(k, { on: base!.id, open: [[k.subs[sub].pts[top[0]].id!, k.subs[sub].pts[top[1]].id!]] }); }) }));
}
export const isOpen = (n: Node, sub: number, from: number, to: number) => openOn(n).some((e) => e.sub === sub && e.from === from && e.to === to);
/** Leaves an edge of a pocket open, or sews it down. */
export function openEdge(page: string, n: PathNode, sub: number, from: number, to: number) {
  const was = isOpen(n, sub, from, to); change(page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (x) => { if (x.id !== n.id) return x; const k = callAll(toPath(x), sub, [from, to]), [a, b] = [k.subs[sub].pts[from].id!, k.subs[sub].pts[to].id!], rest = (k.cloth?.open ?? []).filter((e) => e[0] !== a || e[1] !== b); return clothed(k, { open: was ? rest : [...rest, [a, b]] }); }) }));
}
/** A lining keeps a piece stiff, as in a collar or a cuff. */
export const lineIt = (page: string, id: string, lined: boolean) => change(page, (p) => both(p, id, (n) => clothed(n, { lined: lined || undefined })));

const looks = (n?: Node) => ({ fill: n?.fill ?? '#7aa7ff33', stroke: n?.stroke ?? null, strokeW: n?.strokeW ?? 1 });
/** Sews a pocket onto a piece: on the chest, or wherever it is pulled to. */
export function addPocket(page: string, id: string): string | undefined {
  const p = pageOf(page), n = piecesOf(p).find((x) => x.id === id); if (!n) return; const b = boxOf(n), half = foldOn(n), w = Math.min(120, b.w * (half ? 0.55 : 0.32)), h = w * 1.15, x = b.x + b.w * (half ? 0.5 : 0.7), y = b.y + Math.min(b.h * 0.34, 230), [l, r, t, m] = [x - w / 2, x + w / 2, y, y + h * 0.86], ids = [uid('p'), uid('p')];
  const made: PathNode = { ...pathFrom([{ closed: true, pts: [{ x: l, y: t, id: ids[0] }, { x: r, y: t, id: ids[1] }, { x: r, y: m }, { x, y: y + h }, { x: l, y: m }] }]), ...looks(n), id: uid(), name: 'Pocket', cloth: { on: id, open: [[ids[0], ids[1]]] } };
  change(page, (q) => ({ ...q, nodes: [...q.nodes, made] }), '', { sel: [made.id], tool: 'select' }); return made.id;
}

/* ---- Around an opening ---- */
/** A stretch of the edge around an opening, walked with the cloth on the right, from its first point to its last. `back` goes against how the piece was drawn. */
interface Leg { n: string; sub: number; from: number; to: number; back: boolean; long: number; line: XY[] }
/** The edges around an opening, like a neck, from piece to piece over the seams between them. `shut` when it goes all the way round. */
export function around(p: Page, at: { n: string; sub: number; from: number; to: number }): { legs: Leg[]; shut: boolean } | undefined {
  const full = wholePage(p), all = new Map(piecesOf(full).map((n) => [n.id, n])), sewn = sewnOn(full), stop = new Set((full.seams ?? []).flatMap((s) => [s.a.from, s.a.to, s.b.from, s.b.to])), tied = (q: Pt) => !!q.id && stop.has(q.id);
  const fore = (n: Node, sub: number) => side({ n, sub } as Way) > 0, legOf = (n: Node, sub: number, i: number, back: boolean): Leg => { const s = linesOf(n)[sub], [u, v] = edgeAt(s, i, tied), [from, to] = back ? [v, u] : [u, v], line = along(s, from, to, back); return { n: n.id, sub, from, to, back, long: longOf(line), line }; };
  const same = (a: Leg, b: Leg) => a.n === b.n && a.sub === b.sub && a.from === b.from && a.to === b.to, held = (l: Leg) => sewn.find((q) => [q.a, q.b].some((w) => w.n.id === l.n && w.sub === l.sub && between(w, l))), first = (w: { from: number; to: number; back: boolean }) => (w.back ? [w.to, w.from] : [w.from, w.to]), between = (w: Way, l: Leg) => { const N = linesOf(all.get(l.n)!)[l.sub].pts.length, [a, b] = first(w), k = (first(l)[0] - a + N) % N, m = (b - a + N) % N || N; return k < m; };
  /** The next edge around the opening after this one, in the way it is walked. */
  const next = (l: Leg): Leg | undefined => {
    const n = all.get(l.n)!, s = linesOf(n)[l.sub], N = s.pts.length, v = l.to, e = legOf(n, l.sub, l.back ? (v - 1 + N) % N : v, l.back), q = held(e);
    if (!q) { const a = l.line, b = e.line, u = [a[a.length - 1][0] - a[a.length - 2][0], a[a.length - 1][1] - a[a.length - 2][1]], w = [b[1][0] - b[0][0], b[1][1] - b[0][1]], turn = Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]) * (l.back === !fore(n, l.sub) ? 1 : -1); /* Around a corner that sticks out it is another edge, like the front of an open jacket. */ return turn > 0.9 ? undefined : e; }
    const [mine, its] = q.a.n.id === e.n && between(q.a, e) ? [q.a, q.b] : [q.b, q.a], o = its.n, S = linesOf(o)[its.sub], j = mine.from === v ? its.from : its.to, back = !fore(o, its.sub), M = S.pts.length;
    const r = legOf(o, its.sub, back ? (j - 1 + M) % M : j, back); return held(r) ? undefined : r;
  };
  const n0 = all.get(at.n); if (!n0) return undefined; const start = legOf(n0, at.sub, at.from, !fore(n0, at.sub)); if (held(start)) return undefined; const legs = [start]; for (let i = 0; i < 40; i++) { const m = next(legs[legs.length - 1]); if (!m) break; if (same(m, start)) return { legs, shut: true }; if (legs.some((l) => same(l, m))) break; legs.push(m); }
  // It is open somewhere, as a jacket is in front. So it begins at the other end of that.
  for (let i = 0; i < 40; i++) { const all_ = piecesOf(full).flatMap((n) => linesOf(n).flatMap((s, sub) => (s.closed ? s.pts.map((_, k) => legOf(n, sub, k, !fore(n, sub))) : []))), had = all_.find((l) => !held(l) && !legs.some((q) => same(q, l)) && (() => { const m = next(l); return !!m && same(m, legs[0]); })()); if (!had) break; legs.unshift(had); }
  return { legs, shut: false };
}
/** The neck of a garment that a piece belongs to: the opening that its upper edge in the middle is a part of. */
export function neckOf(p: Page, id: string) {
  const full = wholePage(p), n = piecesOf(full).find((x) => x.id === id); if (!n) return undefined; const { s, sub } = outer(n); if (!s) return undefined; const pts = s.pts.flatMap((_, i) => steps(s, i, 12)), xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], stop = new Set((full.seams ?? []).flatMap((q) => [q.a.from, q.a.to, q.b.from, q.b.to]));
  const got = s.pts.flatMap((_, i) => { const e = edgeAt(s, i, (q) => !!q.id && stop.has(q.id)); if (e[0] !== i) return []; const m = middle(along(s, ...e)), u = Math.abs((2 * m[0] - l - r) / (r - l)), v = (m[1] - t) / (b - t); return v < 0.35 ? [{ from: e[0], to: e[1], off: u + v }] : []; }).sort((a, c) => a.off - c.off);
  for (const e of got) { const o = around(p, { n: id, sub, from: e.from, to: e.to }); if (o && o.legs.length > 1) return o; } return undefined;
}
/** The names that the points of the pieces have, on all that lie around an opening. */
function nameLegs(page: string, legs: Leg[]) { const ids = new Set(legs.map((l) => l.n)); change(page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (n) => { if (!ids.has(n.id)) return n; const q = toPath(n); return q.subs.every((s) => !s.closed || s.pts.every((x) => x.id)) ? q : q.subs.reduce((m, s, i) => (s.closed ? callAll(m, i, s.pts.map((_, k) => k)) : m), q); }) })); }
/** Points on a ring, with handles between them, so far from its middle: `at` counts along the edge that is sewn, from its middle. */
const ring = (R: number, r: number, at: number[]): Pt[] => at.map((c, i) => { const a = c / R, x = r * Math.sin(a), y = R - r * Math.cos(a), h = (k: number) => { const d = (at[k] - c) / R, q = ((r * 4) / 3) * Math.tan(d / 4); return [x + q * Math.cos(a), y + q * Math.sin(a)]; }, i0 = i ? h(i - 1) : undefined, o0 = i < at.length - 1 ? h(i + 1) : undefined; return { x, y, ...(i0 && { ix: i0[0], iy: i0[1] }), ...(o0 && { ox: o0[0], oy: o0[1] }) }; });
const backwards = (l: Pt[]): Pt[] => [...l].reverse().map(({ ix, iy, ox, oy, ...p }) => ({ ...p, ...(ox !== undefined && { ix: ox, iy: oy }), ...(ix !== undefined && { ox: ix, oy: iy }) }));
/** Millimetres: how high a collar stands, how far it falls once it is turned over, and how much its points reach out below that. */
export const COLLARS = { shirt: { name: 'Shirt collar', stand: 30, fall: 45, tip: 18 }, wide: { name: 'Wide collar', stand: 28, fall: 75, tip: 25 }, high: { name: 'Collar that stands', stand: 45, fall: 0, tip: 0 } } as const;
/** Makes a collar for the neck of a garment and sews it on. Its two ends meet in front. */
export function addCollar(page: string, id: string, kind: keyof typeof COLLARS): string | undefined {
  const seen = neckOf(pageOf(page), id); if (!seen) return undefined;
  return asOne(() => {
    nameLegs(page, seen.legs); let o = neckOf(pageOf(page), id)!; if (!o) return undefined;
    if (o.shut) { // It opens in the middle in front: where the neck goes down the furthest.
      const nameOf = (l: Leg) => +/front|vorne|frente|devant/i.test(piecesOf(pageOf(page)).find((n) => n.id === l.n)?.name ?? ''), low = (l: Leg) => Math.max(...l.line.map((q) => q[1])), high = (l: Leg) => Math.min(...o.legs.filter((q) => q.n === l.n).flatMap((q) => [q.line[0][1], q.line[q.line.length - 1][1]])), front = [...o.legs].sort((a, b) => nameOf(b) - nameOf(a) || low(b) - high(b) - (low(a) - high(a)))[0];
      // A neck with a point has that already as the place where two of its edges meet.
      const tip = o.legs.findIndex((l, i) => { const m = o.legs[(i + 1) % o.legs.length]; return l.n === front.n && m.n === l.n && m !== l && Math.abs(m.line[0][1] - low(front)) < 0.5; });
      if (tip >= 0) o = { shut: false, legs: [...o.legs.slice(tip + 1), ...o.legs.slice(0, tip + 1)] }; else {
      const k = o.legs.indexOf(front), names = o.legs.map((l) => { const q = linesOf(piecesOf(wholePage(pageOf(page))).find((n) => n.id === l.n)!)[l.sub].pts; return [q[l.from].id, q[l.to].id]; }), cut = halved(page, front); if (!cut) return undefined;
      const at = piecesOf(wholePage(pageOf(page))).find((n) => n.id === front.n)!, s = linesOf(at)[front.sub], a = { ...front, from: cut.from, to: cut.at }, b = { ...front, from: cut.at, to: cut.to }, now = o.legs.map((l, i): Leg => { const q = linesOf(piecesOf(wholePage(pageOf(page))).find((n) => n.id === l.n)!)[l.sub].pts; return { ...l, from: q.findIndex((x) => x.id === names[i][0]), to: q.findIndex((x) => x.id === names[i][1]) }; }), fix = (l: Leg): Leg => { const line = along(s, l.from, l.to, l.back); return { ...l, line, long: longOf(line) }; }; o = { shut: false, legs: [fix(b), ...now.slice(k + 1), ...now.slice(0, k), fix(a)] }; }
    }
    const { stand, fall, tip } = COLLARS[kind], long = o.legs.reduce((t, l) => t + l.long, 0), H = long / 2, R = fall ? 420 : 900, cuts = [-H]; for (const l of o.legs) cuts.push(cuts[cuts.length - 1] + l.long); cuts[cuts.length - 1] = H; const low = ring(R, R, cuts).map((p) => ({ ...p, id: uid('p') })), top = backwards(ring(R, R + stand + fall, [-H, 0, H]));
    if (tip) for (const [q, way] of [[top[0], 1], [top[2], -1]] as const) { const a = (way * H) / R, dx = tip * Math.sin(a), dy = -tip * Math.cos(a); q.x += dx; q.y += dy; if (q.ix !== undefined) { q.ix += dx * 0.5; q.iy! += dy * 0.25; } if (q.ox !== undefined) { q.ox += dx * 0.5; q.oy! += dy * 0.25; } }
    const subs: Sub[] = [{ closed: true, pts: [...low, ...top] }], lines: Cloth['lines'] = []; if (fall) { const f = ring(R, R + stand, [-H, 0, H]); f[0].id = uid('p'); f[2].id = uid('p'); subs.push({ closed: false, pts: f }); lines.push({ from: f[0].id, to: f[2].id, as: 'fold' }); }
    const p = pageOf(page), full = wholePage(p), boxes = piecesOf(full).map((n) => linesOf(n).flatMap((s) => s.pts)).flat(), right = Math.max(...boxes.map((q) => q.x)), high = Math.min(...boxes.map((q) => q.y)), base = piecesOf(p).find((n) => n.id === id), made0 = pathFrom(subs), made: PathNode = { ...made0, ...looks(base), id: uid(), name: 'Collar', x: right + 80, y: high, cloth: { ...(lines.length && { lines }), lined: true } };
    const name = (l: Leg, i: number) => linesOf(piecesOf(full).find((n) => n.id === l.n)!)[l.sub].pts[i].id!, seams = o.legs.map((l, i): Seam => { const b: Edge = { n: l.n, from: name(l, l.from), to: name(l, l.to), ...(l.back && { back: true }) }; return { id: uid('s'), a: { n: made.id, from: low[i].id!, to: low[i + 1].id! }, b }; });
    change(page, (q) => ({ ...q, nodes: [...q.nodes, made], seams: [...(q.seams ?? []), ...seams] }), '', { sel: [made.id], tool: 'select' }); return made.id;
  });
}
/** A point in the middle of an edge: one that is there, or a new one. Gives where the edge and that point are now. */
function halved(page: string, l: Leg): { from: number; to: number; at: number } | undefined {
  const full = piecesOf(wholePage(pageOf(page))).find((n) => n.id === l.n)!, s = linesOf(full)[l.sub], N = s.pts.length, [a, b] = l.back ? [l.to, l.from] : [l.from, l.to]; for (let i = (a + 1) % N; i !== b; i = (i + 1) % N) if (Math.abs(longOf(along(s, a, i)) / l.long - 0.5) < 0.03) return s.pts[i].id ? { from: l.from, to: l.to, at: i } : undefined;
  const n = piecesOf(pageOf(page)).find((x) => x.id === l.n); if (!n || foldOn(n)) return undefined; const spot = spotOn(s, a, b, 0.5), id = uid('p'); let at = 0; change(page, (p) => ({ ...p, nodes: mapNodes(p.nodes, (x) => { if (x.id !== n.id) return x; const q = toPath(x), m = parted(q.subs[l.sub], spot.i, spot.t); at = m.at; return rebox(q, q.subs.map((r, i) => (i === l.sub ? { ...m.sub, pts: m.sub.pts.map((y, k) => (k === m.at ? { ...y, id } : y)) } : r))); }) }));
  const up = (i: number) => (i > spot.i ? i + 1 : i); return { from: up(l.from), to: up(l.to), at };
}
