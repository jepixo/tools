import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { formatBytes, triggerDownload } from '../../utils/format';
import { canvasToBlob, decodeImageToCanvas, encodeCanvas } from '../../utils/imageCodecs';
import { Color } from '../parts/Color';
import { useResult } from '../parts/files';
import { Copy } from '../parts/quick';
import { Select } from '../parts/Select';
import { scaled, sheet } from './draw';
import './pictures.css';

const SIZES = [16, 32, 48, 180, 192, 512];
const lines = (svg: boolean) => ['<link rel="icon" href="/favicon.ico" sizes="48x48">', ...(svg ? ['<link rel="icon" href="/icon.svg" type="image/svg+xml">'] : ['<link rel="icon" href="/icon-32x32.png" type="image/png" sizes="32x32">']), '<link rel="apple-touch-icon" href="/icon-180x180.png">', '<link rel="manifest" href="/site.webmanifest">'].join('\n');
/** A logo in the middle of a square, with air around it and something behind it. */
export function iconOf(pic: HTMLCanvasElement, size: number, air: number, ground: string | null): HTMLCanvasElement {
  const c = sheet(size, size), g = c.getContext('2d')!, room = size * (1 - (air * 2) / 100), k = room / Math.max(pic.width, pic.height), w = pic.width * k, h = pic.height * k; g.imageSmoothingQuality = 'high'; if (ground) { g.fillStyle = ground; g.fillRect(0, 0, size, size); } g.drawImage(scaled(pic, k * 1.5 < 1 ? k * 1.5 : 1), (size - w) / 2, (size - h) / 2, w, h); return c;
}

/** Everything a website needs for its icon, seen in a tab and on a phone before it is saved. */
export const FaviconTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, svg = !!file && (/\.svg$/i.test(file.name) || file.type === 'image/svg+xml'), [pic, setPic] = useResult<HTMLCanvasElement | null>(file, null), [err, setErr] = useResult(file, ''), [name, setName] = useState(''), [ground, setGround] = useState<'none' | 'colour'>('none'), [colour, setColour] = useState('#ffffff'), [air, setAir] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { if (file) decodeImageToCanvas(file).then(setPic).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }); }, [file]);
  const back = ground === 'colour' ? colour : null, plain = svg && !back && !air;
  // A phone fills what is see-through with black, so its icon always gets a ground.
  const seen = useMemo(() => (pic ? { tab: iconOf(pic, 32, air, back).toDataURL(), app: iconOf(pic, 180, air || (back ? 0 : 10), back ?? '#ffffff').toDataURL() } : null), [pic, air, back]);
  const [out, setOut] = useResult<Blob | null>(seen, null), called = name.trim() || t('q.fav.site');
  const build = async () => {
    if (!pic) return; setBusy(true); setErr('');
    try {
      const { default: Zip } = await import('jszip'), zip = new Zip(); for (const s of SIZES) zip.file(`icon-${s}x${s}.png`, await canvasToBlob(s === 180 ? iconOf(pic, s, air || (back ? 0 : 10), back ?? '#ffffff') : iconOf(pic, s, air, back), 'image/png'));
      zip.file('favicon.ico', await encodeCanvas(iconOf(pic, 256, air, back), 'ico')); if (plain) zip.file('icon.svg', file!); const icon = (s: number) => ({ src: `/icon-${s}x${s}.png`, sizes: `${s}x${s}`, type: 'image/png' });
      zip.file('site.webmanifest', JSON.stringify({ name: called, short_name: called.slice(0, 12).trim(), icons: [icon(192), icon(512)], theme_color: back ?? '#ffffff', background_color: back ?? '#ffffff', display: 'standalone' }, null, 2)); zip.file('head.html', `${lines(plain)}\n`);
      const blob = await zip.generateAsync({ type: 'blob' }); setOut(blob); triggerDownload(blob, 'favicon-pack.zip');
    } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); }
  };
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('img.dropLogo')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {seen && <div className="fav" aria-label={t('q.fav.preview')} role="group">{['', ' is-dark'].map((c) => <div key={c} className={`fav-tab${c}`}><img src={seen.tab} alt="" /><span>{called}</span></div>)}<div className="fav-app"><img src={seen.app} alt="" /><span>{called}</span></div></div>}
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.fav.name')}</span><input className="input" placeholder={t('q.fav.site')} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <div className="field"><span className="field-label">{t('q.pic.ground')}</span><Select label={t('q.pic.ground')} value={ground} onChange={setGround}><option value="none">{t('ph.see-through')}</option><option value="colour">{t('ph.a-colour')}</option></Select></div>
        {back && <div className="field"><span className="field-label">{t('ph.a-colour')}</span><Color label={t('ph.a-colour')} value={colour} onChange={setColour} /></div>}
        <label className="field"><span className="field-label">{t('q.fav.air')} ({air}%)</span><input type="range" min={0} max={30} value={air} onChange={(e) => setAir(Number(e.target.value))} /></label>
      </div>
      <div className="row"><button type="button" className="btn" disabled={!pic || busy} onClick={() => void build()}><Download size={16} /> {t(busy ? 'common.working' : 'img.faviconBuild')}{out && ` · ${formatBytes(out.size)}`}</button></div>
      {pic && <><p className="quick-note">{t('q.fav.put')}</p><pre className="code-box" aria-label="HTML">{lines(plain)}<Copy small text={lines(plain)} name="HTML" /></pre></>}
    </div>
  );
};
