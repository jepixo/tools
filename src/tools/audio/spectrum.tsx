import React, { useEffect, useRef } from 'react';
import { clamp } from '../media/kit';
import { FRAME, column } from './dsp';
import { freqAt, freqTo, hz } from './studio';

/** Quiet is dark, loud is bright, through the studio's own red and yellow. */
const HEAT = (() => { const stops = [[0, 24, 24, 26], [0.28, 62, 32, 58], [0.52, 190, 44, 62], [0.72, 255, 96, 60], [0.86, 242, 170, 0], [1, 255, 250, 225]], out = new Uint32Array(256); for (let i = 0; i < 256; i++) { const p = i / 255, k = Math.max(1, stops.findIndex((s) => s[0] >= p)), a = stops[k - 1], b = stops[k], t = (p - a[0]) / (b[0] - a[0]), m = (j: number) => Math.round(a[j] + (b[j] - a[j]) * t); out[i] = (255 << 24) | (m(3) << 16) | (m(2) << 8) | m(1); } return out; })();

/** Paints one column of the spectrum, `H` pixels high, into `px`: every pitch at one moment of a sound. */
export function painter(b: AudioBuffer, H: number, px: Uint32Array): (t: number) => void {
  const chs = Math.min(2, b.numberOfChannels), sr = b.sampleRate, col = new Float32Array(FRAME / 2), mix = new Float32Array(FRAME / 2), rows = Array.from({ length: H }, (_, y) => [freqAt(1 - (y + 1) / H) * FRAME / sr, freqAt(1 - y / H) * FRAME / sr]);
  return (t) => {
    const at = t * sr; column(b.getChannelData(0), at, mix); if (chs > 1) { column(b.getChannelData(1), at, col); for (let k = 0; k < mix.length; k++) mix[k] = Math.max(mix[k], col[k]); }
    for (let y = 0; y < H; y++) { const [f0, f1] = rows[y]; let v = -130; if (f1 - f0 < 1) { const k = Math.floor(f0), t = f0 - k; v = (mix[k] ?? -130) * (1 - t) + (mix[k + 1] ?? -130) * t; } else for (let k = Math.floor(f0); k < f1; k++) if ((mix[k] ?? -130) > v) v = mix[k]; px[y] = HEAT[clamp(Math.round(((v + 105) / 95) * 255), 0, 255)]; }
  };
}
/** The pitches that get a line of their own beside a spectrum. */
export const PITCHES = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
/** A stretch of a sound as a picture with its scales. Nothing comes back once `gone` says so. */
export async function heatPicture(b: AudioBuffer, a: number, z: number, w: number, h: number, say: (t: number) => string, gone: () => boolean): Promise<HTMLCanvasElement | null> {
  const left = 64, low = 34, c = document.createElement('canvas'); c.width = w + left; c.height = h + low; const g = c.getContext('2d')!, img = g.createImageData(1, h), paint = painter(b, h, new Uint32Array(img.data.buffer)); g.fillStyle = '#18181a'; g.fillRect(0, 0, c.width, c.height);
  let rest = performance.now(); for (let x = 0; x < w; x++) { paint(a + ((x + 0.5) / w) * (z - a)); g.putImageData(img, left + x, 0); if (performance.now() - rest > 30) { await new Promise((ok) => setTimeout(ok)); if (gone()) return null; rest = performance.now(); } }
  g.fillStyle = '#d8d8d8'; g.font = '400 15px Lexend, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right'; for (const f of PITCHES) g.fillText(`${hz(f)}Hz`, left - 8, Math.max(9, (1 - freqTo(f)) * h)); g.textAlign = 'center'; for (let i = 0; i <= 6; i++) g.fillText(say(a + ((z - a) * i) / 6), Math.min(c.width - 34, left + (w * i) / 6), h + low / 2); return c;
}

/** The spectrum is worked out a few columns at a time, so zooming never waits for it. */
export const Spectrum: React.FC<{ buffer: AudioBuffer; a: number; z: number; w: number; h: number; top: number }> = ({ buffer: b, a, z, w, h, top }) => {
  const ref = useRef<HTMLCanvasElement>(null), was = useRef({ a: 0, z: 0, b: null as AudioBuffer | null });
  useEffect(() => {
    const c = ref.current!; const W = Math.max(1, Math.round(w)), H = Math.max(1, Math.round(h)), g = c.getContext('2d')!, o = was.current;
    // Until it is ready, the last picture is stretched to fit.
    if (o.b === b && c.width > 1 && o.z > o.a) { const old = document.createElement('canvas'); old.width = c.width; old.height = c.height; old.getContext('2d')!.drawImage(c, 0, 0); c.width = W; c.height = H; g.fillStyle = '#18181a'; g.fillRect(0, 0, W, H); const s = W / (z - a); g.drawImage(old, (o.a - a) * s, 0, (o.z - o.a) * s, H); } else { c.width = W; c.height = H; g.fillStyle = '#18181a'; g.fillRect(0, 0, W, H); }
    was.current = { a, z, b };
    const img = g.createImageData(1, H), px = new Uint32Array(img.data.buffer), paint = painter(b, H, px); let x = 0, id = 0, pass = 0;
    const steps = [4, 1];
    const go = () => {
      const end = performance.now() + 9;
      while (performance.now() < end) {
        if (x >= W) { x = 0; if (++pass >= steps.length) return; }
        if (pass && x % 4 === 0) { x++; continue; }
        paint(a + ((x + 0.5) / W) * (z - a));
        const s = steps[pass]; g.putImageData(img, x, 0); if (s > 1) for (let j = 1; j < s; j++) g.putImageData(img, x + j, 0); x += s;
      }
      id = requestAnimationFrame(go);
    };
    const wait = setTimeout(() => { id = requestAnimationFrame(go); }, o.b === b ? 70 : 0); return () => { clearTimeout(wait); cancelAnimationFrame(id); };
  }, [b, a, z, w, h]);
  return <canvas ref={ref} className="au-heat" style={{ top, width: w, height: h }} aria-hidden />;
};
