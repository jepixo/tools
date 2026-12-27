import React, { useEffect, useMemo, useRef, useState } from 'react';
import { applyPalette, quantize } from 'gifenc';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { readColor, writeColor } from '../color/spaces';
import { useResult } from '../parts/files';
import { Copy } from '../parts/quick';
import { Select } from '../parts/Select';
import { scaled } from './draw';
import './pictures.css';

type As = 'hex' | 'rgb' | 'hsl';
const hexOf = (v: ArrayLike<number>) => `#${[v[0], v[1], v[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
/** The colours that cover most of a picture, the largest first, with how much of it each one covers. */
export function paletteOf(data: Uint8ClampedArray, most: number): { hex: string; share: number }[] {
  // What is see-through has no colour to show.
  const solid: number[] = []; for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 128) solid.push(data[i], data[i + 1], data[i + 2], 255); if (!solid.length) return [];
  const px = new Uint8ClampedArray(solid), pal = quantize(px, most) as number[][], count = new Map<string, number>(); for (const i of applyPalette(px, pal)) { const h = hexOf(pal[i]); count.set(h, (count.get(h) ?? 0) + 4); }
  return [...count].map(([hex, n]) => ({ hex, share: n / solid.length })).sort((a, b) => b.share - a.share);
}

/** The main colours of a picture, and the exact colour of any spot that is tapped. */
export const PaletteTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n(), file = attachedFiles[0] ?? null, [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [spot, setSpot] = useResult(file, ''), [err, setErr] = useResult(file, ''), [most, setMost] = useState(6), [as, setAs] = useState<As>('hex'), view = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (file) decodeImageToCanvas(file).then((c) => setPic(scaled(c, 1400 / Math.max(c.width, c.height)))).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }); }, [file]);
  useEffect(() => { const v = view.current; if (!v || !pic) return; v.width = pic.width; v.height = pic.height; v.getContext('2d', { willReadFrequently: true })!.drawImage(pic, 0, 0); }, [pic]);
  const colours = useMemo(() => { if (!pic) return []; const s = scaled(pic, 160 / Math.max(pic.width, pic.height)); return paletteOf(s.getContext('2d')!.getImageData(0, 0, s.width, s.height).data, most); }, [pic, most]);
  const write = (hex: string) => { const s = writeColor(readColor(hex)!).all[as]; return as === 'hex' ? s.toUpperCase() : s; }, pick = (e: React.PointerEvent<HTMLCanvasElement>) => { if (e.type === 'pointermove' && !e.buttons) return; const v = view.current!, b = v.getBoundingClientRect(), x = Math.min(v.width - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * v.width))), y = Math.min(v.height - 1, Math.max(0, Math.floor(((e.clientY - b.top) / b.height) * v.height))), d = v.getContext('2d')!.getImageData(x, y, 1, 1).data; if (d[3] > 0) setSpot(hexOf(d)); };
  const card = (hex: string, small: string) => <div key={small + hex} className="stat-card pal"><i style={{ background: hex }} /><b>{write(hex)}<small>{small}</small></b><Copy small text={write(hex)} name={write(hex)} /></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif" label={t('img.dropPalette')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {pic && <><div className="pal-shot"><canvas ref={view} role="img" aria-label={t('q.pal.tap')} onPointerDown={pick} onPointerMove={pick} /></div><p className="quick-note">{t('q.pal.tap')}</p></>}
      {pic && !colours.length && <div className="notice" role="status">{t('q.pal.none')}</div>}
      {(colours.length > 0 || spot) && <div className="grid-3">{spot && card(spot, t('q.pal.spot'))}{colours.map((c) => card(c.hex, c.share.toLocaleString(intlLocale, { style: 'percent' })))}</div>}
      {colours.length > 0 && <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.pal.many')} ({most})</span><input type="range" min={2} max={16} value={most} onChange={(e) => setMost(Number(e.target.value))} /></label>
        <div className="field"><span className="field-label">{t('q.pal.as')}</span><Select label={t('q.pal.as')} value={as} onChange={setAs}><option value="hex">HEX</option><option value="rgb">RGB</option><option value="hsl">HSL</option></Select></div>
      </div>}
      {colours.length > 0 && <div className="row"><Copy label={t('q.pal.list')} text={() => colours.map((c) => write(c.hex)).join('\n')} /><Copy label={t('q.pal.css')} text={() => `:root {\n${colours.map((c, i) => `  --color-${i + 1}: ${write(c.hex)};`).join('\n')}\n}`} /></div>}
    </div>
  );
};
