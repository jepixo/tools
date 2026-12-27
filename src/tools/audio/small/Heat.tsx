import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from '../../../i18n';
import { formatAudioTime } from '../../../utils/audioCore';
import { clamp, useSize } from '../../media/kit';
import { PITCHES, Spectrum } from '../spectrum';
import type { Player } from '../mixer';
import { freqAt, freqTo, hz } from '../studio';

/** A stretch of time and of pitch. */
export interface Mark { a: number; z: number; lo: number; hi: number }
export type View = [from: number, to: number];
const SIDE = 40, RULE = 20, LEAST = 0.05;

/** The whole sound as a picture: time from left to right, pitch from low to high, bright where it is loud. Pressing plays from there; where parts can be marked, dragging marks one. */
export const Heat: React.FC<{ buf: AudioBuffer; player: Player; view: View; onView: (v: View) => void; mark?: Mark | null; onMark?: (m: Mark | null) => void; onSeek: (t: number) => void }> = ({ buf, player, view: [a, z], onView, mark, onMark, onSeek }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), over = useRef<HTMLCanvasElement>(null), line = useRef<HTMLElement>(null), { w, h } = useSize(box), W = Math.max(1, w - SIDE), H = Math.max(1, h - RULE), long = buf.duration, down = useRef<{ t: number; f: number; x: number; y: number; far: boolean } | null>(null), [tip, setTip] = useState('');
  const x = (s: number) => ((s - a) / (z - a)) * W, y = (f: number) => (1 - clamp(freqTo(f), 0, 1)) * H;
  const look = (span: number, mid: number) => { const s = clamp(span, Math.min(long, LEAST), long), at = clamp(mid - s / 2, 0, long - s); onView([at, at + s]); }, now = () => (player.clock.t >= a && player.clock.t <= z ? player.clock.t : (a + z) / 2), live = useRef({ a, z, W, look }); live.current = { a, z, W, look };
  useEffect(() => { const el = box.current!; const f = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const v = live.current, p = clamp((e.clientX - el.getBoundingClientRect().left) / v.W, 0, 1), s = v.z - v.a, n = s * Math.exp(clamp(e.deltaY, -200, 200) / 250); v.look(n, v.a + p * s + (0.5 - p) * n); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  useEffect(() => {
    const c = over.current; if (!c || w < 60) return; const k = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d')!; g.setTransform(k, 0, 0, k, 0, 0); g.font = '400 11px Lexend, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = 'rgb(255 255 255 / .75)';
    for (const f of PITCHES) { const Y = y(f); if (Y < 7 || Y > H - 4) continue; g.fillText(hz(f), W + 6, Y); g.fillRect(W, Math.round(Y), 3, 1); }
    const step = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60, 300, 600, 1800].find((s) => (s / (z - a)) * W > 74) ?? 3600; for (let s = Math.ceil(a / step - 1e-6) * step; s < z; s += step) { const X = Math.round(x(s)); if (X > W - 46) break; g.fillRect(X, H, 1, 5); g.fillText(formatAudioTime(s), X + 4, H + RULE / 2); }
  }, [w, h, a, z]);
  useEffect(() => { const move = () => { const X = x(player.clock.t); if (line.current) { line.current.style.left = `${X}px`; line.current.hidden = X < 0 || X > W; } box.current?.setAttribute('aria-valuenow', player.clock.t.toFixed(1)); }; move(); return player.clock.sub(move); }, [player, a, z, W]);
  const spot = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(), X = clamp(e.clientX - r.left, 0, W), Y = clamp(e.clientY - r.top, 0, H); return { t: a + (X / W) * (z - a), f: freqAt(1 - Y / H), x: X, y: Y }; };
  const lift = () => { const d = down.current; down.current = null; if (d && !d.far) { onMark?.(null); onSeek(d.t); } };
  return <div className="field">
    <div ref={box} className="snd-heat" role="slider" tabIndex={0} aria-label={t('snd.position')} aria-valuemin={0} aria-valuemax={Number(long.toFixed(1))} aria-valuenow={0} data-marks={!!onMark || undefined}
      onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); down.current = { ...spot(e), far: false }; }}
      onPointerMove={(e) => { const p = spot(e), d = down.current; setTip(`${formatAudioTime(p.t)} · ${hz(p.f)}Hz`); if (!d || (!d.far && Math.hypot(p.x - d.x, p.y - d.y) < 5)) return; d.far = true; if (onMark) onMark({ a: Math.min(d.t, p.t), z: Math.max(d.t, p.t), lo: Math.min(d.f, p.f), hi: Math.max(d.f, p.f) }); }}
      onPointerUp={lift} onPointerCancel={() => { down.current = null; }} onPointerLeave={() => setTip('')}
      onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); onSeek(clamp(player.clock.t + by, 0, long)); } }}>
      {w > 60 && <Spectrum buffer={buf} a={a} z={z} w={W} h={H} top={0} />}<canvas ref={over} aria-hidden />
      {mark && mark.z > a && mark.a < z && <b style={{ left: Math.max(0, x(mark.a)), width: Math.max(2, Math.min(W, x(mark.z)) - Math.max(0, x(mark.a))), top: y(mark.hi), height: Math.max(2, y(mark.lo) - y(mark.hi)) }} />}<i ref={line} />{tip && <span>{tip}</span>}
    </div>
    <div className="row snd-zoom">
      <button type="button" className="btn-ghost btn-sm" aria-label={t('snd.zoom-in')} disabled={z - a <= LEAST} onClick={() => look((z - a) / 2, now())}><ZoomIn size={16} /></button><button type="button" className="btn-ghost btn-sm" aria-label={t('snd.zoom-out')} disabled={z - a >= long - 1e-3} onClick={() => look((z - a) * 2, now())}><ZoomOut size={16} /></button><button type="button" className="btn-ghost btn-sm" aria-label={t('snd.zoom-all')} disabled={z - a >= long - 1e-3} onClick={() => onView([0, long])}><Maximize2 size={15} /></button>
      {z - a < long - 1e-3 && <input type="range" aria-label={t('snd.zoom-place')} min={0} max={long - (z - a)} step={(z - a) / 100} value={a} onChange={(e) => { const s = Number(e.target.value); onView([s, s + z - a]); }} />}
    </div>
  </div>;
};
