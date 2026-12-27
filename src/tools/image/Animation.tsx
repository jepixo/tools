import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { canvasToBlob, decodeImageToCanvas, fitted } from '../../utils/imageCodecs';
import { Color } from '../parts/Color';
import { FileOrder } from '../parts/FileOrder';
import { useFiles, useResult } from '../parts/files';
import { useIdentity } from '../parts/identity';
import { Copy, More, Num, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { scaled, sheet } from './draw';
import { apngLoops, gifFrames, GifWriter } from './moving';
import { gridOf, sheetCss, sheetJson } from './sprites';
import './pictures.css';

const ANIMATES = { gif: 'gif-maker', apng: 'apng-maker', sprite: 'sprite-sheet', extract: 'gif-frames' };
type Mode = keyof typeof ANIMATES;
interface Made { blob: Blob; name: string; info?: string; css?: string; json?: string }

/** Pictures into something that moves or into one sheet, and a GIF back into its pictures. */
export const AnimationTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), [files, setFiles] = useFiles(attachedFiles), [mode, setMode] = useState<Mode>((preset?.mode as Mode) || 'gif'); useIdentity(ANIMATES, [mode], { mode });
  const [each, setEach] = useState(0.5), [own, setOwn] = useState<Map<File, string>>(new Map()), [side, setSide] = useState(0), [loops, setLoops] = useState(0), [there, setThere] = useState(false), [ground, setGround] = useState<'colour' | 'none'>('colour'), [colour, setColour] = useState('#ffffff'), [columns, setColumns] = useState(''), [gap, setGap] = useState('0');
  const [busy, setBusy] = useState(false), [out, setOut] = useResult<Made | null>(files, null), [url, setUrl] = useResult(files, ''), [err, setErr] = useResult(files, ''); useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const gifs = files.filter((f) => f.type === 'image/gif' || /\.gif$/i.test(f.name)), ready = (mode === 'extract' ? gifs : files).length > 0, moves = mode === 'gif' || mode === 'apng', ms = (f: File) => { const s = own.get(f)?.trim(); return Math.round(1000 * (s ? within(s, 0.02, 60) : each)); };

  const run = async () => {
    if (!ready) return; setBusy(true); setOut(null); setUrl(''); setErr(''); let at: File | null = files[0]; const breathe = () => new Promise((ok) => setTimeout(ok));
    try {
      if (mode === 'extract') {
        const { default: Zip } = await import('jszip'), zip = new Zip(); let count = 0;
        for (const file of gifs) { at = file; count += await gifFrames(await file.arrayBuffer(), async (c, _, i) => { zip.file(`${gifs.length > 1 ? `${baseName(file.name)}-` : ''}frame-${String(i + 1).padStart(3, '0')}.png`, await canvasToBlob(c, 'image/png')); }); }
        return setOut({ blob: await zip.generateAsync({ type: 'blob' }), name: `${baseName(gifs[0].name)}-frames.zip`, info: t('q.anim.frames', { count, number: count }) });
      }
      const show = (m: Made, b = m.blob) => { setOut(m); setUrl(URL.createObjectURL(b)); };
      // One at a time: hundreds of photos at their full size would not fit in memory.
      const first = await decodeImageToCanvas(files[0]), full = Math.max(first.width, first.height), want = side || (moves ? Math.min(full, 800) : full), k = Math.min(1, want / full), small = scaled(first, k), w = small.width, h = small.height, back = ground === 'colour' ? colour : undefined;
      const one = async (f: File) => { at = f; return fitted(f === files[0] ? small : await decodeImageToCanvas(f), w, h, moves ? back : undefined); };
      if (mode === 'sprite') {
        const g = gridOf(files.length, Math.round(within(columns, 0, 1000)), w, h, Math.round(within(gap, 0, 500))), c = sheet(g.w, g.h), x = c.getContext('2d'); if (!x) throw new Error(); for (const [i, f] of files.entries()) { const p = await one(f); x.drawImage(p, g.at[i].x, g.at[i].y); }
        at = null; const names = files.map((f) => baseName(f.name)); return show({ blob: await canvasToBlob(c, 'image/png'), name: 'spritesheet.png', info: `${g.w} × ${g.h}`, css: sheetCss(names, g, w, h), json: sheetJson(names, g, w, h) });
      }
      const order = there && files.length > 2 ? [...files, ...files.slice(1, -1).reverse()] : files, kept = new Map<File, HTMLCanvasElement>(), frame = async (f: File) => { const had = kept.get(f); if (had) return had; const c = await one(f); if (order.length > files.length && files.length < 60) kept.set(f, c); return c; };
      if (mode === 'gif') { const gif = new GifWriter({ loops: loops === 1 ? -1 : loops ? loops - 1 : 0, clear: !back, colours: 255 }); for (const [i, f] of order.entries()) { gif.add(await frame(f), ms(f)); if (i % 4 === 3) await breathe(); } at = null; const blob = gif.done(); return show({ blob, name: 'animation.gif', info: `${w} × ${h} · ${t('q.anim.frames', { count: order.length, number: order.length })}` }); }
      const px: ArrayBuffer[] = []; for (const f of order) px.push((await frame(f)).getContext('2d')!.getImageData(0, 0, w, h).data.buffer as ArrayBuffer); at = null; await breathe(); const { default: UPNG } = await import('upng-js'), png = apngLoops(new Uint8Array(UPNG.encode(px, w, h, 0, order.map(ms))), loops);
      show({ blob: new Blob([png as BlobPart], { type: 'image/png' }), name: 'animation.apng.png', info: `${w} × ${h} · ${t('q.anim.frames', { count: order.length, number: order.length })}` });
    } catch (e) { console.warn(e); setErr(at ? t('daw.unreadable', { name: at.name }) : t('img.conversionFailed')); } finally { setBusy(false); }
  };

  const longest = <div className="field"><span className="field-label">{t('q.anim.side')}</span><Select label={t('q.anim.side')} value={side} onChange={setSide}><option value={0}>{t(moves ? 'q.anim.auto' : 'q.anim.full')}</option>{[256, 480, 640, 1080].map((n) => <option key={n} value={n}>{n} px</option>)}{moves && <option value={100000}>{t('q.anim.full')}</option>}</Select></div>;
  return (
    <div className="field pics" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif" multiple label={t('img.dropFrames')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {url && <h3 className="out-title">{t('img.result')}{out?.info && <small> {out.info}</small>}</h3>}
      {url && <img src={url} alt={t('img.animationAlt')} className="made-shot" />}
      {!url && out?.info && <p className="quick-note" role="status">{out.info}</p>}
      {mode !== 'extract' && <FileOrder files={files} onOrder={setFiles} />}
      <div className="grid-3">
        <div className="field"><span className="field-label">{t('q.anim.make')}</span><Select label={t('q.anim.make')} value={mode} onChange={setMode}>{(Object.keys(ANIMATES) as Mode[]).map((m) => <option key={m} value={m}>{t(`img.mode.${m}` as MessageKey)}</option>)}</Select></div>
        {moves && <label className="field"><span className="field-label">{t('q.anim.each', { seconds: each })}</span><input type="range" min={0.05} max={3} step={0.05} value={each} aria-valuetext={`${each} s`} onChange={(e) => setEach(Number(e.target.value))} /></label>}
        {moves && longest}
        {mode === 'sprite' && <><Num label={t('q.anim.columns')} value={columns} onChange={setColumns} decimal={false} /><Num label={t('q.anim.gap')} value={gap} onChange={setGap} decimal={false} />{longest}</>}
      </div>
      {moves && <More>
        <div className="grid-3">
          <div className="field"><span className="field-label">{t('q.anim.plays')}</span><Select label={t('q.anim.plays')} value={loops} onChange={setLoops}><option value={0}>{t('q.anim.forever')}</option>{[1, 2, 3, 5].map((n) => <option key={n} value={n}>{t('q.anim.times', { count: n, number: n })}</option>)}</Select></div>
          <div className="field"><span className="field-label">{t('q.pic.ground')}</span><Select label={t('q.pic.ground')} value={ground} onChange={setGround}><option value="colour">{t('ph.a-colour')}</option><option value="none">{t('ph.see-through')}</option></Select></div>
          {ground === 'colour' && <div className="field"><span className="field-label">{t('ph.a-colour')}</span><Color label={t('ph.a-colour')} value={colour} onChange={setColour} /></div>}
        </div>
        <label className="row quick-tick"><input type="checkbox" checked={there} onChange={(e) => setThere(e.target.checked)} /><span>{t('q.anim.there')}</span></label>
        {files.length > 0 && files.length <= 60 && <div className="field"><span className="field-label">{t('q.anim.own')}</span><div className="shot-times">{files.map((f, i) => <label key={`${f.name}${i}`} className="field"><span className="field-label">{i + 1}. {f.name.length > 14 ? `${f.name.slice(0, 13)}…` : f.name}</span><input className="input" inputMode="decimal" placeholder={String(each)} value={own.get(f) ?? ''} onChange={(e) => setOwn(new Map(own).set(f, e.target.value))} /></label>)}</div></div>}
      </More>}
      <div className="row">
        <button type="button" className="btn" disabled={!ready || busy} onClick={() => void run()}>{t(busy ? 'img.building' : 'img.generate')}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}</button>}
      </div>
      {out?.css && <More label={t('q.anim.code')}>{(['css', 'json'] as const).map((k) => <pre key={k} className="code-box" aria-label={k.toUpperCase()}>{out[k]!.slice(0, 1200)}{out[k]!.length > 1200 && '\n…'}<Copy small text={out[k]!} name={k.toUpperCase()} /></pre>)}<div className="row">{(['css', 'json'] as const).map((k) => <button key={k} type="button" className="btn-ghost" onClick={() => triggerDownload(new Blob([out[k]!], { type: k === 'css' ? 'text/css' : 'application/json' }), `spritesheet.${k}`)}><Download size={16} /> {t('common.download', { name: k.toUpperCase() })}</button>)}</div></More>}
    </div>
  );
};
