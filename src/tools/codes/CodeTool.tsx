import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { triggerDownload } from '../../utils/format';
import { decodeImageToCanvas, square } from '../../utils/imageCodecs';
import { ratioOf } from '../color/contrast';
import { readColor } from '../color/spaces';
import { Color } from '../parts/Color';
import { More } from '../parts/quick';
import { Select } from '../parts/Select';
import { code128, contentOf, ean13, FIELDS, KINDS, qr, svgOf, type Cells, type Kind, type Look } from './codes';
import './codes.css';

const START: Record<string, string> = { lock: 'WPA' }, WIDE = 1200;
const url = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
async function pngOf(svg: string, bars: boolean): Promise<Blob> {
  const img = new Image(); img.src = url(svg); await img.decode(); const [, , w, h] = /viewBox="([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg)!.slice(1).map(Number), k = Math.max(1, Math.floor(WIDE / w)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d')!; g.imageSmoothingEnabled = bars; g.drawImage(img, 0, 0, c.width, c.height); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error())), 'image/png'));
}
const nameOf = (s: string) => s.replace(/^\w+:\/\//, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'code';

/** A QR code for a link, a Wi-Fi, a contact or a payment, or a real barcode. It is there while you type. */
export const CodeTool: React.FC<ToolContextProps> = ({ preset, initialQuery }) => {
  const { t } = useI18n(), [kind, setKind] = useState<Kind>((preset?.kind as Kind) ?? (/\b(wi-?fi)\b/i.test(initialQuery ?? '') ? 'wifi' : /\bupi\b/i.test(initialQuery ?? '') ? 'upi' : /\bean\b/i.test(initialQuery ?? '') ? 'ean13' : /\bbarcode\b/i.test(initialQuery ?? '') ? 'code128' : /\bwhats/i.test(initialQuery ?? '') ? 'whatsapp' : /\b(vcard|contact|visiting)/i.test(initialQuery ?? '') ? 'contact' : 'text'));
  const [f, setF] = useState<Record<string, string>>({ ...START, text: (preset?.text as string) || (/^https?:\/\/\S+$/.test(initialQuery?.trim() ?? '') ? initialQuery!.trim() : 'https://jepixo.com') }), [front, setFront] = useState('#000000'), [back, setBack] = useState('#ffffff'), [logo, setLogo] = useState<{ name: string; url: string } | null>(null), [many, setMany] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const bars = kind === 'code128' || kind === 'ean13', list = kind === 'text' && many ? f.text.split('\n').map((s) => s.trim()).filter(Boolean) : null, text = list ? list[0] ?? '' : contentOf(kind, f), touched = FIELDS[kind].some((k) => k !== 'lock' && f[k]?.trim());
  const look: Look = { front, back, logo: logo?.url ?? null, words: bars ? text : undefined }, cells = (s: string): Cells => (kind === 'code128' ? code128(s) : kind === 'ean13' ? ean13(s) : qr(s, !!logo));
  const svg = useMemo(() => { if (!text) return ''; try { return svgOf(cells(text), look); } catch { return null; } }, [text, kind, front, back, logo]);
  const a = readColor(front), b = readColor(back), faint = !!a && !!b && (ratioOf(a, b) < 3 || ratioOf(a, readColor('#fff')!) < ratioOf(b, readColor('#fff')!));
  const openLogo = async (x?: File) => { if (!x) return; setErr(''); try { setLogo({ name: x.name, url: square(await decodeImageToCanvas(x), 256).toDataURL('image/png') }); } catch { setErr(t('daw.unreadable', { name: x.name })); } };
  const save = async (as: 'png' | 'svg') => {
    if (!svg) return; setBusy(true); setErr('');
    try {
      const make = async (s: string) => (as === 'svg' ? new Blob([s], { type: 'image/svg+xml' }) : pngOf(s, bars)), base = kind === 'text' ? nameOf(text) : kind === 'wifi' ? `wifi-${nameOf(f.ssid)}` : kind;
      if (!list || list.length < 2) return triggerDownload(await make(svg), `${bars ? 'barcode' : 'qr'}-${base}.${as}`);
      const { default: Zip } = await import('jszip'), zip = new Zip(), bad: string[] = []; for (const [i, s] of list.entries()) { try { zip.file(`${String(i + 1).padStart(String(list.length).length, '0')}-${nameOf(s)}.${as}`, await make(svgOf(cells(s), look))); } catch { bad.push(String(i + 1)); } if (i % 20 === 19) await new Promise((ok) => setTimeout(ok)); }
      if (bad.length) setErr(t('q.code.badLines', { lines: bad.join(', ') })); if (bad.length < list.length) triggerDownload(await zip.generateAsync({ type: 'blob' }), 'qr-codes.zip');
    } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); }
  };
  const field = (k: string) => {
    const label = t(`q.code.f.${k}` as MessageKey), set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value }), hint = ({ vpa: 'name@bank', site: 'https://', phone: '+91 98765 43210', digits: '8901234567890', code: 'ABC-1234' } as Record<string, string>)[k];
    if (k === 'lock') return <div key={k} className="field"><span className="field-label">{label}</span><Select label={label} value={f.lock} onChange={(v: string) => setF({ ...f, lock: v })}><option value="WPA">WPA / WPA2 / WPA3</option><option value="WEP">WEP</option><option value="nopass">{t('q.code.open')}</option></Select></div>;
    if (k === 'pass' && f.lock === 'nopass') return null; if (k === 'text' || k === 'message') return <label key={k} className="field"><span className="field-label">{label}</span><textarea className="textarea grow code-text" rows={k === 'text' && many ? 6 : 2} value={f[k] ?? ''} placeholder={k === 'text' ? t('student.qrPlaceholder') : undefined} onChange={set} /></label>;
    return <label key={k} className="field"><span className="field-label">{label}</span><input className="input" autoComplete="off" spellCheck={false} inputMode={k === 'amount' ? 'decimal' : k === 'digits' ? 'numeric' : k === 'phone' ? 'tel' : undefined} placeholder={hint} value={f[k] ?? ''} onChange={set} /></label>;
  };
  return (
    <div className="field codes" style={{ gap: 12 }}>
      <div className="field"><span className="field-label">{t('q.code.kind')}</span><Select label={t('q.code.kind')} value={kind} onChange={setKind}>{KINDS.map((k) => <option key={k} value={k}>{t(`q.code.k.${k}` as MessageKey)}</option>)}</Select></div>
      <div className={FIELDS[kind].length > 1 ? 'grid-2' : 'field'}>{FIELDS[kind].map(field)}</div>
      {err && <div className="notice warn" role="alert">{err}</div>}
      {svg === null && <div className="notice warn" role="alert">{t('q.code.long')}</div>}
      {!text && touched && <div className="notice" role="status">{t(`q.code.need.${kind}` as MessageKey)}</div>}
      {svg && <div className="code-made"><img src={url(svg)} alt={bars ? t('q.code.k.code128') : t('student.qrAlt')} className={bars ? 'is-bars' : undefined} data-text={text} /><div className="code-save">
        {list && list.length > 1 && <p className="quick-note" role="status">{t('q.code.count', { count: list.length, number: list.length })}</p>}
        <button type="button" className="btn" disabled={busy} onClick={() => void save('png')}><Download size={16} /> {t('common.download', { name: 'PNG' })}</button><button type="button" className="btn-ghost" disabled={busy} onClick={() => void save('svg')}><Download size={16} /> {t('common.download', { name: 'SVG' })}</button>
      </div></div>}
      {faint && <div className="notice warn" role="status">{t('q.code.faint')}</div>}
      <More>
        <div className="grid-3">
          <div className="field"><span className="field-label">{t('q.code.front')}</span><Color label={t('q.code.front')} value={front} onChange={setFront} /></div><div className="field"><span className="field-label">{t('q.pic.ground')}</span><Color label={t('q.pic.ground')} value={back} onChange={setBack} /></div>
          {!bars && <div className="field"><span className="field-label">{t('q.code.logo')}</span><div className="row"><label className="btn-ghost code-open">{logo?.name ?? t('q.pic.openLogo')}<input type="file" accept="image/*" className="hide" aria-label={t('q.pic.openLogo')} onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ''; void openLogo(x); }} /></label>{logo && <button type="button" className="btn-ghost" onClick={() => setLogo(null)}>{t('q.code.noLogo')}</button>}</div></div>}
        </div>
        {kind === 'text' && <label className="row quick-tick"><input type="checkbox" checked={many} onChange={(e) => setMany(e.target.checked)} /><span>{t('q.code.many')}</span></label>}
      </More>
    </div>
  );
};
