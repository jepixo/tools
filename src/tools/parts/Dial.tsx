import React, { useRef } from 'react';
import { Drum } from './Drum';

const TICKS = 60, pt = (deg: number, r: number) => [120 + r * Math.sin((deg * Math.PI) / 180), 120 - r * Math.cos((deg * Math.PI) / 180)];

/** A kitchen timer. Turn the knob to wind it, a minute per click; it runs back to zero with the countdown. */
export const Dial: React.FC<{ seconds: number; running: boolean; label: string; onWind: (seconds: number) => void }> = ({ seconds, running, label, onWind }) => {
  const svg = useRef<SVGSVGElement>(null), grab = useRef<number | null>(null);
  const min = Math.min(60, seconds / 60), text = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  const angle = (e: React.PointerEvent) => { const r = svg.current!.getBoundingClientRect(); return ((Math.atan2(e.clientX - r.left - r.width / 2, -(e.clientY - r.top - r.height / 2)) * 180) / Math.PI + 360) % 360; };
  const wind = (m: number) => onWind(Math.max(1, Math.min(60, Math.round(m))) * 60);
  const turn = (e: React.PointerEvent) => {
    if (grab.current === null) return;
    let step = angle(e) / 6 - (grab.current % 60); if (step > 30) step -= 60; if (step < -30) step += 60; // the short way round, stopping at both ends
    grab.current = Math.max(0, Math.min(60, grab.current + step)); wind(grab.current);
  };
  const [kx, ky] = pt(min * 6, 74);
  return (
    <div className={`dial${running ? ' is-running' : ''}`} role="slider" tabIndex={0} aria-label={label} aria-valuemin={1} aria-valuemax={60} aria-valuenow={Math.ceil(min)} aria-valuetext={text}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grab.current = min; turn(e); }} onPointerMove={turn} onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
      onKeyDown={(e) => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (d) { e.preventDefault(); wind(Math.ceil(min) + d); } }}>
      <svg ref={svg} viewBox="0 0 240 240" aria-hidden>
        {Array.from({ length: TICKS }, (_, i) => { const big = i % 5 === 0, a = pt(i * 6, big ? 96 : 101), b = pt(i * 6, 113); return <path key={i} className={i < min ? 'is-on' : undefined} d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`} strokeWidth={big ? 6 : 4} />; })}
        <circle className="dial-face" cx="120" cy="120" r="88" /><circle className="dial-knob" cx={kx} cy={ky} r="7" />
      </svg>
      <Drum className="dial-time">{text}</Drum>
    </div>
  );
};
