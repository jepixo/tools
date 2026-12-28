import React from 'react';
import { toast } from '../ui';
import { boardOf } from './boards';
import { rebox } from './commands';
import { say } from './guide';
import { bez, named, spin, toD, type PathNode, type Pt, type Rect, type Sub } from './model';
import { after, along, bent, bowed, edgeAt, evenly, inNode, longOf, nearest, run, shifted, spans, spotOn, straightened, stretched, apart, type Keep } from './points';
import type { Gesture } from './Stage';
import { endGesture, get, patch, remove, selected, set } from './store';

/* Several points at once, and whole edges, for every path in every studio. One point on its own is moved by the stage as ever. */
type At = [number, number];
interface Edge { s: number; from: number; to: number }
const now: { node: string; on: At[]; edge?: Edge; keep: Keep; more: boolean } = { node: '', on: [], keep: 'from', more: false };
const has = (l: At[], a: At) => l.some((b) => b[0] === a[0] && b[1] === a[1]);
/** What is picked on the path that is open for its points. */
export function picks(): { n: PathNode; on: At[]; edge?: Edge; keep: Keep; more: boolean } | undefined {
  const n = selected()[0]; if (get().tool !== 'nodes' || n?.type !== 'path' || n.id !== now.node) return undefined; const there = (s: number, i: number) => !!n.subs[s]?.pts[i], { edge } = now;
  return { n, on: now.on.filter((a) => there(...a)), edge: edge && there(edge.s, edge.from) && there(edge.s, edge.to) && n.subs[edge.s].pts.length > 1 ? edge : undefined, keep: now.keep, more: now.more };
}
const put = (n: PathNode, f: (l: Sub[]) => Sub[], key = '') => patch([n.id], (q) => rebox(q as PathNode, f((q as PathNode).subs)), key);
const one = (l: Sub[], s: number, f: (s: Sub) => Sub) => l.map((q, i) => (i === s ? f(q) : q));
const edgeLong = (n: PathNode, e: Edge) => longOf(along(n.subs[e.s], e.from, e.to));

/* ---- With the hand ---- */
interface Hand { toPage: (x: number, y: number) => { x: number; y: number }; z: number; box: (r: Rect | null) => void }
const still = 4;
/** Moves what `on` names, from where it was when the hand came down. */
function moving(n: PathNode, on: (s: number, i: number) => boolean, e: { clientX: number; clientY: number }, h: Hand, tap: () => void): Gesture {
  const key = `g:${performance.now()}`, a = h.toPage(e.clientX, e.clientY); let far = false; return { mods: true, move: (m) => { if (!far && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < still) return; far = true; const b = h.toPage(m.clientX, m.clientY); let [x, y] = [b.x - a.x, b.y - a.y]; if (m.shiftKey) { if (Math.abs(x) > Math.abs(y)) y = 0; else x = 0; } const [dx, dy] = spin(x, y, 0, 0, -n.rot); patch([n.id], () => rebox(n, n.subs.map((s, si) => shifted(s, (i) => on(si, i), dx, dy))), key); }, up: () => { if (!far) tap(); endGesture(); } };
}
/** A point is pressed. The stage goes on by itself when this gives nothing. */
export function pressPoint(e: React.PointerEvent, n: PathNode, at: At, h: Hand): Gesture | undefined {
  const l = picks()?.on ?? []; if (e.shiftKey || now.more) { now.on = has(l, at) ? l.filter((b) => b[0] !== at[0] || b[1] !== at[1]) : [...l, at]; now.node = n.id; now.edge = undefined; set({}); if (!has(now.on, at)) return { move: () => undefined, up: () => undefined }; return moving(n, (s, i) => has(now.on, [s, i]), e, h, () => undefined); }
  if (l.length > 1 && has(l, at)) return moving(n, (s, i) => has(l, [s, i]), e, h, () => { now.on = [at]; set({}); }); now.node = n.id; now.on = [at]; now.edge = undefined; set({}); return undefined;
}
/** The line itself is pressed, or the empty space around it, where a frame picks points. `tap` is what a press there does without moving. */
export function pressLine(e: React.PointerEvent, n: PathNode, p: { x: number; y: number }, h: Hand, tap: () => void, other: boolean): Gesture | undefined {
  const [x, y] = inNode(n, p.x, p.y); let best: { s: number; i: number; far: number } | undefined; n.subs.forEach((s, si) => { const q = nearest(s, x, y); if (q && (!best || q.far < best.far)) best = { s: si, i: q.i, far: q.far }; });
  if (best && best.far < (e.pointerType === 'mouse' ? 6 : 12) / h.z) {
    const { s, i } = best, [from, to] = edgeAt(n.subs[s], i), was = picks()?.edge, same = was?.s === s && was.from === from && was.to === to, a = n.subs[s].pts[from], b = n.subs[s].pts[to]; if (!same) now.keep = a.y < b.y - 1e-6 || (Math.abs(a.y - b.y) <= 1e-6 && a.x <= b.x) ? 'from' : 'to'; now.node = n.id; now.on = []; now.edge = { s, from, to }; set({}); const l = run(n.subs[s], from, to); return moving(n, (q, k) => q === s && l.includes(k), e, h, () => undefined);
  }
  if (other) return undefined; const base = e.shiftKey || now.more ? picks()?.on ?? [] : []; let r: Rect | null = null; const spots = n.subs.flatMap((s, si) => s.pts.map((q, i) => ({ at: [si, i] as At, p: spin(n.x + q.x, n.y + q.y, n.x + n.w / 2, n.y + n.h / 2, n.rot) })));
  return { move: (m) => { if (!r && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < still) return; const q = h.toPage(m.clientX, m.clientY); r = { x: Math.min(p.x, q.x), y: Math.min(p.y, q.y), w: Math.abs(q.x - p.x), h: Math.abs(q.y - p.y) }; h.box(r); now.node = n.id; now.edge = undefined; now.on = [...base, ...spots.filter(({ at, p: [u, v] }) => !has(base, at) && u >= r!.x && u <= r!.x + r!.w && v >= r!.y && v <= r!.y + r!.h).map((s) => s.at)]; set({}); }, up: () => { h.box(null); if (!r) { now.on = []; now.edge = undefined; tap(); } }, cancel: () => h.box(null) };
}
/** The knob in the middle of an edge. */
export function pressBow(e: React.PointerEvent, h: Hand): Gesture | undefined {
  const p = picks(); if (!p?.edge) return undefined; const { n, edge } = p, key = `g:${performance.now()}`, a = h.toPage(e.clientX, e.clientY); return { move: (m) => { const b = h.toPage(m.clientX, m.clientY), [dx, dy] = spin(b.x - a.x, b.y - a.y, 0, 0, -n.rot); patch([n.id], () => rebox(n, one(n.subs, edge.s, (s) => bowed(s, edge.from, edge.to, dx, dy))), key); }, up: endGesture };
}
/** Keys while several points or an edge are picked. One point keeps the keys it had. */
export function pointKey(e: KeyboardEvent): boolean {
  const p = picks(); if (!p || (p.on.length < 2 && !p.edge)) return false; const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, At>)[e.key];
  if (by && !e.ctrlKey && !e.metaKey && !e.altKey) { const step = e.shiftKey ? 10 : 1, l = p.edge && run(p.n.subs[p.edge.s], p.edge.from, p.edge.to), [dx, dy] = spin(by[0] * step, by[1] * step, 0, 0, -p.n.rot); put(p.n, (q) => q.map((s, si) => shifted(s, (i) => (p.edge ? si === p.edge.s && l!.includes(i) : has(p.on, [si, i])), dx, dy)), 'points'); return true; }
  if (e.key === 'Delete' || e.key === 'Backspace') { if (p.on.length > 1) dropPicked(); else toast('Pick points to delete them'); return true; } return false;
}

/* ---- What can be done with them ---- */
export function dropPicked() { const p = picks(); if (!p?.on.length) return; const subs = p.n.subs.map((s, si) => ({ ...s, pts: s.pts.filter((_, i) => !has(p.on, [si, i])) })).filter((s) => s.pts.length > 1); now.on = []; if (subs.length) put(p.n, () => subs); else remove([p.n.id]); }
export const severalNow = () => { now.more = !now.more; set({}); };
export const keepNow = () => { now.keep = now.keep === 'from' ? 'to' : now.keep === 'to' ? 'mid' : 'from'; set({}); };
/** How long the edge is, or how far the two points are apart, in page units. */
export function longNow(): number | undefined { const p = picks(); if (!p) return undefined; if (p.edge) return edgeLong(p.n, p.edge); if (p.on.length !== 2) return undefined; const [a, b] = p.on.map(([s, i]) => p.n.subs[s].pts[i]); return Math.hypot(a.x - b.x, a.y - b.y); }
export function setLong(v: number) { const p = picks(); if (!p || !(v > 0)) return; const { edge, on, keep } = p; if (edge) put(p.n, (l) => one(l, edge.s, (s) => stretched(s, edge.from, edge.to, v, keep)), 'long'); else if (on.length === 2) put(p.n, (l) => apart(l, on[0], on[1], v, keep), 'long'); }
export const isBent = () => { const p = picks(); if (!p?.edge) return false; const s = p.n.subs[p.edge.s], l = run(s, p.edge.from, p.edge.to), a = s.pts[p.edge.from], b = s.pts[p.edge.to]; return l.length > 2 ? longOf(along(s, p.edge.from, p.edge.to)) > Math.hypot(a.x - b.x, a.y - b.y) * 1.0001 : bent(a, b); };
export function straighten() { const p = picks(); if (p?.edge) put(p.n, (l) => one(l, p.edge!.s, (s) => straightened(s, p.edge!.from, p.edge!.to))); }
/** A first bend, outwards by an eighth of the edge. The knob in its middle does the rest. */
export function bend() { const p = picks(); if (!p?.edge) return; const s = p.n.subs[p.edge.s], a = s.pts[p.edge.from], b = s.pts[p.edge.to], mx = (a.x + b.x) / 2 - p.n.w / 2, my = (a.y + b.y) / 2 - p.n.h / 2; let [x, y] = [(b.y - a.y) / 8, (a.x - b.x) / 8]; if (x * mx + y * my < 0) [x, y] = [-x, -y]; put(p.n, (l) => one(l, p.edge!.s, (q) => bowed(q, p.edge!.from, p.edge!.to, x, y))); }
export function split(parts: number) { const p = picks(); if (!p?.edge) return; const { s, from, to } = p.edge, r = evenly(p.n.subs[s], from, to, parts), l = run(r.sub, r.from, r.to); put(p.n, (q) => one(q, s, () => r.sub)); now.edge = undefined; now.on = l.slice(1, -1).map((i) => [s, i]); set({}); }
/** Points brought to one height, or straight below each other: to where they are on average. */
export function lineUp(way: 'x' | 'y') { const p = picks(); if (!p || p.on.length < 2) return; const l = p.on.map(([s, i]) => p.n.subs[s].pts[i][way]), at = l.reduce((a, b) => a + b, 0) / l.length; put(p.n, (q) => q.map((s, si) => { let r = s; s.pts.forEach((o, i) => { if (has(p.on, [si, i])) r = shifted(r, (k) => k === i, way === 'x' ? at - o.x : 0, way === 'y' ? at - o.y : 0); }); return r; })); }
export function shapeThem(round: boolean) { const p = picks(); if (p) put(p.n, (q) => q.map((s, si) => ({ ...s, pts: s.pts.map((r, j, A): Pt => { if (!has(p.on, [si, j])) return r; if (!round) return { x: r.x, y: r.y, ...named(r) }; if (r.ix !== undefined || r.ox !== undefined) return r; const a = A[(j - 1 + A.length) % A.length], b = A[(j + 1) % A.length], tx = (b.x - a.x) / 6, ty = (b.y - a.y) / 6; return { x: r.x, y: r.y, ix: r.x - tx, iy: r.y - ty, ox: r.x + tx, oy: r.y + ty, ...named(r) }; }) }))); }

/* ---- Over the path ---- */
/** Whether a point is one of several that are picked. */
export const isPicked = (s: number, i: number) => { const p = picks(); return !!p && p.on.length > 1 && has(p.on, [s, i]); };
const Long: React.FC<{ s: Sub; e: Edge; z: number; rot: number; strong?: boolean }> = ({ s, e, z, rot, strong }) => { const long = longOf(along(s, e.from, e.to)); if (long * z < 44) return null; const { i, t } = spotOn(s, e.from, e.to, 0.5), q = after(s, i), [x, y] = bez(s.pts[i], q, t), [a, b] = [bez(s.pts[i], q, Math.max(0, t - 0.05)), bez(s.pts[i], q, Math.min(1, t + 0.05))], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, X = x * z + ((b[1] - a[1]) / L) * 20, Y = y * z - ((b[0] - a[0]) / L) * 20; return <text className={strong ? 'pn-long is-on' : 'pn-long'} x={X} y={Y} dy={4} transform={rot ? `rotate(${-rot} ${X} ${Y})` : undefined}>{say(get().doc, long)}</text>; };
/** The picked edge with its length and its knob. On a sewing pattern every edge shows how long it is. */
export const PointMarks: React.FC<{ n: PathNode; z: number }> = ({ n, z }) => {
  const p = picks(), e = p?.edge, st = get(), all: Edge[] = []; if (boardOf(st.doc, st.page)?.kind === 'pattern') n.subs.forEach((s, si) => { for (let i = 0; i < spans(s); i++) { const [from, to] = edgeAt(s, i); if (!all.some((q) => q.s === si && q.from === from) && !(e?.s === si && e.from === from)) all.push({ s: si, from, to }); } });
  const s = e && n.subs[e.s], mid = s && spotOn(s, e.from, e.to, 0.5), at = mid && bez(s.pts[mid.i], after(s, mid.i), mid.t), held = e && s && (p.keep === 'mid' ? undefined : s.pts[p.keep === 'from' ? e.from : e.to]), line = e && s && ({ closed: false, pts: run(s, e.from, e.to).map((i) => { const r = s.pts[i], q: Pt = { x: r.x * z, y: r.y * z }; if (r.ix !== undefined) { q.ix = r.ix * z; q.iy = r.iy! * z; } if (r.ox !== undefined) { q.ox = r.ox * z; q.oy = r.oy! * z; } return q; }) } as Sub);
  return <>{all.map((q) => <Long key={`${q.s}:${q.from}`} s={n.subs[q.s]} e={q} z={z} rot={n.rot} />)}{line && <path className="pn-edge" d={toD([line])} />}{held && <circle className="pn-held" cx={held.x * z} cy={held.y * z} r={9} />}{e && s && <Long s={s} e={e} z={z} rot={n.rot} strong />}{at && <circle data-h="bow" className="hd ctl" cx={at[0] * z} cy={at[1] * z} r={6} />}</>;
};
