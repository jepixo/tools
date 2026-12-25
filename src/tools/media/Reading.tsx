import { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

/** A strip at the bottom while a film is being written again, so that it can be watched and called off. */
interface Job { name: string; part: number; off: boolean }
let jobs: Job[] = []; const ears = new Set<() => void>(), say = () => { jobs = [...jobs]; ears.forEach((f) => f()); };
export function reading(name: string) { const j: Job = { name, part: 0, off: false }; let was = 0; jobs.push(j); say(); return { tell: (p: number) => { j.part = p; const now = performance.now(); if (now - was > 120) { was = now; say(); } return !j.off; }, done: () => { jobs = jobs.filter((x) => x !== j); say(); } }; }

export function Reading() {
  const list = useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => jobs); if (!list.length) return null;
  return createPortal(<div className="ms-reading" role="status">{list.map((j, i) => <div key={i}><p><b>{j.name}</b><span>Getting it ready, {Math.round(j.part * 100)}%</span></p><button type="button" onClick={() => { j.off = true; }}>Cancel</button><i style={{ width: `${j.part * 100}%` }} /></div>)}</div>, document.body);
}
