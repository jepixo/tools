import React, { useRef } from 'react';
import { IconArrowDown, IconArrowUp, IconEye, IconEyeOff, IconKeyframes, IconSparkles, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import { menu, type Acts } from '../media/Ctx';
import { clamp } from '../media/kit';
import { effectList } from './NodeGraph';
import { effectOf } from './effects';
import { firm, remove, shift } from './graph';
import { inside, layerOf, listOf } from './model';
import { labelOf, named, type Board, type ColourNode } from './nodes';
import { useStudio } from './studio';

type Bar = { id: string; start: number; end: number };
const effectsOf = (c: Parameters<typeof listOf>[0] | undefined): [Board, ColourNode][] => (c ? (['comp', 'nodes'] as const).flatMap((b) => firm(listOf(c, b)).filter((n) => n.fx).map((n): [Board, ColourNode] => [b, n])) : []);

/** The effects of a row, each as a strip of its own under the layer it works on. Pulling an end makes it work for a part of the layer only. */
export const FxRows: React.FC<{ items: Bar[]; kind: 'clip' | 'text' | 'whole'; left: (t: number) => number; pps: number; head: boolean }> = ({ items, kind, left, pps, head }) => {
  const s = useStudio(), drag = useRef(''), all = items.map((x) => ({ x, list: effectsOf(layerOf(s.project, x.id)) })), high = Math.max(0, ...all.map((a) => a.list.length)); if (!high) return null;
  const strip = ({ x }: { x: Bar }, [board, n]: [Board, ColourNode]) => {
    const its = inside(s.project, { kind, id: x.id }); if (!its) return null;
    const layer = layerOf(s.project, x.id)!, on = s.sel?.id === x.id && s.colour.node === n.id, name = labelOf(n, firm(listOf(layer, board)), s.byId), edit = (fn: (l: ColourNode[]) => ColourNode[], tag?: string) => s.onNodes(x.id, fn, tag, board), flip = (more: Partial<ColourNode>, tag?: string) => edit((l) => l.map((y) => (y.id === n.id ? { ...y, ...more } : y)), tag);
    // The part it works in, in the time of the project.
    const a = n.when ? clamp(x.start + its.at(n.when[0]) - its.from, x.start, x.end) : x.start, b = n.when ? clamp(x.start + its.at(n.when[1]) - its.from, a, x.end) : x.end;
    const pick = (open = false) => { if (s.sel?.id !== x.id) s.select({ kind, id: x.id }); s.setColour({ board, node: n.id }); s.show('props', { tab: 'fx' }, !open); };
    const pull = (e: React.PointerEvent, grip: 'left' | 'right' | 'move') => {
      if (e.button || (e.pointerType === 'touch' && grip === 'move')) return; e.stopPropagation(); e.preventDefault(); const x0 = e.clientX, id = e.pointerId, tag = `when${n.id}${Math.round(e.timeStamp)}`; drag.current = '';
      const put = (p: number, q: number) => { const of = (t: number) => its.of(t - x.start + its.from); flip({ when: p <= x.start + 0.01 && q >= x.end - 0.01 ? undefined : [of(p), of(q)] }, tag); };
      const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const d = (ev.clientX - x0) / pps; if (Math.abs(ev.clientX - x0) > 3) drag.current = n.id; if (!drag.current) return; if (grip === 'left') put(clamp(a + d, x.start, b - 0.1), b); else if (grip === 'right') put(a, clamp(b + d, a + 0.1, x.end)); else { const by = clamp(d, x.start - a, x.end - b); put(a + by, b + by); } };
      const up = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.setTimeout(() => { drag.current = ''; }); }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    };
    const step = (by: 1 | -1) => shift(listOf(layer, board), n.id, by), acts = (): Acts => { pick(); const back = step(-1), later = step(1), t = s.engine.clock.t, of = (v: number) => its.of(clamp(v, x.start, x.end) - x.start + its.from); return [
      { name: 'On', on: !n.off, icon: n.off ? <IconEyeOff size={17} /> : <IconEye size={17} />, run: () => flip({ off: !n.off }) }, { name: 'Open its sliders', run: () => pick(true) }, { name: 'Change the effect', icon: <IconSparkles size={17} />, more: () => effectList((fx) => flip({ fx })) }, null,
      { name: 'Start it at the playhead', off: t <= x.start || t >= b, run: () => flip({ when: [of(t), of(b)] }) }, { name: 'End it at the playhead', off: t <= a || t >= x.end, run: () => flip({ when: [of(a), of(t)] }) }, { name: 'The whole time', off: !n.when, run: () => flip({ when: undefined }) }, null,
      { name: 'Earlier', off: !back, icon: <IconArrowUp size={17} />, run: () => back && edit(() => back) }, { name: 'Later', off: !later, icon: <IconArrowDown size={17} />, run: () => later && edit(() => later) }, { name: 'Keyframes', icon: <IconKeyframes size={17} />, run: () => { pick(); s.graph(named(n.id, effectOf(n.fx)?.dials[0]?.id ?? 'mix')); } }, null,
      { name: 'Remove', bad: true, icon: <IconTrash size={17} />, run: () => edit((l) => remove(l, n.id)) }]; };
    return <div key={`${x.id} ${n.id}`} role="button" tabIndex={0} aria-label={`Effect: ${name}`} aria-pressed={on} className={cx('ms-item is-fx', on && 'is-sel', n.off && 'is-off')} style={{ left: left(a), width: Math.max(8, (b - a) * pps - 2) }} {...menu(acts, name)} onPointerDown={(e) => (n.when ? pull(e, 'move') : !e.button && e.stopPropagation())} onClick={(e) => { e.stopPropagation(); if (!drag.current) pick(true); }} onKeyDown={(e) => { if (e.key === 'Enter') pick(true); else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); edit((l) => remove(l, n.id)); } }}>
      <span className="ms-name"><IconSparkles size={13} />{name}{n.off && <IconEyeOff size={13} />}</span><i className="ms-grip" onPointerDown={(e) => pull(e, 'left')} /><i className="ms-grip is-r" onPointerDown={(e) => pull(e, 'right')} /></div>;
  };
  return <>{Array.from({ length: high }, (_, i) => <div key={i} className="ms-row is-fx">{head && <div className="ms-head">{!i && <IconSparkles size={14} />}</div>}<div className="ms-lane">{all.map((q) => q.list[i] && strip(q, q.list[i]))}</div></div>)}</>;
};
