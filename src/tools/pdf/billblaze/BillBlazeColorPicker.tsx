import React, { useEffect, useRef } from 'react';
import { BbNumberInput, BbTextInput } from './BillBlazeInputs';

function hexToRgba(hex: string): { r: number; g: number; b: number; a: number } {
  const c = (hex || '#FFFFFFFF').replace('#', '').trim();
  if (c.length === 8) {
    return {
      a: parseInt(c.slice(0, 2), 16),
      r: parseInt(c.slice(2, 4), 16),
      g: parseInt(c.slice(4, 6), 16),
      b: parseInt(c.slice(6, 8), 16),
    };
  }
  const full = c.length === 3 ? c.split('').map((x) => x + x).join('') : c.padEnd(6, 'F').slice(0, 6);
  return {
    a: 255,
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHexA(h: number, s: number, l: number, a: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const c = s * Math.min(l, 1 - l);
  const f = (n: number) => l - c * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toH = (v: number) => Math.round(v * 255).toString(16).padStart(2, '0').toUpperCase();
  const aHex = Math.round(Math.max(0, Math.min(255, a))).toString(16).padStart(2, '0').toUpperCase();
  return `#${aHex}${toH(f(0))}${toH(f(8))}${toH(f(4))}`;
}

export const BillBlazeColorPicker: React.FC<{
  label?: string;
  value: string;
  onChange: (hex8: string) => void;
}> = ({ label = 'color', value, onChange }) => {
  const rgba = hexToRgba(value);
  const hsl = rgbToHsl(rgba.r, rgba.g, rgba.b);
  const wheelRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = wheelRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const cx = 54;
    const cy = 54;
    ctx.clearRect(0, 0, 108, 108);

    for (let deg = 0; deg < 360; deg += 2) {
      ctx.beginPath();
      ctx.strokeStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.lineWidth = 10;
      const a1 = ((deg - 1.5) * Math.PI) / 180;
      const a2 = ((deg + 1.5) * Math.PI) / 180;
      ctx.arc(cx, cy, 46, a1, a2);
      ctx.stroke();
    }

    const sq = 52;
    const sx = cx - sq / 2;
    const sy = cy - sq / 2;
    ctx.fillStyle = `hsl(${hsl.h}, 100%, 50%)`;
    ctx.fillRect(sx, sy, sq, sq);

    const wg = ctx.createLinearGradient(sx, 0, sx + sq, 0);
    wg.addColorStop(0, 'rgba(255,255,255,1)');
    wg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = wg;
    ctx.fillRect(sx, sy, sq, sq);

    const bg = ctx.createLinearGradient(0, sy, 0, sy + sq);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = bg;
    ctx.fillRect(sx, sy, sq, sq);

    const hr = (hsl.h * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(cx + 46 * Math.cos(hr), cy + 46 * Math.sin(hr), 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [hsl.h]);

  const handleWheelClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - 54;
    const y = e.clientY - r.top - 54;
    const dist = Math.hypot(x, y);
    if (dist >= 36) {
      let deg = (Math.atan2(y, x) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      onChange(hslToHexA(Math.round(deg), hsl.s || 80, hsl.l || 50, rgba.a));
    } else {
      const sq = 52;
      const sx = Math.min(1, Math.max(0, (x + sq / 2) / sq));
      const sy = Math.min(1, Math.max(0, (y + sq / 2) / sq));
      const newS = Math.round(sx * 100);
      const newL = Math.round((1 - sy) * (100 - sx * 50));
      onChange(hslToHexA(hsl.h, newS, newL, rgba.a));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="row" style={{ gap: 6 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '1.5px solid #293132',
              background: `rgba(${rgba.r},${rgba.g},${rgba.b},${rgba.a / 255})`,
              display: 'inline-block',
            }}
          />
          <span style={{ fontSize: 12, fontWeight: 600 }}>{label}</span>
        </div>
        <BbTextInput
          variant="inline"
          style={{ width: 96, textAlign: 'right', fontSize: 11.5 }}
          value={value}
          onChange={onChange}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 108px', gap: 8, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {[
            {
              lbl: 'H',
              val: hsl.h,
              max: 360,
              bg: 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)',
              set: (v: number) => onChange(hslToHexA(v, hsl.s, hsl.l, rgba.a)),
            },
            {
              lbl: 'S',
              val: hsl.s,
              max: 100,
              bg: `linear-gradient(90deg,hsl(${hsl.h},0%,${hsl.l}%),hsl(${hsl.h},100%,${hsl.l}%))`,
              set: (v: number) => onChange(hslToHexA(hsl.h, v, hsl.l, rgba.a)),
            },
            {
              lbl: 'L',
              val: hsl.l,
              max: 100,
              bg: `linear-gradient(90deg,#000,hsl(${hsl.h},${hsl.s}%,50%),#fff)`,
              set: (v: number) => onChange(hslToHexA(hsl.h, hsl.s, v, rgba.a)),
            },
            {
              lbl: 'A',
              val: rgba.a,
              max: 255,
              bg: `linear-gradient(90deg,rgba(${rgba.r},${rgba.g},${rgba.b},0),rgb(${rgba.r},${rgba.g},${rgba.b}))`,
              set: (v: number) => onChange(hslToHexA(hsl.h, hsl.s, hsl.l, v)),
            },
          ].map((s) => (
            <div key={s.lbl} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <div className="row" style={{ justifyContent: 'space-between', fontSize: 10, fontWeight: 700, alignItems: 'center' }}>
                <span>{s.lbl}</span>
                <BbNumberInput value={s.val} min={0} max={s.max} width={40} fontSize={10.5} onChange={s.set} />
              </div>
              <input
                type="range"
                min={0}
                max={s.max}
                value={s.val}
                className="bb-color-slider"
                onChange={(e) => s.set(Number(e.target.value))}
                style={{ background: s.bg }}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <canvas
            ref={wheelRef}
            width={108}
            height={108}
            onPointerDown={handleWheelClick}
            style={{ width: 96, height: 96, cursor: 'crosshair', touchAction: 'none' }}
          />
          <span style={{ fontSize: 10, fontWeight: 600, color: '#293132' }}>
            {hsl.l >= 97 ? 'white' : hsl.l <= 6 ? 'black' : `hsl(${hsl.h}°)`}
          </span>
        </div>
      </div>
    </div>
  );
};
