import { T } from '../i18n/live';
import React, { useEffect, useRef, useState } from 'react';
import { IconColorPicker } from '@tabler/icons-react';
import { SWATCHES } from './palette';

export interface Hsva { h: number; s: number; v: number; a: number }
export function parseColor(hex: string): { r: number; g: number; b: number; a: number } {
  let c = hex.replace('#', '');
  if (c.length === 3 || c.length === 4) c = [...c].map((x) => x + x).join('');
  const n = parseInt(c.slice(0, 6).padEnd(6, '0'), 16) || 0;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: c.length >= 8 ? parseInt(c.slice(6, 8), 16) / 255 : 1 };
}
export function toHsva(hex: string): Hsva {
  const { r, g, b, a } = parseColor(hex); const R = r / 255, G = g / 255, B = b / 255;
  const mx = Math.max(R, G, B), d = mx - Math.min(R, G, B);
  const h = !d ? 0 : mx === R ? ((G - B) / d + 6) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: h * 60, s: mx ? d / mx : 0, v: mx, a };
}
export function fromHsva({ h, s, v, a }: Hsva): string {
  const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0'); };
  return `#${f(5)}${f(3)}${f(1)}${a < 1 ? Math.round(a * 255).toString(16).padStart(2, '0') : ''}`;
}

const Ruler: React.FC<{ tag: string; v: number; max: number; bg: string; label: string; on: (v: number, done: boolean) => void }> = ({ tag, v, max, bg, label, on }) => {
  const ref = useRef<HTMLDivElement>(null); const down = useRef(false);
  const go = (x: number, done: boolean) => { const r = ref.current!.getBoundingClientRect(); on(Math.min(1, Math.max(0, (x - r.left) / r.width)) * max, done); };
  return (
    <div className="ruler">
      <span className="ruler-tag" aria-hidden>{tag}</span><span className="ruler-val" aria-hidden>{Math.round(v)}</span>
      <div ref={ref} className="ruler-hit" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(v)}
        onPointerDown={(e) => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); go(e.clientX, false); }}
        onPointerMove={(e) => down.current && go(e.clientX, false)}
        onPointerUp={(e) => { if (down.current) { down.current = false; go(e.clientX, true); } }}
        onPointerCancel={() => { down.current = false; }}
        onKeyDown={(e) => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); on(Math.min(max, Math.max(0, v + k * (e.shiftKey ? 10 : 1))), true); } }}
      ><i style={{ left: `${(v / max) * 100}%` }} /><b style={{ background: bg }} /></div>
    </div>
  );
};

/** pickers/wheel_picker.dart + hsv_picker.dart: hue ring, SV square and H S L A rulers with a dot above. */
export const ColorPicker: React.FC<{ value: string; onChange: (hex: string, done: boolean) => void; label: string }> = ({ value, onChange, label }) => {
  const [c, setC] = useState(() => toHsva(value));
  const sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setC(toHsva(value)); } }, [value]);
  const put = (n: Partial<Hsva>, done: boolean) => { const next = { ...c, ...n }; setC(next); sent.current = fromHsva(next); onChange(sent.current, done); };
  const [text, setText] = useState<string | null>(null);
  const zone = useRef<'ring' | 'box' | null>(null);
  const wheel = (e: React.PointerEvent<HTMLDivElement>, done: boolean) => {
    const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    if (e.type === 'pointerdown') zone.current = Math.hypot(x, y) > 0.41 ? 'ring' : 'box';
    if (zone.current === 'ring') put({ h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 }, done);
    else put({ s: Math.min(1, Math.max(0, x / 0.6 + 0.5)), v: 1 - Math.min(1, Math.max(0, y / 0.6 + 0.5)) }, done);
  };
  const hue = `hsl(${c.h} 100% 50%)`; const a = (c.h * Math.PI) / 180;
  const drop = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
  return (
    <div className="cp" role="group" aria-label={label}>
      <div className="cp-head">
        <span className="cp-chip" style={{ '--c': value } as React.CSSProperties} />
        <input className="cp-hex" aria-label={`${label} hex`} spellCheck={false} value={text ?? value.toUpperCase()} onFocus={() => setText(value.toUpperCase())} onChange={(e) => setText(e.target.value)}
          onBlur={() => { if (text && /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text.trim())) { const v = fromHsva(toHsva(text.trim())); setC(toHsva(v)); sent.current = v; onChange(v, true); } setText(null); }}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        {drop && <button type="button" className="ico" aria-label={T.pickScreen} data-tip={T.pickScreen} onClick={() => new drop().open().then((r) => { setC(toHsva(r.sRGBHex)); sent.current = r.sRGBHex; onChange(r.sRGBHex, true); }, () => {})}><IconColorPicker size={18} /></button>}
      </div>
      <div className="cp-main">
        <div className="cp-rulers">
          <Ruler tag="H" label={`${label} hue`} v={c.h} max={359} bg="linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)" on={(h, d) => put({ h }, d)} />
          <Ruler tag="S" label={`${label} saturation`} v={c.s * 100} max={100} bg={`linear-gradient(90deg,#fff,${hue})`} on={(s, d) => put({ s: s / 100 }, d)} />
          <Ruler tag="L" label={`${label} brightness`} v={c.v * 100} max={100} bg={`linear-gradient(90deg,#000,${fromHsva({ ...c, v: 1, a: 1 })})`} on={(v, d) => put({ v: v / 100 }, d)} />
        </div>
        <div className="cp-wheel" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); wheel(e, false); }} onPointerMove={(e) => zone.current && wheel(e, false)} onPointerUp={(e) => { if (zone.current) { wheel(e, true); zone.current = null; } }} onPointerCancel={() => { zone.current = null; }}>
          <div className="cp-ring" />
          <div className="cp-box" style={{ background: `linear-gradient(0deg,#000,transparent),linear-gradient(90deg,#fff,${hue})` }} />
          <i style={{ left: `${50 + Math.cos(a) * 45.5}%`, top: `${50 + Math.sin(a) * 45.5}%`, background: hue }} />
          <i style={{ left: `${20 + c.s * 60}%`, top: `${20 + (1 - c.v) * 60}%`, background: fromHsva({ ...c, a: 1 }) }} />
        </div>
      </div>
      <Ruler tag="A" label={`${label} opacity`} v={c.a * 255} max={255} bg={`linear-gradient(90deg,transparent,${fromHsva({ ...c, a: 1 })}),repeating-conic-gradient(#ccc 0 25%,#fff 0 50%) 0/8px 8px`} on={(v, d) => put({ a: v / 255 }, d)} />
      <div className="cp-sw">{SWATCHES.map((s) => <button key={s} type="button" aria-label={s} style={{ background: s }} onClick={() => { setC(toHsva(s)); sent.current = s; onChange(s, true); }} />)}</div>
    </div>
  );
};
