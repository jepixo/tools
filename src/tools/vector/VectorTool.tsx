import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { useI18n } from '../../i18n';
import type { ToolContextProps } from '../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { addCanvas, assets } from '../../studio/assets';
import { shaped, type Colours } from '../../studio/flatten';
import { pageSvg } from '../../studio/io/svg';
import { make } from '../../studio/model';
import { Select } from '../parts/Select';
import { useResult } from '../parts/files';
import { photoOf, smaller } from '../image/small/photo';
import { tidy } from './tidy';
import '../image/small/photo.css';

/** Pictures redrawn as shapes, and drawings freed of what nobody sees. */
export const VectorTool: React.FC<ToolContextProps> = ({ attachedFiles, attachedText, preset }) => {
  const { t } = useI18n(), clean = preset!.vector === 'clean', file = attachedFiles[0] ?? null, [text, setText] = useState(file || !clean ? '' : attachedText), [how, setHow] = useState<Colours>('few'), [places, setPlaces] = useState(2);
  const from = useMemo(() => file ?? (clean && text.trim() ? text : null), [file, text]), key = useMemo(() => ({}), [from, how, places]), [svg, setSvg] = useResult(key, ''), [was, setWas] = useResult(from, 0), [err, setErr] = useResult(key, ''), [busy, setBusy] = useState(false), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(key, null);
  const url = useMemo(() => (svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : ''), [svg]); useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => {
    if (!from) return; let off = false; setBusy(true); const id = setTimeout(() => void (async () => {
      let own = '';
      try {
        if (typeof from !== 'string' && !from.size) throw new Error(t('sm.empty')); let made: string;
        if (clean) { const src = typeof from === 'string' ? from : await from.text(); if (!off) setWas(new Blob([src]).size); const s = tidy(src, places); if (s === null) throw new Error(t('ph.no-svg')); made = s; } else {
          const c = smaller(await photoOf(from as File), 4000), a = addCanvas(c, 'picture'); own = a.id; const l = await shaped(make.image({ x: 0, y: 0, w: c.width, h: c.height }, a.id), { pictures: how }); if (l[0]?.type === 'image') throw new Error(t('ph.nothing-to-draw')); made = pageSvg(make.page(c.width, c.height, 'Picture', { margin: 0, bg: null, nodes: l }), []); if (!off) setWas((from as File).size);
        }
        if (!off) setSvg(made);
      } catch (e) { console.warn(e); if (!off) setErr(`${typeof from === 'string' ? '' : `${from.name}: `}${(e as Error).message && !clean && !/^[^a-z]*$/.test((e as Error).message) ? t(String((e as Error).message) === t('sm.empty') ? 'sm.empty' : String((e as Error).message) === t('ph.nothing-to-draw') ? 'ph.nothing-to-draw' : 'img.conversionFailed') : (e as Error).message || t('img.conversionFailed')}`); } finally { if (own) assets.delete(own); if (!off) setBusy(false); }
    })(), 60); return () => { off = true; clearTimeout(id); };
  }, [from, how, places]);
  const size = svg ? new Blob([svg]).size : 0, name = file ? baseName(file.name) : t('ph.drawing');
  return (
    <div className="field pho" style={{ gap: 12 }}>
      <DropZone accept={clean ? '.svg' : 'image/*'} label={t(clean ? 'sm.drop-svg' : 'ph.drop-one')} />
      {clean && !file && <textarea className="textarea mono" rows={7} aria-label={t('sm.type-here')} placeholder="<svg …>" value={text} onChange={(e) => setText(e.target.value)} />}
      {err && <div className="notice warn" role="alert">{err}</div>}
      {svg && <div className="pho-svg"><img src={url} alt={name} /></div>}
      {from && <p className="pho-hint" role="status">{busy ? t('common.working') : svg && was ? t(size < was ? 'ph.smaller' : 'ph.sizes', { was: formatBytes(was), now: formatBytes(size), part: Math.round((1 - size / was) * 100) }) : ''}</p>}
      <div className="grid-3">{clean ? <div className="field"><span className="field-label">{t('ph.exactness')}</span><Select label={t('ph.exactness')} value={places} onChange={setPlaces}><option value={3}>{t('ph.very-exact')}</option><option value={2}>{t('ph.exact')}</option><option value={1}>{t('ph.rough')}</option></Select></div>
        : <div className="field"><span className="field-label">{t('ph.colours')}</span><Select label={t('ph.colours')} value={how} onChange={setHow}><option value="bw">{t('ph.one-black')}</option><option value="few">{t('ph.few-colours')}</option><option value="many">{t('ph.many-colours')}</option></Select></div>}</div>
      <div className="row">
        <button type="button" className="btn" disabled={!svg || busy} onClick={() => setOut({ blob: new Blob([svg], { type: 'image/svg+xml' }), name: `${name}${clean ? '-clean' : ''}.svg` })}>{busy ? t('common.working') : t('sm.export', { format: 'SVG' })}</button>
        {svg && <button type="button" className="btn-ghost" onClick={() => void navigator.clipboard.writeText(svg)}><Copy size={15} /> {t('ph.copy-code')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
