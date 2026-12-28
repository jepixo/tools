import type { Doc, Edge, Node, Page, Pt, Seam } from '../../../studio/model';
import { elasticOn, linesOf, piecesOf, sewnOn, wholePage, type Way } from '../../../studio/pattern/pieces';
import { across, mirroredSubs } from '../../../studio/twins';
import { roomIn, spans, steps } from '../../../studio/points';
import { BODIES, papers, type Dot, type Join, type Line, type Own, type Part, type Place, type Stretch } from './own';

/* A pattern that was drawn on a canvas, as cloth: its pieces, its seams, and where on the body each piece begins. The canvas counts in millimetres, cloth in centimetres. */

/** Where pieces were put by hand, by the layer they are. */
export type Put = Record<string, Place>;
export function readPut(text?: string): Put { try { const j = JSON.parse(text || '{}') as Put, ok = (x: unknown) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e4; return Object.fromEntries(Object.entries(j ?? {}).filter(([, p]) => BODIES.includes(p?.on) && ok(p.turn) && ok(p.high)).map(([k, { on, turn, high, off, as }]) => [k, { on, turn, high, ...(ok(off) ? { off } : {}), ...(typeof as === 'string' ? { as } : {}) }])); } catch { return {}; } }

const dot = (p: Pt): Dot => ({ x: p.x / 10, y: p.y / 10, ...(p.ix !== undefined && { ix: p.ix / 10, iy: p.iy! / 10 }), ...(p.ox !== undefined && { ox: p.ox / 10, oy: p.oy! / 10 }) });
interface Box { l: number; r: number; t: number; b: number }
interface One { n: Node; lines: Line[]; /** Which line of the cloth a line of the layer is. */ at: Map<number, number>; box: Box }
const oneOf = (n: Node): One | undefined => {
  const l = linesOf(n), rooms = l.map((s) => (s.closed && s.pts.length > 1 ? Math.abs(roomIn(s)) : 0)), most = rooms.reduce((a, r, i) => (r > rooms[a] ? i : a), 0); if (rooms[most] < 100) return undefined;
  const order = [most, ...rooms.flatMap((r, i) => (i !== most && r > 1 ? [i] : []))], e = l[most], edge = e.pts.flatMap((_, i) => (i < spans(e) ? steps(e, i, 12) : [])), xs = edge.map((p) => p[0] / 10), ys = edge.map((p) => p[1] / 10);
  return { n, lines: order.map((i, k) => ({ kind: k ? 'hole' : 'edge', pts: l[i].pts.map(dot) })), at: new Map(order.map((i, k) => [i, k])), box: { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) } };
};
const middle = (w: Way) => { let x = 0, y = 0; for (let i = 1; i < w.line.length; i++) { const [a, b] = [w.line[i - 1], w.line[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); x += ((a[0] + b[0]) / 2) * d; y += ((a[1] + b[1]) / 2) * d; } return [x / (w.long || 1) / 10, y / (w.long || 1) / 10]; };
/** How high clothes begin: on the shoulders, around the chest, or at the waist. */
const SHOULDER = 1.49, CHEST = 1.32, WAIST = 1.03;
/** Where pieces begin that nobody put anywhere: the largest one in front, and the others where their seams want them to be. */
export function placed(all: One[], seams: { a: Way; b: Way }[]): Put {
  const put: Put = {}, by = new Map(all.map((q) => [q.n.id, q])), size = (q: One) => (q.box.r - q.box.l) * (q.box.b - q.box.t), left = [...all].sort((a, b) => size(b) - size(a)), named = (q: One, w: RegExp) => w.test(q.n.name);
  /** An edge from the middle of its piece: from -1 to 1 across and down, and its height above the middle in metres. */
  const rel = (w: Way) => { const { box: b } = by.get(w.n.id)!, [x, y] = middle(w); return { u: (2 * x - b.l - b.r) / (b.r - b.l), v: (2 * y - b.t - b.b) / (b.b - b.t), up: ((b.t + b.b) / 2 - y) / 100 }; };
  const sleeve = (q: One) => named(q, /sleeve|ärmel|manga|manche/i) || (seams.some((s) => s.a.n.id === q.n.id && s.b.n.id === q.n.id && s.a.sub === s.b.sub && Math.abs(rel(s.a).u) > 0.5 && rel(s.a).u * rel(s.b).u < 0) && q.box.r - q.box.l < 60), tall = (q: One) => (q.box.b - q.box.t) / 100;
  const wide = (id: string) => by.get(id)!.box.r - by.get(id)!.box.l;
  const turns = (from: One, to: One) => { /* Pieces that are sewn side to side go around the body together, each with as much room as it is wide. */ const ring = new Set([from.n.id]); for (let more = true; more;) { more = false; for (const { a, b } of seams) if (a.n.id !== b.n.id && Math.abs(rel(a).u) > Math.abs(rel(a).v) && Math.abs(rel(b).u) > Math.abs(rel(b).v) && !sleeve(by.get(a.n.id)!) && !sleeve(by.get(b.n.id)!) && ring.has(a.n.id) !== ring.has(b.n.id)) { ring.add(a.n.id); ring.add(b.n.id); more = true; } } const total = [...ring].reduce((s, id) => s + wide(id), 0); return ring.size < 3 ? 180 : (360 * (wide(from.n.id) / 2 + wide(to.n.id) / 2)) / total; };
  while (left.length) {
    const root = left.find((q) => named(q, /front|vorne|frente|devant/i) && !sleeve(q)) ?? left.find((q) => !sleeve(q)) ?? left[0]; let front = !Object.values(put).some((p) => p.on === 'body' && p.turn === 0); if (named(root, /back|rück|espalda|dos\b/i)) front = false;
    const mine = new Set([root.n.id]); let shoulders = false, levels = false; put[root.n.id] = (sleeve(root) ? { on: Object.values(put).some((p) => p.on === 'left arm') ? 'right arm' : 'left arm', turn: 0, high: tall(root) / 2 - 0.02 } : named(root, /leg|trouser|pant|hose/i) ? { on: Object.values(put).some((p) => p.on === 'left leg') ? 'right leg' : 'left leg', turn: 0, high: 1 - tall(root) / 2 } : { on: 'body', turn: front ? 0 : 180, high: 0 }); left.splice(left.indexOf(root), 1);
    for (let i = 0; i < all.length; i++) for (const { a, b } of seams) for (const [w, z] of [[a, b], [b, a]] as const) {
      const from = by.get(w.n.id), to = by.get(z.n.id), at = put[w.n.id]; if (!from || !to || !at || put[z.n.id]) continue; const p = rel(w), q = rel(z), high = at.high + p.up - q.up; let got: Place;
      if (at.on === 'body' && sleeve(to)) { shoulders = true; got = { on: (p.u > 0) === (Math.cos((at.turn * Math.PI) / 180) > 0) ? 'left arm' : 'right arm', turn: 0, high: tall(to) / 2 - 0.02 }; }
      else if (at.on !== 'body') { if (Math.abs(q.u) > Math.abs(q.v)) got = { ...at, turn: at.turn + 180, high: at.on.endsWith('arm') ? at.high - p.up + q.up : high }; else got = { ...at, high: at.on.endsWith('arm') ? at.high - p.up + q.up : high }; }
      else if (Math.abs(p.v) > Math.abs(p.u) && Math.abs(q.v) > Math.abs(q.u)) { if (p.v * q.v < 0) levels = true; else if (p.v < 0) shoulders = true; got = { on: 'body', turn: p.v * q.v > 0 ? at.turn + 180 : at.turn, high }; }
      else got = { on: 'body', turn: at.turn + Math.sign(p.u || 1) * turns(from, to), high };
      put[z.n.id] = { ...got, turn: ((got.turn % 360) + 360) % 360 }; mine.add(z.n.id); left.splice(left.indexOf(to), 1);
    }
    for (const { a, b } of seams) if (mine.has(a.n.id) && a.n.id !== b.n.id && put[a.n.id].on === 'body' && put[b.n.id].on === 'body' && rel(a).v < -0.5 && rel(b).v < -0.5 && Math.abs(rel(a).u) < 0.9) shoulders = true;
    // A collar: a strip that is sewn to the necks of the others with its lower edge, and stands around the neck.
    for (const id of mine) { const q = by.get(id)!; if (q.box.r - q.box.l < 2.5 * (q.box.b - q.box.t) || put[id].on !== 'body') continue; const low = seams.flatMap(({ a, b }) => (a.n.id === id && b.n.id !== id ? [[a, b]] : b.n.id === id && a.n.id !== id ? [[b, a]] : [])).filter(([w, z]) => rel(w).v > 0.4 && Math.abs(rel(w).v) > Math.abs(rel(w).u) * 0.5 && rel(z).v < 0 && Math.abs(rel(z).u) < 0.7); if (low.length < 2) continue; const mid = low.reduce((m, q) => (Math.abs(rel(q[0]).u) < Math.abs(rel(m[0]).u) ? q : m)), on = put[mid[1].n.id]; put[id] = { on: 'neck', turn: Math.abs(rel(mid[0]).u) < 0.2 && on?.on === 'body' ? on.turn : 180, high: 1.465 + tall(q) / 2 }; }
    // Their seams say how they hang together. The highest of them says how high they all hang.
    const body = [...mine].filter((id) => put[id].on === 'body'), high = Math.max(...body.map((id) => put[id].high + tall(by.get(id)!) / 2)), to = shoulders ? SHOULDER : !levels && [...mine].some((id) => named(by.get(id)!, /skirt|rock|falda|jupe/i)) ? WAIST : CHEST; for (const id of body) put[id] = { ...put[id], high: put[id].high + to - high }; const low = Math.min(...body.map((id) => put[id].high - tall(by.get(id)!) / 2)); if (low < 0.03) for (const id of body) put[id] = { ...put[id], high: put[id].high + 0.03 - low };
  }
  return put;
}

const known = new WeakMap<Page, { put: string; own: Own | undefined }>();
/** The cloth that a page is, or nothing while nothing is drawn on it. */
export function ownOf(p: Page, put = ''): Own | undefined {
  const had = known.get(p); if (had?.put === put) return had.own; const full = wholePage(p), all = piecesOf(full).slice(0, 40).flatMap((n) => oneOf(n) ?? []), by = new Map(all.map((q) => [q.n.id, q])), sewn = sewnOn(full).filter(({ a, b }) => by.get(a.n.id)?.at.has(a.sub) && by.get(b.n.id)?.at.has(b.sub)), given = readPut(put), self = placed(all, sewn);
  const way = (w: Way): Stretch => ({ part: w.n.id, line: by.get(w.n.id)!.at.get(w.sub)!, from: w.from, to: w.to, ...(w.back && { back: true }) }), parts = all.map((q): Part => ({ name: q.n.id, title: q.n.name, lines: q.lines, ...(elasticOn(q.n).length && { bands: elasticOn(q.n).flatMap((e) => (q.at.has(e.sub) ? [{ line: q.at.get(e.sub)!, from: e.from, to: e.to, share: e.share }] : [])) }), place: given[q.n.id] ?? self[q.n.id] })), seams = sewn.map(({ seam, a, b }): Join => ({ id: seam.id, a: way(a), b: way(b) })), own = parts.length ? { parts, seams } : undefined; known.set(p, { put, own }); return own;
}
/** The pages of a document that are patterns. */
export const patternsIn = (d: Doc) => (d.boards ?? []).filter((b) => b.kind === 'pattern').flatMap((b) => d.pages.filter((p) => p.board === b.id && p.loose).slice(0, 1).map((page) => ({ name: b.name, page })));
papers.list = patternsIn;
const stamps = new WeakMap<Page, number>(); let count = 0;
papers.read = (d, page, put) => { const p = d.pages.find((q) => q.id === page) ?? patternsIn(d)[0]?.page; return p && ownOf(p, put); };
papers.stamp = (d, page) => { const p = d.pages.find((q) => q.id === page) ?? patternsIn(d)[0]?.page; if (!p) return 0; let n = stamps.get(p); if (!n) stamps.set(p, (n = ++count)); return n; };

/** A pattern as a page to draw on: the layers and the seams of it, and where its pieces were put. */
export function drawnOut(o: Own, make: (box: { x: number; y: number; w: number; h: number }, subs: { pts: Pt[]; closed: boolean }[], name: string) => Node, uid: (k: string) => string): { nodes: Node[]; seams: Seam[]; put: Put } {
  const ids = new Map<string, string>(), name = (part: string, line: number, at: number) => `${part}/${line}/${at}`, kin = new Map(o.parts.flatMap((p) => (p.twin ? [[p.name, p.twin]] : []))), used = new Set(o.seams.flatMap(({ a, b }) => [a, b].flatMap((e) => [e.part, kin.get(e.part) ?? e.part].flatMap((q) => [name(q, e.line, e.from), name(q, e.line, e.to)]))).concat(o.parts.flatMap((p) => (p.bands ?? []).flatMap((e) => [name(p.name, e.line, e.from), name(p.name, e.line, e.to)])))), put: Put = {}, nodes: Node[] = [], room = o.parts.map((p) => { const xs = p.lines[0].pts.map((q) => q.x), ys = p.lines[0].pts.map((q) => q.y); return (Math.max(...xs) - Math.min(...xs)) * 10 * ((Math.max(...ys) - Math.min(...ys)) * 10 + 80); }), most = Math.sqrt(room.reduce((a, b) => a + b, 0) * 1.6); /* In rows, so that all of them can be seen at once. */ let x = 0, y = 0, deep = 0;
  const darts: Seam[] = []; for (const p of o.parts) { const xs = p.lines[0].pts.map((q) => q.x), ys = p.lines[0].pts.map((q) => q.y), wide = (Math.max(...xs) - Math.min(...xs)) * 10; if (x && x + wide > most * 1.05) { x = 0; y += deep + 80; deep = 0; } deep = Math.max(deep, (Math.max(...ys) - Math.min(...ys)) * 10); const dx = x - Math.min(...xs) * 10, dy = y - Math.min(...ys) * 10, mm = (v: number | undefined, d: number) => (v === undefined ? undefined : Math.round((v * 10 + d) * 100) / 100);
    const kin = p.twin ? nodes.find((n) => n.id === ids.get(p.twin!)) : undefined; if (kin?.type === 'path') { const id = uid('n'), n: Node = { ...kin, id, twin: kin.id, name: p.title ?? p.name, x: x, y: y, subs: mirroredSubs(kin.subs, kin.w), ...(kin.cloth?.elastic && { cloth: { elastic: kin.cloth.elastic.map((e) => ({ ...e, from: across(e.from), to: across(e.to) })) } }) }; nodes[nodes.indexOf(kin)] = { ...kin, twin: id }; nodes.push(n); put[p.name] = p.place; ids.set(p.name, id); for (const [k, v] of [...ids]) if (k.startsWith(`${p.twin}/`)) ids.set(p.name + k.slice(p.twin!.length), across(v)); x += wide + 80; continue; }
    const subs = p.lines.map((l, k) => ({ closed: true, pts: l.pts.map((q, i): Pt => { const key = name(p.name, k, i), id = used.has(key) || (l.kind === 'dart' && (i === 0 || i === l.pts.length >> 1)) ? uid('p') : undefined; if (id) ids.set(key, id); return { x: mm(q.x, dx)!, y: mm(q.y, dy)!, ...(q.ix !== undefined && { ix: mm(q.ix, dx), iy: mm(q.iy, dy) }), ...(q.ox !== undefined && { ox: mm(q.ox, dx), oy: mm(q.oy, dy) }), ...(id && { id }) }; }) }));
    const bare = make({ x: 0, y: 0, w: 1, h: 1 }, subs, p.title ?? p.name), n = p.bands?.length && bare.type === 'path' ? { ...bare, cloth: { ...bare.cloth, elastic: p.bands.map((e) => ({ from: ids.get(name(p.name, e.line, e.from))!, to: ids.get(name(p.name, e.line, e.to))!, share: e.share })) } } : bare; nodes.push(n); put[p.name] = p.place; ids.set(p.name, n.id); p.lines.forEach((l, k) => { if (l.kind === 'dart') { const from = ids.get(name(p.name, k, 0))!, to = ids.get(name(p.name, k, l.pts.length >> 1))!; darts.push({ id: uid('s'), a: { n: n.id, from, to }, b: { n: n.id, from, to, back: true } }); } }); x += wide + 80; }
  const edge = (e: Stretch): Edge => ({ n: ids.get(e.part)!, from: ids.get(name(e.part, e.line, e.from))!, to: ids.get(name(e.part, e.line, e.to))!, ...(e.back && { back: true }) });
  return { nodes, seams: [...o.seams.map((s) => ({ id: uid('s'), a: edge(s.a), b: edge(s.b) })), ...darts], put: Object.fromEntries(Object.entries(put).map(([k, v]) => [ids.get(k)!, v])) };
}
