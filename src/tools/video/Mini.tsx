import React, { useMemo, useRef, useSyncExternalStore } from 'react';
import { IconSelector } from '@tabler/icons-react';
import { cx } from '../../ui';
import { openMenu, type Acts } from '../media/Ctx';
import { KeyDot, type Dot } from '../media/curves';
import { SAME, keyNear, putKey, run, type Lane } from '../media/keys';
import { UndoKeys, clamp, useClock, useSize } from '../media/kit';
import { placesOf, selOf } from './model';
import { nodeDial } from './nodes';
import { lanesOf, putLanes } from './rows';
import { useLayer, useStudio } from './studio';

/** The sliders touched last. The four values of a colour wheel count as one. */
let last: { item: string; ids: string[] } | null = null; const hear = new Set<() => void>();
const WHEEL = /\.[yrgb]$/, whole = (ids: string[]) => { const id = ids.find((x) => WHEEL.test(x)); return id && nodeDial(`${id.slice(0, -1)}y`).name ? ['y', 'r', 'g', 'b'].map((c) => id.slice(0, -1) + c) : ids; };
export const touch = (item: string, ids: string[]) => { const next = whole(ids); if (!next.length || (last?.item === item && last.ids.join() === next.join())) return; last = { item, ids: next }; hear.forEach((f) => f()); };
const sub = (f: () => void) => { hear.add(f); return () => { hear.delete(f); }; };

/** Groups in groups, as a menu. */
const tree = (lanes: Lane[], pick: (ids: string[]) => void, depth = 0): Acts => {
  const out: Acts = [], seen = new Set<string>();
  for (const l of lanes) {
    const g = l.path?.[depth]; if (g !== undefined) { if (!seen.has(g)) { seen.add(g); const own = lanes.filter((x) => x.path?.[depth] === g); out.push({ name: g, on: own.some((x) => x.keys.length) || undefined, more: () => tree(own, pick, depth + 1) }); } continue; }
    if (l.id.startsWith('n:') && WHEEL.test(l.id)) { if (l.id.endsWith('.y')) { const four = whole([l.id]); out.push({ name: l.name, on: lanes.some((x) => four.includes(x.id) && x.keys.length) || undefined, run: () => pick(four) }); } continue; }
    out.push({ name: l.name, on: l.keys.length > 0 || undefined, run: () => pick([l.id]) });
  }
  return out;
};

/** The timeline in two slim rows, for a phone with a panel open: a strip to scrub, and the slider in hand with its points in time. `bare` is the second row alone. */
export const Mini: React.FC<{ bare?: boolean }> = ({ bare }) => {
  const s = useStudio(), t = useClock(s.engine.clock), near = useLayer(s), box = useRef<HTMLDivElement>(null), { w } = useSize(box), from = useRef<{ x: number; t: number; far: boolean } | null>(null), at = useSyncExternalStore(sub, () => last);
  const sel = s.sel && s.sel.kind !== 'cut' ? s.sel : near ? selOf(near) : null, kind = sel?.kind, id = sel?.id;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lanes = useMemo(() => (kind && id ? lanesOf(s, { kind, id }, '', true) : []), [s.project, s.byId, kind, id]);
  const asked = at && at.item === id ? lanes.filter((l) => at.ids.includes(l.id)) : [], first = lanes.find((l) => l.keys.length), mine = asked.length ? asked : first ? lanes.filter((l) => whole([first.id]).includes(l.id)) : [], one = mine[0];
  const pick = (ids: string[]) => { if (id) touch(id, ids); }, seek = (x: number) => { s.engine.pause(); s.engine.seek(clamp(x, 0, s.total)); };
  const k = one ? one.of(clamp(t, one.from, one.to)) : 0, points = [...new Set(mine.flatMap((l) => l.keys.map((x) => x.t)))].sort((a, b) => a - b), here = mine.some((l) => keyNear(l.keys, k)), prev = points.filter((x) => x < k - SAME).at(-1), next = points.find((x) => x > k + SAME), go = (x?: number) => (x === undefined ? undefined : () => seek(one.at(x)));
  const dot: Dot = { here, any: points.length > 0, prev: go(prev), next: go(next), toggle: () => sel && putLanes(s, sel, mine.map((l) => { const had = keyNear(l.keys, k); if (!here) return [l, l.form ? [...l.keys, { t: k, v: 0, how: 'smooth' as const }].sort((a, b) => a.t - b.t) : putKey(l.keys, k, run(l.keys, l.fns, l.base, k, l), 'smooth')]; const rest = l.keys.filter((x) => x !== had); return [l, rest.length ? rest : undefined]; })) };
  const span = one ? one.to - one.from : s.total, pps = clamp((w * 0.8) / Math.max(0.5, span), 10, 160), name = one ? (mine.length > 1 && !WHEEL.test(one.id) ? `${one.name} +${mine.length - 1}` : one.name) : lanes.length ? 'Pick a slider' : 'Nothing picked', of = one?.path?.at(-1);
  const drop = (e: React.PointerEvent) => { const f = from.current; from.current = null; if (!f || f.far || e.type !== 'pointerup' || !box.current) return; const r = box.current.getBoundingClientRect(), x = f.t + (e.clientX - r.left - r.width / 2) / pps, hit = points.map((p) => one.at(p)).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; seek(hit !== undefined && Math.abs(hit - x) * pps < 16 ? hit : x); };
  return <div className={cx('mt', bare && 'is-bare')} data-guard="off">
    {!bare && <div ref={box} className="mt-strip" role="slider" tabIndex={0} aria-label="Time" aria-valuemin={0} aria-valuemax={s.total} aria-valuenow={t} aria-valuetext={`${t.toFixed(1)} seconds`}
      onPointerDown={(e) => { if (e.button || !s.total) return; e.currentTarget.setPointerCapture(e.pointerId); s.engine.pause(); from.current = { x: e.clientX, t: s.engine.clock.t, far: false }; }} onPointerMove={(e) => { const f = from.current; if (!f) return; const d = e.clientX - f.x; if (!f.far && Math.abs(d) < 4) return; f.far = true; seek(f.t - d / pps); }} onPointerUp={drop} onPointerCancel={drop}
      onKeyDown={(e) => { const by = { ArrowLeft: -0.1, ArrowRight: 0.1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); seek(t + by); } }}>
      <div style={{ transform: `translateX(${w / 2 - t * pps}px)` }}>
        {placesOf(s.project.clips).map((p) => <i key={p.clip.id} className={cx(p.clip.id === id && 'is-sel')} style={{ left: p.start * pps, width: Math.max(2, (p.end - p.start) * pps - 2) }} />)}
        {one && !s.project.clips.some((c) => c.id === id && c.over === undefined) && <i className="is-sel is-over" style={{ left: one.from * pps, width: Math.max(2, (one.to - one.from) * pps - 2) }} />}
        {points.map((p) => <b key={p} className={cx(Math.abs(p - k) < SAME && 'is-here')} style={{ left: one.at(p) * pps }} />)}
      </div>
    </div>}
    <div className="mt-row">{!bare && <UndoKeys />}
      <button type="button" className="mt-name" aria-haspopup="menu" disabled={!lanes.length} onClick={(e) => openMenu(e, tree(lanes, pick), 'Show the points of')}><span>{of && of !== one.name && <small>{of}</small>}{name}</span><IconSelector size={16} /></button>
      {one && !one.form && !one.fed && <output>{one.show(run(one.keys, one.fns, one.base, k, one))}</output>}{one?.fed && <output>{one.fed.name}</output>}
      {one && !one.fed && <KeyDot name={name} dot={dot} />}
    </div>
  </div>;
};
