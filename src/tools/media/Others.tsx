import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import type { Clock } from './kit';
import type { Crowd, Peer } from './together';
import type { Desk } from './vault';

/* Who else is in the project: a dot for each at the projects button, their playheads in the timeline and a line around what they have picked. */

/* Neither red nor green, which mean a fault and saved. */
const HUES = ['#4aa8ff', '#a98bff', '#ff9d42', '#ffd34d', '#ff7ac0', '#35d0c0'];
export const hue = (p: Peer) => HUES[p.n % HUES.length];
/** The others, and which timeline is open here. */
export const CrowdContext = createContext<{ crowd: Crowd; place: string } | null>(null);
const none: Peer[] = [], still = () => () => undefined, nobody = () => none;
export const usePeers = (crowd?: Crowd) => useSyncExternalStore(crowd?.sub ?? still, crowd?.get ?? nobody);
export const near = (l: Peer[], place: string) => l.filter((p) => (p.place ?? '') === place);

/** Tells the others where this one is. */
export function useLook(desk: Desk, clock: Clock, picked: string, place: string) {
  const { look, id } = desk; useEffect(() => { const say = () => look({ at: clock.t, sel: picked ? [picked] : [], place }); say(); return clock.sub(say); }, [look, id, clock, picked, place]);
}
export const Dots: React.FC<{ crowd: Crowd }> = ({ crowd }) => { const l = usePeers(crowd); return l.length ? <b className="pj-crowd" role="img" aria-label={`${l.length} more here`}>{l.slice(0, 4).map((p) => <u key={p.id} style={{ background: hue(p) }} />)}</b> : null; };

/** Their playheads, and what they have picked. `mark` is how the strips here carry their id. */
export const Others: React.FC<{ pps: number; left: number; mark: 'data-id' | 'data-clip' }> = ({ pps, left, mark }) => {
  const c = useContext(CrowdContext), l = near(usePeers(c?.crowd), c?.place ?? ''); if (!l.length) return null;
  return <>{l.map((p) => (p.at === undefined ? null : <div key={p.id} className="ms-other" style={{ transform: `translateX(${left + p.at * pps}px)`, background: hue(p) }} aria-hidden />))}<style>{l.flatMap((p) => (p.sel ?? []).map((id) => `.ms [${mark}="${CSS.escape(id)}"] { outline: 2px solid ${hue(p)}; outline-offset: 1px; }`)).join('\n')}</style></>;
};
