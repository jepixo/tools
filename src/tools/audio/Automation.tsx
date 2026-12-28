import React, { useEffect, useSyncExternalStore } from 'react';
import { CurvesBody, CurvesHead, KeyDot, dotOf, type CurvesProps } from '../media/curves';
import { DialActs, DialFn } from '../media/dial';
import { FnButton, formulaOf, pointActs } from '../media/functions';
import type { Lane } from '../media/keys';
import { Pick, clamp } from '../media/kit';
import type { PaneProps } from '../media/panes';
import { baseOf, find, nowOf, paramsIn, spanOf, type Spot } from './auto';
import { KINDS, type Device, type Param } from './devices';
import { isInst } from './synth/instruments';
import { dbText } from './dsp';
import { MASTER, totalOf } from './mixer';
import { aimed, say, useStudio, type Aim, type Studio } from './studio';

export const HOW = 'line' as const;
const idle = () => () => undefined;
/** The playhead, followed only by what moves. */
const useNow = (s: Studio, on: boolean) => useSyncExternalStore(on ? s.player.clock.sub : idle, () => (on ? s.player.clock.t : 0));

/** What was touched last, so the automation panel shows it. */
let last: { aim?: Aim; lane: string; when: number } | null = null; const hear = new Set<() => void>();
export const touch = (lane: string, aim?: Aim) => { last = { aim, lane, when: performance.now() }; hear.forEach((f) => f()); };
/** Hears when a knob asks for its curve. One that was asked just before still counts. */
export const onTouch = (fn: (lane: string) => void) => { const f = () => { if (last) fn(last.lane); }; hear.add(f); if (last && performance.now() - last.when < 600) f(); return () => { hear.delete(f); }; };
export const laneId = (at: Spot, id: string) => `${at.dev ?? at.home}:${id}`;

/** Volume reads as decibels, everything else as its own knob says it. */
export const tell = (q: Param, v: number) => (q.id === 'gain' && q.max === 2 ? (v < 0.001 ? '-∞ dB' : `${dbText(v)} dB`) : say(q, v));

/** One knob or slider. It gets the value of this moment, a way to change it, and the buttons that make it move. */
export const Moves: React.FC<{ at: Spot; q: Param; children: (v: number, on: (v: number) => void, extra: React.ReactNode, moving: boolean) => React.ReactNode }> = ({ at, q, children }) => {
  const s = useStudio(), f = find(s.project, at), keys = f?.x.keys?.[q.id], fns = f?.x.fns?.[q.id], moving = !!keys || !!fns; useNow(s, moving); if (!f) return null;
  const time = s.player.clock.t, t = clamp(time, f.from, f.to) - f.by, v = nowOf(f.x, q, t), id = laneId(at, q.id);
  const dot = { ...dotOf(keys, t, v, HOW, (k, was) => s.putKeys([{ at, id: q.id, keys: k, last: was }]), (x) => s.player.seek(x + f.by)), ...(!moving && { toggle: () => s.putKeys([{ at, id: q.id, keys: [{ t: clamp(s.player.clock.t, f.from, f.to) - f.by, v, how: HOW }] }]) }) };
  const extra = <span className="kf-extra" onPointerDownCapture={() => touch(id)}><FnButton name={q.name} span={spanOf(q)} points={keys?.length ?? 0} fns={fns ?? []} at={f.from - f.by} onChange={(l, tag) => s.setFns(at, q.id, l, tag)} /><KeyDot name={q.name} dot={dot} /></span>;
  return <DialActs.Provider value={() => pointActs({ dot, fns: fns ?? [], at: f.from - f.by, setFns: (l) => s.setFns(at, q.id, l), clear: () => s.putKeys([{ at, id: q.id, last: v }]), graph: () => { s.graph(); touch(id); } })}><DialFn.Provider value={formulaOf(fns, f.from - f.by, (l) => s.setFns(at, q.id, l))}>{children(v, (x) => s.turn(at, { [q.id]: x }, q.id), extra, moving)}</DialFn.Provider></DialActs.Provider>;
};

/** Every knob of a clip, a track or the master and their plugins, as curves. */
export function lanesOf(s: Studio, home: string, own: string): Lane[] {
  const p = s.project, a = home === MASTER ? { fx: p.master.fx, hue: undefined } : p.tracks.find((k) => k.id === home) ?? p.tracks.flatMap((k) => k.clips.map((c) => ({ ...c, hue: k.hue }))).find((c) => c.id === home); if (!a) return [];
  const names: Record<string, number> = {}, of = (at: Spot, group: string, hue?: string): Lane[] => { const f = find(p, at); if (!f) return []; return paramsIn(p, f.x).filter((q) => f.x.keys?.[q.id] || f.x.fns?.[q.id] || !('kind' in f.x) || !isInst(f.x.kind) || /^(level|f1_freq|f1_res|echo|room|m\d)$/.test(q.id)).map((q) => ({ id: laneId(at, q.id), name: q.name, group, hue, ...spanOf(q), keys: f.x.keys?.[q.id] ?? [], fns: f.x.fns?.[q.id] ?? [], base: baseOf(f.x, q.id), show: (v) => tell(q, v), at: (t) => t + f.by, of: (x) => x - f.by, from: f.from, to: f.to })); };
  const eq = (d: Device, l: Lane[]) => (d.kind !== 'eq' ? l : l.map((x) => { const id = x.id.split(':')[1]; return { ...x, name: `${x.name} ${Number(id[1]) + 1}` }; }).filter((x) => !/:(g[06]|q[15])$/.test(x.id)));
  return [...of({ home }, own, a.hue), ...('inst' in a ? a.inst ?? [] : []).flatMap((d) => of({ home, dev: d.id }, d.own?.from ?? KINDS[d.kind]?.name ?? '', KINDS[d.kind]?.hue)), ...a.fx.flatMap((d) => { const k = KINDS[d.kind]; if (!k) return []; const n = (names[k.name] = (names[k.name] ?? 0) + 1); return eq(d, of({ home, dev: d.id }, n > 1 ? `${k.name} ${n}` : k.name, k.hue)); })];
}
/** The knob a curve belongs to. */
export function spotOf(s: Studio, lane: string): { at: Spot; id: string } | null {
  const [owner, id] = lane.split(':'), p = s.project; if (owner === MASTER || p.tracks.some((k) => k.id === owner || k.clips.some((c) => c.id === owner))) return { at: { home: owner }, id };
  if (p.master.fx.some((d) => d.id === owner)) return { at: { home: MASTER, dev: owner }, id };
  for (const k of p.tracks) { if (k.fx.some((d) => d.id === owner) || k.inst?.some((d) => d.id === owner)) return { at: { home: k.id, dev: owner }, id }; for (const c of k.clips) if (c.fx.some((d) => d.id === owner)) return { at: { home: c.id, dev: owner }, id }; } return null;
}
const aimOf = (s: Studio, home: string): Aim => (home === MASTER ? 'master' : s.project.tracks.some((k) => k.id === home) ? 'track' : 'clip');
export const putLanes = (s: Studio, list: [Lane, Lane['keys'] | undefined][], tag?: string) => s.putKeys(list.flatMap(([l, keys]) => { const o = spotOf(s, l.id); return o ? [{ ...o, keys }] : []; }), tag);

function useCurves(p: PaneProps): CurvesProps {
  const s = useStudio(), aim = (p.opt.aim as Aim) ?? 'track', a = aimed(s, aim), lanes = a ? lanesOf(s, a.home, aim === 'master' ? 'Master' : aim === 'clip' ? 'Clip' : a.name) : [];
  return { ...p, lanes, how: HOW, total: totalOf(s.project.tracks), clock: s.player.clock, playing: s.playing, theme: s.theme, compact: s.compact, empty: aim === 'clip' ? 'Select a clip to move its knobs over time.' : 'Select a track to move its knobs over time.', put: (l, keys, tag) => putLanes(s, [[l, keys]], tag), putFns: (l, fns, tag) => { const o = spotOf(s, l.id); if (o) s.setFns(o.at, o.id, fns, tag); }, seek: (t) => s.player.seek(t) };
}
export const AutoHead: React.FC<PaneProps> = (p) => { const c = useCurves(p); return <><Pick label="Knobs of" value={(p.opt.aim as Aim) ?? 'track'} items={[{ value: 'clip', label: 'Clip' }, { value: 'track', label: 'Track' }, { value: 'master', label: 'Master' }]} onChange={(aim) => p.set({ aim, lane: undefined, points: [] })} /><CurvesHead {...c} w={p.w - 170} /></>; };
export const AutoBody: React.FC<PaneProps> = (p) => {
  const s = useStudio(), c = useCurves(p), { set } = p;
  useEffect(() => { const on = () => { const o = last && spotOf(s, last.lane); if (o) set({ lane: last!.lane, aim: aimOf(s, o.at.home), points: [] }); }; hear.add(on); return () => { hear.delete(on); }; });
  // Opened from a knob's menu, the panel starts with that knob.
  useEffect(() => { if (last && performance.now() - last.when < 600) hear.forEach((f) => f()); }, []);
  return <CurvesBody {...c} />;
};
