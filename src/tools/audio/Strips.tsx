import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowRight, IconEaseInOut, IconKeyframes, IconMathFunction, IconPlus, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import { Now } from '../media/Channels';
import { carried, openMenu, type Acts } from '../media/Ctx';
import { EASES, eased } from '../media/curves';
import { fresh, KINDS as FNS } from '../media/functions';
import { SAME, downOf, keyNear, putKey, run, upOf, type Key, type Lane } from '../media/keys';
import { clamp } from '../media/kit';
import { HOW, lanesOf, onTouch, putLanes, spotOf } from './Automation';
import { totalOf, type Piece } from './mixer';
import { useStudio } from './studio';

const HIGH = 64, EDGE = 9, yOf = (up: number) => EDGE + (1 - up) * (HIGH - EDGE * 2);
const lit = (l: Lane) => l.keys.length > 0 || l.fns.length > 0;

/** The curve as a line, in pixels from where its lane starts. Straight pieces need two points, the others a few more. */
function lineOf(l: Lane, a: number, b: number, pps: number) {
  const at = new Set<number>([a, b]), keys = l.keys.map((k) => l.at(k.t)).filter((s) => s > a && s < b); keys.forEach((s, i) => { at.add(s); if (l.keys[i]?.how === 'hold') at.add(s + 1e-4); at.add(Math.max(a, s - 1e-4)); });
  if (l.fns.some((f) => !f.off)) { const n = Math.min(4000, Math.ceil(((b - a) * pps) / 3)); for (let i = 1; i < n; i++) at.add(a + ((b - a) * i) / n); }
  else l.keys.forEach((k, i) => { const next = l.keys[i + 1]; if (!next || k.how === 'hold') return; const s = l.at(k.t), e = l.at(next.t), n = clamp(Math.ceil(((e - s) * pps) / 4), 2, 60); for (let j = 1; j < n; j++) { const x = s + ((e - s) * j) / n; if (x > a && x < b) at.add(x); } });
  return [...at].sort((x, y) => x - y).map((s) => `${((s - a) * pps).toFixed(1)} ${yOf(upOf(l, run(l.keys, l.fns, l.base, l.of(s), l))).toFixed(1)}`).join('L');
}

/** One moving knob as a clip of its own under the track, the way FL Studio lays automation out. Its points are dragged where they are. */
const Strip: React.FC<{ lane: Lane; own: string; pps: number; pad: number; total: number }> = ({ lane, own, pps, pad, total }) => {
  const s = useStudio(), live = useRef(lane), drag = useRef<{ id: number; x: number; y: number; key: Key; rest: Key[]; far: boolean; tag: string } | null>(null), [held, setHeld] = useState<Key | null>(null); live.current = lane;
  const a = Math.max(0, lane.from), b = Math.max(a + 0.1, Math.min(lane.to, total)), wide = (b - a) * pps, line = useMemo(() => lineOf(lane, a, b, pps), [lane.keys, lane.fns, lane.base, lane.from, lane.to, a, b, pps]);
  const put = (keys: Key[] | undefined, tag?: string) => putLanes(s, [[live.current, keys?.length ? keys : undefined]], tag), bare = () => { const o = spotOf(s, lane.id); if (o) s.setFns(o.at, o.id, undefined); };
  const add = (sec: number, v?: number) => { const t = lane.of(clamp(sec, a, b)); if (!keyNear(lane.keys, t)) put(putKey(lane.keys, t, v ?? run(lane.keys, undefined, lane.base, t, lane), lane.keys.filter((k) => k.t < t).at(-1)?.how ?? HOW)); };
  const spot = (e: { clientX: number; clientY: number }, el: Element) => { const r = el.getBoundingClientRect(); return { sec: (e.clientX - r.left - pad) / pps, up: clamp(1 - (e.clientY - r.top - EDGE) / (HIGH - EDGE * 2), 0, 1) }; };
  const acts = (sec?: number): Acts => [{ name: sec === undefined ? 'Add a point at the playhead' : 'Add a point here', icon: <IconPlus size={17} />, run: () => add(sec ?? s.player.clock.t) }, { name: 'Shape of the whole curve', icon: <IconEaseInOut size={17} />, off: lane.keys.length < 2, more: () => EASES.map((x) => ({ name: x.name, run: () => put(eased(lane, lane.keys, x)) })) },
    { name: 'Add a function', icon: <IconMathFunction size={17} />, more: () => FNS.map((f) => ({ name: f.name, off: f.kind === 'loop' && lane.fns.some((x) => x.kind === 'loop'), run: () => { const o = spotOf(s, lane.id); if (o) s.setFns(o.at, o.id, [...lane.fns, fresh(f.kind, lane.of(lane.from))]); } })) }, null, { name: 'Remove its functions', off: !lane.fns.length, run: bare }, { name: 'Remove its points', bad: true, icon: <IconTrash size={17} />, off: !lane.keys.length, run: () => put(undefined) }];
  const down = (e: React.PointerEvent, key: Key) => { if (e.button || drag.current) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, key, rest: lane.keys.filter((k) => k !== key), far: false, tag: `strip${Date.now()}` }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d || d.id !== e.pointerId || (!d.far && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5)) return; d.far = true; carried(); let sec = clamp(lane.at(d.key.t) + (e.clientX - d.x) / pps, a, b);
    if (s.snap) for (const x of [s.player.clock.t, ...d.rest.map((k) => lane.at(k.t))]) if (Math.abs(x - sec) * pps < 7 && x >= a && x <= b) { sec = x; break; }
    // A point stops just beside another one, so none is ever lost on the way.
    let t = lane.of(sec); const by = d.rest.find((k) => Math.abs(k.t - t) < SAME); if (by) t = by.t + (d.key.t < by.t ? -SAME : SAME) * 1.01; if (lane.at(t) < a - 1e-6 || lane.at(t) > b + 1e-6 || d.rest.some((k) => Math.abs(k.t - t) < SAME)) return;
    const next = { ...d.key, t, v: downOf(lane, upOf(lane, d.key.v) - (e.clientY - d.y) / (HIGH - EDGE * 2)) }; setHeld(next); put([...d.rest, next].sort((x, y) => x.t - y.t), d.tag);
  };
  const up = (e: React.PointerEvent, key?: Key) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; drag.current = null; setHeld(null); if (!d.far && key) s.player.seek(lane.at(key.t)); };
  const kids = <>
    <svg className="st-in" style={{ left: pad + a * pps, width: wide }} width={wide} height={HIGH} aria-hidden><path className="is-fill" d={`M0 ${HIGH}L${line}L${wide} ${HIGH}Z`} /><path d={`M${line}`} /></svg>
    {lane.keys.map((k, i) => { const sec = lane.at(k.t); return sec < a - 0.01 || sec > b + 0.01 ? null : <i key={i} className={cx('st-key', held && Math.abs(held.t - k.t) < 1e-6 && 'is-held')} role="button" aria-label={`${lane.name}: ${lane.show(k.v)}`} style={{ left: pad + sec * pps, top: yOf(upOf(lane, k.v)) }} onPointerDown={(e) => down(e, k)} onPointerMove={move} onPointerUp={(e) => up(e, k)} onPointerCancel={up} onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => { if (!drag.current?.far) { drag.current = null; setHeld(null); } openMenu(e, [{ name: 'Go here', icon: <IconArrowRight size={17} />, run: () => s.player.seek(sec) }, { name: 'Shape of the way on', icon: <IconEaseInOut size={17} />, off: i === lane.keys.length - 1, more: () => EASES.map((x) => ({ name: x.name, run: () => put(eased(lane, [k], x)) })) }, null, { name: 'Remove', bad: true, icon: <IconTrash size={17} />, run: () => put(lane.keys.filter((x) => x !== k)) }], `${lane.name}: ${lane.show(k.v)}`); }}>{held && Math.abs(held.t - k.t) < 1e-6 && <b>{lane.show(k.v)}</b>}</i>; })}
  </>;
  return <div className="ms-row is-strip" data-strip={lane.id} style={{ '--c': lane.hue ?? 'var(--hue)' } as React.CSSProperties}>
    <div className="ms-head" onContextMenu={(e) => openMenu(e, acts(), lane.name)}><button type="button" className="st-name" onClick={(e) => openMenu(e, acts(), lane.name)}>{lane.group !== own && <small>{lane.group}</small>}<b>{lane.name}</b></button><span className="st-now"><Now p={{ clock: s.player.clock, head: false, how: HOW, put: (l) => putLanes(s, l), turn: (l, v, tag) => { const o = spotOf(s, l.id); if (o) s.turn(o.at, { [o.id]: v }, `${o.id}${tag}`); }, seek: (t) => s.player.seek(t) }} lane={lane} /></span></div>
    <div className="ms-lane" onContextMenu={(e) => { const p = spot(e, e.currentTarget); openMenu(e, acts(p.sec), lane.name); }} onClick={(e) => { const p = spot(e, e.currentTarget); if (p.sec < a || p.sec > b) return s.player.seek(clamp(p.sec, 0, total)); const on = upOf(lane, run(lane.keys, lane.fns, lane.base, lane.of(p.sec), lane)); if (Math.abs(on - p.up) * (HIGH - EDGE * 2) < 14) add(p.sec, downOf(lane, p.up)); else s.player.seek(p.sec); }}>{kids}</div>
  </div>;
};

/** What moves on a track, its plugins and its clips, a strip each. The last row picks one more knob. */
export const Strips: React.FC<{ home: string; own: string; clips?: Piece[]; pps: number; pad: number }> = ({ home, own, clips = [], pps, pad }) => {
  const s = useStudio(), box = useRef<HTMLDivElement>(null), [want, setWant] = useState(''), total = totalOf(s.project.tracks), many = clips.length > 1;
  const lanes = [...lanesOf(s, home, own), ...clips.flatMap((c) => lanesOf(s, c.id, c.name).map((l) => ({ ...l, group: l.group === c.name ? c.name : many ? `${c.name}: ${l.group}` : l.group })))], shown = lanes.filter((l) => lit(l) || l.id === want), all = useRef(lanes); all.current = lanes;
  const go = (id: string) => { setWant(id); setTimeout(() => box.current?.querySelector(`[data-strip="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 80); };
  useEffect(() => onTouch((id) => { if (all.current.some((l) => l.id === id)) go(id); }), []);
  const start = (l: Lane) => { if (!l.keys.length) { const t = l.of(clamp(s.player.clock.t, l.from, l.to)); putLanes(s, [[l, putKey([], t, l.base, HOW)]]); } go(l.id); };
  const groups = [...new Set(lanes.map((l) => l.group ?? own))];
  return <div ref={box} className="st" role="group" aria-label={`Automation of ${own}`}>
    {shown.map((l) => <Strip key={l.id} lane={l} own={own} pps={pps} pad={pad} total={total} />)}
    <div className="ms-row is-more"><button type="button" onClick={(e) => openMenu(e, groups.map((g) => ({ name: g, hue: lanes.find((l) => (l.group ?? own) === g)?.hue, more: () => lanes.filter((l) => (l.group ?? own) === g).map((l) => ({ name: l.name, on: lit(l), run: () => start(l) })) })), 'Automate')}><IconKeyframes size={15} />Automate</button></div>
  </div>;
};
