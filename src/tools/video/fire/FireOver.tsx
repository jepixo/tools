import React, { useEffect, useRef, useState } from 'react';
import { IconArrowsMove, IconBulb, IconCamera, IconCube, IconFlame, IconFocus2, IconPoint, IconSunHigh, IconViewfinder } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { IconButton, clamp, useClock } from '../../media/kit';
import { nowOf, useGrade } from '../colour';
import { fullOf } from '../model';
import { named, nodeValue } from '../nodes';
import type { V3 } from './grid';
import { along, handlesOf, pictureOf, seen, sunTo, under, type Grip } from './handles';
import { isFire } from './nodes';

/** Whether a node of a fire is chosen, so that what it stands for can be grabbed in the player. */
export const useFireOver = () => { const { s, clip, node } = useGrade(); return !!clip && !!s.fire && !!node && s.colour.node === node.id && isFire(node) && !node.baked && !s.engine.exporting && !s.playing; };
const ICONS = { sun: IconSunHigh, lamp: IconBulb, spot: IconViewfinder, aim: IconFocus2, shape: IconFlame, force: IconArrowsMove };
const round = (x: number, k: number) => Math.round(x * k) / k, css = (c: V3) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055))).join(' ')})`;

/** Lights, shapes and forces of a fire on the picture. Pulling one moves its sliders, or puts a keyframe where they have some. */
export const FireOver: React.FC = () => {
  const g = useGrade(), { s, clip, node } = g, { engine } = s; useClock(engine.clock); const [, again] = useState(0), ref = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, [number, number]>()); useEffect(() => again((n) => n + 1), [s.project]);
  const b = clip && engine.frameOf(g.sel), W = engine.picture.width, H = engine.picture.height, now = clip && nowOf(s, clip), l = now ? fullOf(now) : [], pic = node && pictureOf(l, node.id), h = pic && handlesOf(l, pic), live = useRef({ far: 1, round: 0, up: 0, x: 0, y: 0 }), stand = useRef(live.current);
  const cam = h?.camera, looking = !!cam && node?.id === cam.id;
  // A wheel has to be listened to like this, or the page would scroll as well.
  const wheel = useRef<(e: WheelEvent) => void>(() => {}); useEffect(() => { const el = ref.current; if (!el || !looking) return; const on = (e: WheelEvent) => wheel.current(e); el.addEventListener('wheel', on, { passive: false }); return () => el.removeEventListener('wheel', on); }, [looking]);
  if (!clip || !now || !node || !b || !h) return null;
  const wide = b.w / b.h, flipX = 'flipX' in now && !!now.flipX, flipY = 'flipY' in now && !!now.flipY, { view, size } = h;
  const local = (e: { clientX: number; clientY: number }): [number, number] => { const r = ref.current!.parentElement!.getBoundingClientRect(), dx = ((e.clientX - r.left) / r.width) * W - b.x, dy = ((e.clientY - r.top) / r.height) * H - b.y, k = (-b.turn * Math.PI) / 180, x = (dx * Math.cos(k) - dy * Math.sin(k)) / b.w, y = (dx * Math.sin(k) + dy * Math.cos(k)) / b.h; return [0.5 + (flipX ? -x : x), 0.5 + (flipY ? -y : y)]; };
  const set = (id: string, op: string, p: Record<string, number>, tag: string) => s.turn(g.sel, Object.fromEntries(Object.entries(p).map(([k, x]) => [named(id, `s.${op}.${k}`), x])), tag), op = (id: string) => l.find((n) => n.id === id)!.op!;
  const place = (t: Grip, p: V3, tag: string) => set(t.id, op(t.id), Object.fromEntries(['x', 'y', 'z'].map((k, i) => [`${t.dial}.${k}`, clamp(round(p[i], 100), t.kind === 'shape' || t.kind === 'force' ? -10 : -20, t.kind === 'shape' || t.kind === 'force' ? 10 : 20)])), tag), aimed = (t: Grip, [a, c]: [number, number], tag: string) => set(t.id, op(t.id), { round: round(a, 10), up: round(c, 10) }, tag), choose = (id: string) => s.setColour({ board: g.board, node: id });
  const pull = (e: React.PointerEvent, on: (p: [number, number], from: [number, number]) => void) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); engine.pause(); const from = local(e), x = e.clientX, y = e.clientY, id = e.pointerId; let far = false; const move = (ev: PointerEvent) => { if (ev.pointerId !== id || (!far && Math.hypot(ev.clientX - x, ev.clientY - y) < 4)) return; far = true; on(local(ev), from); }, end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); };
  /** Where a grip is drawn. One that is out of the picture waits at its edge, so that it can always be reached. */
  const spot = (p: V3) => { const q = seen(view, p, wide), away = q.far < 0.05 || q.x < 0.02 || q.x > 0.98 || q.y < 0.03 || q.y > 0.97; return { ...q, away, x: clamp(q.far < 0.05 ? 1 - q.x : q.x, 0.03, 0.97), y: clamp(q.far < 0.05 ? 0.97 : q.y, 0.04, 0.96) }; };
  const grab = (e: React.PointerEvent, t: Grip) => { choose(t.id); if (t.held) { e.stopPropagation(); return; } const at = spot(t.at), tag = `fire${Math.round(e.timeStamp)}`, deep = Math.max(0.2, at.far); pull(e, (p, q) => { const x = at.x + p[0] - q[0], y = at.y + p[1] - q[1]; if (t.kind === 'sun') aimed(t, sunTo(view, size, t.round!, t.up!, x, y, wide), tag); else place(t, under(view, x, y, deep, wide), tag); }); };
  const slide = (e: React.PointerEvent, t: Grip) => { choose(t.id); if (t.held) { e.stopPropagation(); return; } const tag = `fire${Math.round(e.timeStamp)}`; pull(e, (p, q) => place(t, along(view, t.at, p[0] - q[0], p[1] - q[1], wide), tag)); };
  const nudge = (e: React.KeyboardEvent, t: Grip) => { const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]; if (!k || t.held) return; e.preventDefault(); e.stopPropagation(); const m = e.shiftKey ? 5 : 1; if (t.kind === 'sun') aimed(t, [t.round! + k[0] * m, clamp(t.up! + k[1] * m, -89, 89)], 'firekeys'); else place(t, t.at.map((x, i) => x + (view.x[i] * k[0] + view.y[i] * k[1]) * 0.02 * m) as V3, 'firekeys'); };
  /* The camera: one finger goes round, two fingers come closer and move. */
  const val = (k: string) => nodeValue(cam!, `s.firecam.${k}`), start = () => { live.current = { ...stand.current }; }, look = (p: Record<string, number>, tag: string) => set(cam!.id, 'firecam', p, tag);
  if (cam) stand.current = { far: val('far'), round: val('round'), up: val('up'), x: val('aim.x'), y: val('aim.y') };
  wheel.current = (e) => { if (!cam || cam.ins?.far) return; e.preventDefault(); e.stopPropagation(); look({ far: clamp(round(val('far') * Math.exp(clamp(e.deltaY, -120, 120) * 0.0015), 100), 0.1, 6) }, 'firefar'); };
  const orbit = (e: React.PointerEvent) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); engine.pause(); const f = fingers.current; f.set(e.pointerId, local(e)); if (f.size > 2) return; start(); if (f.size === 2) return; const tag = `firecam${Math.round(e.timeStamp)}`; let from = new Map(f), two = false;
    const move = (ev: PointerEvent) => {
      if (!f.has(ev.pointerId)) return; f.set(ev.pointerId, local(ev)); const l = [...f.keys()], a = f.get(l[0])!; if (f.size === 2 !== two) { two = f.size === 2; from = new Map(f); start(); return; } const a0 = from.get(l[0]); if (!a0) { from = new Map(f); start(); return; } const w = live.current;
      if (!two) { look({ round: round(clamp(w.round - (a[0] - a0[0]) * wide * 200, -360, 360), 10), up: round(clamp(w.up + (a[1] - a0[1]) * 150, -80, 85), 10) }, tag); return; }
      const c = f.get(l[1])!, c0 = from.get(l[1]); if (!c0) return; const apart = (p: number[], q: number[]) => Math.max(0.02, Math.hypot((p[0] - q[0]) * wide, p[1] - q[1])), far = clamp(w.far * (apart(a0, c0) / apart(a, c)), 0.1, 6), tall = far * Math.max(size[1], Math.max(size[0], size[2]) * 0.8);
      look({ far: round(far, 100), 'aim.x': round(clamp(w.x - (((a[0] + c[0] - a0[0] - c0[0]) / 2) * wide * tall * view.x[0]) / size[0], -2, 2), 100), 'aim.y': round(clamp(w.y + (((a[1] + c[1] - a0[1] - c0[1]) / 2) * tall) / size[1], -2, 2), 100) }, tag);
    }, end = (ev: PointerEvent) => { f.delete(ev.pointerId); if (f.size) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  const frame = { left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `${(b.w / W) * 100}%`, height: `${(b.h / H) * 100}%`, transform: `translate(-50%,-50%) rotate(${b.turn}deg) scale(${flipX ? -1 : 1},${flipY ? -1 : 1})` }, near = 0.05;
  const way = (p: V3[]) => p.map((x) => seen(view, x, wide)).reduce((d, q, i, all) => (q.far < near ? d : `${d}${i && all[i - 1].far >= near ? 'L' : 'M'}${(q.x * 100).toFixed(2)} ${(q.y * 100).toFixed(2)}`), ''), at = (q: { x: number; y: number }) => ({ left: `${q.x * 100}%`, top: `${q.y * 100}%` });
  return <div ref={ref} className={cx('cg-over fv-over', looking && 'is-camera')} onPointerDown={looking ? orbit : undefined}>
    <div className="cg-frame" style={frame}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>{h.lines.map((x, i) => <path key={i} d={way(x.p)} className={cx(x.soft && 'is-soft', x.id === node.id && 'is-on')} vectorEffect="non-scaling-stroke" />)}</svg>
      {!looking && h.grips.map((t) => { const q = spot(t.at), foot = (t.kind === 'lamp' || t.kind === 'spot') && spot([t.at[0], 0, t.at[2]]), Icon = ICONS[t.kind], on = node.id === t.id; return <React.Fragment key={`${t.id}${t.kind}`}>
        {foot && !foot.away && <button type="button" className={cx('fv-foot', on && 'is-on')} style={at(foot)} aria-label={`Slide ${t.name} over the floor`} data-tip="Slide it over the floor" disabled={t.held} onPointerDown={(e) => slide(e, t)}><IconPoint size={14} /></button>}
        <button type="button" className={cx('fv-grip', `is-${t.kind}`, on && 'is-on', q.away && 'is-away', t.held && 'is-held')} style={{ ...at(q), ...(t.colour ? { '--lamp': css(t.colour) } : {}) } as React.CSSProperties} aria-label={`Move ${t.name}`} data-tip={t.held ? `${t.name}: a wire decides where it is` : t.name} onPointerDown={(e) => grab(e, t)} onKeyDown={(e) => nudge(e, t)}>{t.kind === 'shape' && t.name.startsWith('Solid') ? <IconCube size={16} /> : <Icon size={16} />}</button>
      </React.Fragment>; })}
    </div>
    {cam && <IconButton className="fv-look" tip={looking ? 'Back to the lights and shapes' : 'Look around the fire'} on={looking} onPointerDown={(e) => e.stopPropagation()} onClick={() => choose(looking ? h.grips[0]?.id ?? pic!.id : cam.id)}><IconCamera size={18} /></IconButton>}
  </div>;
};
