import React, { useEffect, useRef, useState } from 'react';
import { D, easeOut, tween } from './motion';

export interface NavItem { id: string; label: string; icon: React.ReactNode }

/**
 * components/navbar (curved_navigation_bar), measured against the live app. One animated value drives
 * the notch, the round button that dives behind the strip and resurfaces, and the icon under it.
 * The button floats 21px outside the strip, so the page behind shows as a gap around it.
 */
export const NavStrip: React.FC<{ items: NavItem[]; index: number; onSelect: (id: string) => void; label: string; horizontal?: boolean; accent?: boolean }> = ({ items, index, onSelect, label, horizontal, accent }) => {
  const n = items.length;
  const box = useRef<HTMLElement>(null);
  const [len, setLen] = useState(0);
  const pos = useRef(index / n);
  const [frame, setFrame] = useState({ pos: index / n, hide: 0, icon: index });
  useEffect(() => {
    const el = box.current!; const m = () => setLen(horizontal ? el.clientWidth : el.clientHeight);
    m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect();
  }, [horizontal]);
  useEffect(() => {
    const start = pos.current, end = index / n;
    if (start === end) { setFrame({ pos: end, hide: 0, icon: index }); return; }
    const mid = (start + end) / 2;
    return tween(D.medium2, easeOut, (v) => {
      const p = start + (end - start) * v; pos.current = p;
      const past = Math.abs(end - p) < Math.abs(start - p);
      setFrame((f) => ({ pos: p, hide: Math.max(0, 1 - Math.abs((mid - p) / (start - mid))), icon: past ? index : f.icon }));
    }, () => { pos.current = end; setFrame({ pos: end, hide: 0, icon: index }); });
  }, [index, n]);

  const k = horizontal ? 0.64 : 1, W = horizontal ? 56 : 59, D1 = 76 * k;
  const s = horizontal ? Math.min(0.96 / n, 92 / (len || 375)) : Math.max(0.1, Math.min(0.2, 0.2 - ((len - 480) / 710) * 0.1));
  const l = frame.pos + (1 / n - s) / 2;
  const dep = 41 * k;
  // Points are (along the strip, inward from the outer edge), as in nav_custom_painter.dart.
  const P = (a: number, d: number) => (horizontal ? `${a * len} ${d}` : `${W - d} ${a * len}`);
  const notch = `L${P(l - s * 0.05, 0)} C${P(l + s * 0.2, 0)} ${P(l - s * 0.05, dep)} ${P(l + s * 0.5, dep)} C${P(l + s * 1.05, dep)} ${P(l + s * 0.8, 0)} ${P(l + s * 1.05, 0)}`;
  const path = `M${P(0, 0)} ${notch} L${P(1, 0)} L${P(1, W)} L${P(0, W)}Z`;
  const centre = (frame.pos + 0.5 / n) * len;
  const off = W / 2 + 21 * k - frame.hide * 80 * k;
  return (
    <nav ref={box} className={`nav${horizontal ? ' nav-h' : ''}`} aria-label={label} data-tip-side={horizontal ? 'top' : 'nav'}>
      <svg aria-hidden width={horizontal ? len : W} height={horizontal ? W : len}><path d={path} fill="var(--ink)" /></svg>
      <span className="nav-knob" aria-hidden style={{ ...(horizontal ? { left: centre, top: W / 2 - off } : { top: centre, left: W / 2 + off }), width: D1, height: D1, margin: -D1 / 2, '--base': accent ? 'var(--green)' : 'var(--ink)' } as React.CSSProperties}>
        <span>{items[frame.icon].icon}</span>
      </span>
      {items.map((it, i) => {
        const diff = Math.abs(frame.pos - i / n) * n;
        return (
          <button key={it.id} type="button" aria-label={it.label} aria-current={i === index ? 'page' : undefined} data-tip={i === index ? undefined : it.label} onClick={() => onSelect(it.id)}>
            <span style={{ opacity: diff < 0.99 ? diff : 1, transform: diff < 1 ? `translate${horizontal ? 'Y' : 'X'}(${(1 - diff) * (horizontal ? -40 : 40)}px)` : undefined }}>{it.icon}</span>
          </button>
        );
      })}
    </nav>
  );
};
