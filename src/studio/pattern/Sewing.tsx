import React, { useEffect } from 'react';
import { IconArrowsExchange, IconNeedleThread, IconTrash, IconTriangleInverted } from '@tabler/icons-react';
import { say } from '../guide';
import type { Gesture, ToolAt, Way as View } from '../Stage';
import { get, set, useStudio, type Tool } from '../store';
import { longOf, steps, type XY } from '../points';
import type { Sub } from '../model';
import { edgeNear, elasticOn, foldOn, freeEdges, linesOf, loose, marksOn, openOn, piecesOf, seamAt, sewnOn, shares, underOf, whole, wholePage, type Way } from './pieces';
import { dart, flipSeam, patternNow, sew, sewPart, shareOf, unsew } from './seams';
import './pattern.css';

/* Sewing on the canvas: tap an edge, then the one it is sewn to. */

/** What is being sewn: the first edge, the one under the pointer, the seam that is chosen, and the dart that is being pulled. */
const now: { page: string; a?: Way; hot?: Way; to?: XY; seam: string; /** Where the two edges were tapped. */ by?: [XY, XY]; tap?: XY; dart?: { from: XY; tip: XY }; wide: number } = { page: '', seam: '', wide: 25 };
const clear = () => { now.a = now.hot = now.to = now.dart = undefined; now.seam = ''; };
/** One colour for each seam, with a number, so that its two edges are easy to find. */
export const HUES = ['#e0319b', '#2f7dff', '#1fa35b', '#f08a00', '#8a4bff', '#00a7b5', '#d92d20', '#7a8b00', '#b35c00', '#4a5cc4'];
/** The tools a pattern is made with. */
export const PATTERN_TOOLS: (Tool | Tool[])[] = ['select', 'nodes', ['pen', 'pencil'], ['rect', 'ellipse', 'polygon', 'line'], 'sew', 'dart', 'measure', 'text', 'hand', 'zoom'];
export const SEWING = { sew: ['Sew', IconNeedleThread, undefined, 'Tap an edge, then the edge it is sewn to'], dart: ['Dart', IconTriangleInverted, undefined, 'Pull from an edge into the piece'] } as const;

/** What the two tools do when the pointer goes down on a pattern. */
export function sewing(e: React.PointerEvent, at: ToolAt): Gesture | boolean | void {
  const { tool, view } = get(), page = patternNow(); if (tool !== 'sew' && tool !== 'dart') return; if (!page) return true; if (now.page !== page.id) { clear(); now.page = page.id; }
  const reach = (e.pointerType === 'mouse' ? 12 : 24) / view.z, near = (x: number, y: number) => edgeNear(patternNow()!, x, y, reach), { p } = at, from: XY = [p.x, p.y];
  if (tool === 'dart') {
    const edge = near(p.x, p.y), n = edge?.n ?? piecesOf(page).find((q) => q.id === at.hit(p.x, p.y)?.id); if (!n) return true;
    return { move: (m) => { const q = at.toPage(m.clientX, m.clientY); now.dart = { from, tip: [q.x, q.y] }; set({}); }, up: () => { const d = now.dart; now.dart = undefined; if (d && Math.hypot(d.tip[0] - from[0], d.tip[1] - from[1]) > Math.max(10, 8 / view.z)) now.seam = dart(page.id, n, from, d.tip, now.wide, !!edge) ?? ''; set({}); }, cancel: () => { now.dart = undefined; set({}); } };
  }
  const hit = near(p.x, p.y), had = hit && seamAt(page, hit), start = now.a; let far = false;
  const join = (b?: Way) => { const a = now.a; if (!a || !b || shares(a, b)) return false; now.seam = sew(page.id, a, b); now.by = undefined; now.a = now.hot = now.to = undefined; set({}); return true; };
  if (!hit) { clear(); set({}); return true; }
  if (!start) { now.seam = had?.seam.id ?? ''; now.a = had ? undefined : hit; now.tap = from; }
  set({});
  // It can be pulled over to the other edge as well.
  return { move: (m) => { const q = at.toPage(m.clientX, m.clientY); far ||= Math.hypot(q.x - p.x, q.y - p.y) * view.z > 8; if (!far || !now.a) return; const b = near(q.x, q.y); now.to = [q.x, q.y]; now.hot = b && !shares(now.a, b) ? b : undefined; set({}); },
    up: () => { const b = far ? now.hot : start ? hit : undefined, by: [XY, XY] = [now.tap ?? from, (far && now.to) || from]; now.to = now.hot = undefined; if (join(b)) { now.by = by; set({}); return; } if (start && !far && shares(start, hit)) now.a = undefined; else if (start && !far) { now.a = hit; now.tap = from; } set({}); }, cancel: () => { clear(); set({}); } };
}

const mid = (l: XY[], t = 0.5): XY => { let all = 0; for (let i = 1; i < l.length; i++) all += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); let left = all * t; for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (d >= left && d) return [l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * left) / d, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * left) / d]; left -= d; } return l[l.length - 1]; };
/** A line that goes to and fro along another one, as a sign for elastic. */
const zigzag = (l: XY[], step: number, wide: number): XY[] => { const long = longOf(l), n = Math.min(400, Math.max(4, Math.round(long / step))); return Array.from({ length: n + 1 }, (_, i) => { const p = mid(l, i / n), q = mid(l, Math.min(1, (i + 0.5) / n)), o = mid(l, Math.max(0, (i - 0.5) / n)), L = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, k = i % 2 ? wide : 0; return [p[0] - ((q[1] - o[1]) / L) * k, p[1] + ((q[0] - o[0]) / L) * k] as XY; }); };
/** The seams of a pattern, drawn over it. */
export const Seams: React.FC<{ w: View }> = ({ w }) => {
  const tool = useStudio((s) => s.tool), page = patternNow(), on = tool === 'sew' || tool === 'dart'; const picked = useStudio((s) => s.sel.length); useEffect(() => { if (!on) clear(); else if (picked && patternNow()) set({ sel: [] }); /* The handles of a chosen layer would lie over its edges. */ }, [on, picked]);
  useEffect(() => { if (tool !== 'sew') return; const stage = document.querySelector('.stage'), go = (e: Event) => { const m = e as PointerEvent; if (m.buttons || m.pointerType !== 'mouse') return; const p = patternNow(), b = stage!.getBoundingClientRect(), { view } = get(); if (!p) return; const x = (m.clientX - b.left - view.x) / view.z, y = (m.clientY - b.top - view.y) / view.z, h = edgeNear(p, x, y, 12 / view.z), same = h?.n.id === now.hot?.n.id && h?.from === now.hot?.from && h?.sub === now.hot?.sub; if (same && !now.a) return; now.hot = h; now.to = now.a ? [x, y] : undefined; set({}); }; stage?.addEventListener('pointermove', go); return () => stage?.removeEventListener('pointermove', go); }, [tool]);
  if (!page || page.id !== w.page.id) return null; const at = ([x, y]: XY) => `${w.X(x).toFixed(1)} ${w.Y(y).toFixed(1)}`, d = (l: XY[]) => `M${l.map(at).join('L')}`, l = sewnOn(page), order = new Map(page.seams?.map((s, i) => [s.id, i])), chosen = l.find((q) => q.seam.id === now.seam);
  const pull = now.dart; let wedge: XY[] | undefined; if (pull) { const [a, b] = [pull.from, pull.tip], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * (now.wide / 2), y = ((b[0] - a[0]) / L) * (now.wide / 2); wedge = [[a[0] + x, a[1] + y], b, [a[0] - x, a[1] - y]]; }
  const all = wholePage(page), halves = all === page ? [] : piecesOf(page).flatMap((n) => { const f = foldOn(n); return f ? [{ n, line: f.line, subs: linesOf(whole(n)) }] : []; }), others = all === page ? [] : sewnOn(all).filter((q) => !l.some((x) => x.seam.id === q.seam.id)), round = (s: Sub) => `${d(s.pts.flatMap((_, i) => steps(s, i, 16)))}Z`;
  return <svg className={`im-ants pt-seams${on ? ' is-on' : ''}`} width={w.dim.w} height={w.dim.h} data-seams={l.length}>
    {halves.map((h) => <React.Fragment key={h.n.id}><path className="pt-half" d={h.subs.map(round).join('')} /><path className="pt-fold" d={d(h.line)} /></React.Fragment>)}{others.map((q) => <g key={q.seam.id} className="is-other" style={{ stroke: HUES[(order.get(q.seam.id.replace(/~$/, '')) ?? 0) % HUES.length] }}><path d={d(q.a.line)} /><path d={d(q.b.line)} /></g>)}
    {(all === page ? piecesOf(page) : piecesOf(all)).flatMap((n) => elasticOn(n).map((e, i) => <path key={`${n.id}/${i}`} className="pt-elastic" d={d(zigzag(e.line, 7 / w.z, 5 / w.z))} />))}
    {(all === page ? piecesOf(page) : piecesOf(all)).flatMap((n) => [...marksOn(n).map((m) => <path key={`${n.id}/m${m.sub}`} className={`pt-mark${m.as ? ` is-${m.as}` : ''}`} data-as={m.as ?? 'mark'} d={d(m.line)} />), ...(underOf(all, n) ? [<path key={`${n.id}/on`} className="pt-onto" data-onto={underOf(all, n)!.name} d={linesOf(n).filter((s) => s.closed).map(round).join('')} />, ...openOn(n).map((e, i) => <path key={`${n.id}/o${i}`} className="pt-open" d={d(e.line)} />)] : [])])}
    {l.map((q) => { const i = order.get(q.seam.id)!, hue = HUES[i % HUES.length], is = q === chosen; return <g key={q.seam.id} style={{ stroke: hue, fill: hue }} className={is ? 'is-chosen' : ''}>{[q.a, q.b].map((e, k) => <React.Fragment key={k}><path d={d(e.line)} />{on && e.long * w.z > 24 && <><circle cx={w.X(e.line[0][0])} cy={w.Y(e.line[0][1])} r={is ? 5.5 : 3.5} />{(() => { const [x, y] = mid(e.line); return <text x={w.X(x)} y={w.Y(y)} dy={4}>{i + 1}</text>; })()}</>}</React.Fragment>)}{is && [0, 1].map((t) => <path key={t} className="pt-tie" d={`M${at(q.a.line[t ? q.a.line.length - 1 : 0])}L${at(q.b.line[t ? q.b.line.length - 1 : 0])}`} />)}</g>; })}
    {now.a && freeEdges(page).filter((w) => !shares(w, now.a!) && Math.abs(w.long / now.a!.long - 1) < 0.04).map((w) => <path key={`${w.n.id}/${w.sub}/${w.from}`} className="pt-match" d={d(w.line)} />)}
    {now.hot && <path className="pt-hot" d={d(now.hot.line)} />}{now.a && <path className="pt-first" d={d(now.a.line)} />}{now.a && now.to && <path className="pt-tie" d={`M${at(mid(now.a.line))}L${at(now.hot ? mid(now.hot.line) : now.to)}`} />}{wedge && <path className="pt-wedge" d={d(wedge)} />}
  </svg>;
};

const Chip: React.FC<{ tip?: string; on?: boolean; onClick: () => void; children: React.ReactNode }> = ({ tip, on, onClick, children }) => <button type="button" className={`im-chip${on ? ' is-on' : ''}`} data-tip={tip} aria-pressed={on} onClick={onClick}>{children}</button>;
/** What the two tools offer. */
export const SewBar: React.FC = () => {
  const tool = useStudio((s) => s.tool), doc = useStudio((s) => s.doc), page = patternNow(); useStudio((s) => s.rev); if (!page || (tool !== 'sew' && tool !== 'dart')) return null; const q = sewnOn(page).find((x) => x.seam.id === now.seam), lost = loose(page), more = q ? Math.max(q.a.long, q.b.long) / Math.min(q.a.long, q.b.long) - 1 : 0;
  return <><b className="im-flag">{tool === 'dart' ? 'Pull from an edge into the piece' : now.a ? 'Now the edge it is sewn to' : q ? `Seam ${(page.seams ?? []).indexOf(q.seam) + 1}` : 'Tap an edge'}</b>
    {tool === 'dart' && ([15, 25, 40] as const).map((v) => <Chip key={v} on={now.wide === v} tip="How much cloth it takes away" onClick={() => { now.wide = v; set({}); }}>{say(doc, v)}</Chip>)}
    {q && <><span className="pt-long">{say(doc, q.a.long)} to {say(doc, q.b.long)}{more > 0.01 ? `, ${Math.round(more * 100)}% gathered` : ''}</span><Chip tip="If the two edges lie crossed" onClick={() => flipSeam(page.id, q.seam.id)}><IconArrowsExchange size={16} />Turn around</Chip>{more > 0.35 && (() => { const [a, b, i] = q.a.long < q.b.long ? [q.a, q.b, 1] : [q.b, q.a, 0]; return <Chip tip="The rest of the longer edge stays free for the next one, as with a sleeve" onClick={() => { now.seam = sewPart(page.id, a, b, now.by?.[i] ?? b.line[0]); }}>Only {say(doc, b.long * shareOf(a.long, b.long))} of it</Chip>; })()}<Chip onClick={() => { unsew(page.id, [q.seam.id]); now.seam = ''; }}><IconTrash size={16} />Undo this seam</Chip></>}
    {!!lost.length && <Chip tip="An edge of it was deleted" onClick={() => unsew(page.id, lost.map((s) => s.id))}>{lost.length > 1 ? `Clear ${lost.length} open seams` : 'Clear 1 open seam'}</Chip>}</>;
};
