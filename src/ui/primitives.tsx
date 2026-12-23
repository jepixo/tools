import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { D, reducedMotion } from './motion';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
export { cx };

type ElevatedProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  depth?: number; radius?: number; base?: string; face?: string; on?: boolean; tip?: string;
};
/**
 * components/elevated_button.dart. The face sits `depth` px up-left of its base and
 * travels onto it on press (100ms ease), holding 50ms before it springs back.
 */
export const Elevated = React.forwardRef<HTMLButtonElement, ElevatedProps>(
  ({ depth = 3, radius = 10, base, face, on, tip, className, style, children, ...rest }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-label={rest['aria-label'] ?? (typeof children === 'string' ? undefined : tip)}
      aria-pressed={on}
      data-tip={tip}
      className={cx('elv', on && 'is-on', className)}
      style={{ '--d': `${depth}px`, '--r': `${radius}px`, ...(base && { '--base': base }), ...(face && { '--face': face }), ...style } as React.CSSProperties}
      {...rest}
    >
      {children}
    </button>
  ),
);
Elevated.displayName = 'Elevated';

/** custom_border: a dashed outline whose dashes travel one pattern length per cycle. */
export const DashBorder: React.FC<{
  color: string; dash?: [number, number]; width?: number; radius?: number; ms?: number; inset?: number;
}> = ({ color, dash = [30, 10], width = 2, radius = 20, ms = 5500, inset = 0 }) => (
  <svg className="dash-border" aria-hidden style={{ inset }}>
    <rect
      x={width / 2} y={width / 2} rx={radius} ry={radius} fill="none" stroke={color} strokeWidth={width}
      strokeDasharray={dash.join(' ')}
      style={{ width: `calc(100% - ${width}px)`, height: `calc(100% - ${width}px)`, '--sum': -(dash[0] + dash[1]), animationDuration: `${ms}ms` } as React.CSSProperties}
    />
  </svg>
);

/** animated_text_kit TypewriterAnimatedText: types, holds, then moves to the next line. */
export const Typewriter: React.FC<{
  lines: { text: string; className?: string }[]; speed?: number; pause?: number; cursor?: boolean; className?: string;
}> = ({ lines, speed = 100, pause = 1000, cursor = true, className }) => {
  const still = reducedMotion();
  const [i, setI] = useState(0);
  const [n, setN] = useState(still ? 999 : 0);
  const line = lines[i % lines.length];
  useEffect(() => {
    if (still) return;
    const done = n >= line.text.length;
    if (done && lines.length === 1) return;
    const id = window.setTimeout(() => { if (done) { setN(0); setI((v) => v + 1); } else setN((v) => v + 1); }, done ? pause : speed);
    return () => clearTimeout(id);
  }, [n, i, line.text, lines.length, pause, speed, still]);
  return (
    <span className={cx('typewriter', className, line.className)} aria-label={line.text} onClick={() => setN(line.text.length)}>
      <span aria-hidden>{line.text.slice(0, n)}{cursor && n < line.text.length ? '_' : ''}</span>
    </span>
  );
};

/** number_counting_animation: digits roll upward before landing on the value. */
export const RollingNumber: React.FC<{ value: string | number; className?: string }> = ({ value, className }) => {
  const s = String(value);
  return (
    <span className={cx('rolling', className)} aria-label={s}>
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={i} className="roll-col" aria-hidden>
            <span className="roll-strip" style={{ transform: `translateY(${-(Number(ch)) * 10}%)`, transitionDelay: `${i * 30}ms` }}>
              {Array.from({ length: 10 }, (_, d) => <span key={d}>{d}</span>)}
            </span>
          </span>
        ) : <span key={i} aria-hidden>{ch}</span>,
      )}
    </span>
  );
};

/** animated_toggle_switch `.dual`: an outlined thumb slides (400ms easeInOutExpo) past its label. */
export const DualSwitch: React.FC<{
  on: boolean; onChange: (v: boolean) => void; icons: [React.ReactNode, React.ReactNode]; labels: [string, string]; label?: string;
}> = ({ on, onChange, icons, labels, label }) => (
  <button type="button" role="switch" aria-checked={on} aria-label={label ?? labels[on ? 1 : 0]} className={cx('dual', on && 'is-on')} onClick={() => onChange(!on)}>
    <span className="dual-thumb"><span className="dual-ico">{icons[0]}</span><span className="dual-ico">{icons[1]}</span></span>
    <span className="dual-text">{labels[on ? 1 : 0]}</span>
  </button>
);

/** The dark sliding thumb behind Billblaze's PAGE / list toggles. Sizes itself to its labels. */
export function Segmented<T extends string>({ value, onChange, items, label, className }: {
  value: T; onChange: (v: T) => void; items: { value: T; label: React.ReactNode; tip?: string }[]; label: string; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = box.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) { ro.observe(box.current); [...box.current.children].forEach((c) => ro.observe(c)); }
    return () => ro.disconnect();
  }, [value, items.length]);
  return (
    <div ref={box} className={cx('seg', className)} role="radiogroup" aria-label={label}>
      {thumb && <span className="seg-thumb" style={{ transform: `translateX(${thumb.x}px)`, width: thumb.w }} />}
      {items.map((it) => (
        <button key={it.value} type="button" role="radio" aria-checked={it.value === value} data-tip={it.tip} aria-label={it.tip} onClick={() => onChange(it.value)}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** components/balloon_slider: a balloon trails the thumb and leans with its lag. */
export const BalloonSlider: React.FC<{
  value: number; min?: number; max?: number; step?: number; onChange: (v: number, done: boolean) => void; color?: string; label: string; format?: (v: number) => string;
}> = ({ value, min = 0, max = 100, step = 1, onChange, color = 'var(--ink)', label, format = String }) => {
  const track = useRef<HTMLDivElement>(null);
  const balloon = useRef<SVGGElement>(null);
  const live = useRef({ active: false, x: 0, scale: 0, raf: 0 });
  const ratio = max === min ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)));
  const target = useRef(ratio); target.current = ratio;

  // render.dart: x += diff/10 per frame, scale += 0.08 per frame, angle = -atan(diff / dy)
  const loop = () => {
    const s = live.current; const el = track.current; const b = balloon.current;
    if (!el || !b) return;
    const tx = target.current * el.clientWidth;
    const diff = tx - s.x;
    s.x += diff / 10;
    s.scale = Math.min(1, Math.max(0, s.scale + (s.active ? 0.08 : -0.08)));
    b.setAttribute('transform', `translate(${s.x} -45) scale(${s.scale}) rotate(${(-Math.atan(diff / 45) * 180) / Math.PI})`);
    s.raf = s.active || s.scale > 0 ? requestAnimationFrame(loop) : 0;
  };
  useEffect(() => () => cancelAnimationFrame(live.current.raf), []);
  const set = (clientX: number, done = false) => {
    const r = track.current!.getBoundingClientRect();
    const raw = min + Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * (max - min);
    onChange(Number((Math.round(raw / step) * step).toFixed(4)), done);
  };
  const nudge = (d: number) => onChange(Math.min(max, Math.max(min, Number((value + d * step).toFixed(4)))), true);
  return (
    <div
      ref={track} className="balloon" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
      style={{ '--bc': color, '--p': ratio } as React.CSSProperties}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const s = live.current; s.active = true; s.x = target.current * e.currentTarget.clientWidth;
        if (!s.raf && !reducedMotion()) s.raf = requestAnimationFrame(loop);
        set(e.clientX);
      }}
      onPointerMove={(e) => live.current.active && set(e.clientX)}
      onPointerUp={(e) => { if (live.current.active) { live.current.active = false; set(e.clientX, true); } }}
      onPointerCancel={() => { live.current.active = false; }}
      onKeyDown={(e) => {
        const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
        if (k) { e.preventDefault(); nudge(k); }
      }}
    >
      <span className="balloon-track" /><span className="balloon-fill" /><span className="balloon-thumb" />
      <svg aria-hidden className="balloon-svg">
        <g ref={balloon} transform="scale(0)">
          <path d="M25 -10 A25 25 0 0 0 -25 -10 Q-25 8 -3 30 Q0 40 3 30 Q25 8 25 -10Z" fill={color} />
          <text textAnchor="middle" y={-6} fill="#fff" fontWeight={700} fontSize={12}>{format(value)}</text>
        </g>
      </svg>
    </div>
  );
};

/** FadeIn* from animate_do with `from: 3`: a 3px nudge plus fade over 150ms. */
export const FadeIn: React.FC<{ from?: 'up' | 'down' | 'left' | 'right'; dist?: number; ms?: number; delay?: number; className?: string; children: React.ReactNode; style?: React.CSSProperties }> =
  ({ from = 'up', dist = 3, ms = D.short3, delay = 0, className, children, style }) => (
    <div
      className={cx('fade-in', className)}
      style={{ '--fx': from === 'left' ? `${-dist}px` : from === 'right' ? `${dist}px` : 0, '--fy': from === 'up' ? `${dist}px` : from === 'down' ? `${-dist}px` : 0, animationDuration: `${ms}ms`, animationDelay: `${delay}ms`, ...style } as React.CSSProperties}
    >{children}</div>
  );

/** loading_animation_widget newtonCradle. */
export const Cradle: React.FC<{ size?: number; label: string }> = ({ size = 90, label }) => (
  <div className="cradle" role="status" aria-label={label} style={{ width: size, height: size }}><i /><i /><i /><i /></div>
);
