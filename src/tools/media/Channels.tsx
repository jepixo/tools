import React, { useRef, useState } from 'react';
import { IconArrowRight, IconChartDots3, IconChevronRight, IconClock, IconCopy, IconEaseInOut, IconMathFunction, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import './channels.css';
import { carried, openMenu, type Acts } from './Ctx';
import { EASES, KeyDot, dotOf, eased } from './curves';
import { SAME, downOf, keyNear, putKey, run, upOf, type How, type Key, type Lane } from './keys';
import { clamp, useClock, type Clock } from './kit';

/** Which rows are unfolded. Rows nobody touched open by themselves when something in them moves. */
export type Folds = Record<string, boolean>;
export type Change = [Lane, Key[] | undefined];
export interface ChannelsProps {
  id: string; lanes: Lane[]; how: How; pps: number; pad: number; head: boolean; clock: Clock; snap: boolean; folds: Folds; setFolds: (f: Folds) => void;
  /** Several curves change as one step. */ put: (list: Change[], tag?: string) => void; turn: (lane: Lane, v: number, tag?: string) => void; seek: (t: number) => void; /** Shows a curve in the graph editor. */ graph?: (lane: Lane) => void; clearFns: (lane: Lane) => void;
}
const lit = (l: Lane) => l.keys.length > 0 || l.fns.length > 0;
type Dot = { lane: Lane; key: Key };
let kept: { lane: string; t: number; up: number; key: Key }[] = [];

/** The value now, to read or to drag. */
export const Now: React.FC<{ p: Pick<ChannelsProps, 'clock' | 'head' | 'how' | 'put' | 'turn' | 'seek'>; lane: Lane }> = ({ p, lane }) => {
  const s = useClock(p.clock), t = lane.of(clamp(s, lane.from, lane.to)), v = run(lane.keys, lane.fns, lane.base, t, lane), from = useRef<{ x: number; up: number; tag: string } | null>(null);
  return <>{lane.fed ? <span className="ch-now is-fed" title={`Driven by ${lane.fed.name}`}>{lane.fed.name}</span> : lane.form ? <span className="ch-now is-form">{lane.show(0)}</span> : <span className="ch-now" data-tip={p.head ? 'Drag to change' : undefined} onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, up: upOf(lane, v), tag: `scrub${Date.now()}` }; }}
    onPointerMove={(e) => { const f = from.current; if (f) p.turn(lane, downOf(lane, clamp(f.up + (e.clientX - f.x) / (e.shiftKey ? 1600 : 260), 0, 1)), f.tag); }} onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}>{lane.show(v)}</span>}
    <KeyDot name={lane.name} dot={dotOf(lane.keys.length ? lane.keys : undefined, t, v, p.how, (keys) => p.put([[lane, keys]]), (x) => p.seek(lane.at(x)))} /></>;
};

/** Every slider of a thing as rows under it, with its points in time, like the layers of After Effects. Points can be dragged, alone or together; one on a folded group moves all that sit there. */
export const Channels: React.FC<ChannelsProps> = (p) => {
  const box = useRef<HTMLDivElement>(null), live = useRef(p), [picked, setPicked] = useState<Set<string>>(new Set()), [frame, setFrame] = useState<{ x: number; y: number; w: number; h: number } | null>(null); live.current = p;
  const X = (s: number) => p.pad + s * p.pps, name = (d: Dot) => `${d.lane.id}@${d.key.t.toFixed(4)}`, all = p.lanes.flatMap((lane) => lane.keys.map((key) => ({ lane, key }))), chosen = all.filter((d) => picked.has(name(d)));
  const change = (l: Dot[], fn: (k: Key, lane: Lane) => Key | null, tag?: string) => { const by = new Map<Lane, Key[]>(); l.forEach((d) => by.set(d.lane, [...(by.get(d.lane) ?? []), d.key])); const out: Change[] = [...by].map(([lane, ks]) => { const next = ks.map((k) => fn(k, lane)).filter((k): k is Key => !!k), rest = lane.keys.filter((k) => !ks.includes(k) && !next.some((n) => Math.abs(n.t - k.t) < SAME)), r = [...rest, ...next].sort((a, b) => a.t - b.t); return [lane, r.length ? r : undefined]; }); live.current.put(out, tag); };
  const drop = (l: Dot[]) => { change(l, () => null); setPicked(new Set()); };
  const drag = (e: React.PointerEvent, here: Dot[]) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); box.current!.focus({ preventScroll: true }); const names = here.map(name), had = names.every((n) => picked.has(n));
    if (e.shiftKey) { setPicked((s) => { const n = new Set(s); names.forEach((x) => (had ? n.delete(x) : n.add(x))); return n; }); return; }
    const many = had ? chosen : here, x0 = e.clientX, id = e.pointerId, tag = `slide${Date.now()}`, s0 = here[0].lane.at(here[0].key.t), a = Math.max(...many.map((d) => d.lane.from - d.lane.at(d.key.t))), b = Math.min(...many.map((d) => d.lane.to - d.lane.at(d.key.t))); if (!had) setPicked(new Set(names)); let far = false;
    const others = all.filter((d) => !many.includes(d)).map((d) => d.lane.at(d.key.t));
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id || (!far && Math.abs(ev.clientX - x0) < 3)) return; far = true; carried(); let ds = (ev.clientX - x0) / p.pps; if (live.current.snap && !ev.altKey) { let best = 6 / p.pps; for (const m of [p.clock.t, ...others]) { const o = m - s0 - (ev.clientX - x0) / p.pps; if (Math.abs(o) < best) { best = Math.abs(o); ds = m - s0; } } } ds = clamp(ds, Math.min(0, a), Math.max(0, b));
      const next = new Set<string>(); change(many, (k, lane) => { const t = lane.of(lane.at(k.t) + ds), n = { ...k, t }; next.add(name({ lane, key: n })); return n; }, tag); setPicked(next);
    };
    const end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); if (!far && ev.type === 'pointerup') { p.seek(s0); setPicked(new Set(names)); } };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  /** A box drawn over the rows picks every point in it. */
  const lasso = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('.ms-head') || e.button || e.pointerType !== 'mouse') return; e.stopPropagation(); e.preventDefault(); const el = box.current!, x0 = e.clientX, y0 = e.clientY, id = e.pointerId, left = el.querySelector('.ms-lane')!.getBoundingClientRect().left, plus = e.shiftKey ? picked : new Set<string>(); let far = false; el.focus({ preventScroll: true });
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id || (!far && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4)) return; far = true; carried(); const r = el.getBoundingClientRect(), x = Math.min(x0, ev.clientX), y = Math.min(y0, ev.clientY), w = Math.abs(ev.clientX - x0), h = Math.abs(ev.clientY - y0), hit = new Set(plus); setFrame({ x: x - r.left, y: y - r.top, w, h }); el.querySelectorAll<HTMLElement>('.ch-key').forEach((k) => { const q = k.getBoundingClientRect(), cx0 = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2; if (cx0 >= x && cx0 <= x + w && cy >= y && cy <= y + h) k.dataset.of!.split('|').forEach((n) => hit.add(n)); }); setPicked(hit); };
    const end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); setFrame(null); if (!far) { setPicked(new Set(plus)); if (ev.type === 'pointerup') p.seek(Math.max(0, (x0 - left - p.pad) / p.pps)); } };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  const copy = (l: Dot[]) => { const first = Math.min(...l.map((d) => d.lane.at(d.key.t))); kept = l.map((d) => ({ lane: d.lane.id.split(':').pop()!, t: d.lane.at(d.key.t) - first, up: upOf(d.lane, d.key.v), key: d.key })); };
  /** Pastes at the playhead, onto the slider of the same name, or onto the row that was asked. */
  const paste = (to?: Lane) => { const by = new Map<Lane, Key[]>(); for (const k of kept) { const lane = to && new Set(kept.map((x) => x.lane)).size === 1 ? to : p.lanes.find((l) => l.id.split(':').pop() === k.lane); if (!lane) continue; const s = p.clock.t + k.t; if (s < lane.from - SAME || s > lane.to + SAME) continue; by.set(lane, [...(by.get(lane) ?? []), { ...k.key, t: lane.of(s), v: downOf(lane, k.up) }]); } if (by.size) p.put([...by].map(([lane, n]) => [lane, [...lane.keys.filter((o) => !n.some((x) => Math.abs(x.t - o.t) < SAME)), ...n].sort((a, b) => a.t - b.t)])); };
  const press = (e: React.KeyboardEvent) => {
    const cmd = e.ctrlKey || e.metaKey, key = e.key.toLowerCase(), does = cmd ? (key === 'a' ? () => setPicked(new Set(all.map(name))) : key === 'c' && chosen.length ? () => copy(chosen) : key === 'x' && chosen.length ? () => { copy(chosen); drop(chosen); } : key === 'v' && kept.length ? () => paste() : undefined)
      : !chosen.length ? undefined : key === 'delete' || key === 'backspace' ? () => drop(chosen) : key === 'escape' ? () => setPicked(new Set()) : undefined; if (does) { e.preventDefault(); e.stopPropagation(); does(); }
  };
  const ease = (l: Dot[], i: number) => { const by = new Map<Lane, Key[]>(); l.forEach((d) => by.set(d.lane, [...(by.get(d.lane) ?? []), d.key])); p.put([...by].map(([lane, ks]) => [lane, eased(lane, ks, EASES[i])])); };
  const onDot = (e: React.MouseEvent, here: Dot[]) => {
    const l = here.every((d) => picked.has(name(d))) ? chosen : here, n = l.length; if (l === here) setPicked(new Set(here.map(name)));
    openMenu(e, [{ name: 'Go here', icon: <IconArrowRight size={17} />, run: () => p.seek(here[0].lane.at(here[0].key.t)) }, !l.every((d) => d.lane.form) && { name: 'Easing', icon: <IconEaseInOut size={17} />, more: () => EASES.map((x, i) => ({ name: x.name, run: () => ease(l, i) })) }, { name: 'Move to the playhead', icon: <IconClock size={17} />, run: () => { const ds = p.clock.t - Math.min(...l.map((d) => d.lane.at(d.key.t))); change(l, (k, lane) => ({ ...k, t: lane.of(clamp(lane.at(k.t) + ds, lane.from, lane.to)) })); } }, { name: 'Copy', keys: 'Ctrl C', icon: <IconCopy size={17} />, run: () => copy(l) }, p.graph && here.length === 1 && !here[0].lane.form && { name: 'Open in the graph', icon: <IconChartDots3 size={17} />, run: () => p.graph!(here[0].lane) }, null, { name: n > 1 ? `Remove ${n} points` : 'Remove', keys: 'Del', bad: true, icon: <IconTrash size={17} />, run: () => drop(l) }], n > 1 ? `${n} points` : `${here[0].lane.name}: ${here[0].lane.show(here[0].key.v)}`);
  };
  const add = (lane: Lane, s: number) => { const t = lane.of(clamp(s, lane.from, lane.to)); if (!keyNear(lane.keys, t)) p.put([[lane, putKey(lane.keys, t, run(lane.keys, undefined, lane.base, t, lane), lane.keys.filter((k) => k.t < t).at(-1)?.how ?? p.how)]]); };
  const timeOf = (e: { clientX: number; currentTarget: Element }) => (e.clientX - e.currentTarget.getBoundingClientRect().left - p.pad) / p.pps;
  const rowMenu = (lane: Lane, s?: number): Acts => [lane.fed && { name: 'Take its wire off', run: lane.fed.off }, lane.fed && { name: 'Turn the wire into points', run: lane.fed.bake }, { name: s === undefined ? 'Add a point at the playhead' : 'Add a point here', run: () => add(lane, s ?? p.clock.t) }, { name: 'Paste points at the playhead', off: !kept.length, run: () => paste(lane) }, p.graph && !lane.form && { name: 'Open in the graph', icon: <IconChartDots3 size={17} />, run: () => p.graph!(lane) }, null, { name: 'Pick all its points', off: !lane.keys.length, run: () => setPicked(new Set(lane.keys.map((key) => name({ lane, key })))) }, { name: 'Remove its points', bad: true, off: !lane.keys.length, run: () => p.put([[lane, undefined]]) }, lane.fns.length > 0 && { name: 'Remove its functions', bad: true, run: () => p.clearFns(lane) }];
  const dots = (lanes: Lane[]) => {
    const at = new Map<number, Dot[]>(); lanes.forEach((lane) => lane.keys.forEach((key) => { const x = Math.round(lane.at(key.t) * 500) / 500; if (x < lane.from - 0.01 || x > lane.to + 0.01) return; at.set(x, [...(at.get(x) ?? []), { lane, key }]); }));
    return [...at].map(([s, l]) => { const hows = new Set(l.map((d) => d.key.how ?? 'line')), how = hows.size > 1 ? 'line' : [...hows][0]; return <i key={s} data-of={l.map(name).join('|')} className={cx('ch-key', how === 'hold' && 'is-hold', how !== 'hold' && how !== 'line' && 'is-round', l.every((d) => picked.has(name(d))) && 'is-sel')} style={{ left: X(s) }} data-tip={l.length === 1 ? l[0].lane.show(l[0].key.v) : `${l.length} points`} onPointerDown={(e) => drag(e, l)} onContextMenu={(e) => onDot(e, l)} />; });
  };
  const bar = (lanes: Lane[]) => { const l = lanes.flatMap((x) => x.keys.map((k) => clamp(x.at(k.t), x.from, x.to))), fx = lanes.some((x) => x.fns.some((f) => !f.off)), { from, to } = lanes[0]; return <><i className="ch-in" style={{ left: X(from), width: Math.max(0, (to - from) * p.pps) }} />{fx && <i className="ch-fx" style={{ left: X(from), width: Math.max(0, (to - from) * p.pps) }} />}{l.length > 1 && <i className="ch-line" style={{ left: X(Math.min(...l)), width: (Math.max(...l) - Math.min(...l)) * p.pps }} />}</>; };
  const pathOf = (l: Lane) => l.path ?? (l.group ? [l.group] : []), first = p.lanes[0] && pathOf(p.lanes[0])[0], quiet = !p.lanes.some(lit);
  const row = (lane: Lane, deep: number) => <div key={lane.id} className={cx('ms-row is-chan', lit(lane) && 'has')} style={{ '--c': lane.hue ?? 'var(--hue)', '--deep': deep } as React.CSSProperties}>
    <div className="ms-head" onContextMenu={(e) => openMenu(e, rowMenu(lane), lane.name)}><span className="ch-name" onDoubleClick={() => { if (!lane.form) p.graph?.(lane); }}>{lane.name}</span>{lane.fns.some((f) => !f.off) && <IconMathFunction size={13} stroke={2.4} />}<Now p={p} lane={lane} /></div>
    <div className="ms-lane" onDoubleClick={(e) => { if (!(e.target as Element).closest('.ch-key')) add(lane, timeOf(e)); }} onContextMenu={(e) => openMenu(e, rowMenu(lane, timeOf(e)), lane.name)}>{bar([lane])}{dots([lane])}</div>
  </div>;
  /** Groups can sit in groups: a clip's colours, one of its nodes, the wheels of that node. */
  const branch = (lanes: Lane[], path: string[]): React.ReactNode => {
    const deep = path.length, subs = [...new Set(lanes.filter((l) => pathOf(l).length > deep).map((l) => pathOf(l)[deep]))];
    return <>{lanes.filter((l) => pathOf(l).length <= deep).map((l) => row(l, deep))}{subs.map((g) => {
      const mine = lanes.filter((l) => pathOf(l)[deep] === g), here = [...path, g], id = `${p.id}/${here.join('/')}`, open = p.folds[id] ?? (mine.some(lit) || (!deep && g === first && quiet));
      const all = (on: boolean) => { const ids = new Set(mine.flatMap((l) => pathOf(l).slice(deep).map((_, i) => `${p.id}/${pathOf(l).slice(0, deep + i + 1).join('/')}`))); p.setFolds({ ...p.folds, ...Object.fromEntries([...ids].map((x) => [x, on])) }); }, points = mine.filter((l) => l.keys.length);
      const acts = (): Acts => [{ name: 'Open everything in it', run: () => all(true) }, { name: 'Close everything in it', run: () => all(false) }, null, { name: 'Pick all its points', off: !points.length, run: () => setPicked(new Set(points.flatMap((lane) => lane.keys.map((key) => name({ lane, key }))))) }, { name: 'Remove all its points', bad: true, off: !points.length, run: () => p.put(points.map((l) => [l, undefined])) }];
      return <React.Fragment key={g}>
        <div className={cx('ms-row is-chan is-group', mine.some(lit) && 'has')} style={{ '--deep': deep } as React.CSSProperties}><div className="ms-head" onContextMenu={(e) => openMenu(e, acts(), g)}><button type="button" aria-expanded={open} onClick={() => p.setFolds({ ...p.folds, [id]: !open })}><IconChevronRight size={14} stroke={2.6} /><b>{g}</b></button></div><div className="ms-lane">{!open && <>{bar(mine)}{dots(mine)}</>}</div></div>
        {open && branch(mine, here)}
      </React.Fragment>;
    })}</>;
  };
  return (
    <div ref={box} className={cx('ch', !p.head && 'is-bare')} tabIndex={-1} onPointerDown={lasso} onKeyDown={press} role="group" aria-label="Keyframes">
      {branch(p.lanes, [])}
      {frame && <i className="ch-frame" style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }} />}
    </div>
  );
};
