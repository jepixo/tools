import React, { useMemo, useState } from 'react';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { PDFDocument } from 'pdf-lib';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { baseName } from '../../utils/format';
import { runQpdf, WrongPassword } from '../../utils/pdfCore';
import { More } from '../parts/quick';
import { Go, useMany } from './many';

type Mode = 'protect' | 'unlock' | 'repair';
/** Puts a password on PDFs, takes one off, or mends a broken file. */
export const PdfSecurityTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), mode = (preset?.mode as Mode) || 'protect', [word, setWord] = useState(''), [again, setAgain] = useState(''), [show, setShow] = useState(false), [print, setPrint] = useState(true), [copy, setCopy] = useState(true), [change, setChange] = useState(true);
  const state = useMemo(() => ({}), [attachedFiles, word, print, copy, change]), many = useMany(attachedFiles, state), differs = mode === 'protect' && again !== '' && !word.startsWith(again) && again !== word, ready = mode === 'repair' || mode === 'unlock' || (word !== '' && (show || word === again));
  const run = () => many.run(async (f) => {
    const bytes = new Uint8Array(await f.arrayBuffer()); let out: Uint8Array;
    if (mode === 'protect') {
      // What is forbidden can be allowed again with the second password, so that one must be another; nobody needs to know it.
      const free = print && copy && change, owner = free ? word : Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, '0')).join('');
      out = await runQpdf(bytes, (i, o) => ['--encrypt', word, owner, '256', ...(print ? [] : ['--print=none']), ...(copy ? [] : ['--extract=n']), ...(change ? [] : ['--modify=none']), '--', i, o]);
    } else if (mode === 'unlock') out = await runQpdf(bytes, (i, o) => [...(word ? [`--password=${word}`] : []), '--decrypt', i, o]);
    else out = await runQpdf(bytes, (i, o) => [i, o]).catch(async (e) => {
      // QPDF gives up when the list of where things are is broken. pdf-lib finds them by reading through the file.
      if (e instanceof WrongPassword) throw e; try { const found = await PDFDocument.load(bytes, { throwOnInvalidObject: false }); if (!found.getPageCount()) throw e; return await found.save(); } catch { throw e; }
    });
    return { name: `${baseName(f.name)}-${mode}.pdf`, blob: new Blob([out as BlobPart], { type: 'application/pdf' }) };
  }, (e) => (e instanceof WrongPassword ? t(mode === 'unlock' ? 'pdf.wrongPassword' : 'pdf.encryptedInput') : (e as Error)?.message || t('pdf.qpdfFailed')));
  const kind = show ? 'text' : 'password', tick = (on: boolean, set: (v: boolean) => void, name: string) => <label className="row quick-tick"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} /><span>{name}</span></label>;
  return (
    <form className="field" style={{ gap: 12 }} onSubmit={(e) => { e.preventDefault(); if (attachedFiles.length && ready && !many.busy) void run(); }}>
      <DropZone accept="application/pdf,.pdf" multiple label={t('pdf.dropOne')} />
      {mode !== 'repair' && <div className="grid-2">
        <div className="field"><span className="field-label">{t(mode === 'protect' ? 'pdf.newPassword' : 'pdf.passwordIf')}</span><div className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><input className="input" style={{ minWidth: 0, flex: 1 }} type={kind} autoComplete="off" aria-label={t(mode === 'protect' ? 'pdf.newPassword' : 'pdf.passwordIf')} value={word} onChange={(e) => setWord(e.target.value)} placeholder={t('pdf.passwordPlaceholder')} /><button type="button" className="btn-ghost btn-sm quick-copy" aria-pressed={show} aria-label={t('q.lk.show')} onClick={() => setShow(!show)}>{show ? <IconEyeOff size={18} /> : <IconEye size={18} />}</button></div></div>
        {mode === 'protect' && !show && <label className="field"><span className="field-label">{t('q.lk.again')}</span><input className="input" type="password" autoComplete="off" value={again} onChange={(e) => setAgain(e.target.value)} /></label>}
      </div>}
      {differs && !show && <div className="notice warn">{t('q.lk.differs')}</div>}
      {mode === 'protect' && <><p className="quick-note">{t('q.lk.lost')}</p><More label={t('q.lk.allow')}>{tick(print, setPrint, t('q.lk.print'))}{tick(copy, setCopy, t('q.lk.copy'))}{tick(change, setChange, t('q.lk.change'))}</More></>}
      <Go many={many} onGo={() => void run()} label={t(mode === 'protect' ? 'pdf.encrypt' : mode === 'unlock' ? 'pdf.unlock' : 'pdf.repair')} disabled={!attachedFiles.length || !ready} zip={mode} />
    </form>
  );
};
