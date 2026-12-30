import React, { useEffect, useRef, useState } from 'react';
import { IconRefresh } from '@tabler/icons-react';
import { clamp, useClock } from '../media/kit';
import type { Engine } from './engine';
import { inside, ratioOf, still, type Clip, type Project, type Selection, type TextItem } from './model';
import { carriedBy } from './follow';

type Patch = { x?: number; y?: number; rotation?: number; /** How many times bigger than before the drag. */ grow?: number };
/** The picture, with a frame around what is selected: drag it to move, a corner to resize, the round handle to turn. */
export const Stage: React.FC<{ engine: Engine; project: Project; sel: Selection; onSelect: (s: Selection) => void; onShape: (sel: NonNullable<Selection>, was: Project, patch: Patch) => void; /** Leaves out the frame around the selection. */ plain?: boolean; onMenu: (e: React.MouseEvent, hit: Selection) => void; children?: React.ReactNode }> = ({ engine, project, sel, onSelect, onShape, plain, onMenu, children }) => {
  const canvas = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLDivElement>(null);
  const [guide, setGuide] = useState({ x: false, y: false });
  useEffect(() => engine.show(canvas.current!), [engine]);
  const [w, h] = ratioOf(project);
  const run = (e: React.PointerEvent, on: (dx: number, dy: number, ev: PointerEvent) => void) => {
    e.preventDefault(); e.stopPropagation(); const x = e.clientX, y = e.clientY, id = e.pointerId; let far = false;
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; if (!far && Math.hypot(ev.clientX - x, ev.clientY - y) < 4) return; far = true; on(ev.clientX - x, ev.clientY - y, ev); };
    const end = () => { setGuide({ x: false, y: false }); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  const down = (e: React.PointerEvent) => {
    if (e.button || engine.exporting) return; const r = frame.current!.getBoundingClientRect(), hit = engine.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    if (plain) { if (hit) onSelect(hit); return; } onSelect(hit); if (!hit) return; if (engine.playing) engine.pause();
    const its = inside(project, hit)!, it = still(its.item, its.of(engine.clock.t), true) as Clip | TextItem;
    const on = carriedBy(its.item, its.of(engine.clock.t)), free = on.size === 1 && !on.turn, rad = (-on.turn * Math.PI) / 180;
    run(e, (px, py) => { const dx = (px * Math.cos(rad) - py * Math.sin(rad)) / on.size, dy = (px * Math.sin(rad) + py * Math.cos(rad)) / on.size; let x = it.x + dx / r.width, y = it.y + dy / r.height; const mx = free && Math.abs(x) < 0.012, my = free && Math.abs(y) < 0.012; if (mx) x = 0; if (my) y = 0; setGuide({ x: mx, y: my }); onShape(hit, project, { x, y }); });
  };
  return (
    <div className="ms-stage"><div ref={frame} className="ms-frame" style={{ '--ratio': w / h, aspectRatio: `${w} / ${h}` } as React.CSSProperties} onPointerDown={down} onContextMenu={(e) => { const r = e.currentTarget.getBoundingClientRect(); onMenu(e, engine.hit((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); }}>
      <canvas ref={canvas} className="is-chess" aria-label="Preview" />
      {guide.x && <i className="ms-guide" />}{guide.y && <i className="ms-guide is-h" />}
      {!plain && <Gizmo engine={engine} project={project} sel={sel} frame={frame} run={run} onShape={onShape} />}
      {children}
    </div></div>
  );
};

const Gizmo: React.FC<{ engine: Engine; project: Project; sel: Selection; frame: React.RefObject<HTMLDivElement | null>; run: (e: React.PointerEvent, on: (dx: number, dy: number, ev: PointerEvent) => void) => void; onShape: (sel: NonNullable<Selection>, was: Project, patch: Patch) => void }> = ({ engine, project, sel, frame, run, onShape }) => {
  useClock(engine.clock);
  // The box comes from the engine, which gets the project just after this is drawn.
  const [, again] = useState(0); useEffect(() => again((n) => n + 1), [project, sel]);
  if (!sel || engine.playing || engine.exporting) return null;
  const b = engine.boxOf(sel), c = frame.current?.querySelector('canvas'); if (!b || !c) return null; const { width: pw, height: ph } = engine.picture;
  const centre = () => { const r = frame.current!.getBoundingClientRect(); return { x: r.left + (b.x / pw) * r.width, y: r.top + (b.y / ph) * r.height }; };
  // The turning handle sits below the box, or as far down as the picture goes.
  const rad = (b.turn * Math.PI) / 180, dx = -Math.sin(rad), dy = Math.cos(rad), unit = ph / Math.max(1, c.clientHeight), rim = 18 * unit, far = (p: number, d: number, size: number) => (Math.abs(d) < 1e-3 ? Infinity : ((d > 0 ? size - rim : rim) - p) / d), reach = Math.max(0, Math.min(b.h / 2 + 24 * unit, far(b.x, dx, pw), far(b.y, dy, ph)));
  const resize = (e: React.PointerEvent) => { const m = centre(), d0 = Math.max(8, Math.hypot(e.clientX - m.x, e.clientY - m.y)); run(e, (_x, _y, ev) => onShape(sel, project, { grow: Math.hypot(ev.clientX - m.x, ev.clientY - m.y) / d0 })); };
  const turn = (e: React.PointerEvent) => { const m = centre(), at = (x: number, y: number) => (Math.atan2(y - m.y, x - m.x) * 180) / Math.PI, a0 = at(e.clientX, e.clientY); run(e, (_x, _y, ev) => { let r = b.turn + at(ev.clientX, ev.clientY) - a0; r = ((((r + 180) % 360) + 360) % 360) - 180; const near = Math.round(r / 45) * 45; onShape(sel, project, { rotation: Math.abs(r - near) < 3 ? near : Math.round(r) }); }); };
  return (
    <div className="ms-gizmo" style={{ left: `${(b.x / pw) * 100}%`, top: `${(b.y / ph) * 100}%`, width: `${(b.w / pw) * 100}%`, height: `${(b.h / ph) * 100}%`, transform: `translate(-50%,-50%) rotate(${clamp(b.turn, -180, 180)}deg)` }}>
      {[0, 1, 2, 3].map((i) => <i key={i} className={`ms-corner c${i}`} onPointerDown={resize} />)}<i className="ms-turn" style={{ top: `${50 + (reach / Math.max(1, b.h)) * 100}%` }} onPointerDown={turn}><IconRefresh size={13} stroke={2.4} /></i>
    </div>
  );
};
