import React, { useEffect, useRef } from 'react';
import { useI18n, type MessageKey } from '../../i18n';
import { useSize } from './kit';
import { LOOKS, plotter, type Look } from './scope';
import './scope.css';

const NAMES: Record<Look, MessageKey> = { wave: 'sco.light', parade: 'sco.rgb', hist: 'sco.histogram', vector: 'sco.colour' }, TIPS: Record<Look, MessageKey> = { wave: 'sco.light-tip', parade: 'sco.rgb-tip', hist: 'sco.histogram-tip', vector: 'sco.colour-tip' };
/** Where the picture comes from. `watch` calls back whenever there is a new one, and once right away. */
export interface Seen { picture: () => HTMLCanvasElement | null; watch: (on: () => void) => () => void; /** Whether what is see-through counts for nothing. */ clear?: boolean }

const Scope: React.FC<Seen & { look: Look }> = ({ look, picture, watch, clear }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), ref = useRef<HTMLCanvasElement>(null), { w, h } = useSize(box);
  useEffect(() => { const c = ref.current; if (!c || w < 20 || h < 20) return; const k = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * k); c.height = Math.round(h * k); const plot = plotter(c, look, clear); return watch(() => { const p = picture(); if (p?.width) { plot(p); c.dataset.drawn = '1'; } }); }, [look, w, h, watch, picture, clear]);
  return <figure title={t(TIPS[look])}><figcaption>{t(NAMES[look])}</figcaption><div ref={box}><canvas ref={ref} role="img" aria-label={t(TIPS[look])} data-scope={look} /></div></figure>;
};
/** All four scopes side by side. */
export const ScopeSet: React.FC<Seen> = (p) => <div className="sco-set">{LOOKS.map((l) => <Scope key={l} look={l} {...p} />)}</div>;

/** The four scopes as one picture to keep. */
export async function scopePicture(src: HTMLCanvasElement, name: (l: Look) => string, clear = false): Promise<Blob> {
  const k = Math.min(2, devicePixelRatio || 1), W = Math.round(480 * k), H = Math.round(270 * k), gap = Math.round(16 * k), top = Math.round(26 * k), all = document.createElement('canvas'); all.width = W * 2 + gap * 3; all.height = (H + top) * 2 + gap * 3; const g = all.getContext('2d')!; g.fillStyle = '#111111'; g.fillRect(0, 0, all.width, all.height); g.fillStyle = '#eeeeee'; g.font = `600 ${14 * k}px Lexend, sans-serif`; g.textBaseline = 'middle';
  LOOKS.forEach((l, i) => { const c = document.createElement('canvas'); c.width = W; c.height = H; plotter(c, l, clear)(src); const x = gap + (i % 2) * (W + gap), y = gap + (i >> 1) * (H + top + gap); g.fillText(name(l), x, y + top / 2 - 2 * k); g.drawImage(c, x, y + top); });
  const b = await new Promise<Blob | null>((ok) => all.toBlob(ok, 'image/png')); if (!b) throw new Error('No picture'); return b;
}
export const scopeName = (l: Look): MessageKey => NAMES[l];
