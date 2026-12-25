import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowBackUp, IconBandage, IconBlur, IconClipboard, IconCopy, IconCut, IconEraser, IconTrendingDown, IconTrendingUp, IconVolume, IconVolumeOff, IconZoomScan } from '@tabler/icons-react';
import { formatAudioTime, normalizeAudioBuffer, reverseAudioBuffer } from '../../utils/audioCore';
import { toast } from '../../ui';
import { IconButton, Pick, clamp, useClock, useSize } from '../media/kit';
import { menu } from '../media/Ctx';
import { Pop, type PaneProps } from '../media/panes';
import { FRAME, column, repaint, shape, slice, splice, toAmp } from './dsp';
import { endOf, lengthOf, type Piece } from './mixer';
import { freqAt, freqTo, hz, sheet, tint, useStudio, type Studio } from './studio';

type Look = 'wave' | 'both' | 'spectrum';
const BLOCK = 256, store = new WeakMap<AudioBuffer, Float32Array[]>();
/** The highest and lowest sample of every 256, so a long recording draws as fast as a short one. */
const blocks = (b: AudioBuffer) => { let l = store.get(b); if (!l) { l = Array.from({ length: b.numberOfChannels }, (_, c) => { const d = b.getChannelData(c), o = new Float32Array(Math.ceil(d.length / BLOCK) * 2); for (let i = 0; i < o.length / 2; i++) { let lo = 1, hi = -1; for (let j = i * BLOCK, e = Math.min(d.length, j + BLOCK); j < e; j++) { const v = d[j]; if (v < lo) lo = v; if (v > hi) hi = v; } o[i * 2] = lo; o[i * 2 + 1] = hi; } return o; }); store.set(b, l); } return l; };

function drawWave(g: CanvasRenderingContext2D, b: AudioBuffer, a: number, z: number, x0: number, y0: number, w: number, h: number, gain: number) {
  const sr = b.sampleRate, per = ((z - a) * sr) / w, chs = Math.min(2, b.numberOfChannels), high = h / chs;
  for (let c = 0; c < chs; c++) {
    const d = b.getChannelData(c), l = blocks(b)[c], mid = y0 + high * (c + 0.5), half = high / 2 - 3;
    if (per < 1.5) { g.beginPath(); for (let i = Math.floor(a * sr), e = Math.min(d.length, Math.ceil(z * sr) + 1); i < e; i++) { const x = x0 + (i / sr - a) / (z - a) * w, y = mid - clamp((d[i] ?? 0) * gain, -1, 1) * half; if (i === Math.floor(a * sr)) g.moveTo(x, y); else g.lineTo(x, y); if (per < 0.12) g.fillRect(x - 2, y - 2, 4, 4); } g.lineWidth = 1.6; g.stroke(); continue; }
    for (let x = 0; x < w; x++) {
      const i0 = (a * sr) + x * per, i1 = i0 + per; let lo = 1, hi = -1;
      if (per > BLOCK * 2) for (let i = Math.max(0, Math.floor(i0 / BLOCK)), e = Math.min(l.length / 2, Math.ceil(i1 / BLOCK)); i < e; i++) { if (l[i * 2] < lo) lo = l[i * 2]; if (l[i * 2 + 1] > hi) hi = l[i * 2 + 1]; }
      else for (let i = Math.max(0, Math.floor(i0)), e = Math.min(d.length, Math.ceil(i1)); i < e; i++) { const v = d[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      if (hi < lo) continue; const t = mid - clamp(hi * gain, -1, 1) * half, u = mid - clamp(lo * gain, -1, 1) * half; g.fillRect(x0 + x, t, 1, Math.max(1, u - t));
    }
  }
}

/** Quiet is dark, loud is bright, through the studio's own red and yellow. */
const HEAT = (() => { const stops = [[0, 24, 24, 26], [0.28, 62, 32, 58], [0.52, 190, 44, 62], [0.72, 255, 96, 60], [0.86, 242, 170, 0], [1, 255, 250, 225]], out = new Uint32Array(256); for (let i = 0; i < 256; i++) { const p = i / 255, k = Math.max(1, stops.findIndex((s) => s[0] >= p)), a = stops[k - 1], b = stops[k], t = (p - a[0]) / (b[0] - a[0]), m = (j: number) => Math.round(a[j] + (b[j] - a[j]) * t); out[i] = (255 << 24) | (m(3) << 16) | (m(2) << 8) | m(1); } return out; })();

/** The spectrum is worked out a few columns at a time, so zooming never waits for it. */
const Spectrum: React.FC<{ clip: Piece; a: number; z: number; w: number; h: number; top: number }> = ({ clip, a, z, w, h, top }) => {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef({ a: 0, z: 0, b: null as AudioBuffer | null });
  useEffect(() => {
    const c = ref.current!; const W = Math.max(1, Math.round(w)), H = Math.max(1, Math.round(h)), g = c.getContext('2d')!, o = was.current;
    // Until it is ready, the last picture is stretched to fit.
    if (o.b === clip.buffer && c.width > 1 && o.z > o.a) { const old = document.createElement('canvas'); old.width = c.width; old.height = c.height; old.getContext('2d')!.drawImage(c, 0, 0); c.width = W; c.height = H; g.fillStyle = '#18181a'; g.fillRect(0, 0, W, H); const s = W / (z - a); g.drawImage(old, (o.a - a) * s, 0, (o.z - o.a) * s, H); } else { c.width = W; c.height = H; g.fillStyle = '#18181a'; g.fillRect(0, 0, W, H); }
    was.current = { a, z, b: clip.buffer };
    const b = clip.buffer, chs = Math.min(2, b.numberOfChannels), sr = b.sampleRate, col = new Float32Array(FRAME / 2), mix = new Float32Array(FRAME / 2), img = g.createImageData(1, H), px = new Uint32Array(img.data.buffer), rows = Array.from({ length: H }, (_, y) => [freqAt(1 - (y + 1) / H) * FRAME / sr, freqAt(1 - y / H) * FRAME / sr]); let x = 0, id = 0, pass = 0;
    const steps = [4, 1];
    const go = () => {
      const end = performance.now() + 9;
      while (performance.now() < end) {
        if (x >= W) { x = 0; if (++pass >= steps.length) return; }
        if (pass && x % 4 === 0) { x++; continue; }
        const at = (a + ((x + 0.5) / W) * (z - a)) * sr; column(b.getChannelData(0), at, mix); if (chs > 1) { column(b.getChannelData(1), at, col); for (let k = 0; k < mix.length; k++) mix[k] = Math.max(mix[k], col[k]); }
        for (let y = 0; y < H; y++) { const [f0, f1] = rows[y]; let v = -130; if (f1 - f0 < 1) { const k = Math.floor(f0), t = f0 - k; v = (mix[k] ?? -130) * (1 - t) + (mix[k + 1] ?? -130) * t; } else for (let k = Math.floor(f0); k < f1; k++) if ((mix[k] ?? -130) > v) v = mix[k]; px[y] = HEAT[clamp(Math.round(((v + 105) / 95) * 255), 0, 255)]; }
        const s = steps[pass]; g.putImageData(img, x, 0); if (s > 1) for (let j = 1; j < s; j++) g.putImageData(img, x + j, 0); x += s;
      }
      id = requestAnimationFrame(go);
    };
    const wait = setTimeout(() => { id = requestAnimationFrame(go); }, o.b === clip.buffer ? 70 : 0); return () => { clearTimeout(wait); cancelAnimationFrame(id); };
  }, [clip.buffer, a, z, w, h]);
  return <canvas ref={ref} className="au-heat" style={{ top, width: w, height: h }} aria-hidden />;
};

const Needle: React.FC<{ s: Studio; clip: Piece; a: number; z: number; w: number }> = ({ s, clip, a, z, w }) => { const t = useClock(s.player.clock) - clip.start + clip.from, x = ((t - a) / (z - a)) * w; return x < 0 || x > w ? null : <i className="au-needle" style={{ transform: `translateX(${x}px)` }} />; };

/** What can be done to the marked part, or to all of the clip when nothing is marked. */
function useJobs(s: Studio) {
  const c = s.clip, r = s.range, len = c ? lengthOf(c) : 0, a = c && r ? clamp(r.a - c.start, 0, len) : 0, z = c && r ? clamp(r.b - c.start, 0, len) : len, some = !!r && z - a > 0.0005, lo = r?.lo ?? 0, hi = r?.hi ?? 24000, band = r?.lo !== undefined;
  const run = (f: (b: AudioBuffer) => AudioBuffer) => { if (c) void s.bake(c, f); };
  return {
    clip: c, some, band, a, z,
    copy: () => { if (c) { s.board.current = slice(c.buffer, c.from + a, c.from + z); toast('Copied', 'ok'); } },
    cut: () => { if (!c || !some) return; s.board.current = slice(c.buffer, c.from + a, c.from + z); run((b) => splice(b, a, z)); s.player.seek(c.start + a); s.setRange(null); },
    paste: () => { const p = s.board.current; if (!c || !p) return; const at = some ? a : clamp(s.player.clock.t - c.start, 0, len); run((b) => splice(b, at, some ? z : at, p)); s.setRange({ a: c.start + at, b: c.start + at + p.duration }); },
    level: (db: number) => run((b) => (band ? repaint(b, a, z, lo, hi, toAmp(db)) : shape(b, a, z, () => toAmp(db)))),
    erase: () => run((b) => repaint(b, a, z, lo, hi, 0)), heal: () => run((b) => repaint(b, a, z, lo, hi, 'heal')), silence: () => run((b) => (band ? repaint(b, a, z, lo, hi, 0) : shape(b, a, z, () => 0))),
    fade: (up: boolean) => run((b) => shape(b, a, z, (p) => Math.sin(((up ? p : 1 - p) * Math.PI) / 2) ** 2)),
    peak: () => run((b) => { if (!some) return normalizeAudioBuffer(b); const n = normalizeAudioBuffer(slice(b, a, z)); return splice(b, a, z, n); }), flip: () => run((b) => (some ? splice(b, a, z, reverseAudioBuffer(slice(b, a, z))) : reverseAudioBuffer(b))),
  };
}

const Edits: React.FC = () => {
  const s = useStudio(), j = useJobs(s), off = !j.clip || s.busy;
  return <>
    <IconButton tip="Cut" keys="Ctrl X" disabled={off || !j.some} onClick={j.cut}><IconCut size={17} /></IconButton><IconButton tip="Copy" keys="Ctrl C" disabled={off} onClick={j.copy}><IconCopy size={17} /></IconButton><IconButton tip="Paste" keys="Ctrl V" disabled={off || !s.board.current} onClick={j.paste}><IconClipboard size={17} /></IconButton>
    <IconButton tip="Fade in" disabled={off} onClick={() => j.fade(true)}><IconTrendingUp size={17} /></IconButton><IconButton tip="Fade out" disabled={off} onClick={() => j.fade(false)}><IconTrendingDown size={17} /></IconButton><IconButton tip="Silence" disabled={off || !j.some} onClick={j.silence}><IconVolumeOff size={17} /></IconButton>
    <IconButton tip="Heal: rebuild from the sound around it" keys="H" disabled={off || !j.some} onClick={j.heal}><IconBandage size={17} /></IconButton><IconButton tip="Erase the marked frequencies" keys="E" disabled={off || !j.band} onClick={j.erase}><IconEraser size={17} /></IconButton>
  </>;
};
export const WaveHead: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio(), j = useJobs(s), off = !j.clip || s.busy, look = (opt.look as Look) ?? 'wave';
  return <>
    <Pick label="View" value={look} items={[{ value: 'wave', label: 'Wave' }, { value: 'both', label: 'Both' }, { value: 'spectrum', label: 'Spectrum' }]} onChange={(v) => set({ look: v })} />
    {!s.compact && <Edits />}
    <Pop tip="Level" button={<IconVolume size={17} />}>{(shut) => <>{[6, 3, -3, -6, -12].map((d) => <button key={d} type="button" disabled={off} onClick={() => { shut(); j.level(d); }}><IconVolume size={17} />{d > 0 ? `Louder +${d} dB` : `Quieter ${d} dB`}</button>)}<button type="button" disabled={off} onClick={() => { shut(); j.peak(); }}><IconBlur size={17} />Normalise</button><button type="button" disabled={off} onClick={() => { shut(); j.flip(); }}><IconArrowBackUp size={17} />Reverse</button></>}</Pop>
    <span className="is-end"><IconButton tip="See all of it" disabled={!j.clip} onClick={() => set({ a: undefined, z: undefined, of: undefined })}><IconZoomScan size={17} /></IconButton></span>
  </>;
};

/** One clip up close. Dragging marks time; on the spectrum it marks time and pitch. The wheel, or two fingers, zoom where they are. */
const Close: React.FC<PaneProps & { c: Piece }> = ({ opt, set, c }) => {
  const s = useStudio(), box = useRef<HTMLDivElement>(null), over = useRef<HTMLCanvasElement>(null), mini = useRef<HTMLCanvasElement>(null), { w, h } = useSize(box), look = (opt.look as Look) ?? 'wave', j = useJobs(s), jobs = useRef(j); jobs.current = j;
  const fingers = useRef(new Map<number, number>()), pinch = useRef<{ t1: number; t2: number } | null>(null), mark = useRef<{ t: number; f: number | null } | null>(null), [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null), inside = useRef(false);
  // The view belongs to one clip; another clip starts from the whole of it.
  const len = lengthOf(c), mine = opt.of === c.id, a = mine ? clamp((opt.a as number) ?? 0, 0, len) : 0, z = mine ? clamp((opt.z as number) ?? len, a + 0.0005, Math.max(len, a + 0.0005)) : len;
  const look2 = useCallback((na: number, nz: number) => { const span = clamp(nz - na, Math.min(len, 0.002), len), at = clamp(na, 0, len - span); set({ of: c.id, a: at, z: at + span }); }, [set, len, c.id]);
  const RULE = 22, waveH = look === 'wave' ? h - RULE : look === 'both' ? Math.round((h - RULE) * 0.45) : 0, heatTop = RULE + waveH, heatH = Math.max(0, h - heatTop), FRQ = 34, W = Math.max(1, w - FRQ);
  const view = useRef({ a, z, W, look2 }); view.current = { a, z, W, look2 };
  useEffect(() => { const el = box.current; if (!el) return; const f = (e: WheelEvent) => { e.preventDefault(); const v = view.current, span = v.z - v.a; if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { const by = ((e.deltaX || e.deltaY) / v.W) * span; v.look2(v.a + by, v.z + by); return; } const p = clamp((e.clientX - el.getBoundingClientRect().left) / v.W, 0, 1), k = Math.exp(clamp(e.deltaY, -200, 200) / 350); v.look2(v.a + p * span * (1 - k), v.a + p * span * (1 - k) + span * k); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (!inside.current || (e.target as Element).closest?.('input, select, textarea')) return; const k = e.key.toLowerCase(), q = jobs.current, m = e.ctrlKey || e.metaKey, f = m ? { x: q.cut, c: q.copy, v: q.paste, a: () => s.setRange({ a: c.start, b: endOf(c) }) }[k] : { h: q.some ? q.heal : undefined, e: q.band ? q.erase : undefined, delete: q.band ? q.erase : undefined, backspace: q.band ? q.erase : undefined }[k]; if (f) { e.preventDefault(); e.stopImmediatePropagation(); f(); } };
    window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true);
  });
  const x = (t: number) => ((t - a) / (z - a)) * W, r = s.range ? { a: s.range.a - c.start, b: s.range.b - c.start, lo: s.range.lo, hi: s.range.hi } : null;
  useEffect(() => {
    const el = over.current, o = sheet(el); if (!o || !el) return; const { g } = o, ink = tint(el, '--quiet'), span = z - a, step = [0.0005, 0.001, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 30, 60, 300].find((v) => (v / span) * W > 74) ?? 600;
    g.font = '400 10.5px Lexend, sans-serif'; g.textBaseline = 'middle'; g.strokeStyle = g.fillStyle = ink; for (let t = Math.ceil(a / step) * step; t < z; t += step) { const X = Math.round(x(t)) + 0.5; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(X, 14); g.lineTo(X, RULE); g.stroke(); g.globalAlpha = 1; g.fillText(step < 0.01 ? `${(t * 1000).toFixed(step < 0.001 ? 1 : 0)} ms` : step < 1 ? `${t.toFixed(2)} s` : formatAudioTime(t).slice(0, 5), X + 4, 9); }
    if (waveH > 0) { g.strokeStyle = tint(el, '--grid'); const n = Math.min(2, c.buffer.numberOfChannels); for (let i = 0; i < n; i++) { const Y = Math.round(RULE + (waveH / n) * (i + 0.5)) + 0.5; g.beginPath(); g.moveTo(0, Y); g.lineTo(W, Y); g.stroke(); } g.fillStyle = g.strokeStyle = s.track?.hue ?? tint(el, '--hue'); drawWave(g, c.buffer, c.from + a, c.from + z, 0, RULE, W, waveH, toAmp(c.gain)); g.fillStyle = ink; g.textAlign = 'left'; for (const d of waveH / n > 90 ? [0, -6, -18] : [0]) for (let i = 0; i < n; i++) g.fillText(String(d), W + 6, RULE + (waveH / n) * (i + 0.5) - toAmp(d) * (waveH / n / 2 - 9)); }
    if (heatH > 40) { g.fillStyle = ink; g.textAlign = 'left'; for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const Y = heatTop + (1 - freqTo(f)) * heatH; if (Y > heatTop + 8 && Y < h - 6) g.fillText(hz(f), W + 5, Y); } }
  }, [c, a, z, w, h, look, s.theme, s.track?.hue]);
  useEffect(() => { const el = mini.current, o = sheet(el); if (!o || !el) return; o.g.fillStyle = tint(el, '--faint'); drawWave(o.g, c.buffer, c.from, c.to, 0, 0, o.w, o.h, 1); }, [c, w, s.theme]);
  const lift = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId); if (fingers.current.size < 2) pinch.current = null; mark.current = null; };
  const whole = z - a > len - 0.001;
  const at = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(), Y = e.clientY - b.top; return { t: clamp(a + ((e.clientX - b.left) / W) * (z - a), 0, len), f: Y > heatTop && heatH ? clamp(freqAt(1 - (Y - heatTop) / heatH), 20, 22000) : null, x: e.clientX - b.left, y: Y }; };
  return <>
    <div className="au-mini" onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const b = e.currentTarget.getBoundingClientRect(), t = ((e.clientX - b.left) / b.width) * len; look2(t - (z - a) / 2, t + (z - a) / 2); }} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const b = e.currentTarget.getBoundingClientRect(), t = ((e.clientX - b.left) / b.width) * len; look2(t - (z - a) / 2, t + (z - a) / 2); }}><canvas ref={mini} aria-hidden />{!whole && <i style={{ left: `${(a / len) * 100}%`, width: `max(8px, ${((z - a) / len) * 100}%)` }} />}</div>
    <div ref={box} className="au-close" {...menu(() => { const off = s.busy; return [{ name: 'Cut', keys: 'Ctrl X', off: off || !j.some, run: j.cut }, { name: 'Copy', keys: 'Ctrl C', off, run: j.copy }, { name: 'Paste', keys: 'Ctrl V', off: off || !s.board.current, run: j.paste }, { name: 'Mark all of it', keys: 'Ctrl A', run: () => s.setRange({ a: c.start, b: endOf(c) }) }, null, { name: 'Level', off, more: () => [...[6, 3, -3, -6, -12].map((d) => ({ name: `${d > 0 ? '+' : ''}${d} dB`, run: () => j.level(d) })), { name: 'Normalise', run: j.peak }] }, { name: 'Fade in', off, run: () => j.fade(true) }, { name: 'Fade out', off, run: () => j.fade(false) }, { name: 'Reverse', off, run: j.flip }, { name: 'Silence', off: off || !j.some, run: j.silence }, null, { name: 'Heal', keys: 'H', off: off || !j.some, run: j.heal }, { name: 'Erase the marked frequencies', keys: 'E', off: off || !j.band, run: j.erase }, null, { name: 'Keep only the marked part', off: !j.some, run: s.keep }, { name: 'Split at the playhead', run: s.split }, { name: 'Zoom to the marked part', off: !j.some, run: () => look2(j.a, j.z) }, { name: 'See all of it', run: () => look2(0, len) }]; }, c.name)} onPointerEnter={() => { inside.current = true; }} onPointerLeave={() => { inside.current = false; setTip(null); }}
      onPointerDown={(e) => { if (e.button) return; e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); fingers.current.set(e.pointerId, p.x); if (fingers.current.size === 2) { const [x1, x2] = [...fingers.current.values()]; pinch.current = { t1: a + (x1 / W) * (z - a), t2: a + (x2 / W) * (z - a) }; mark.current = null; s.setRange(null); return; } if (e.shiftKey && r) { s.setRange({ ...s.range!, a: c.start + Math.min(r.a, p.t), b: c.start + Math.max(r.b, p.t) }); return; } mark.current = p; s.setRange(null); s.player.seek(c.start + p.t); }}
      onPointerMove={(e) => { inside.current = true; const p = at(e), m = mark.current, g = pinch.current; if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, p.x); if (g) { const [x1, x2] = [...fingers.current.values()]; if (Math.abs(x2 - x1) > 12 && (x2 - x1) * (g.t2 - g.t1) > 0) { const per = (g.t2 - g.t1) / (x2 - x1), na = g.t1 - x1 * per; look2(na, na + per * W); } return; } setTip({ x: p.x, y: p.y, text: `${p.t.toFixed(3)} s${p.f ? `  ${hz(p.f)}Hz` : ''}` }); if (!m) return; const lo = Math.min(m.t, p.t), hi = Math.max(m.t, p.t); if (x(hi) - x(lo) < 3) return; s.setRange({ a: c.start + lo, b: c.start + hi, ...(m.f !== null ? { lo: Math.min(m.f, p.f ?? 22000), hi: Math.max(m.f, p.f ?? 22000) } : {}) }); }}
      onPointerUp={lift} onPointerCancel={lift} onDoubleClick={() => s.setRange({ a: c.start, b: endOf(c) })}>
      {heatH > 0 && W > 1 && <Spectrum clip={c} a={c.from + a} z={c.from + z} w={W} h={heatH} top={heatTop} />}
      <canvas ref={over} aria-hidden />
      <div className="au-over" style={{ width: W, top: RULE }}>
        {r && x(r.b) > 0 && x(r.a) < W && (r.lo !== undefined && heatH > 0 ? <i className="au-box" style={{ left: x(r.a), width: x(r.b) - x(r.a), top: waveH + (1 - freqTo(r.hi!)) * heatH, height: Math.max(2, (freqTo(r.hi!) - freqTo(Math.max(20, r.lo))) * heatH) }} /> : <i className="au-pick" style={{ left: x(r.a), width: Math.max(1, x(r.b) - x(r.a)) }} />)}
        <Needle s={s} clip={c} a={c.from + a} z={c.from + z} w={W} />
      </div>
      {tip && <span className="au-tip" style={tip.x > W - 150 ? { right: w - tip.x + 12, top: Math.max(4, tip.y - 30) } : { left: tip.x + 14, top: Math.max(4, tip.y - 30) }}>{tip.text}</span>}
    </div>
  </>;
};
export const WaveBody: React.FC<PaneProps> = (p) => { const { clip, compact } = useStudio(); return clip ? <>{compact && <div className="au-edits"><Edits /></div>}<Close {...p} c={clip} /></> : <p className="au-none">Select a clip in the multitrack to open it here.</p>; };
export const useSelectionText = (s: Studio) => useMemo(() => (s.range ? `${(s.range.b - s.range.a).toFixed(3)} s${s.range.lo !== undefined ? `, ${hz(s.range.lo)} to ${hz(s.range.hi!)}Hz` : ''}` : ''), [s.range]);
