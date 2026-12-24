import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { aim, createHead, hang, type MovingHead } from './movingHead';
import { ToolIcon } from './ToolIcon';

export interface LampHandle { busy: (on: boolean) => void; done: () => void; nudge: (v: number) => void }
const X = 82, TOP = -30, R = 8.5, ICON = { x: 27, y: 58 };

/** The landing page's stage light, one of it, on the open tool's icon. It searches while the tool works, flashes when it is done, and can be switched off. */
export const ToolLamp: React.FC<{ id: string; ref?: React.Ref<LampHandle> }> = ({ id, ref }) => {
  const box = useRef<HTMLDivElement>(null), ray = useRef<HTMLDivElement>(null), body = useRef<SVGSVGElement>(null);
  const s = useRef({ busy: false, kick: 0, wake: () => { /* set below */ } });
  useImperativeHandle(ref, () => ({
    busy: (on) => { s.current.busy = on; s.current.wake(); },
    done: () => { const b = box.current; if (!b) return; delete b.dataset.done; void b.offsetWidth; b.dataset.done = ''; s.current.kick = 0.12; s.current.wake(); },
    nudge: (v) => { s.current.kick = v; s.current.wake(); },
  }), []);
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, m: MovingHead = createHead(ray.current!, body.current!, 1.6);
    hang(m, X, TOP, R, 34, 26); m.tilt = 0; let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = Math.min(3, last ? (now - last) / 16.7 : 1); last = now; m.tiltV += s.current.kick; m.panV += s.current.kick / 2; s.current.kick = 0;
      const sway = s.current.busy && !still ? Math.sin(now / 420) : 0;
      aim(m, { x: ICON.x + sway * 26, y: ICON.y - Math.abs(sway) * 6 }, 44, dt, still);
      box.current!.style.setProperty('--ray', `${m.turn + 270}deg`);
      if (!still && (s.current.busy || Math.abs(m.tiltV) + Math.abs(m.panV) > 0.0004 || Math.abs(m.far - Math.hypot(ICON.x - m.x, ICON.y - m.y)) > 0.3)) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
    };
    s.current.wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
    s.current.wake(); return () => { cancelAnimationFrame(raf); raf = 0; s.current.wake = () => { /* gone */ }; };
  }, []);
  return (
    <div ref={box} className="tool-lamp" aria-hidden onClick={(e) => { const d = e.currentTarget.dataset; if ('off' in d) delete d.off; else d.off = ''; s.current.kick = 0.1; s.current.wake(); }}>
      <div ref={ray} className="ray"><div className="lamp-beam"><i /></div></div>
      <span className="tool-lit"><ToolIcon id={id} /><ToolIcon id={id} className="is-lit" /></span>
      <svg ref={body} className="head" />
    </div>
  );
};
