import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useI18n } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';

export interface Out { name: string; blob?: Blob; /** Why there is no file. */ wrong?: string; /** Something to know about it. */ note?: string }
/** Nobody waits for the work any more. */
export class Stopped extends Error {}
/** Says how far a file is; throws once nobody waits for it any more. */
export type Tell = (part?: string) => Promise<void>;
/** The same work on several files, one after the other. What came out belongs to `state`, and is gone once that changes. */
export function useMany(files: File[], state: unknown) {
  const { t } = useI18n(), [made, setMade] = useResult<Out[]>(state, []), [busy, setBusy] = useState(''), job = useRef(0); useEffect(() => () => { job.current++; }, []);
  const run = async (one: (file: File, tell: Tell, at: number) => Promise<Out | Out[]>, say = (e: unknown): string => pdfTrouble(e, t, t('pdf.opFailed'))) => {
    const id = ++job.current, all: Out[] = []; setMade([]);
    try {
      for (const [i, file] of files.entries()) {
        const tell: Tell = async (part = '') => { if (id !== job.current) throw new Stopped(); setBusy([files.length > 1 && `${i + 1} / ${files.length}`, part].filter(Boolean).join(' · ') || ' '); await new Promise((ok) => setTimeout(ok)); }; await tell();
        try { all.push(...[await one(file, tell, i)].flat()); } catch (e) { if (e instanceof Stopped) throw e; console.warn(e); all.push({ name: file.name, wrong: say(e) }); } if (id !== job.current) return; setMade([...all]);
      }
    } catch (e) { if (!(e instanceof Stopped)) throw e; } finally { if (id === job.current) setBusy(''); }
  };
  return { made, busy, run, stop: () => { job.current++; setBusy(''); } };
}
/** Everything that came out in one file, with no name twice. */
export async function zipped(list: { name: string; blob: Blob }[]): Promise<Blob> { const { default: Zip } = await import('jszip'), z = new Zip(), had = new Set<string>(); for (const m of list) { let n = m.name; for (let k = 2; had.has(n.toLowerCase()); k++) n = m.name.replace(/(\.\w+)?$/, `-${k}$1`); had.add(n.toLowerCase()); z.file(n, m.blob); } return z.generateAsync({ type: 'blob' }); }
/** The button that starts, the one that stops, and what came out. */
export const Go: React.FC<{ many: ReturnType<typeof useMany>; onGo: () => void; label: React.ReactNode; disabled?: boolean; zip?: string; children?: React.ReactNode }> = ({ many: { made, busy, stop }, onGo, label, disabled, zip, children }) => {
  const { t } = useI18n(), good = made.filter((m): m is Out & { blob: Blob } => !!m.blob), told = made.filter((m) => m.wrong || m.note);
  const all = async () => triggerDownload(await zipped(good), `${zip ?? baseName(good[0].name)}.zip`);
  return <>
    {told.map((m, i) => <div key={i} className={`notice${m.wrong ? ' warn' : ''}`} role={m.wrong ? 'alert' : 'status'}>{made.length > 1 && <b>{m.name}: </b>}{m.wrong ?? m.note}</div>)}
    <div className="row">
      <button type="button" className="btn" disabled={disabled || !!busy} onClick={onGo}>{busy ? `${t('common.working')} ${busy.trim()}` : label}</button>{children}
      {busy ? <button type="button" className="btn-ghost" onClick={stop}>{t('common.stop')}</button> : good.length > 1 ? <button type="button" className="dl-link" onClick={() => void all()}><Download size={16} /> {t('img.downloadAll', { count: good.length })}</button>
        : good.map((m) => <button key={m.name} type="button" className="dl-link" onClick={() => triggerDownload(m.blob, m.name)}><Download size={16} /> {t('common.download', { name: m.name })} · {formatBytes(m.blob.size)}</button>)}
    </div>
  </>;
};
