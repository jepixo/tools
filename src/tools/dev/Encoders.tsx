import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowsExchange, IconDownload, IconFolderOpen, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { formatBytes, triggerDownload } from '../../utils/format';
import { Copy, More } from '../parts/quick';
import { Select } from '../parts/Select';
import { asText, decodeUrl, encodeUrl, fromBase64, kindOf, looksBase64, partsOf, toBase64, type Scope } from './encode';
import './dev.css';

type Way = 'to' | 'from';
const Tick: React.FC<{ label: string; on: boolean; set: (on: boolean) => void }> = ({ label, on, set }) => <label className="row quick-tick"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} /><span>{label}</span></label>;

export const Base64Tool: React.FC<ToolContextProps> = ({ attachedText, preset, initialQuery }) => {
  const { t } = useI18n(), first = (preset?.text as string) || attachedText || '', [text, setText] = useState(first), [way, setWay] = useState<Way>(looksBase64(first) || /\bdecod|base64 to/i.test(initialQuery ?? '') ? 'from' : 'to'), [web, setWeb] = useState(false), [link, setLink] = useState(false), [file, setFile] = useState<{ name: string; type: string; bytes: Uint8Array<ArrayBuffer> } | null>(null), input = useRef<HTMLInputElement>(null);
  const made = useMemo(() => {
    if (way === 'to') { const b = file?.bytes ?? new TextEncoder().encode(text), s = toBase64(b, web); return { out: s && link ? `data:${file ? file.type || kindOf(file.bytes).type : 'text/plain;charset=utf-8'};base64,${s}` : s }; }
    if (!text.trim()) return { out: '' }; const r = fromBase64(text); if (!r) return { out: '', bad: true }; const s = asText(r.bytes), k = kindOf(r.bytes); return k.ext === 'svg' ? { out: s!, bytes: r.bytes, ...k } : s !== null && k.ext === 'bin' ? { out: s } : { out: '', bytes: r.bytes, ...k };
  }, [way, text, web, link, file]) as { out: string; bad?: boolean; bytes?: Uint8Array<ArrayBuffer>; type?: string; ext?: string };
  const [view, setView] = useState(''); useEffect(() => { if (!made.bytes || !/^image\//.test(made.type ?? '')) { setView(''); return; } const u = URL.createObjectURL(new Blob([made.bytes], { type: made.type })); setView(u); return () => URL.revokeObjectURL(u); }, [made]);
  const take = async (f?: File) => { if (f) { setFile({ name: f.name, type: f.type, bytes: new Uint8Array(await f.arrayBuffer()) }); setWay('to'); } }, name = file ? file.name.replace(/\.[^.]+$/, '') : 'text';
  // Pasting Base64 while the tool stands on "to Base64" means the other way.
  const paste = (e: React.ClipboardEvent) => { const s = e.clipboardData.getData('text'); if (!text.trim() && looksBase64(s)) setWay('from'); };
  return (
    <div className="field" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('q.way')}</span><Select label={t('q.way')} value={way} onChange={(w: Way) => { setWay(w); if (w === 'from') setFile(null); }}><option value="to">{t('q.b64.to')}</option><option value="from">{t('q.b64.from')}</option></Select></label>
      {file ? <div className="dev-file"><span>{file.name} · {formatBytes(file.bytes.length)}</span><button type="button" className="btn-ghost btn-sm quick-copy" aria-label={t('q.hash.text')} onClick={() => setFile(null)}><IconX size={16} /></button></div>
        : <textarea className="textarea grow mono" rows={4} spellCheck={false} aria-label={t('dev.input')} placeholder={t('text.base64Placeholder')} value={text} onPaste={paste} onChange={(e) => setText(e.target.value)} />}
      <div className="row"><button type="button" className="btn-ghost" onClick={() => input.current?.click()}><IconFolderOpen size={17} /> {t('q.hash.file')}</button><input ref={input} type="file" className="hide" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void take(f); }} />
        {!file && made.out && <button type="button" className="btn-ghost" onClick={() => { setText(made.out); setWay(way === 'to' ? 'from' : 'to'); }}><IconArrowsExchange size={17} /> {t('q.swap')}</button>}</div>
      {made.bad && <div className="notice warn" role="alert">{t('text.invalidBase64')}</div>}
      {view && <img className="dev-view" src={view} alt={t('q.b64.picture')} />}
      {made.bytes && <div className="notice" role="status">{t('q.b64.file', { kind: made.ext!.toUpperCase(), size: formatBytes(made.bytes.length) })}</div>}
      {made.out && <textarea className="textarea grow mono" rows={5} readOnly aria-label={t('calc.result')} value={made.out.length > 300_000 ? `${made.out.slice(0, 300_000)}…` : made.out} />}
      {(made.out || made.bytes) && <div className="row">{made.out && <Copy className="btn" text={made.out} />}<button type="button" className={made.out ? 'btn-ghost' : 'btn'} onClick={() => triggerDownload(made.bytes ? new Blob([made.bytes], { type: made.type }) : new Blob([made.out], { type: 'text/plain' }), made.bytes ? `file.${made.ext}` : `${name}${way === 'to' ? '-base64' : ''}.txt`)}><IconDownload size={17} /> {t('q.download')}</button></div>}
      {way === 'to' && <More><Tick label={t('q.b64.web')} on={web} set={setWeb} /><Tick label={t('q.b64.link')} on={link} set={setLink} /></More>}
    </div>
  );
};

export const UrlEncodeTool: React.FC<ToolContextProps> = ({ attachedText, preset, initialQuery }) => {
  const { t } = useI18n(), first = (preset?.text as string) || attachedText || '', [text, setText] = useState(first), [way, setWay] = useState<Way>(/%[0-9a-f]{2}/i.test(first) || /\bdecod/i.test(initialQuery ?? '') ? 'from' : 'to'), [scope, setScope] = useState<Scope>('value'), [plus, setPlus] = useState(false);
  let out = '', bad = false; try { out = way === 'to' ? encodeUrl(text, scope, plus) : decodeUrl(text, plus); } catch { bad = true; } const parts = partsOf(text);
  const rows: [string, string][] = parts ? ([[t('q.url.scheme'), parts.scheme], [t('q.url.user'), parts.user], [t('q.url.host'), parts.host], [t('q.url.path'), parts.path]] as [string, string][]).filter(([, v]) => v) : [];
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.way')}</span><Select label={t('q.way')} value={way} onChange={setWay}><option value="to">{t('q.url.to')}</option><option value="from">{t('q.url.from')}</option></Select></label>
        {way === 'to' && <label className="field"><span className="field-label">{t('q.url.what')}</span><Select label={t('q.url.what')} value={scope} onChange={setScope}><option value="value">{t('q.url.value')}</option><option value="link">{t('q.url.link')}</option></Select></label>}
      </div>
      <textarea className="textarea grow mono" rows={3} spellCheck={false} aria-label={t('dev.input')} placeholder={t('text.urlPlaceholder')} value={text} onPaste={(e) => { if (!text.trim() && /%[0-9a-f]{2}/i.test(e.clipboardData.getData('text'))) setWay('from'); }} onChange={(e) => setText(e.target.value)} />
      {bad && <div className="notice warn" role="alert">{t('text.invalidUrl')}</div>}
      {!!out && <><textarea className="textarea grow mono" rows={3} readOnly aria-label={t('calc.result')} value={out} /><div className="row"><Copy className="btn" text={out} /><button type="button" className="btn-ghost" onClick={() => { setText(out); setWay(way === 'to' ? 'from' : 'to'); }}><IconArrowsExchange size={17} /> {t('q.swap')}</button></div></>}
      <Tick label={t('q.url.plus')} on={plus} set={setPlus} />
      {parts && <div className="field"><span className="field-label">{t('q.url.parts')}</span><dl className="jwt-times">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}{parts.query.map(([k, v], i) => <React.Fragment key={`q${i}`}><dt><code>{k}</code></dt><dd>{v || '–'}</dd></React.Fragment>)}{parts.hash && <><dt>#</dt><dd>{parts.hash}</dd></>}</dl></div>}
    </div>
  );
};
