import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { ScopeSet, scopeName, scopePicture } from '../../media/ScopeSet';
import { useResult } from '../../parts/files';
import { photoOf, smaller } from './photo';

const RAW = '.dng,.cr2,.cr3,.crw,.nef,.nrw,.arw,.srf,.sr2,.raf,.orf,.rw2,.pef,.srw,.3fr,.fff,.erf,.kdc,.dcr,.mrw,.iiq,.rwl';
/** How much of a photo has no detail left, and how bright it is on the whole, as shares. */
export function lightOf(c: HTMLCanvasElement): { dark: number; bright: number; mean: number } {
  const { data: d } = c.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, c.width, c.height); let n = 0, dark = 0, bright = 0, sum = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 9) continue; n++; const [r, g, b] = [d[i], d[i + 1], d[i + 2]]; if (Math.max(r, g, b) < 3) dark++; else if (Math.max(r, g, b) > 252) bright++; sum += 0.299 * r + 0.587 * g + 0.114 * b; } return { dark: dark / Math.max(1, n), bright: bright / Math.max(1, n), mean: sum / 255 / Math.max(1, n) };
}

/** Shows the light and the colours of a photo. It changes nothing. */
export const PhotoScopes: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n(), file = attachedFiles[0] ?? null, [photo, setPhoto] = useResult<HTMLCanvasElement | null>(file, null), [size, setSize] = useResult(file, ''), [err, setErr] = useResult(file, ''), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(photo, null), [busy, setBusy] = useState(false), view = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (!file) return; let off = false; setErr(''); void (async () => { try { if (!file.size) throw new Error('empty'); const c = await photoOf(file); if (off) return; if (!c.width || !c.height) throw new Error('empty'); setSize(`${c.width} × ${c.height}`); setPhoto(smaller(c, 1400)); } catch (e) { console.warn(e); if (!off) setErr(t('daw.unreadable', { name: file.name })); } })(); return () => { off = true; }; }, [file]);
  useEffect(() => { const c = view.current; if (!c || !photo) return; c.width = photo.width; c.height = photo.height; c.getContext('2d')!.drawImage(photo, 0, 0); }, [photo]);
  const picture = useCallback(() => photo, [photo]), watch = useCallback((on: () => void) => { on(); return () => {}; }, [photo]), light = useMemo(() => photo && lightOf(photo), [photo]), pct = (n: number) => n.toLocaleString(intlLocale, { style: 'percent', maximumFractionDigits: n && n < 0.1 ? 1 : 0 });
  const save = async () => { if (!photo || !file) return; setBusy(true); setErr(''); try { setOut({ blob: await scopePicture(photo, (l) => t(scopeName(l)), true), name: `${baseName(file.name)}-scopes.png` }); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); } };
  const Stat = ({ name, value }: { name: string; value: string }) => <div className="stat-card"><span className="stat-val">{value}</span><span className="stat-label">{name}</span></div>;
  return (
    <div className="field sco" style={{ gap: 12 }}>
      <DropZone accept={`image/*,${RAW}`} label={t('sco.drop')} detail={size || undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {photo && light && <><div className="sco-photo"><canvas ref={view} role="img" aria-label={file!.name} /></div>
        <ScopeSet picture={picture} watch={watch} clear />
        <div className="grid-3"><Stat name={t('sco.black')} value={pct(light.dark)} /><Stat name={t('sco.white')} value={pct(light.bright)} /><Stat name={t('sco.mean')} value={pct(light.mean)} /></div></>}
      <div className="row"><button type="button" className="btn" disabled={!photo || busy} onClick={() => void save()}>{t('snd.save-picture')}</button>{out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}</div>
    </div>
  );
};
