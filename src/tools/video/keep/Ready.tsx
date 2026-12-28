import { useEffect, useState } from 'react';
import type { Engine } from '../engine';

/** A thin quiet line along a clip: filled where the film plays from memory. It says something only for clips with simulations, and is not there for any other. */
export function Ready({ engine, id, pps, long }: { engine: Engine; id: string; pps: number; long: number }) {
  const [rows, set] = useState<[number, number][]>([]);
  useEffect(() => { let was = ''; const look = () => { const l = engine.ready(id), sig = l.map((r) => r.map((x) => x.toFixed(2)).join()).join('/'); if (sig !== was) { was = sig; set(l); } }; look(); const t = setInterval(look, 400); return () => clearInterval(t); }, [engine, id]);
  return <>{rows.map(([a, b]) => <i key={a} className="ms-ready" aria-hidden style={{ left: a * pps, width: Math.max(1, (Math.min(b, long) - a) * pps) }} />)}</>;
}
