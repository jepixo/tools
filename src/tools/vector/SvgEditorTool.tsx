import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconArrowBackUp, IconArrowForwardUp, IconBallpen, IconCheck, IconCircle, IconCode, IconCopy, IconDownload, IconFilePlus, IconHandStop, IconLine, IconMaximize, IconPencil, IconPlus, IconPointer, IconScribble, IconSquare, IconTrash, IconVector, IconVectorBezier2, IconVectorSpline } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { IntakeContext } from '../../components/intake';
import { useI18n } from '../../i18n';
import { smooth } from '../../studio/model';
import { baseName, copyToClipboard, triggerDownload } from '../../utils/format';
import { Color } from '../parts/Color';
import { CodeView } from './CodeView';
import { all, apply, boxAround, boxOf, cut, dropPoints, elementAt, forPage, id, insert, isleAt, isles, isRound, isShape, mapped, mapSubs, moveHandle, movePoints, moved, nearest, r3, read, ringsBox, SHAPES, setRound, split, subsOf, tagAt, toD, write, type Box, type Change, type Isles, type Pt, type Sub } from './svgDoc';
import './svg-edit.css';

interface Past { past: string[]; code: string; next: string[] }
type Mode = 'select' | 'hand' | 'points' | 'pen' | 'draw' | 'line' | 'rect' | 'ellipse';
interface View { x: number; y: number; k: number }
/** The box around what is selected, in the units of `m`, which leads from there to the drawing. */
interface Frame { box: Box; m: DOMMatrix }
interface Drag {
  kind: 'pan' | 'band' | 'move' | 'points' | 'handle' | 'size' | 'turn' | 'pen' | 'draw' | 'shape'; sx: number; sy: number; view: View; went: boolean; hit: number; subs?: Sub[]; at?: string; side?: 'i' | 'o'; trail?: [number, number][];
  /** The shapes being changed as they were, with the way from their units to the drawing's, and from those of what they sit in. */
  held?: { n: number; el: Element; to: DOMMatrix; out: DOMMatrix }[]; changes?: Change[]; on?: Set<string>;
  frame?: Frame; grip?: [number, number]; by?: DOMMatrix; /** What a click does that did not become a drag. */ tap?: () => void;
}
/** What the pointer is over: a shape, one island of it, or a line between two points. */
interface Over { n: number; isle?: number[]; seg?: [number, number]; cursor?: string }
const KEYS: Record<string, Mode> = { v: 'select', h: 'hand', a: 'points', p: 'pen', d: 'draw', l: 'line', r: 'rect', o: 'ellipse' };
const GRIPS: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]];
const NONE = new Set<string>(), found = new WeakMap<Element, Isles>(), placed = new WeakMap<Element, { at: string; x: number; y: number }[]>();

const EMPTY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">\n</svg>\n';
/** Edits outlive a change of tool: they belong to the file for as long as the page is open. */
const drafts = new WeakMap<object, Past>(), blank = {}, titles = new WeakMap<object, string>(); let count = 0; const names = new WeakMap<object, number>();
const keyOf = (o: object) => { if (!names.has(o)) names.set(o, ++count); return names.get(o)!; };
const hex = (css: string) => { const m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(css); return m ? `#${m.slice(1, 4).map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('')}` : '#777777'; };

/** The drawing's name, which can be typed over. */
const Name: React.FC<{ value: string; label: string; onRename: (to: string) => void }> = ({ value, label, onRename }) => {
  const [text, setText] = useState(value), left = useRef(false);
  const done = () => { const to = text.replace(/\.svg$/i, '').replace(/[\\/:*?"<>|]/g, '').trim(); if (left.current || !to || to === value) setText(value); else onRename(to); left.current = false; };
  return (
    <div className="vec-name"><label data-tip={label}>
      <span className="vec-type" data-text={text || ' '}><input value={text} size={1} maxLength={120} aria-label={label} spellCheck={false} autoComplete="off" onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Escape') left.current = true; if (e.key === 'Enter' || e.key === 'Escape') { e.stopPropagation(); e.currentTarget.blur(); } }} /></span><i>.svg</i><IconPencil />
    </label></div>
  );
};

const Editor: React.FC<{ owner: object; start: string; first: Mode }> = ({ owner, start, first }) => {
  const { t } = useI18n(), intake = useContext(IntakeContext), name = owner instanceof File ? baseName(owner.name) : titles.get(owner) ?? t('studio.untitled');
  const [hist, setHist] = useState<Past>(() => drafts.get(owner) ?? { past: [], code: start, next: [] });
  useEffect(() => { drafts.set(owner, hist); }, [hist, owner]);
  const { code } = hist, doc = useMemo(() => read(code), [code]), bad = 'line' in doc ? doc.line : 0;
  const good = useRef(doc); if (!bad) good.current = doc;
  const root = 'root' in good.current ? good.current.root : undefined;
  const box: Box = useMemo(() => (root ? boxOf(root) : { x: 0, y: 0, w: 400, h: 300 }), [root]);
  const [tab, setTab] = useState<'canvas' | 'code'>(bad ? 'code' : 'canvas');
  const [mode, setMode] = useState<Mode>(first);
  const [picks, setPicks] = useState(() => { const n = root ? all(root).findIndex((e) => e.matches(SHAPES) && isShape(e)) : -1; return n < 0 ? [] : [n]; }), sel = picks.length === 1 ? picks[0] : -1;
  const [on, setOn] = useState(NONE); // picked points; the select tool picks whole islands of them
  const [seg, setSeg] = useState(''); // the line that was picked, by the point it starts from
  const [over, setOver] = useState<Over>();
  const [band, setBand] = useState<Box>();
  const [pen, setPen] = useState<Pt[]>([]);
  const [hover, setHover] = useState<[number, number]>();
  const [shape, setShape] = useState<{ x: number; y: number; w: number; h: number }>();
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [ink, setInk] = useState(() => ({ fill: '#3fc8ff', stroke: 'none', width: Math.max(.1, r3(Math.max(box.w, box.h) / 100)) }));
  const [, redraw] = useState(0);
  const area = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), page = useRef<SVGSVGElement>(null);
  const live = useRef<Element[]>([]), drag = useRef<Drag>(undefined), fingers = useRef(new Map<number, [number, number]>()), pinch = useRef<{ far: number; x: number; y: number; view: View }>(undefined);
  const own = useRef(false), space = useRef(false), last = useRef({ at: 0, x: 0, y: 0 }), typed = useRef({ tag: '', at: 0 }), caret = useRef(-1);

  /* ---- code and history ---- */
  const commit = (to: string, tag = '') => {
    const now = performance.now(), join = !!tag && typed.current.tag === tag && now - typed.current.at < 900; typed.current = { tag, at: now };
    setHist((h) => (to === h.code ? h : { past: join ? h.past : [...h.past.slice(-99), h.code], code: to, next: [] }));
  };
  /** Undo or redo. Half-typed code cannot be drawn, so the canvas skips it. */
  const step = (back: boolean) => { typed.current.tag = ''; setOn(NONE); setPen([]); setHist((h) => { const from = (back ? h.past : h.next).filter((c) => tab === 'code' || 'root' in read(c)); if (!from.length) return h; const to = back ? from[from.length - 1] : from[0]; return back ? { past: from.slice(0, -1), code: to, next: [h.code, ...h.next] } : { past: [...h.past, h.code], code: to, next: from.slice(1) }; }); };
  /** Runs an edit on a fresh reading of the code and writes it back. */
  const edit = (f: (root: Element, list: Element[]) => void, tag?: string) => { const d = read(code); if (!('root' in d)) return; f(d.root, all(d.root)); commit(write(d.root, code), tag); };
  const change = (c: Change | Change[], tag?: string) => edit((_, list) => picks.forEach((n, i) => { const one = Array.isArray(c) ? c[i] : c; if (list[n] && one) apply(list[n], one); }), tag);

  /* ---- the picture ---- */
  useLayoutEffect(() => {
    if (tab !== 'canvas' || !root || !host.current) return;
    const shadow = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' }), safe = forPage(root, box);
    const outer = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), css = document.createElement('style');
    css.textContent = ':host > svg, svg.vec-page { display: block; width: 100%; height: 100%; } .vec-page * { pointer-events: visiblePainted !important; }';
    outer.setAttribute('class', 'vec-page'); outer.append(safe.svg); shadow.replaceChildren(css, outer); page.current = outer; live.current = safe.list; redraw((n) => n + 1);
  }, [root, box, tab]);
  useLayoutEffect(() => { page.current?.setAttribute('viewBox', `${view.x} ${view.y} ${Math.max(1, size.w) / view.k} ${Math.max(1, size.h) / view.k}`); });

  const fit = () => { own.current = false; if (!size.w) return; const top = 60, foot = 68, side = 26, k = Math.min(Math.max(40, size.w - side * 2) / box.w, Math.max(40, size.h - top - foot) / box.h); setView({ k, x: box.x + box.w / 2 - size.w / 2 / k, y: box.y + box.h / 2 - (top + (size.h - top - foot) / 2) / k }); };
  useLayoutEffect(() => { if (tab !== 'canvas') return; const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height })); ro.observe(area.current!); return () => ro.disconnect(); }, [tab]);
  useLayoutEffect(() => { if (!own.current) fit(); }, [size.w, size.h, box.x, box.y, box.w, box.h]);
  const zoom = (v: View, x: number, y: number, by: number): View => { const base = Math.min(400 / box.w, 400 / box.h), k = Math.min(base * 400, Math.max(base / 40, v.k * by)); return { k, x: v.x + x / v.k - x / k, y: v.y + y / v.k - y / k }; };
  useEffect(() => {
    const el = area.current; if (tab !== 'canvas' || !el) return;
    // A mouse wheel zooms; two fingers on a touchpad move, and pinching there zooms.
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); own.current = true; const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, mouse = !e.deltaX && (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 80);
      setView((v) => (e.ctrlKey || mouse ? zoom(v, x, y, Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * (e.ctrlKey && !mouse ? .012 : .0022))) : { ...v, x: v.x + e.deltaX / v.k, y: v.y + e.deltaY / v.k }));
    };
    el.addEventListener('wheel', wheel, { passive: false }); return () => el.removeEventListener('wheel', wheel);
  }, [tab, box]);

  /** From a shape's own units to the drawing's. */
  const toPage = (el?: Element | null) => { const a = (page.current as SVGGraphicsElement | null)?.getScreenCTM(), b = (el as SVGGraphicsElement | null | undefined)?.getScreenCTM?.(); return a && b ? DOMMatrix.fromMatrix(a).inverse().multiply(DOMMatrix.fromMatrix(b)) : undefined; };
  const there = (n: number) => { const el = live.current[n]; return isShape(el) && el.isConnected ? el : undefined; };
  const chosen = there(sel), many = picks.flatMap((n) => there(n) ?? []), onView = new DOMMatrix([view.k, 0, 0, view.k, -view.x * view.k, -view.y * view.k]);
  const mine = toPage(chosen), screen = mine && onView.multiply(mine);
  const subs = chosen && subsOf(chosen), seen = subs && screen ? mapSubs(subs, screen) : undefined;
  /** A distance on the screen, in the units of a shape. */
  const inside = (m: DOMMatrix | undefined, dx: number, dy: number): [number, number] => { if (!m) return [0, 0]; const i = m.inverse(); return [i.a * dx + i.c * dy, i.b * dx + i.d * dy]; };
  const look = many[0] ? getComputedStyle(many[0]) : undefined;
  const now = look ? { fill: look.fill, stroke: look.stroke, width: parseFloat(look.strokeWidth) || 0 } : ink;

  const pick = (...n: number[]) => { const to = n.filter((x) => x >= 0); if (to.join() !== picks.join()) setPicks(to); setOn(NONE); setSeg(''); };
  const find = (cx: number, cy: number) => {
    const s = host.current?.shadowRoot; if (!s) return -1;
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [9, 9], [-9, 9], [9, -9], [-9, -9]]) { const el = s.elementFromPoint(cx + dx, cy + dy)?.closest(SHAPES), n = el ? live.current.indexOf(el) : -1; if (n > 0 && isShape(el)) return n; }
    return -1;
  };
  /** The island of the chosen shape under a spot on the screen, or beside it. */
  const isleHere = (x: number, y: number, near: number) => {
    if (!chosen || !subs || !seen || !screen) return; let known = found.get(chosen); if (!known) found.set(chosen, known = isles(subs));
    const p = screen.inverse().transformPoint({ x, y }), hit = isleAt(known, p.x, p.y); if (hit) return hit;
    const by = nearest(seen, x, y); return by.far < near ? known.groups.find((g) => g.includes(by.s)) : undefined;
  };
  const several = () => { if (!chosen || !subs) return false; if (!found.has(chosen)) found.set(chosen, isles(subs)); return found.get(chosen)!.groups.length > 1; };
  const pointsOf = (g: number[]) => g.flatMap((s) => subs![s].pts.map((_, i) => id(s, i)));
  const withPoints = (g: string[], more: boolean) => { if (!more) return new Set(g); const next = new Set(on), had = g.every((k) => next.has(k)); g.forEach((k) => (had ? next.delete(k) : next.add(k))); return next; };
  const ends = (s: number, i: number) => [id(s, i), id(s, (i + 1) % subs![s].pts.length)];
  const line2 = seg && subs && on.size === 2 ? seg.split(':').map(Number) : undefined, picked = line2 && subs![line2[0]]?.pts[line2[1]] && ends(line2[0], line2[1]).every((k) => on.has(k)) ? line2 : undefined;

  /** The points of every other shape, on the screen: they show too, and can be picked right away. */
  const others = mode !== 'points' ? [] : live.current.flatMap((_, n) => {
    const el = n === sel ? undefined : there(n); if (!el) return []; let pts = placed.get(el);
    if (!pts) { const m = toPage(el), u = m && subsOf(el); if (!u || ![m.a, m.b, m.c, m.d, m.e, m.f].every(Number.isFinite)) return []; placed.set(el, pts = mapSubs(u, m).flatMap((v, s) => v.pts.map((p, i) => ({ at: id(s, i), x: p.x, y: p.y })))); }
    return [{ n, pts: pts.map((p) => ({ at: p.at, x: (p.x - view.x) * view.k, y: (p.y - view.y) * view.k })) }];
  });
  const otherAt = (x: number, y: number, near: number) => { let best = near, hit: { n: number; at: string } | undefined; for (const { n, pts } of others) for (const p of pts) { const far = Math.hypot(p.x - x, p.y - y); if (far < best) { best = far; hit = { n, at: p.at }; } } return hit; };

  /* ---- the box around the selection ---- */
  // Text and pictures have no points, so they get the box while points are edited too.
  const boxed = mode === 'select' || (mode === 'points' && many.length > 0 && many.every((el) => !subsOf(el)));
  const frame = ((): Frame | undefined => {
    if (!boxed || !many.length) return; const d = drag.current; if (d?.frame) return d.by ? { box: d.frame.box, m: d.by.multiply(d.frame.m) } : d.frame;
    try {
      if (chosen && mine) { if (on.size && subs) return { box: ringsBox(subs.filter((_, s) => on.has(id(s, 0)))), m: mine }; const { x, y, width: w, height: h } = chosen.getBBox(); return { box: { x, y, w, h }, m: mine }; }
      return { m: new DOMMatrix(), box: boxAround(many.flatMap((el) => { const b = el.getBBox(), m = toPage(el)!; return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]): [number, number] => { const p = m.transformPoint({ x: b.x + b.width * i, y: b.y + b.height * j }); return [p.x, p.y]; }); })) };
    } catch { /* not drawn */ }
  })();
  const spots = frame && (() => {
    const m = onView.multiply(frame.m), { box: b } = frame, at = (i: number, j: number) => { const p = m.transformPoint({ x: b.x + b.w * (i + 1) / 2, y: b.y + b.h * (j + 1) / 2 }); return { x: p.x, y: p.y }; };
    const top = at(0, -1), mid = at(0, 0), a = at(-1, -1), c = at(1, -1), w = Math.hypot(c.x - a.x, c.y - a.y), h = 2 * Math.hypot(top.x - mid.x, top.y - mid.y);
    const ux = h > 1 ? (top.x - mid.x) * 2 / h : w ? (c.y - a.y) / w : 0, uy = h > 1 ? (top.y - mid.y) * 2 / h : w ? (a.x - c.x) / w : -1;
    return { w, h, top, mid, grips: GRIPS.map(([i, j]) => at(i, j)), knob: { x: top.x + ux * 26, y: top.y + uy * 26 } };
  })();
  /** The part of the box under a spot: its knob turns, its corners and sides stretch. */
  const gripAt = (x: number, y: number, touch: boolean): 'turn' | [number, number] | undefined => {
    if (!spots) return; const { w, h, grips: g, knob } = spots, near = touch ? 18 : 9, far = (p: { x: number; y: number }) => Math.hypot(p.x - x, p.y - y);
    if (far(knob) < near + 3) return 'turn';
    const n = g.slice(0, 4).findIndex((p, i) => far(p) < Math.min(near, Math.max(6, Math.max(w, h) / 3)) && (w > 1 || i === 0 || i === 3) && (h > 1 || i < 2)); if (n >= 0) return GRIPS[n];
    for (let i = 0; i < 4; i++) {
      const a = g[i], b = g[(i + 1) % 4], long = Math.hypot(b.x - a.x, b.y - a.y), deep = i % 2 ? w : h, t = long ? ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / long ** 2 : -1;
      if (deep > near * 3 && t > 0 && t < 1 && Math.hypot(a.x + (b.x - a.x) * t - x, a.y + (b.y - a.y) * t - y) < near * .6) return GRIPS[4 + i];
    }
  };

  const add = (tag: string, attrs: Record<string, string>, then: Mode) => { let n = 0; edit((r) => { insert(r, tag, attrs); n = all(r).length - 1; }); setPicks([n]); setOn(NONE); setSeg(''); setMode(then); };
  const line = () => ({ fill: 'none', stroke: ink.stroke !== 'none' ? ink.stroke : '#ff4a4a', 'stroke-width': `${ink.width}`, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const solid = () => ({ fill: ink.fill, ...(ink.stroke !== 'none' && { stroke: ink.stroke, 'stroke-width': `${ink.width}` }) });
  const finish = (closed = false) => { if (pen.length > 1) add('path', { d: toD([{ closed, pts: pen }]), ...(closed ? solid() : line()) }, 'points'); setPen([]); setHover(undefined); };
  const choose = (m: Mode) => { if (pen.length) finish(); setMode(m); setOn(NONE); setSeg(''); setOver(undefined); };
  const remove = () => {
    if (picked && subs) { const left = cut(subs, picked[0], picked[1]); setOn(NONE); setSeg(''); if (left.length) return change({ subs: left }); }
    else if (on.size && subs) { const left = dropPoints(subs, on); setOn(NONE); if (left.length) return change({ subs: left }); }
    if (many.length) { edit((_, list) => picks.forEach((n) => list[n]?.remove())); setPicks([]); }
  };
  const round = (points = on) => { if (subs) change({ subs: setRound(subs, points, !isRound(subs, points)) }); };
  const addPoint = () => { if (!subs) return; const [s, i] = [...on][0]?.split(':').map(Number) ?? [0, 0], u = subs[s], from = !u.closed && i === u.pts.length - 1 ? i - 1 : i; change({ subs: split(subs, s, from) }); setOn(new Set([id(s, from + 1)])); setSeg(''); };

  /* ---- pointer ---- */
  const spot = (e: { clientX: number; clientY: number }): [number, number] => { const b = area.current!.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const user = (x: number, y: number): [number, number] => [view.x + x / view.k, view.y + y / view.k];
  const hold = (list = picks) => list.flatMap((n) => { const el = there(n), to = toPage(el); return el && to ? [{ n, el, to, out: toPage(el.parentElement) ?? new DOMMatrix() }] : []; });
  const restore = (d: Drag) => d.held?.forEach(({ n, el }) => { if (live.current[n] !== el) { live.current[n]?.replaceWith(el); live.current[n] = el; } });
  /** Shows a change on the page only; letting go writes it into the code. */
  const preview = (d: Drag, f: (h: NonNullable<Drag['held']>[number]) => Change) => {
    restore(d); d.changes = d.held!.map(f);
    d.held!.forEach(({ n, el }, i) => { const copy = el.cloneNode(true) as Element; el.replaceWith(copy); live.current[n] = apply(copy, d.changes![i]); }); redraw((n) => n + 1);
  };
  const cancel = () => { const d = drag.current; if (d) restore(d); if (d?.kind === 'pen') setPen((p) => p.slice(0, -1)); setShape(undefined); setBand(undefined); setTrail([]); drag.current = undefined; redraw((n) => n + 1); };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 2) return; setOver(undefined); area.current!.dataset.clicked = ''; area.current!.focus({ preventScroll: true }); e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = spot(e); fingers.current.set(e.pointerId, [x, y]);
    if (fingers.current.size === 2) { cancel(); const [a, b] = [...fingers.current.values()]; pinch.current = { far: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, view }; return; }
    if (fingers.current.size > 1) return;
    const base: Drag = { kind: 'pan', sx: x, sy: y, view, went: false, hit: -1 }, near = e.pointerType === 'touch' ? 20 : 10; drag.current = base;
    if (e.button === 1 || space.current || mode === 'hand') { base.hit = -2; return; }
    const [ux, uy] = user(x, y), twice = performance.now() - last.current.at < 360 && Math.hypot(x - last.current.x, y - last.current.y) < 14; last.current = { at: twice ? 0 : performance.now(), x, y };
    if (mode === 'pen') {
      const first = pen[0]; if (first && pen.length > 1 && Math.hypot((first.x - ux) * view.k, (first.y - uy) * view.k) < near) { drag.current = undefined; return finish(true); }
      if (twice && pen.length > 1) { drag.current = undefined; return finish(); }
      base.kind = 'pen'; setPen([...pen, { x: ux, y: uy }]); return;
    }
    if (mode === 'draw') { base.kind = 'draw'; base.trail = [[ux, uy]]; return; }
    if (mode === 'rect' || mode === 'ellipse' || mode === 'line') { base.kind = 'shape'; return; }
    if (mode === 'points' && seen && subs) {
      for (const at of on) {
        const [s, i] = at.split(':').map(Number), p = seen[s]?.pts[i]; if (!p) continue;
        for (const side of ['o', 'i'] as const) { const hx = side === 'i' ? p.ix : p.ox, hy = side === 'i' ? p.iy : p.oy; if (hx !== undefined && Math.hypot(hx - x, hy! - y) < near && Math.hypot(hx - p.x, hy! - p.y) > 3) { Object.assign(base, { kind: 'handle', at, side, subs, held: hold() }); return; } }
      }
      let best = near, at = ''; seen.forEach((u, s) => u.pts.forEach((p, i) => { const far = Math.hypot(p.x - x, p.y - y); if (far < best) { best = far; at = id(s, i); } }));
      if (at) {
        if (twice) { drag.current = undefined; setOn(new Set([at])); return round(new Set([at])); }
        const next = e.shiftKey ? new Set(on) : on.has(at) ? on : new Set([at]); if (e.shiftKey && !next.delete(at)) next.add(at);
        setOn(next); setSeg(''); Object.assign(base, { kind: 'points', subs, on: next, held: hold() }); return;
      }
      const close = nearest(seen, x, y);
      if (twice && close.far < near) { drag.current = undefined; change({ subs: split(subs, close.s, close.i, close.t) }); setSeg(''); return setOn(new Set([id(close.s, close.i + 1)])); }
      if (close.far < near * .7) {
        const two = ends(close.s, close.i), next = e.shiftKey ? new Set([...on, ...two]) : two.every((k) => on.has(k)) && on.size > 2 ? on : new Set(two);
        setOn(next); setSeg(next.size === 2 ? id(close.s, close.i) : ''); Object.assign(base, { kind: 'points', subs, on: next, held: hold(), tap: () => { if (next === on) { setOn(new Set(two)); setSeg(id(close.s, close.i)); } } }); return;
      }
    }
    if (mode === 'points') {
      const hit = otherAt(x, y, e.pointerType === 'touch' ? 14 : 9), to = hit && subsOf(live.current[hit.n]);
      if (hit && to) { const next = new Set([hit.at]); setPicks([hit.n]); setOn(next); setSeg(''); Object.assign(base, { kind: 'points', subs: to, on: next, held: hold([hit.n]) }); return; }
    }
    if (boxed) {
      const grip = gripAt(x, y, e.pointerType === 'touch'); if (grip) { Object.assign(base, { kind: grip === 'turn' ? 'turn' : 'size', grip, frame, subs, on, held: hold() }); return; }
    }
    base.hit = find(e.clientX, e.clientY);
    const isle = base.hit >= 0 && base.hit === sel ? isleHere(x, y, near) : undefined;
    if (mode === 'points' && (base.hit < 0 || subsOf(live.current[base.hit]))) {
      // Inside an island: a click picks all its points, and once they are picked, they can be dragged from there.
      if (isle) { const all = pointsOf(isle); base.tap = () => { setOn(withPoints(all, e.shiftKey)); setSeg(''); }; if (!e.shiftKey && all.every((k) => on.has(k))) { Object.assign(base, { kind: 'points', subs, on, held: hold() }); return; } }
      else base.tap = () => { if (on.size && base.hit < 0) { setOn(NONE); setSeg(''); } else pick(base.hit); };
      base.kind = 'band'; return;
    }
    if (base.hit < 0) { base.kind = 'band'; base.tap = () => { if (!e.shiftKey) pick(); }; return; }
    if (twice && !e.shiftKey && base.hit === sel && subs) { drag.current = undefined; return choose('points'); }
    if (e.shiftKey && !isle) { const next = picks.includes(base.hit) ? picks.filter((n) => n !== base.hit) : [...picks, base.hit]; drag.current = undefined; return pick(...next); }
    if (isle && several()) {
      // The first click takes the shape, the next one the island under it.
      const all = pointsOf(isle), next = withPoints(all, e.shiftKey); base.tap = () => setOn(next);
      if (on.size && !all.every((k) => on.has(k))) { setOn(next); base.on = next; base.tap = undefined; } else base.on = on;
      Object.assign(base, { kind: 'move', subs, held: hold() }); return;
    }
    if (picks.includes(base.hit)) { const n = base.hit; Object.assign(base, { kind: 'move', on: NONE, held: hold(), tap: () => pick(n) }); return; }
    pick(base.hit); const el = there(base.hit)!, to = toPage(el); if (to) Object.assign(base, { kind: 'move', on: NONE, held: [{ n: base.hit, el, to, out: toPage(el.parentElement) ?? new DOMMatrix() }] });
  };
  /** Lights up what a click would take. */
  const glance = (e: React.PointerEvent, x: number, y: number) => {
    let next: Over | undefined;
    if (boxed) {
      const grip = gripAt(x, y, false);
      if (grip && spots) { const to = grip === 'turn' ? undefined : spots.grips[GRIPS.indexOf(grip)], turn = to ? Math.round(Math.atan2(to.y - spots.mid.y, to.x - spots.mid.x) / (Math.PI / 4)) + 8 : 0; next = { n: -1, cursor: to ? ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][turn % 4] : 'grab' }; }
    }
    if (mode === 'points' && seen) {
      if (seen.some((u) => u.pts.some((p) => Math.hypot(p.x - x, p.y - y) < 10))) next = { n: -1, cursor: 'move' };
      else { const by = nearest(seen, x, y); if (by.far < 7) next = { n: sel, seg: [by.s, by.i] }; }
    }
    if (!next && otherAt(x, y, 9)) next = { n: -1, cursor: 'move' };
    if (!next && (mode === 'select' || mode === 'points')) {
      const n = find(e.clientX, e.clientY), isle = n >= 0 && n === sel && (mode === 'points' || several()) ? isleHere(x, y, 10) : undefined;
      if (n >= 0 && isle) next = pointsOf(isle).every((k) => on.has(k)) ? { n: -1, cursor: 'move' } : { n, isle }; else if (n >= 0) next = picks.includes(n) ? { n: -1, cursor: 'move' } : { n };
    }
    if (JSON.stringify(next) !== JSON.stringify(over)) setOver(next);
  };
  const move = (e: React.PointerEvent) => {
    const [x, y] = spot(e); if (mode === 'pen' && e.pointerType === 'mouse') setHover(user(x, y)); if (!fingers.current.has(e.pointerId)) { if (e.pointerType === 'mouse') glance(e, x, y); return; } fingers.current.set(e.pointerId, [x, y]);
    const p = pinch.current;
    if (p) { const [a, b] = [...fingers.current.values()]; if (!b) return; own.current = true; const v = zoom(p.view, p.x, p.y, Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.max(1, p.far)); setView({ ...v, x: v.x - ((a[0] + b[0]) / 2 - p.x) / v.k, y: v.y - ((a[1] + b[1]) / 2 - p.y) / v.k }); return; }
    const d = drag.current; if (!d) return; let dx = x - d.sx, dy = y - d.sy;
    if (!d.went && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 6 : 3)) return; d.went = true;
    if (e.shiftKey && (d.kind === 'move' || d.kind === 'points')) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    const ux = dx / view.k, uy = dy / view.k;
    if (d.kind === 'pan') { own.current = true; setView({ ...d.view, x: d.view.x - ux, y: d.view.y - uy }); }
    else if (d.kind === 'band') { const [ax, ay] = user(d.sx, d.sy); setBand({ x: Math.min(ax, ax + ux), y: Math.min(ay, ay + uy), w: Math.abs(ux), h: Math.abs(uy) }); }
    else if (d.kind === 'move' && d.held) preview(d, (h) => (d.on!.size ? { subs: movePoints(d.subs!, d.on!, ...inside(h.to, ux, uy)) } : moved(h.el, inside(h.to, ux, uy), inside(h.out, ux, uy))));
    else if (d.kind === 'points') preview(d, (h) => ({ subs: movePoints(d.subs!, d.on!, ...inside(h.to, ux, uy)) }));
    else if (d.kind === 'handle') preview(d, (h) => { const [s, i] = d.at!.split(':').map(Number), q = d.subs![s].pts[i], [hx, hy] = inside(h.to, ux, uy); return { subs: moveHandle(d.subs!, d.at!, d.side!, (d.side === 'i' ? q.ix! : q.ox!) + hx, (d.side === 'i' ? q.iy! : q.oy!) + hy, e.altKey) }; });
    else if ((d.kind === 'size' || d.kind === 'turn') && d.frame) {
      const { box: b, m } = d.frame, turn = d.kind === 'turn';
      if (turn) {
        const c = m.transformPoint({ x: b.x + b.w / 2, y: b.y + b.h / 2 }), [ax, ay] = user(d.sx, d.sy); let a = (Math.atan2(ay + uy - c.y, ax + ux - c.x) - Math.atan2(ay - c.y, ax - c.x)) * 180 / Math.PI; if (e.shiftKey) a = Math.round(a / 15) * 15;
        d.by = new DOMMatrix().translate(c.x, c.y).rotate(a).translate(-c.x, -c.y);
      } else {
        // The opposite side stays put; with Alt the middle does. Shift keeps the proportions.
        const [i, j] = d.grip!, [mx, my] = inside(m, dx / view.k, dy / view.k), mid = e.altKey ? 2 : 1, safe = (v: number) => (Math.abs(v) < .002 ? .002 * (Math.sign(v) || 1) : v);
        let fx = i && b.w ? safe(1 + i * mx * mid / b.w) : 1, fy = j && b.h ? safe(1 + j * my * mid / b.h) : 1;
        if (e.shiftKey) { const f = !i ? fy : !j ? fx : Math.abs(fx) > Math.abs(fy) ? fx : fy; fx = Math.abs(f) * (Math.sign(fx) || 1); fy = Math.abs(f) * (Math.sign(fy) || 1); }
        const cx = b.x + b.w * (e.altKey ? .5 : (1 - i) / 2), cy = b.y + b.h * (e.altKey ? .5 : (1 - j) / 2);
        d.by = m.multiply(new DOMMatrix().translate(cx, cy).scale(fx, fy).translate(-cx, -cy)).multiply(m.inverse());
      }
      preview(d, (h) => {
        const own = h.to.inverse().multiply(d.by!).multiply(h.to); if (!d.on!.size) return mapped(h.el, own, h.out.inverse().multiply(h.to), turn);
        const to = mapSubs(d.subs!, own); return { subs: d.subs!.map((u, s) => (d.on!.has(id(s, 0)) ? to[s] : u)) };
      });
    }
    else if (d.kind === 'pen') setPen((l) => { const q = l[l.length - 1]; return [...l.slice(0, -1), { x: q.x, y: q.y, ox: q.x + ux, oy: q.y + uy, ix: q.x - ux, iy: q.y - uy }]; });
    else if (d.kind === 'draw') { d.trail!.push(user(x, y)); setTrail([...d.trail!]); }
    else if (d.kind === 'shape') { const [ax, ay] = user(d.sx, d.sy); let w = ux, h = uy; if (e.shiftKey) { if (mode === 'line') { if (Math.abs(w) > Math.abs(h)) h = 0; else w = 0; } else { const m = Math.max(Math.abs(w), Math.abs(h)); w = m * (Math.sign(w) || 1); h = m * (Math.sign(h) || 1); } } setShape({ x: ax, y: ay, w, h }); }
  };
  const up = (e: React.PointerEvent) => {
    if (!fingers.current.delete(e.pointerId)) return; if (pinch.current) { if (!fingers.current.size) pinch.current = undefined; return; }
    const d = drag.current; drag.current = undefined; if (!d) return; if (e.type === 'pointercancel') { drag.current = d; return cancel(); }
    if (!d.went && d.tap) d.tap();
    else if (d.kind === 'band') {
      setBand(undefined); if (!d.went) return; const [x, y] = spot(e), a = Math.min(x, d.sx), b = Math.min(y, d.sy), c = Math.max(x, d.sx), f = Math.max(y, d.sy);
      if (mode === 'points') {
        // The points of one shape at a time: the chosen one if any of its are inside, else the one with the most.
        const inBand = (p: { x: number; y: number }) => p.x >= a && p.x <= c && p.y >= b && p.y <= f, own = (seen ?? []).flatMap((u, s) => u.pts.flatMap((p, i) => (inBand(p) ? [id(s, i)] : [])));
        const most = own.length || e.shiftKey ? undefined : others.map(({ n, pts }) => ({ n, got: pts.filter(inBand).map((p) => p.at) })).sort((p, q) => q.got.length - p.got.length)[0];
        setSeg(''); if (most?.got.length) { setPicks([most.n]); setOn(new Set(most.got)); } else setOn(new Set([...(e.shiftKey ? on : []), ...own]));
      }
      else { const o = area.current!.getBoundingClientRect(), hit = live.current.flatMap((_, n) => { const r = there(n)?.getBoundingClientRect(); return r && r.right - o.left >= a && r.left - o.left <= c && r.bottom - o.top >= b && r.top - o.top <= f ? [n] : []; }); pick(...new Set([...(e.shiftKey ? picks : []), ...hit])); }
    }
    else if (d.changes && d.held) { const { held, changes } = d; edit((_, list) => held.forEach(({ n }, i) => { if (list[n]) apply(list[n], changes[i]); })); }
    else if (d.kind === 'draw') { setTrail([]); if (d.trail!.length > 1) add('path', { d: toD([smooth(d.trail!, 1.6 / view.k)]), ...line() }, 'draw'); }
    else if (d.kind === 'shape' && shape) {
      setShape(undefined); const x = Math.min(shape.x, shape.x + shape.w), y = Math.min(shape.y, shape.y + shape.h), w = Math.abs(shape.w), h = Math.abs(shape.h), s = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${r3(v)}`]));
      if (mode === 'line') add('path', { d: toD([{ closed: false, pts: [shape, { x: shape.x + shape.w, y: shape.y + shape.h }] }]), ...line() }, 'points'); else if (w && h) { if (mode === 'rect') add('rect', { ...s({ x, y, width: w, height: h }), ...solid() }, 'points'); else add('ellipse', { ...s({ cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2 }), ...solid() }, 'points'); }
    }
  };
  const key = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('input')) return; const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), far = e.shiftKey ? 10 : 1, way = { arrowleft: [-far, 0], arrowright: [far, 0], arrowup: [0, -far], arrowdown: [0, far] }[k];
    if (ctrl && k === 'z') step(!e.shiftKey); else if (ctrl && k === 'y') step(false); else if (ctrl && k === 'a') { if (mode === 'points' && subs) setOn(new Set(subs.flatMap((u, s) => u.pts.map((_, i) => id(s, i))))); else { choose('select'); pick(...live.current.flatMap((_, n) => (there(n) ? [n] : []))); } } else if (ctrl) return;
    else if (k === 'delete' || k === 'backspace') { if (pen.length) setPen(pen.slice(0, -1)); else remove(); }
    else if (k === 'escape') { if (drag.current) cancel(); else if (pen.length) finish(); else if (on.size) { setOn(NONE); setSeg(''); } else if (mode === 'select' && picks.length) pick(); else if (mode !== 'points') choose('points'); else pick(); }
    else if (k === 'enter' && pen.length) finish(); else if (k === 'enter' && mode === 'select' && subs) choose('points'); else if (KEYS[k] && !e.altKey) choose(KEYS[k]); else if (k === ' ') space.current = true;
    else if (way && many.length) { const [dx, dy] = way.map((v) => v / view.k); change(on.size && subs ? { subs: movePoints(subs, on, ...inside(mine, dx, dy)) } : many.map((el) => moved(el, inside(toPage(el), dx, dy), inside(toPage(el.parentElement), dx, dy))), 'nudge'); }
    else return; e.preventDefault(); e.stopPropagation();
  };

  /* ---- colours ---- */
  const used = useMemo(() => [...code.matchAll(/(?:fill|stroke|color)\s*[:=]\s*["']?\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\b/gi)].map((m) => m[1]), [code]);
  const paint = (to: Record<string, string>, tag: string) => {
    if (!many.length) return; const mineOnly = mode === 'select' && on.size && subs ? subs.filter((_, s) => on.has(id(s, 0))) : [], rest = subs && mineOnly.length ? subs.filter((u) => !mineOnly.includes(u)) : [];
    if (!rest.length) return change({ paint: to }, `${tag}${picks}`);
    // An island with a look of its own becomes a shape of its own.
    let n = 0; edit((r, list) => { const el = list[sel], twin = el.cloneNode(true) as Element; twin.removeAttribute('id'); apply(el, { subs: rest }); el.after('\n  ', twin); n = all(r).indexOf(apply(twin, { subs: mineOnly, paint: to })); });
    typed.current = { tag: `${tag}${n}`, at: performance.now() }; setPicks([n]); setOn(NONE);
  };
  const setPaint = (k: 'fill' | 'stroke', v: string) => {
    setInk((i) => ({ ...i, [k]: v }));
    paint({ [k]: v, ...(k === 'stroke' && v !== 'none' && !(now.stroke !== 'none' && now.width) && { 'stroke-width': `${ink.width}` }) }, k);
  };
  const swatch = (k: 'fill' | 'stroke', label: string) => {
    const none = now[k] === 'none', other = !none && !/^(rgb|#)/.test(now[k]), value = none ? 'none' : now[k].startsWith('#') ? now[k] : hex(now[k]);
    return <Color className={`vec-ink is-${k}`} label={label} value={value} none used={used} paint={other ? 'conic-gradient(#3fc8ff, #ff4a4a, #f2aa00, #3fc557, #3fc8ff)' : undefined} onChange={(v) => setPaint(k, v)} />;
  };
  const button = (label: string, icon: React.ReactNode, act: () => void, more: React.ButtonHTMLAttributes<HTMLButtonElement> = {}) => <button type="button" aria-label={label} data-tip={label} onClick={act} {...more}>{icon}</button>;
  const TOOLS: [Mode, string, React.ReactNode][] = [['select', t('svg.select'), <IconPointer />], ['hand', t('studio.t_hand'), <IconHandStop />], ['points', t('studio.t_nodes'), <IconVectorBezier2 />], ['pen', t('studio.t_pen'), <IconBallpen />], ['draw', t('studio.t_pencil'), <IconScribble />], ['line', t('studio.t_line'), <IconLine />], ['rect', t('studio.t_rect'), <IconSquare />], ['ellipse', t('studio.t_ellipse'), <IconCircle />]];

  const file = (called: string) => new File([code], `${called}.svg`, { type: 'image/svg+xml' });
  const rename = (to: string) => {
    if (!(owner instanceof File)) { titles.set(owner, to); redraw((n) => n + 1); return; }
    // The renamed file goes on with the same edits.
    const next = intake!.rename(owner, to); drafts.set(next, hist); names.set(next, keyOf(owner));
  };
  /** Puts the drawing with the attached files, next to the one it was made from. */
  const keep = () => {
    if (owner instanceof File) { const m = /^(.*-edited)(?:-(\d+))?$/.exec(name); return intake!.add([file(m ? `${m[1]}-${+(m[2] ?? 1) + 1}` : `${name}-edited`)]); }
    intake!.add([file(name)]); drafts.delete(owner); titles.delete(owner); // the next empty drawing starts afresh
  };
  const openTab = (to: 'canvas' | 'code') => { if (to === 'canvas' && caret.current >= 0) { const n = elementAt(code, caret.current); if (isShape(live.current[n]) || (root && isShape(all(root)[n]))) pick(n); caret.current = -1; } if (to === 'code' && pen.length) finish(); setTab(to); };
  const X = (x: number) => (x - view.x) * view.k, Y = (y: number) => (y - view.y) * view.k, onScreen = (pts: Pt[]) => mapSubs([{ closed: false, pts }], new DOMMatrix([view.k, 0, 0, view.k, -view.x * view.k, -view.y * view.k]));
  const drawing = pen.length ? onScreen(hover && !drag.current ? [...pen, { x: hover[0], y: hover[1] }] : pen) : undefined;
  const lit = (() => { const el = over && over.n >= 0 && !drag.current ? there(over.n) : undefined; if (!el || over!.seg) return; const m = onView.multiply(toPage(el) ?? new DOMMatrix()), s = subsOf(el); if (s) return toD(mapSubs(over!.isle ? s.filter((_, i) => over!.isle!.includes(i)) : s, m)); try { const b = el.getBBox(); return toD(mapSubs([{ closed: true, pts: [{ x: b.x, y: b.y }, { x: b.x + b.width, y: b.y }, { x: b.x + b.width, y: b.y + b.height }, { x: b.x, y: b.y + b.height }] }], m)); } catch { /* not drawn */ } })();
  const lineAt = (s: number, i: number) => { const u = seen?.[s], p = u?.pts[i], q = u?.pts[(i + 1) % u.pts.length]; return p && q ? toD([{ closed: false, pts: [p, q] }]) : undefined; };
  const thick = mode === 'points' && on.size > 1 ? (seen ?? []).flatMap((u, s) => u.pts.flatMap((_, i) => (on.has(id(s, i)) && (u.closed || i < u.pts.length - 1) && on.has(id(s, (i + 1) % u.pts.length)) && (on.size > 2 || picked) ? [lineAt(s, i)] : []))).join('') : '';
  const isleLine = mode === 'select' && on.size && seen ? toD(seen.filter((_, s) => on.has(id(s, 0)))) : '';
  const rest = others.flatMap(({ pts }) => pts.map((p) => (p.x > -9 && p.y > -9 && p.x < size.w + 9 && p.y < size.h + 9 ? `M${r3(p.x)} ${r3(p.y)}h0` : ''))).join('');
  const handles = mode === 'points' && seen ? [...on].flatMap((at) => { const [s, i] = at.split(':').map(Number), p = seen[s]?.pts[i]; return p ? (['i', 'o'] as const).flatMap((side) => { const x = side === 'i' ? p.ix : p.ox, y = side === 'i' ? p.iy : p.oy; return x !== undefined && Math.hypot(x - p.x, y! - p.y) > 3 ? <g key={at + side}><line x1={p.x} y1={p.y} x2={x} y2={y} /><circle className="vec-handle" cx={x} cy={y} r="5" /></g> : []; }) : []; }) : null;
  const dot = (p: Pt, k: string, picked = false) => (p.ix !== undefined || p.ox !== undefined ? <circle key={k} className={`vec-dot${picked ? ' is-on' : ''}`} cx={p.x} cy={p.y} r="5.5" /> : <rect key={k} className={`vec-dot${picked ? ' is-on' : ''}`} x={p.x - 5} y={p.y - 5} width="10" height="10" rx="2.5" />);

  return (
    <div className="vec">
      <div className="vec-top">
        <div className="vec-tabs" role="tablist">{([['canvas', t('svg.canvas'), <IconVector size={18} />], ['code', t('svg.code'), <IconCode size={18} />]] as const).map(([k, label, icon]) => <button key={k} type="button" role="tab" aria-label={label} aria-selected={tab === k} disabled={k === 'canvas' && !!bad} onClick={() => openTab(k)}>{icon}<span>{label}</span></button>)}</div>
        <Name key={name} value={name} label={t('studio.rename')} onRename={rename} />
        {button(t('studio.undo'), <IconArrowBackUp />, () => step(true), { disabled: !hist.past.length })}
        {button(t('studio.redo'), <IconArrowForwardUp />, () => step(false), { disabled: !hist.next.length })}
        {tab === 'code' && button(t('common.copy'), <IconCopy />, () => copyToClipboard(code))}
        {intake && button(t('svg.keep'), <IconFilePlus />, keep, { disabled: !!bad })}
        <button type="button" className="vec-save" aria-label={t('common.download', { name: 'SVG' })} disabled={!!bad} onClick={() => triggerDownload(file(name), `${name}.svg`)}><IconDownload size={18} /><span>{t('common.download', { name: 'SVG' })}</span></button>
      </div>
      {tab === 'code' ? <>
        <CodeView code={code} label={t('svg.code')} bad={!!bad} mark={sel > 0 ? tagAt(code, sel) : undefined} onCode={(c) => commit(c, 'type')} onCaret={(at) => { caret.current = at; }} />
        {!!bad && <p className="vec-bad" role="status">{t('svg.bad', { line: bad })}</p>}
      </> : (
        <div className="vec-stage">
          <div ref={area} className={`vec-area is-${mode}`} tabIndex={0} role="application" aria-label={t('svg.canvas')} style={{ cursor: over?.cursor, backgroundPosition: `${X(box.x)}px ${Y(box.y)}px` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => { setHover(undefined); setOver(undefined); }} onContextMenu={(e) => e.preventDefault()} onKeyDown={key} onKeyUp={(e) => { if (e.key === ' ') space.current = false; }} onBlur={() => { space.current = false; delete area.current?.dataset.clicked; }}>
            <div className="vec-paper" style={{ left: X(box.x), top: Y(box.y), width: box.w * view.k, height: box.h * view.k }} />
            <div ref={host} className="vec-host" />
            <svg className="vec-over" aria-hidden>
              <pattern id="vec-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M1.25 0V4.5" /></pattern>
              {seen && mode !== 'select' && <><path className="vec-halo" d={toD(seen)} /><path className="vec-line" d={toD(seen)} /></>}
              {lit && <><path className="vec-halo" d={lit} /><path key={lit} className="vec-lit" d={lit} /></>}
              {thick && <path className="vec-thick" d={thick} />}{over?.seg && mode === 'points' && !drag.current && <path className="vec-thick is-over" d={lineAt(...over.seg)} />}
              {isleLine && <path className="vec-line" d={isleLine} />}
              {spots && <><polygon className="vec-halo" points={spots.grips.slice(0, 4).map((p) => `${p.x},${p.y}`).join(' ')} /><polygon className="vec-line" points={spots.grips.slice(0, 4).map((p) => `${p.x},${p.y}`).join(' ')} /><line className="vec-line" x1={spots.top.x} y1={spots.top.y} x2={spots.knob.x} y2={spots.knob.y} /><circle className="vec-dot" cx={spots.knob.x} cy={spots.knob.y} r="6" />{spots.grips.map((p, i) => (i < 4 || (i % 2 ? spots.h : spots.w) > 56 ? <rect key={i} className="vec-dot" x={p.x - 5} y={p.y - 5} width="10" height="10" rx="2.5" /> : null))}</>}
              {rest && <><path className="vec-rest" d={rest} /><path className="vec-rest is-in" d={rest} /></>}
              {mode === 'points' && seen?.flatMap((u, s) => u.pts.map((p, i) => (p.x > -9 && p.y > -9 && p.x < size.w + 9 && p.y < size.h + 9 ? dot(p, id(s, i), on.has(id(s, i))) : null)))}{handles}
              {drawing && <><path className="vec-halo" d={toD(drawing)} /><path className="vec-line" d={toD(drawing)} />{drawing[0].pts.slice(0, pen.length).map((p, i) => dot(p, `${i}`, i === pen.length - 1))}</>}
              {trail.length > 1 && <polyline className="vec-line" points={trail.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} />}
              {band && <rect className="vec-band" x={X(band.x)} y={Y(band.y)} width={band.w * view.k} height={band.h * view.k} />}
              {shape && (mode === 'line' ? <line className="vec-line" x1={X(shape.x)} y1={Y(shape.y)} x2={X(shape.x + shape.w)} y2={Y(shape.y + shape.h)} /> : mode === 'ellipse' ? <ellipse className="vec-line" cx={X(shape.x + shape.w / 2)} cy={Y(shape.y + shape.h / 2)} rx={Math.abs(shape.w / 2) * view.k} ry={Math.abs(shape.h / 2) * view.k} /> : <rect className="vec-line" x={X(Math.min(shape.x, shape.x + shape.w))} y={Y(Math.min(shape.y, shape.y + shape.h))} width={Math.abs(shape.w) * view.k} height={Math.abs(shape.h) * view.k} />)}
            </svg>
          </div>
          <div className="vec-bar vec-look">
            {swatch('fill', t('studio.fill'))}{swatch('stroke', t('studio.stroke'))}
            <input className="vec-width" type="number" min="0" step="any" aria-label={t('studio.width')} data-tip={t('studio.width')} value={r3(now.width)} onChange={(e) => { const w = Math.max(0, +e.target.value || 0); setInk((i) => ({ ...i, width: w })); paint({ 'stroke-width': `${w}` }, 'width'); }} />
          </div>
          {(pen.length > 1 || many.length > 0) && <div className="vec-bar vec-acts">
            {pen.length > 1 ? button(t('svg.finish'), <IconCheck />, () => finish()) : <>
              {mode === 'points' && !!subs?.length && <>{button(t('svg.addPoint'), <IconPlus />, addPoint)}{on.size > 0 && button(t(subs && isRound(subs, on) ? 'svg.corner' : 'svg.round'), <IconVectorSpline />, () => round())}</>}
              {button(t('studio.delete'), <IconTrash />, remove)}</>}
          </div>}
          <div className="vec-bar vec-tools" role="toolbar" aria-label={t('studio.tools')}>{TOOLS.map(([m, label, icon]) => <React.Fragment key={m}>{button(label, icon, () => choose(m), { 'aria-pressed': mode === m })}</React.Fragment>)}<i />{button(t('svg.fit'), <IconMaximize />, fit)}</div>
        </div>
      )}
    </div>
  );
};

/** A light vector editor: shapes and their points on an endless canvas, and the same drawing as code. */
export const SvgEditorTool: React.FC<ToolContextProps> = ({ attachedFiles, attachedText, preset }) => {
  const file = attachedFiles[0], owner = file ?? blank;
  const [src, setSrc] = useState<{ of: object; code: string }>();
  useEffect(() => { let off = false; if (file) void file.text().then((code) => { if (!off) setSrc({ of: file, code }); }); else setSrc({ of: blank, code: /<svg[\s>]/i.test(attachedText) ? attachedText : EMPTY }); return () => { off = true; }; }, [file]);
  return (
    <div className="vec-wrap">
      {src && keyOf(src.of) === keyOf(owner) && <Editor key={keyOf(owner)} owner={owner} start={src.code} first={preset?.mode as Mode ?? 'points'} />}
    </div>
  );
};
