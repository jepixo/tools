import React, { useLayoutEffect, useRef, useState } from 'react';
import { IconArrowAutofitHeight, IconChevronLeft, IconChevronRight, IconEaseInOut, IconLine, IconLink, IconLinkOff, IconMathFunction, IconStairs, IconTrash, IconVectorBezier2, IconZoomScan } from '@tabler/icons-react';
import { cx } from '../../ui';
import { IconButton, Pick, Playhead, Ruler, Zoom, clamp, widest, type Clock } from './kit';
import { carried, openMenu, type Acts } from './Ctx';
import { FnButton, KINDS, fresh } from './functions';
import { SAME, downOf, intoOf, keyNear, outOf, putKey, run, upOf, upTo, valueAt, type Fn, type Handle, type How, type Key, type Lane } from './keys';
import { Pop, type PaneProps } from './panes';
import './curves.css';

/** The little diamond beside a slider: a point here, points elsewhere, or none. */
export interface Dot { here: boolean; any: boolean; toggle: () => void; prev?: () => void; next?: () => void }
export const KeyDot: React.FC<{ dot: Dot; name: string }> = ({ dot, name }) => (
  <span className={cx('kf-dot', dot.any && 'has', dot.here && 'is-here')}>
    {dot.any && <button type="button" aria-label={`${name}: point before`} disabled={!dot.prev} onClick={dot.prev}><IconChevronLeft size={13} stroke={2.6} /></button>}
    <button type="button" aria-label={`${name}: ${dot.here ? 'remove this point' : 'add a point here'}`} aria-pressed={dot.here} data-tip={dot.here ? 'Remove this point' : dot.any ? 'Add a point here' : 'Change over time'} onClick={dot.toggle}><i /></button>
    {dot.any && <button type="button" aria-label={`${name}: point after`} disabled={!dot.next} onClick={dot.next}><IconChevronRight size={13} stroke={2.6} /></button>}
  </span>
);
export const dotOf = (keys: Key[] | undefined, t: number, value: number, how: How, put: (k: Key[] | undefined, last?: number) => void, go: (t: number) => void): Dot => {
  const here = keyNear(keys, t), l = keys ?? [], prev = [...l].reverse().find((k) => k.t < t - SAME), next = l.find((k) => k.t > t + SAME);
  return { here: !!here, any: l.length > 0, toggle: () => { if (!here) put(putKey(l, t, value, how)); else { const rest = l.filter((k) => k !== here); put(rest.length ? rest : undefined, here.v); } }, prev: prev && (() => go(prev.t)), next: next && (() => go(next.t)) };
};

export interface CurvesProps extends PaneProps { lanes: Lane[]; how: How; total: number; clock: Clock; playing: boolean; theme: string; compact: boolean; empty: string; put: (lane: Lane, keys: Key[] | undefined, tag?: string) => void; putFns: (lane: Lane, fns: Fn[] | undefined, tag?: string) => void; seek: (t: number) => void }
const SIDE = 168, PAD = 14, WIDE = 470;
const laneOf = (p: CurvesProps) => p.lanes.find((l) => l.id === p.opt.lane) ?? p.lanes.find((l) => l.keys.length || l.fns.length) ?? p.lanes[0];
const fitOf = (p: CurvesProps) => clamp((p.w - (p.w >= WIDE ? SIDE : 0) - PAD * 2 - 12) / Math.max(1, p.total), widest(p.total, 2), 600);
const zoomOf = (p: CurvesProps) => (p.opt.pps as number) ?? fitOf(p);
const pickedOf = (p: CurvesProps, lane: Lane) => { const l = (p.opt.points as number[] | undefined) ?? []; return lane.keys.filter((k) => l.includes(k.t)); };

const List: React.FC<{ p: CurvesProps; now?: Lane; onPick: (id: string) => void }> = ({ p, now, onPick }) => {
  const groups = [...new Set(p.lanes.map((l) => l.group ?? ''))];
  return <>{groups.map((g) => <React.Fragment key={g}>{g && <h4>{g}</h4>}{p.lanes.filter((l) => (l.group ?? '') === g).map((l) => <button key={l.id} type="button" className="kf-lane" aria-pressed={l === now} style={{ '--c': l.hue ?? 'var(--hue)' } as React.CSSProperties} onClick={() => onPick(l.id)}><i className={cx(l.keys.length > 0 && 'has')} /><span>{l.name}</span>{l.fns.some((f) => !f.off) && <IconMathFunction size={14} stroke={2.4} />}</button>)}</React.Fragment>)}</>;
};

export type Ease = { name: string; how: How; b?: [number, number, number, number] };
export const EASES: Ease[] = [
  { name: 'Straight', how: 'line' }, { name: 'Smooth', how: 'smooth' }, { name: 'Hold', how: 'hold' }, { name: 'Slow start', how: 'free', b: [0.55, 0, 1, 1] }, { name: 'Slow end', how: 'free', b: [0, 0, 0.45, 1] }, { name: 'Strong', how: 'free', b: [0.8, 0, 0.2, 1] },
  { name: 'Overshoot', how: 'free', b: [0.3, 1.5, 0.6, 1] }, { name: 'Wind up', how: 'free', b: [0.4, 0, 0.7, -0.5] }, { name: 'Bounce', how: 'bounce' }, { name: 'Spring', how: 'spring' },
];
const UNIT = { min: 0, max: 1 };
/** Gives points a way to the next one. Handles are set to match, so a preset can be changed by hand afterwards. */
export const eased = (lane: Lane, which: Key[], e: Ease): Key[] => {
  const l = lane.keys.map((k) => ({ ...k })); lane.keys.forEach((k, i) => {
    if (!which.includes(k)) return; const a = l[i], b = l[i + 1]; a.how = e.how; a.bend = undefined; if (e.how !== 'free' || !b) return;
    const [x1, y1, x2, y2] = e.b ?? [1 / 3, 0, 2 / 3, 1], len = b.t - a.t, up = upTo(lane, b.v) - upTo(lane, a.v); a.out = [x1 * len, y1 * up]; b.into = [(x2 - 1) * len, (y2 - 1) * up]; if (e.b) { a.loose = true; b.loose = true; }
  }); return l;
};
const Look: React.FC<{ e: Ease }> = ({ e }) => {
  const b = e.b ?? [1 / 3, 0, 2 / 3, 1], keys: Key[] = [{ t: 0, v: 0.2, how: e.how, out: [b[0], b[1] * 0.6] }, { t: 1, v: 0.8, into: [b[2] - 1, (b[3] - 1) * 0.6] }];
  return <svg viewBox="0 0 44 30" width={44} height={30} aria-hidden><path d={Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${3 + i * 0.95} ${29 - (i === 40 ? 0.8 : valueAt(keys, i / 40, UNIT)) * 28}`).join('')} /></svg>;
};

export const CurvesHead: React.FC<CurvesProps> = (p) => {
  const lane = laneOf(p); if (!lane) return null;
  const sel = pickedOf(p, lane), which = sel.length ? sel : lane.keys, some = which.filter((k) => k !== lane.keys.at(-1)), hows = new Set(some.map((k) => k.how ?? 'line')), how = hows.size === 1 ? [...hows][0] : undefined, ease = (e: Ease) => p.put(lane, eased(lane, which, e));
  const handled = sel.filter((k) => { const i = lane.keys.indexOf(k); return i > 0 && k.how === 'free' && lane.keys[i - 1].how === 'free' && i < lane.keys.length - 1; }), loose = handled.some((k) => k.loose);
  return <>
    {p.w < WIDE && <Pop tip="What to change" className="kf-which" button={<b>{lane.name}</b>}>{(shut) => <List p={p} now={lane} onPick={(id) => { shut(); p.set({ lane: id, points: [] }); }} />}</Pop>}
    <Pick<How> label="Way to the next point" value={how} items={[{ value: 'line', label: <IconLine size={16} />, tip: 'Straight, or bent by its middle handle' }, { value: 'free', label: <IconVectorBezier2 size={16} />, tip: 'Free handles' }, { value: 'hold', label: <IconStairs size={16} />, tip: 'Hold, then jump' }]} onChange={(h) => { if (lane.keys.length) ease({ name: '', how: h }); }} />
    <Pop tip="Easing" className="kf-ease-b" button={<IconEaseInOut size={17} />}>{(shut) => <div className="kf-eases">{EASES.map((e) => <button key={e.name} type="button" disabled={!some.length} onClick={() => { ease(e); shut(); }}><Look e={e} />{e.name}</button>)}</div>}</Pop>
    <FnButton label="Functions" name={lane.name} span={lane} points={lane.keys.length} fns={lane.fns} at={lane.of(lane.from)} onChange={(l, tag) => p.putFns(lane, l, tag)} />
    {handled.length > 0 && <IconButton tip={loose ? 'Turn both handles together' : 'Turn each handle on its own'} on={loose} onClick={() => p.put(lane, lane.keys.map((k) => (handled.includes(k) ? { ...k, loose: !loose } : k)))}>{loose ? <IconLinkOff size={17} /> : <IconLink size={17} />}</IconButton>}
    <IconButton tip={sel.length > 1 ? `Remove ${sel.length} points` : 'Remove this point'} disabled={!sel.length} onClick={() => drop(p, lane, sel)}><IconTrash size={17} /></IconButton>
    <button type="button" className="ms-chip kf-clear" disabled={!lane.keys.length} onClick={() => p.put(lane, undefined)}>Clear</button>
    <span className="is-end" /><IconButton tip="Fill the height" on={p.opt.tight !== false} onClick={() => p.set({ tight: p.opt.tight === false })}><IconArrowAutofitHeight size={17} /></IconButton><Zoom pps={zoomOf(p)} min={widest(p.total, 2)} max={600} label="Zoom" onChange={(pps) => p.set({ pps })} /><IconButton tip="Show it all" onClick={() => p.set({ pps: undefined })}><IconZoomScan size={17} /></IconButton>
  </>;
};
const drop = (p: CurvesProps, lane: Lane, l: Key[]) => { const rest = lane.keys.filter((x) => !l.includes(x)); p.set({ points: [] }); p.put(lane, rest.length ? rest : undefined); };
/** Copied points, as places on the slider, so they fit any other one. */
let copied: { t: number; up: number; key: Key }[] = [];
const follow = (e: React.PointerEvent, move: (ev: PointerEvent) => void, done?: () => void) => {
  const id = e.pointerId, on = (ev: PointerEvent) => { if (ev.pointerId === id) move(ev); }, end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', on); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); done?.(); };
  window.addEventListener('pointermove', on); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
};

/** Points on a line. Press the line to add one, drag it, right-click for more. The way between two bends by its middle, or by the two handles of its ends. */
export const CurvesBody: React.FC<CurvesProps> = (p) => {
  const lane = laneOf(p), box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), live = useRef(p), held = useRef<[number, number] | null>(null), [frame, setFrame] = useState<{ x: number; y: number; w: number; h: number } | null>(null), [seen, setSeen] = useState(0), none = !lane; live.current = p;
  useLayoutEffect(() => { const el = box.current; if (!el) return; const on = () => setSeen(Math.floor(el.scrollLeft / 200)); on(); el.addEventListener('scroll', on, { passive: true }); return () => el.removeEventListener('scroll', on); }, [none]);
  if (!lane) return <p className="ms-note kf-empty">{p.empty}</p>;
  const side = p.w >= WIDE ? SIDE : 0, pps = zoomOf(p), room = p.w - side, width = Math.max(room, PAD * 2 + p.total * pps), h = Math.max(30, p.h - 30), top = 12, tall = h - 24, sel = pickedOf(p, lane);
  const real = (l: Lane, t: number) => run(l.keys, l.fns, l.base, t, l), moving = (l: Lane) => l.fns.some((f) => !f.off);
  const view = (): [number, number] => {
    if (held.current) return held.current; if (p.opt.tight === false || !(lane.to > lane.from)) return [0, 1]; const all = lane.keys.map((k) => upOf(lane, k.v)); for (let i = 0; i <= 160; i++) all.push(upOf(lane, real(lane, lane.of(lane.from + ((lane.to - lane.from) * i) / 160))));
    lane.keys.forEach((k, i) => { const b = lane.keys[i + 1]; if (b && k.how === 'free') all.push(upTo(lane, k.v) + outOf(k, b)[1], upTo(lane, b.v) + intoOf(k, b)[1]); }); const a = Math.min(...all), b = Math.max(...all), wide = lane.max - lane.min, more = Math.max(Math.min(0.01, 1 / wide), (b - a) * 0.14); /* A value that does not move yet needs room to be moved: all there is, or a stretch around it where that would be thousands. */ if (b - a < Math.min(0.004, 0.05 / wide)) { if (!(wide > 200)) return [-0.04, 1.04]; const room = Math.max(5, Math.abs(lane.min + ((a + b) / 2) * wide) * 0.5) / wide; return [a - room, b + room]; } return [a - more, b + more];
  };
  const [lo, hi] = view(), Yp = (u: number) => top + (1 - (u - lo) / (hi - lo)) * tall, X = (t: number) => PAD + lane.at(t) * pps, Y = (l: Lane, v: number) => Yp(upOf(l, v)), P = (y: number) => lo + (1 - (y - top) / tall) * (hi - lo);
  const line = (l: Lane) => {
    if (!l.keys.length) return `M${PAD + l.from * pps} ${Y(l, l.base)}H${PAD + l.to * pps}`; const x = (t: number) => PAD + l.at(t) * pps, f = l.keys[0], e = l.keys.at(-1)!; let d = `M${Math.min(x(f.t), PAD + l.from * pps)} ${Y(l, f.v)}H${x(f.t)}`;
    l.keys.slice(0, -1).forEach((a, i) => { const b = l.keys[i + 1]; if (a.how === 'hold') d += `H${x(b.t)}V${Y(l, b.v)}`; else { const curved = (a.how && a.how !== 'line') || a.bend || l.whole, n = curved ? clamp(Math.ceil((x(b.t) - x(a.t)) / 4), 12, 240) : 1; for (let j = 1; j <= n; j++) { const t = a.t + ((b.t - a.t) * j) / n; d += `L${x(t).toFixed(2)} ${Y(l, j === n ? b.v : valueAt(l.keys, t, l)).toFixed(2)}`; } } });
    return `${d}H${Math.max(x(e.t), PAD + l.to * pps)}`;
  };
  // With functions on, what really comes out, for the part that is on screen.
  const out = (l: Lane) => { const a = Math.max(PAD + l.from * pps, seen * 200 - 100), b = Math.min(PAD + l.to * pps, seen * 200 + room + 300); let d = ''; for (let x = a; x <= b; x += 1.5) d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${Y(l, real(l, l.of((x - PAD) / pps))).toFixed(2)}`; return d; };
  const spot = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const limit = (s: number) => clamp(s, lane.from, Math.max(lane.from, lane.to)), hold = () => { held.current = [lo, hi]; }, free = () => { held.current = null; live.current.set({}); };
  const drag = (e: React.PointerEvent, k: Key, keys: Key[], was: Key[]) => {
    e.preventDefault(); e.stopPropagation(); svg.current!.focus({ preventScroll: true });
    if (e.shiftKey && lane.keys.includes(k)) { p.set({ lane: lane.id, points: (was.includes(k) ? was.filter((x) => x !== k) : [...was, k]).map((x) => x.t) }); return; }
    const many = was.includes(k) ? was : [k], rest = keys.filter((x) => !many.includes(x)), from = spot(e), tag = `key${Date.now()}`, s0 = lane.at(k.t), times = many.map((x) => lane.at(x.t)), a = lane.from - Math.min(...times), b = lane.to - Math.max(...times); let far = false; p.set({ lane: lane.id, points: many.map((x) => x.t) }); hold();
    follow(e, (ev) => {
      const at = spot(ev); let dx = at.x - from.x, dy = at.y - from.y; if (!far && Math.hypot(dx, dy) < 3) return; far = true; carried(); if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      let ds = dx / pps; if (dx && Math.abs(s0 + ds - p.clock.t) * pps < 6) ds = p.clock.t - s0; ds = clamp(ds, Math.min(0, a), Math.max(0, b)); const du = (-dy / tall) * (hi - lo);
      const next = many.map((x) => ({ ...x, t: ds ? lane.of(limit(lane.at(x.t) + ds)) : x.t, v: dy ? downOf(lane, upOf(lane, x.v) + du) : x.v }));
      // A point dropped on another one takes its place.
      live.current.put(lane, [...rest.filter((o) => !next.some((n) => Math.abs(n.t - o.t) < SAME)), ...next].sort((m, n) => m.t - n.t), tag); live.current.set({ points: next.map((x) => x.t) });
    }, free);
  };
  const add = (e: React.PointerEvent | React.MouseEvent) => { const at = spot(e), t = lane.of(limit((at.x - PAD) / pps)), near = keyNear(lane.keys, t); if (near) return { k: near, keys: lane.keys }; const v = downOf(lane, P(at.y)), had = lane.keys.filter((k) => k.t < t).at(-1), keys = putKey(lane.keys, t, v, had?.how ?? p.how), k = keyNear(keys, t)!; p.put(lane, keys); p.set({ lane: lane.id, points: [t] }); return { k, keys }; };
  const copy = (l: Key[]) => { copied = l.map((k) => ({ t: k.t - l[0].t, up: upOf(lane, k.v), key: k })); };
  const paste = (t0: number) => { const end = lane.of(lane.to), next = copied.map((c) => ({ ...c.key, t: t0 + c.t, v: downOf(lane, c.up) })).filter((k) => k.t <= end + SAME); p.put(lane, [...lane.keys.filter((o) => !next.some((n) => Math.abs(n.t - o.t) < SAME)), ...next].sort((a, b) => a.t - b.t)); p.set({ lane: lane.id, points: next.map((k) => k.t) }); };
  const all = () => p.set({ lane: lane.id, points: lane.keys.map((k) => k.t) });
  const pointMenu = (k: Key): Acts => { const l = sel.includes(k) ? sel : [k], last = l.every((x) => x === lane.keys.at(-1)); return [{ name: 'Easing', off: last, more: () => EASES.map((x) => ({ name: x.name, icon: <Look e={x} />, run: () => p.put(lane, eased(lane, l, x)) })) }, k.how === 'free' && { name: 'Handles turn on their own', on: !!k.loose, run: () => p.put(lane, lane.keys.map((x) => (l.includes(x) ? { ...x, loose: !k.loose } : x))) }, { name: 'Go there', run: () => p.seek(lane.at(k.t)) }, null, { name: 'Copy', keys: 'Ctrl C', run: () => copy(l) }, { name: 'Pick all points', keys: 'Ctrl A', run: all }, { name: l.length > 1 ? `Remove ${l.length} points` : 'Remove', keys: 'Del', bad: true, run: () => drop(p, lane, l) }]; };
  const bareMenu = (e: React.MouseEvent): Acts => { const at = spot(e), t = lane.of(limit((at.x - PAD) / pps)); return [{ name: 'Add a point here', run: () => { const had = lane.keys.filter((k) => k.t < t).at(-1); p.put(lane, putKey(lane.keys, t, downOf(lane, P(at.y)), had?.how ?? p.how)); p.set({ lane: lane.id, points: [t] }); } }, { name: 'Paste here', off: !copied.length, run: () => paste(t) }, { name: 'Pick all points', keys: 'Ctrl A', off: !lane.keys.length, run: all }, null, { name: 'Add a function', more: () => KINDS.map((k) => ({ name: k.name, off: k.kind === 'loop' && lane.fns.some((f) => f.kind === 'loop'), run: () => p.putFns(lane, [...lane.fns, fresh(k.kind, lane.of(lane.from))]) })) }, { name: 'Remove its functions', off: !lane.fns.length, run: () => p.putFns(lane, undefined) }, { name: 'Show it all', run: () => p.set({ pps: undefined }) }, { name: 'Remove all points', bad: true, off: !lane.keys.length, run: () => p.put(lane, undefined) }]; };
  const bend = (e: React.PointerEvent, k: Key) => { e.preventDefault(); e.stopPropagation(); const y0 = e.clientY, was = k.bend ?? 0, up = lane.keys[lane.keys.indexOf(k) + 1].v > k.v ? 1 : -1, tag = `bend${Date.now()}`; hold(); follow(e, (ev) => { const b = clamp(was + ((ev.clientY - y0) / Math.max(60, tall)) * 2 * up, -1, 1); live.current.put(lane, lane.keys.map((x) => (x === k ? { ...x, bend: Math.abs(b) < 0.04 ? undefined : b } : x)), tag); }, free); };
  const pull = (e: React.PointerEvent, k: Key, which: 'out' | 'into') => {
    e.preventDefault(); e.stopPropagation(); svg.current!.focus({ preventScroll: true }); const i = lane.keys.indexOf(k), before = lane.keys[i - 1], after = lane.keys[i + 1], tag = `pull${Date.now()}`, u = upOf(lane, k.v), pxT = Math.abs(lane.at(k.t + 1) - lane.at(k.t)) * pps, pxU = tall / (hi - lo); hold();
    const twin = which === 'out' ? before?.how === 'free' && intoOf(before, k) : k.how === 'free' && after && outOf(k, after), size = twin ? Math.hypot(twin[0] * pxT, twin[1] * pxU) : 0;
    follow(e, (ev) => {
      const at = spot(ev), room = which === 'out' ? after.t - k.t : k.t - before.t, dt = clamp((at.x - X(k.t)) / pxT, which === 'out' ? 0 : -room, which === 'out' ? room : 0); let du = clamp(P(at.y), Math.min(lo, -0.3), Math.max(hi, 1.3)) - u; if (ev.shiftKey) du = 0; const mine: Handle = [dt, du], loose = k.loose || ev.altKey;
      const patch: Partial<Key> = { [which]: mine }; if (ev.altKey) patch.loose = true;
      if (!loose && twin) { const x = dt * pxT, y = du * pxU, n = Math.hypot(x, y); if (n > 1) patch[which === 'out' ? 'into' : 'out'] = [(-x / n) * size / pxT, (-y / n) * size / pxU]; }
      live.current.put(lane, lane.keys.map((o) => (o === k ? { ...o, ...patch } : o)), tag);
    }, free);
  };
  const lasso = (e: React.PointerEvent) => {
    if (e.button || e.target !== e.currentTarget) return; const plus = e.shiftKey ? sel.map((k) => k.t) : []; if (!e.shiftKey && sel.length) p.set({ points: [] }); if (e.pointerType !== 'mouse') return; const a = spot(e); let on = false;
    follow(e, (ev) => { const b = spot(ev); if (!on && Math.hypot(b.x - a.x, b.y - a.y) < 4) return; on = true; const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(a.x - b.x), t = Math.abs(a.y - b.y); setFrame({ x, y, w, h: t }); live.current.set({ lane: lane.id, points: [...new Set([...plus, ...lane.keys.filter((k) => X(k.t) >= x && X(k.t) <= x + w && Y(lane, k.v) >= y && Y(lane, k.v) <= y + t).map((k) => k.t)])] }); }, () => setFrame(null));
  };
  const press = (e: React.KeyboardEvent) => {
    const cmd = e.ctrlKey || e.metaKey, mine = () => { e.preventDefault(); e.stopPropagation(); }, one = sel[0], key = e.key.toLowerCase();
    if (cmd && key === 'a') { mine(); p.set({ lane: lane.id, points: lane.keys.map((k) => k.t) }); }
    else if (cmd && (key === 'c' || key === 'x') && one) { mine(); copied = sel.map((k) => ({ t: k.t - one.t, up: upOf(lane, k.v), key: k })); if (key === 'x') drop(p, lane, sel); }
    else if (cmd && key === 'v' && copied.length) { mine(); const t0 = lane.of(limit(p.clock.t)), end = lane.of(lane.to), next = copied.map((c) => ({ ...c.key, t: t0 + c.t, v: downOf(lane, c.up) })).filter((k) => k.t <= end + SAME); p.put(lane, [...lane.keys.filter((o) => !next.some((n) => Math.abs(n.t - o.t) < SAME)), ...next].sort((a, b) => a.t - b.t)); p.set({ lane: lane.id, points: next.map((k) => k.t) }); }
    else if (e.key === 'Escape' && one) { mine(); p.set({ points: [] }); }
    else if (cmd || !one) return;
    else if (e.key === 'Delete' || e.key === 'Backspace') { mine(); drop(p, lane, sel); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { mine(); const by = (e.key === 'ArrowUp' ? 1 : -1) * (lane.whole ? 1 / (lane.max - lane.min) : e.shiftKey ? 0.05 : 0.01); p.put(lane, lane.keys.map((k) => (sel.includes(k) ? { ...k, v: downOf(lane, upOf(lane, k.v) + by) } : k)), 'nudge'); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { mine(); const n = lane.keys[lane.keys.indexOf(one) + (e.key === 'ArrowLeft' ? -1 : 1)]; if (n) { p.set({ points: [n.t] }); p.seek(lane.at(n.t)); } }
  };
  const marks = lane.whole && lane.max - lane.min <= 12 ? Array.from({ length: lane.max - lane.min + 1 }, (_, i) => lane.min + i) : (p.opt.tight !== false ? [0.08, 0.5, 0.92] : [0, 0.5, 1]).map((x) => downOf(lane, lo + (hi - lo) * x)), fx = moving(lane), d = line(lane);
  const arm = (k: Key, which: 'out' | 'into', at: Handle) => { const x = X(k.t), y = Y(lane, k.v), x2 = X(k.t + at[0]), y2 = Yp(upOf(lane, k.v) + at[1]); return <g key={`${which}${k.t}`} className="kf-arm" onPointerDown={(e) => { if (!e.button) pull(e, k, which); }} onDoubleClick={(e) => { e.stopPropagation(); p.put(lane, lane.keys.map((o) => (o === k ? { ...o, [which]: undefined } : o))); }}><line x1={x} y1={y} x2={x2} y2={y2} /><circle className="is-hit" cx={x2} cy={y2} r={p.compact ? 18 : 11} /><circle cx={x2} cy={y2} r={4.5} /></g>; };
  return (
    <div className="kf" style={{ '--c': lane.hue ?? 'var(--hue)' } as React.CSSProperties}>
      {side > 0 && <nav className="kf-side" style={{ width: side }} aria-label="Curves"><List p={p} now={lane} onPick={(id) => p.set({ lane: id, points: [] })} /></nav>}
      <div ref={box} className="ms-lines kf-lines"><div className="ms-lines-in" style={{ width }}>
        <div className="ms-row is-ruler"><Ruler scroller={box} pps={pps} pad={PAD} head={0} width={width} theme={p.theme} onSeek={p.seek} /></div>
        <svg ref={svg} width={width} height={h} tabIndex={0} role="group" aria-label={`${lane.name} over time`} onDoubleClick={(e) => { if (e.target === e.currentTarget) add(e); }} onPointerDown={lasso} onContextMenu={(e) => openMenu(e, bareMenu(e), lane.name)} onKeyDown={press}>
          <rect className="kf-in" x={PAD + lane.from * pps} y={0} width={Math.max(0, (lane.to - lane.from) * pps)} height={h} pointerEvents="none" />
          {marks.map((v, i) => <g key={i} className="kf-mark" pointerEvents="none"><line x1={0} x2={width} y1={Y(lane, v)} y2={Y(lane, v)} /><text x={PAD + lane.from * pps + 5} y={Y(lane, v) + (Y(lane, v) < 24 ? 12 : -4)}>{lane.show(v)}</text></g>)}
          {p.lanes.filter((l) => l !== lane && (l.keys.length || moving(l))).map((l) => <path key={l.id} d={moving(l) ? out(l) : line(l)} className="kf-line is-dim" style={{ stroke: l.hue }} pointerEvents="none" />)}
          {fx && <path d={out(lane)} className="kf-line" pointerEvents="none" />}
          <path d={d} className={cx('kf-line', (!lane.keys.length || fx) && 'is-flat', fx && 'is-under')} pointerEvents="none" />
          <path d={d} className="kf-grab" onPointerDown={(e) => { if (e.button) return; if (e.pointerType === 'mouse') { const n = add(e); drag(e, n.k, n.keys, []); } }} onClick={(e) => { if ((e.nativeEvent as PointerEvent).pointerType !== 'mouse') add(e); }} />
          {lane.keys.slice(0, -1).map((k, i) => { const b = lane.keys[i + 1]; if ((k.how ?? 'line') !== 'line' || k.v === b.v || lane.whole || X(b.t) - X(k.t) < 40) return null; const t = (k.t + b.t) / 2, y = Y(lane, valueAt(lane.keys, t, lane)); return <g key={`b${k.t}`} className="kf-bend" onPointerDown={(e) => { if (!e.button) bend(e, k); }} onDoubleClick={(e) => { e.stopPropagation(); p.put(lane, lane.keys.map((x) => (x === k ? { ...x, bend: undefined } : x))); }}><circle cx={X(t)} cy={y} r={14} /><circle cx={X(t)} cy={y} r={4} /></g>; })}
          {lane.keys.map((k, i) => { const a = lane.keys[i - 1], b = lane.keys[i + 1], near = sel.length ? sel.includes(k) || (a && sel.includes(a) && sel.length === 1) || (b && sel.includes(b) && sel.length === 1) : false; return near && <React.Fragment key={`h${k.t}`}>{b && k.how === 'free' && arm(k, 'out', outOf(k, b))}{a?.how === 'free' && arm(k, 'into', intoOf(a, k))}</React.Fragment>; })}
          {lane.keys.map((k, i) => <g key={i} className={cx('kf-key', sel.includes(k) && 'is-sel')} transform={`translate(${X(k.t)} ${Y(lane, k.v)})`} onPointerDown={(e) => { if (!e.button) drag(e, k, lane.keys, sel); }} onDoubleClick={(e) => e.stopPropagation()} onContextMenu={(e) => openMenu(e, pointMenu(k), lane.name)}><circle r={p.compact ? 20 : 11} /><rect x={-5.5} y={-5.5} width={11} height={11} rx={2} transform="rotate(45)" />{sel.length === 1 && k === sel[0] && <text y={Y(lane, k.v) < 34 ? 24 : -14} textAnchor={X(k.t) < 50 ? 'start' : X(k.t) > width - 50 ? 'end' : 'middle'}>{lane.show(k.v)}</text>}</g>)}
          {frame && <rect className="kf-frame" x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={3} pointerEvents="none" />}
        </svg>
        {!lane.keys.length && !fx && <p className="kf-hint">{p.compact ? 'Tap' : 'Press'} the line to add a point</p>}
        <Playhead clock={p.clock} scroller={box} pps={pps} pad={PAD} head={0} playing={p.playing} />
      </div></div>
    </div>
  );
};
