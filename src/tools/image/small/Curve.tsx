import React, { useMemo, useRef, useState } from 'react';
import { smooth, type CurveId, type Pt } from '../../video/nodes';
import type { Seen } from './recipes';

const LINE: Partial<Record<CurveId, string>> = { r: '#E03131', g: '#3FC557', b: '#3FC8FF' }, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** One curve of the studio's graph: press to add a point, drag it, press twice to take it away. */
export const Curve: React.FC<{ id: CurveId; label: string; points: Pt[]; seen: Seen | null; onChange: (p: Pt[]) => void }> = ({ id, label, points, seen, onChange }) => {
  const box = useRef<SVGSVGElement>(null), held = useRef(-1), [on, setOn] = useState(-1), line = LINE[id] ?? 'var(--hue)';
  const path = useMemo(() => { const f = smooth(points, false); let d = ''; for (let i = 0; i <= 100; i++) d += `${i ? 'L' : 'M'}${i} ${((1 - clamp(f(i / 100))) * 60).toFixed(2)}`; return d; }, [points]);
  const hills = useMemo(() => {
    if (!seen) return ''; const n = new Float64Array(64); for (let i = 0; i < seen.px.length; i += 4) { const [r, g, b] = [seen.px[i], seen.px[i + 1], seen.px[i + 2]], v = id === 'r' ? r : id === 'g' ? g : id === 'b' ? b : r * 0.2126 + g * 0.7152 + b * 0.0722; n[Math.min(63, Math.floor(v / 4))]++; }
    const top = Math.max(1, [...n].sort((a, b) => b - a)[2]); return `M0 60${[...n].map((v, i) => `L${((i + 0.5) / 64) * 100} ${(60 - Math.min(1, Math.sqrt(v / top)) * 54).toFixed(1)}`).join('')}L100 60z`;
  }, [seen, id]);
  const where = (e: { clientX: number; clientY: number }): Pt => { const r = box.current!.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width), clamp(1 - (e.clientY - r.top) / r.height)]; };
  const put = (i: number, p: Pt) => onChange(points.map((q, k): Pt => (k === i ? [clamp(p[0], i ? points[i - 1][0] + 0.01 : 0, i < points.length - 1 ? points[i + 1][0] - 0.01 : 1), clamp(p[1])] : q))), drop = (i: number) => { if (points.length > 2) { onChange(points.filter((_, k) => k !== i)); setOn(-1); } };
  const near = (e: React.PointerEvent | React.MouseEvent) => { const r = box.current!.getBoundingClientRect(); let best = -1, far = 22; points.forEach(([x, y], i) => { const d = Math.hypot(x * r.width - (e.clientX - r.left), (1 - y) * r.height - (e.clientY - r.top)); if (d < far) { far = d; best = i; } }); return best; };
  return (
    <div className="pho-curve">
      <svg ref={box} viewBox="0 0 100 60" preserveAspectRatio="none" role="group" aria-label={label}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); let i = near(e); if (i < 0) { if (points.length > 15) return; const p = where(e), l = [...points, p].sort((a, b) => a[0] - b[0]); i = l.indexOf(p); onChange(l); } held.current = i; setOn(i); }}
        onPointerMove={(e) => { if (held.current >= 0 && points[held.current]) put(held.current, where(e)); }} onPointerUp={() => { held.current = -1; }} onPointerCancel={() => { held.current = -1; }} onDoubleClick={(e) => { const i = near(e); if (i >= 0) drop(i); }}>
        <path d={hills} fill={line} opacity=".22" /><path d="M25 0V60M50 0V60M75 0V60M0 15H100M0 30H100M0 45H100" className="pho-lines" /><path d={path} className="pho-line" style={{ stroke: line }} />
      </svg>
      {points.map(([x, y], i) => <button key={i} type="button" className={`pho-dot${on === i ? ' is-on' : ''}`} style={{ left: `${x * 100}%`, top: `${(1 - y) * 100}%`, borderColor: line }} aria-label={`${label} ${i + 1}: ${Math.round(x * 100)}, ${Math.round(y * 100)}`}
        onFocus={() => setOn(i)} onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); put(i, [x + d[0] * 0.02, y + d[1] * 0.02]); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(i); } }} />)}
    </div>
  );
};
