import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconFlipHorizontal, IconMaximize, IconRotateClockwise2 } from '@tabler/icons-react';
import { IconButton, uid } from '../../media/kit';
import type { PaneProps } from '../../media/panes';
import { Select } from '../../media/Select';
import { settled } from '../group';
import { listOf } from '../model';
import type { ColourNode } from '../nodes';
import { useLayer, useStudio, type Studio } from '../studio';
import { garmentName, garments, paperOf } from './garment';
import { flatOf } from './nodes';
import { moved, outline, readCut, type Cutting, type Flat, type Move, type P2, type Side } from './pattern';
import './table.css';

/* The table a pattern lies on: the flat pieces of a jacket or of trousers, whose outlines can be dragged. */

/** Writes a pattern down. The first change brings the Pattern node along. */
const written = (l: ColourNode[], piece: string, c: Cutting): ColourNode[] => {
  const n = l.find((x) => x.id === piece); if (!n) return l; const has = paperOf(l, n), cut = Object.keys(c.pieces).length ? JSON.stringify(c) : ''; if (has) return l.map((x) => (x.id === has.id ? { ...x, say: { ...x.say, cut } } : x)); if (!cut) return l;
  const paper: ColourNode = { id: uid(), v: {}, kind: 'shade', op: 'clothcut', ins: {}, say: { cut }, ...(n.within && { within: n.within }), ...(n.pos && { pos: [n.pos[0] - 230, n.pos[1] + 90] as [number, number] }) }; return [...l.map((x) => (x.id === piece ? { ...x, ins: { ...x.ins, cut: paper.id } } : x)), paper];
};
const useTable = (s: Studio, opt: PaneProps['opt']) => { const layer = useLayer(s), nodes = layer ? listOf(layer, 'nodes') : [], list = garments(nodes), piece = list.find((n) => n.id === opt.node) ?? list[0], paper = piece && paperOf(nodes, piece); return { layer, nodes, list, piece, cut: paper?.say?.cut }; };

export const TableHead: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio(), { layer, list, piece, cut } = useTable(s, opt), both = opt.both !== false; if (!piece || !layer) return null;
  return <>{list.length > 1 && <Select<string> label="Garment" value={piece.id} items={list.map((n) => [n.id, garmentName(n)])} onChange={(node) => set({ node })} />}
    <IconButton tip={both ? 'Left and right change together' : 'Left and right change on their own'} on={both} onClick={() => set({ both: !both })}><IconFlipHorizontal size={17} /></IconButton>
    <IconButton tip="Show all pieces" onClick={() => set({ fit: Number(opt.fit ?? 0) + 1 })}><IconMaximize size={17} /></IconButton>
    <IconButton tip="Undo all changes to the pattern" disabled={!cut} onClick={() => s.onNodes(layer.id, (l) => written(l, piece.id, { pieces: {} }))}><IconRotateClockwise2 size={17} /></IconButton></>;
};

const GAP = 7, CAP = 7, SIDES = 12, TOP = 30, LOW = 24;
/** Sleeves are drawn with the shoulder above, as on paper. */
const upside = (p: Flat) => (/sleeve/i.test(p.name) ? -1 : 1);
interface Spot { p: Flat; x: number; y: number; w: number; h: number; low: P2; name: string }
/** Lays the pieces out in rows, so that they are as large as they can be. */
function layOut(shown: Flat[], many: (p: Flat) => string, w: number, h: number, /** Pixels to a centimetre, once that is known: names need room as well. */ near = 0): { spots: Spot[]; w: number; h: number } {
  const size = shown.map((p) => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let i = 0; i < p.at.length; i += 2) { a = Math.min(a, p.at[i]); b = Math.max(b, p.at[i]); c = Math.min(c, p.at[i + 1]); d = Math.max(d, p.at[i + 1]); } return { p, w: (b - a) * 100, h: (d - c) * 100, low: (upside(p) < 0 ? [-b * 100, -d * 100] : [a * 100, c * 100]) as P2 }; });
  let best: { spots: Spot[]; w: number; h: number } | undefined, most = 0; const room = (q: { p: Flat; w: number }) => Math.max(q.w, near && (many(q.p).length * 6.6) / near) + GAP, total = size.reduce((a, q) => a + room(q), 0);
  for (let rows = 1; rows <= shown.length; rows++) { const wide = Math.max(total / rows, ...size.map(room)) * 1.02, spots: Spot[] = []; let x = 0, y = 0, tall = 0, right = 0; for (const q of size) { if (x && x + room(q) > wide + 1) { x = 0; y += tall + GAP + CAP; tall = 0; } spots.push({ ...q, x: x + (room(q) - q.w) / 2, y, name: many(q.p) }); x += room(q); right = Math.max(right, x); tall = Math.max(tall, q.h); } const high = y + tall + CAP + GAP, k = Math.min(w / right, h / high); if (k > most) { most = k; best = { spots, w: right, h: high }; } }
  return best && !near ? layOut(shown, many, w, h, most) : best ?? { spots: [], w: 100, h: 100 };
}
/** Points of an outline that are held: the corner two sides meet in belongs to the side below or above. */
const cornerOf = (side: Side, end: 0 | 1): { side: Side; t: number } => (side === 1 || side === 3 ? { side: end ? 2 : 0, t: side === 1 ? 1 : 0 } : { side, t: end });
/** The stretches of an outline from one corner or sharp turn to the next, with the points that move when a stretch is dragged. */
const stretches = (p: Flat) => ([0, 1, 2, 3] as Side[]).flatMap((side) => { const l = [{ t: 0, stop: true }, ...p.grips.filter((g) => g.side === side && !g.corner).map((g) => ({ t: g.t, stop: !!g.sharp })), { t: 1, stop: true }].sort((a, b) => a.t - b.t), stops = l.filter((g) => g.stop); return stops.slice(1).map((b, i) => { const a = stops[i]; return { side, a: a.t, b: b.t, moves: l.filter((g) => g.t >= a.t && g.t <= b.t).map((g) => (g.t === 0 || g.t === 1 ? cornerOf(side, g.t as 0 | 1) : { side, t: g.t })) }; }); });
/** How far a point between two corners is from what is held beside it. Those that lie too close for a finger wait until one zooms in, so that the edge itself can be taken. */
const far_ = (p: Flat, moves: Move[], g: Flat['grips'][number]) => { if (g.corner || g.sharp || moves.some((m) => m.side === g.side && near(m.t, g.t))) return Infinity; const at = (t: number) => outline(p, moves, g.side, t, t)[0], [x, y] = at(g.t); return Math.min(...[0, 1, ...p.grips.filter((q) => q.side === g.side && q !== g).map((q) => q.t)].map((t) => { const [a, b] = at(t); return Math.hypot(a - x, b - y); })); };
const near = (a: number, b: number) => Math.abs(a - b) < 0.004, trim = (x: number) => String(Math.round(x * 10) / 10);

export const TableBody: React.FC<PaneProps> = ({ opt, w, h }) => {
  const s = useStudio(), { layer, nodes, piece, cut } = useTable(s, opt), both = opt.both !== false, saved = useMemo(() => readCut(cut), [cut]), [draft, setDraft] = useState<Cutting>(), now = draft ?? saved, svg = useRef<SVGSVGElement>(null);
  const flat = useMemo(() => settled(nodes), [nodes]), self = piece && flat.find((n) => n.id === piece.id), all = self ? flatOf(flat, self) : undefined;
  const shown = useMemo(() => (all ?? []).filter((p, i, l) => !both || !p.twin || p.twin.name === p.name || l.findIndex((q) => q.name === p.twin!.name) > i), [all, both]), W = w - SIDES * 2, H = h - TOP - LOW, table = useMemo(() => layOut(shown, (p) => (both && p.twin && p.twin.name !== p.name ? `${p.name.replace(/^Right (.)/, (_, c: string) => c.toUpperCase())} ×2` : p.name), W, H), [shown, both, W, H]);
  /* On a phone a piece is tapped first, and comes close enough for fingers. */ const [pick, setPick] = useState(''), tap = useRef<{ x: number; y: number; name: string }>(undefined), [view, setView] = useState({ x: 0, y: 0, k: 1 }), [held, setHeld] = useState<{ name: string; side: Side; a: number; b: number; by?: P2 }>(), touches = useRef(new Map<number, P2>()), drag = useRef<{ id: number; x: number; y: number; from: Cutting; name: string; moves: { side: Side; t: number }[]; up: number; tag: string; sent: number; last?: Cutting }>(undefined);
  const whole = () => { setPick(''); setView({ x: 0, y: 0, k: 1 }); }; useEffect(whole, [opt.fit, piece?.id, both]);
  if (!piece || !all || !layer) return <p className="ms-note ct-none">Put a jacket or trousers on the node canvas, and the pieces they are cut from lie here.</p>;
  const unit = Math.min(W / table.w, H / table.h), scale = unit * view.k, ox0 = (w - table.w * unit) / 2, oy0 = TOP + (H - table.h * unit) / 2, ox = ox0 + view.x, oy = oy0 + view.y, px = (q: number) => q / scale;
  const write = (c: Cutting, tag: string) => s.onNodes(layer.id, (l) => written(l, piece.id, c), tag), byOf = (c: Cutting, name: string, m: { side: Side; t: number }): P2 => c.pieces[name]?.moves?.find((q) => q.side === m.side && near(q.t, m.t))?.by ?? [0, 0];
  const shift = (c: Cutting, name: string, moves: { side: Side; t: number }[], dx: number, dy: number) => moves.reduce((a, m) => { const by = byOf(c, name, m); return moved(a, all, name, { ...m, by: [Math.round((by[0] + dx) * 10) / 10, Math.round((by[1] + dy) * 10) / 10] }, both); }, c);
  const take = (e: React.PointerEvent, p: Flat, stretch: { side: Side; a: number; b: number }, moves: { side: Side; t: number }[]) => { if (e.button || touches.current.size) return; e.stopPropagation(); svg.current!.setPointerCapture(e.pointerId); s.engine.pause(); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: now, name: p.name, moves, up: upside(p), tag: `cut${Date.now()}`, sent: performance.now() }; setHeld({ name: p.name, ...stretch }); };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (d?.id === e.pointerId) { const c = shift(d.from, d.name, d.moves, ((e.clientX - d.x) / scale) * d.up, (-(e.clientY - d.y) / scale) * d.up); d.last = c; setDraft(c); setHeld((q) => q && { ...q, by: [(e.clientX - d.x) / scale, (e.clientY - d.y) / scale] }); if (performance.now() - d.sent > 450) { d.sent = performance.now(); write(c, d.tag); } return; }
    const had = touches.current.get(e.pointerId); if (!had) return; const rest = [...touches.current].find(([id]) => id !== e.pointerId)?.[1], box = svg.current!.getBoundingClientRect(); touches.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (!rest) { setView((v) => ({ ...v, x: v.x + e.clientX - had[0], y: v.y + e.clientY - had[1] })); return; } const z = Math.hypot(e.clientX - rest[0], e.clientY - rest[1]) / Math.max(1, Math.hypot(had[0] - rest[0], had[1] - rest[1])); zoom(z, (e.clientX + rest[0]) / 2 - box.left, (e.clientY + rest[1]) / 2 - box.top, (e.clientX - had[0]) / 2, (e.clientY - had[1]) / 2);
  };
  const zoom = (z: number, x: number, y: number, dx = 0, dy = 0) => setView((v) => { const k = Math.min(12, Math.max(0.5, v.k * z)), q = k / v.k, cx = ox0, cy = oy0; return { k, x: x - cx - (x - cx - v.x) * q + dx, y: y - cy - (y - cy - v.y) * q + dy }; });
  const close = (q: Spot) => { const k = Math.max(1, Math.min((w - 70) / (q.w * unit), (h - 84) / (q.h * unit))); setPick(q.p.name); setView({ k, x: w / 2 - ox0 - (q.x + q.w / 2) * unit * k, y: (h + 14) / 2 - oy0 - (q.y + q.h / 2) * unit * k }); };
  const drop = (e: React.PointerEvent) => { touches.current.delete(e.pointerId); const t = tap.current; tap.current = undefined; if (t && s.compact && e.type === 'pointerup' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8) { const q = table.spots.find((x) => x.p.name === t.name); if (q && t.name !== pick) close(q); else if (!q && pick) whole(); } const d = drag.current; if (d?.id !== e.pointerId) return; drag.current = undefined; if (d.last) write(d.last, d.tag); setDraft(undefined); setHeld(undefined); };
  const keys = (e: React.KeyboardEvent, p: Flat, m: { side: Side; t: number }) => { const far = e.shiftKey ? 2 : 0.5, by = ({ ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, far], ArrowDown: [0, -far] } as Record<string, P2>)[e.key]; if (!by && e.key !== 'Delete' && e.key !== 'Backspace') return; e.preventDefault(); e.stopPropagation(); const up = upside(p); write(by ? shift(saved, p.name, [m], by[0] * up, by[1] * up) : moved(saved, all, p.name, { ...m, by: [0, 0] }, both), `cut${p.name}${m.side}${m.t}`); };
  const long = (q: P2[]) => q.reduce((a, v, i) => a + (i ? Math.hypot(v[0] - q[i - 1][0], v[1] - q[i - 1][1]) : 0), 0), far = Math.hypot(...(held?.by ?? [0, 0])), lies = held && all.find((p) => p.name === held.name), edge = lies ? long(outline(lies, now.pieces[lies.name]?.moves ?? [], held!.side, held!.a, held!.b)) : 0, grew = lies ? edge - long(outline(lies, [], held!.side, held!.a, held!.b)) : 0, chosen = table.spots.find((q) => q.p.name === pick);
  const says = held ? `Moved ${trim(far)} cm. This edge is ${trim(edge)} cm${Math.abs(grew) > 0.05 ? `, ${trim(Math.abs(grew))} ${grew > 0 ? 'longer' : 'shorter'}` : ''}.` : chosen ? `${chosen.name}: drag an edge or a point` : s.compact ? 'Tap a piece to change it' : 'Drag an edge or a point';
  return <div className="ct"><svg ref={svg} className="ct-table" width={w} height={h} role="group" aria-label="Pattern" onPointerDown={(e) => { if (e.button) return; tap.current = touches.current.size ? undefined : { x: e.clientX, y: e.clientY, name: (e.target as Element).closest('[data-piece]')?.getAttribute('data-piece') ?? '' }; e.currentTarget.setPointerCapture(e.pointerId); touches.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onWheel={(e) => { const b = e.currentTarget.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - b.left, e.clientY - b.top); }}>
    <g transform={`translate(${ox} ${oy}) scale(${scale})`}>{table.spots.map(({ p, x, y, h: tall, w: wide, low, name }) => {
      const up = upside(p), at = ([a, b]: P2): P2 => [x + a * up - low[0], y + tall - (b * up - low[1])], moves = now.pieces[p.name]?.moves ?? [], line = (l: P2[], shut = false) => l.map((q, i) => `${i ? 'L' : 'M'}${at(q).map((v) => v.toFixed(2)).join(' ')}`).join('') + (shut ? 'Z' : ''), side = (m: typeof moves, k: Side, a = 0, b = 1) => outline(p, m, k, a, b), ring = (m: typeof moves) => line([...side(m, 0), ...side(m, 1), ...side(m, 2).reverse(), ...side(m, 3).reverse()], true), runs = stretches(p), hot = held?.name === p.name ? held : undefined, r = px(s.compact ? 6.5 : 5), live = !s.compact || pick === p.name;
      return <g key={p.name} data-piece={p.name} className={pick && !live ? 'ct-one is-dim' : 'ct-one'}>
        {!!moves.length && <path className="ct-was" d={ring([])} strokeWidth={px(1.2)} strokeDasharray={`${px(4)} ${px(4)}`} />}
        <path className="ct-piece" d={ring(moves)} strokeWidth={px(1.6)} />
        {pick !== p.name && <text className="ct-name" x={x + wide / 2} y={y + tall + px(16)} fontSize={px(12)}>{name}</text>}
        {live && runs.map((q) => { const d = line(side(moves, q.side, q.a, q.b)), on = hot?.side === q.side && hot.a === q.a; return <g key={`${q.side}${q.a}`}><path className={on ? 'ct-edge is-on' : 'ct-edge'} d={d} strokeWidth={px(3)} /><path className="ct-grab" d={d} strokeWidth={px(28)} onPointerDown={(e) => take(e, p, q, q.moves)} /></g>; })}
        {live && p.grips.filter((g) => far_(p, moves, g) * scale > (s.compact ? 30 : 16)).map((g) => { const [cx, cy] = at(outline(p, moves, g.side, g.t, g.t)[0]), run = runs.find((q) => q.side === g.side && g.t >= q.a && g.t <= q.b)!, m = { side: g.side, t: g.t }, set_ = moves.some((q) => q.side === g.side && near(q.t, g.t)); return <g key={`${g.side}${g.t}`} className={set_ ? 'ct-grip is-set' : 'ct-grip'}><circle cx={cx} cy={cy} r={g.corner || g.sharp ? r : r * 0.72} strokeWidth={px(1.6)} /><circle className="ct-grab" cx={cx} cy={cy} r={px(s.compact ? 14 : 10)} tabIndex={0} role="button" onMouseDown={(e) => e.preventDefault()} aria-label={`Point of ${name}`} onPointerDown={(e) => take(e, p, run, [m])} onKeyDown={(e) => keys(e, p, m)} /></g>; })}
      </g>;
    })}</g></svg><p className="ct-says" aria-live="polite">{says}</p></div>;
};
