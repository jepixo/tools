import React, { useRef, useState } from 'react';
import { cx } from '../../ui';
import { endGesture } from '../store';
/** Billblaze property row: grey label you can scrub, value at the right. Accepts sums like 120/2. */
export const Num: React.FC<{ label: string; icon?: React.ReactNode; value: number; min?: number; max?: number; step?: number; unit?: string; onChange: (v: number) => void }> = ({ label, icon, value, min = -1e5, max = 1e5, step = 1, unit, onChange }) => {
  const [t, setT] = useState<string | null>(null), d = useRef<{ x: number; v: number } | null>(null); const put = (v: number) => onChange(+Math.min(max, Math.max(min, v)).toFixed(3)); const shown = String(+value.toFixed(2));
  const commit = () => { if (t !== null && t !== shown) { const m = /^\s*(-?[\d.]+)\s*(?:([-+*/])\s*(-?[\d.]+))?\s*[a-z%°]*\s*$/i.exec(t); if (m) { const a = +m[1], b = +(m[3] ?? 0); const v = m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '*' ? a * b : m[2] === '/' ? a / b : a; if (Number.isFinite(v)) put(v); } } setT(null); };
  return (
    <label className="num"><span className="num-l" onPointerDown={(e) => { e.preventDefault(); d.current = { x: e.clientX, v: value }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (d.current) { const k = Math.round(e.clientX - d.current.x); if (k) put(d.current.v + k * step * (e.shiftKey ? 10 : 1)); } }} onPointerUp={() => { d.current = null; endGesture(); }} onPointerCancel={() => { d.current = null; }}>{icon}{label}</span>
      <input aria-label={label} inputMode="decimal" value={t ?? shown} onFocus={(e) => { setT(shown); const el = e.target; requestAnimationFrame(() => el.select()); }} onChange={(e) => setT(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setT(null); e.stopPropagation(); } if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1); put(v); setT(String(+Math.min(max, Math.max(min, v)).toFixed(3))); } }} />{unit && <i>{unit}</i>}</label>
  );
};
export const Head: React.FC<{ children: React.ReactNode; end?: React.ReactNode }> = ({ children, end }) => <div className="hd-row"><h3 className="pill-h">{children}</h3>{end}</div>;
export const Pair: React.FC<{ children: React.ReactNode; n?: number; className?: string }> = ({ children, n = 2, className }) => <div className={cx('grid-n', className)} style={{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }}>{children}</div>;
