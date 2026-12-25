import React, { useEffect, useRef } from 'react';
import type { PaneProps } from '../media/panes';
import { Pick } from '../media/kit';
import { useStudio } from './studio';

type Look = 'wave' | 'parade' | 'hist' | 'vector';
const lookOf = (opt: Record<string, unknown>): Look => (['wave', 'parade', 'hist', 'vector'] as const).find((x) => x === opt.look) ?? 'wave';
export const ScopesHead: React.FC<PaneProps> = ({ opt, set }) => <Pick<Look> label="Scope" value={lookOf(opt)} items={[{ value: 'wave', label: 'Light', tip: 'How bright each part of the picture is, left to right' }, { value: 'parade', label: 'RGB', tip: 'Red, green and blue side by side' }, { value: 'hist', label: 'Histogram', tip: 'How much of the picture is dark, middle or bright' }, { value: 'vector', label: 'Colour', tip: 'Which way the colours lean, and how strong they are' }]} onChange={(look) => set({ look })} />;

const N = 200, H = 128;
/** Reads a small copy of the picture and plots it: one bright dot for every pixel. */
export const ScopesBody: React.FC<PaneProps> = ({ opt, w, h }) => {
  const { engine } = useStudio(), ref = useRef<HTMLCanvasElement>(null), look = lookOf(opt);
  useEffect(() => {
    const c = ref.current; if (!c || w < 20 || h < 20) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = c.width = Math.round(w * dpr), T = c.height = Math.round(h * dpr), g = c.getContext('2d')!;
    const small = document.createElement('canvas'), sg = small.getContext('2d', { willReadFrequently: true })!, plot = document.createElement('canvas'), pg = plot.getContext('2d')!;
    const draw = () => {
      const src = engine.picture; small.width = N; small.height = Math.max(2, Math.min(N * 2, Math.round((N * src.height) / src.width))); sg.drawImage(src, 0, 0, N, small.height);
      const px = sg.getImageData(0, 0, N, small.height).data, rows = small.height;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1f1f1f'; g.fillRect(0, 0, W, T);
      const left = 34 * dpr, pad = 8 * dpr, iw = W - left - pad, ih = T - pad * 2; if (iw < 10 || ih < 10) return;
      g.font = `400 ${10 * dpr}px Lexend, sans-serif`; g.textBaseline = 'middle'; g.imageSmoothingEnabled = true;
      const grid = () => { for (const p of [0, 25, 50, 75, 100]) { const y = pad + ih * (1 - p / 100); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(left, Math.round(y), iw, 1); if (ih > 70 * dpr || p % 50 === 0) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText(`${p}`, 6 * dpr, Math.min(T - 7 * dpr, Math.max(7 * dpr, y))); } } };
      if (look === 'hist') {
        const bins = [0, 1, 2].map(() => new Float32Array(64)); for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) bins[k][px[i + k] >> 2]++;
        const top = Math.max(1, ...bins.map((b) => [...b].sort((a, z) => z - a)[2])); g.globalCompositeOperation = 'lighter';
        bins.forEach((b, k) => { g.fillStyle = ['#c03838', '#2f9441', '#2f95c0'][k]; g.beginPath(); g.moveTo(pad, T - pad); b.forEach((v, i) => g.lineTo(pad + ((i + 0.5) / 64) * (W - pad * 2), T - pad - Math.min(1, Math.sqrt(v / top)) * ih)); g.lineTo(W - pad, T - pad); g.fill(); }); return;
      }
      if (look === 'vector') {
        const S = 160, img = pg.createImageData(S, S), d = img.data; plot.width = plot.height = S;
        for (let i = 0; i < px.length; i += 4) { const r = px[i], gr = px[i + 1], b = px[i + 2], u = -0.169 * r - 0.331 * gr + 0.5 * b, v = 0.5 * r - 0.419 * gr - 0.081 * b, x = Math.round(S / 2 + (u / 128) * (S / 2 - 2)), y = Math.round(S / 2 - (v / 128) * (S / 2 - 2)), o = (y * S + x) * 4; d[o] = Math.max(d[o], 90 + r * 0.65); d[o + 1] = Math.max(d[o + 1], 90 + gr * 0.65); d[o + 2] = Math.max(d[o + 2], 90 + b * 0.65); d[o + 3] = Math.min(255, d[o + 3] + 70); }
        pg.putImageData(img, 0, 0); const R = Math.min(W, T) / 2 - pad, cx = W / 2, cy = T / 2;
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = dpr; for (const k of [0.5, 1]) { g.beginPath(); g.arc(cx, cy, R * k, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
        g.textAlign = 'center'; ([['R', 255, 0, 0], ['Y', 255, 255, 0], ['G', 0, 255, 0], ['C', 0, 255, 255], ['B', 0, 0, 255], ['M', 255, 0, 255]] as const).forEach(([n, r, gr, b]) => { const u = -0.169 * r - 0.331 * gr + 0.5 * b, v = 0.5 * r - 0.419 * gr - 0.081 * b; g.fillStyle = `rgb(${120 + r / 2},${120 + gr / 2},${120 + b / 2})`; g.fillText(n, cx + (u / 128) * R * 0.94, cy - (v / 128) * R * 0.94); }); g.textAlign = 'start';
        g.drawImage(plot, cx - R, cy - R, R * 2, R * 2); return;
      }
      grid(); plot.height = H; const three = look === 'parade'; plot.width = N * (three ? 3 : 1);
      const PW = plot.width, img = pg.createImageData(PW, H), d = img.data, add = 1400 / rows;
      const dot = (x: number, v: number, r: number, gr: number, b: number) => { const o = ((H - 1 - ((v * (H - 1)) >> 8)) * PW + x) * 4; d[o] = r; d[o + 1] = gr; d[o + 2] = b; d[o + 3] = Math.min(255, d[o + 3] + add + 14); };
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < N; x++, i += 4) { if (three) { dot(x, px[i], 255, 90, 90); dot(x + N, px[i + 1], 90, 220, 110); dot(x + N * 2, px[i + 2], 80, 200, 255); } else dot(x, 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2], 235, 235, 235); }
      pg.putImageData(img, 0, 0); g.drawImage(plot, left, pad, iw, ih);
    };
    return engine.watch(draw);
  }, [engine, look, w, h]);
  return <canvas ref={ref} className="ms-scope" role="img" aria-label="Picture scope" />;
};
