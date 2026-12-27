import React, { useEffect, useRef, useState } from 'react';
import { IconFile, IconFolderOpen, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { formatBytes } from '../../utils/format';
import { Copy, More } from '../parts/quick';
import { HASHES, matching, type HashName } from './hash';
import './dev.css';

type All = Record<HashName, string>;
export const HashGeneratorTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t } = useI18n(), [text, setText] = useState(attachedText || 'hello world'), [file, setFile] = useState<File | null>(null), [key, setKey] = useState(''), [given, setGiven] = useState('');
  const [all, setAll] = useState<All | null>(null), [share, setShare] = useState(1), [failed, setFailed] = useState(false), worker = useRef<Worker>(null), job = useRef(0), input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // A new question ends the old one, however much of a file is still left to read.
    const id = ++job.current; if (share < 1) { worker.current?.terminate(); worker.current = null; } const w = (worker.current ??= new Worker(new URL('./hash.worker.ts', import.meta.url), { type: 'module' }));
    setFailed(false); setShare(file && file.size > 4 << 20 ? 0 : 1); if (file) setAll(null);
    w.onmessage = (e: MessageEvent<{ id: number; share?: number; all?: All; failed?: boolean }>) => { if (e.data.id !== job.current) return; if (e.data.share !== undefined) setShare(Math.min(0.999, e.data.share)); if (e.data.all) { setAll(e.data.all); setShare(1); } if (e.data.failed) { setFailed(true); setAll(null); setShare(1); } };
    w.postMessage({ id, data: file ?? new Blob([text]), key: key || undefined });
  }, [text, file, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  const hit = all && given.trim() ? matching(all, given) : null;
  return (
    <div className="field" style={{ gap: 12 }}>
      {file ? <div className="dev-file"><IconFile size={19} /><span>{file.name} · {formatBytes(file.size)}</span><button type="button" className="btn-ghost btn-sm quick-copy" aria-label={t('q.hash.text')} onClick={() => setFile(null)}><IconX size={16} /></button></div>
        : <textarea className="textarea grow mono" rows={3} aria-label={t('dev.input')} value={text} onChange={(e) => setText(e.target.value)} />}
      <div className="row"><button type="button" className="btn-ghost" onClick={() => input.current?.click()}><IconFolderOpen size={17} /> {t('q.hash.file')}</button><input ref={input} type="file" className="hide" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setFile(f); }} /></div>
      {share < 1 && <div className="notice" role="status">{t('q.hash.busy', { percent: Math.floor(share * 100) })}</div>}
      {failed && <div className="notice warn" role="alert">{t('q.hash.failed')}</div>}
      <label className="field"><span className="field-label">{t('q.hash.compare')}</span><input className="input mono" value={given} placeholder={t('q.hash.paste')} onChange={(e) => setGiven(e.target.value)} /></label>
      {all && !!given.trim() && <div className={`notice ${hit ? 'ok' : 'warn'}`} role="status">{hit ? t('q.hash.same', { name: hit }) : t('q.hash.other')}</div>}
      <div className="field hashes">{HASHES.map((n) => <div key={n} className="list-item" data-hit={n === hit || undefined}><div><span className="field-label">{key ? `HMAC-${n}` : n}</span><code>{all?.[n] ?? '…'}</code></div><Copy small name={n} text={all?.[n] ?? ''} disabled={!all} /></div>)}</div>
      <More><label className="field"><span className="field-label">{t('q.hash.key')}</span><input className="input mono" value={key} autoComplete="off" spellCheck={false} onChange={(e) => setKey(e.target.value)} /></label><p className="quick-note">{t('q.hash.old')}</p></More>
    </div>
  );
};
