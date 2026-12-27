import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Trash2 } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { make, type FieldNode } from '../../../studio/model';
import { rasterPage } from '../../../studio/render';
import { useResult } from '../../parts/files';
import type { Doc, Page } from './from';
import { made, readDoc } from './paper';
import './paper.css';

type Kind = 'text' | 'long' | 'check' | 'select';
const KINDS: [Kind, 'sm.f-text' | 'sm.f-long' | 'sm.f-check' | 'sm.f-select', number, number][] = [['text', 'sm.f-text', 180, 20], ['long', 'sm.f-long', 260, 70], ['check', 'sm.f-check', 14, 14], ['select', 'sm.f-select', 160, 20]];
const fieldsOf = (p?: Page) => (p?.nodes ?? []).filter((n): n is FieldNode => n.type === 'field' && !n.hidden);

/** Puts boxes to fill in on a PDF: pick a kind, press where it goes, drag it into place. */
export const FormTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [doc, setDoc] = useResult<Doc | null>(file, null), [err, setErr] = useResult(file, ''), [no, setNo] = useResult(file, 0), [kind, setKind] = useState<Kind | null>('text'), [on, setOn] = useState(''), [busy, setBusy] = useState(false), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(doc, null);
  const [lock, setLock] = useResult<{ again: boolean; ok: (word: string | null) => void } | null>(file, null), [word, setWord] = useState(''), shot = useRef<HTMLDivElement>(null), grip = useRef<{ id: string; how: 'move' | 'size'; x: number; y: number; at: FieldNode } | null>(null);
  useEffect(() => { if (!file) return; let off = false; setErr(''); if (!file.size) { setErr(`${file.name}: ${t('sm.empty')}`); return; } void readDoc(file, (again) => new Promise((ok) => { if (!off) setLock({ again, ok }); })).then((r) => !off && setDoc(r.doc)).catch((e) => !off && setErr(`${file.name}: ${(e as Error).message}`)); return () => { off = true; }; }, [file]);
  const page = doc?.pages[no], bare = page && { ...page, nodes: page.nodes.filter((n) => n.type !== 'field') }, fields = fieldsOf(page), all = doc?.pages.flatMap(fieldsOf) ?? [], sel = fields.find((f) => f.id === on);
  useEffect(() => { if (!bare) return; let off = false; void rasterPage(bare, doc!.fields, Math.min(2.5, 1800 / bare.w)).then((c) => { if (!off) shot.current?.replaceChildren(c); }).catch((e) => console.warn(e)); return () => { off = true; }; }, [doc?.id, no]);
  const change = (id: string, p: Partial<FieldNode> | null) => setDoc((d) => d && { ...d, pages: d.pages.map((q, i) => (i !== no ? q : { ...q, nodes: q.nodes.flatMap((n) => (n.id !== id ? [n] : p ? [{ ...n, ...p } as FieldNode] : [])) })) });
  const spot = (e: React.PointerEvent | PointerEvent): [number, number] => { const r = shot.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * page!.w, ((e.clientY - r.top) / r.height) * page!.h]; };
  const place = (e: React.PointerEvent) => {
    if (!page || !kind || (e.target as HTMLElement).closest('.pap-field')) return; const [x, y] = spot(e), [, , w, h] = KINDS.find((k) => k[0] === kind)!; let i = all.length + 1; const free = (n: number) => !all.some((f) => f.key === `${t('sm.field')} ${n}`); while (!free(i)) i++;
    const f = make.field({ x: Math.max(0, Math.min(page.w - w, x - (kind === 'check' ? w / 2 : 0))), y: Math.max(0, Math.min(page.h - h, y - h / 2)), w, h }, kind === 'long' ? 'text' : kind, `${t('sm.field')} ${i}`, { ...(kind === 'long' && { multiline: true }), ...(kind === 'select' && { options: [`${t('sm.option')} 1`, `${t('sm.option')} 2`] }) });
    setDoc((d) => d && { ...d, pages: d.pages.map((q, j) => (j === no ? { ...q, nodes: [...q.nodes, f] } : q)) }); setOn(f.id);
  };
  const move = (e: React.PointerEvent) => { const g = grip.current; if (!g || !page) return; const [x, y] = spot(e), dx = x - g.x, dy = y - g.y, a = g.at; change(g.id, g.how === 'move' ? { x: Math.max(0, Math.min(page.w - a.w, a.x + dx)), y: Math.max(0, Math.min(page.h - a.h, a.y + dy)) } : { w: Math.max(8, Math.min(page.w - a.x, a.w + dx)), h: Math.max(8, Math.min(page.h - a.y, a.h + dy)) }); };
  const save = async () => { setBusy(true); setErr(''); try { await new Promise((ok) => setTimeout(ok, 20)); const names = new Set<string>(), twice = all.find((f) => f.kind !== 'radio' && (names.has(f.key) || !names.add(f.key))); if (twice) throw new Error(t('sm.same-name', { name: twice.key })); const { blob } = await made(doc!, { to: 'pdf', scale: 1, quality: 1, sideways: false }, () => false); setOut({ blob, name: `${baseName(file!.name)}-form.pdf` }); } catch (e) { console.warn(e); setErr((e as Error).message || t('img.conversionFailed')); } finally { setBusy(false); } };
  return (
    <div className="field pap" style={{ gap: 12 }}>
      <DropZone accept=".pdf" label={t('sm.drop-pdf')} detail={doc ? t('sm.pages', { count: doc.pages.length }) : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {lock && <form className="field" onSubmit={(e) => { e.preventDefault(); lock.ok(word); setLock(null); setWord(''); }}><span className="field-label">{t(lock.again ? 'sm.wrong-password' : 'sm.needs-password')}</span><div className="row"><input type="password" autoComplete="off" aria-label={t('sm.password')} value={word} onChange={(e) => setWord(e.target.value)} /><button type="submit" className="btn" disabled={!word}>{t('sm.open')}</button></div></form>}
      {page && doc && <>
        <div className="snd-styles" role="group" aria-label={t('sm.add-field')}>{KINDS.map(([k, name]) => <button key={k} type="button" className={`btn-ghost btn-sm${kind === k ? ' btn-ye' : ''}`} aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{t(name)}</button>)}</div>
        <p className="pap-wait">{t(kind ? 'sm.press-page' : 'sm.drag-fields')}</p>
        <div className="pap-view">
          {doc.pages.length > 1 && <div className="pap-bar"><button type="button" aria-label={t('sm.before')} disabled={!no} onClick={() => setNo(no - 1)}><ChevronLeft size={17} /></button><span role="status">{t('sm.page-of', { n: no + 1, count: doc.pages.length })}</span><button type="button" aria-label={t('sm.next')} disabled={no >= doc.pages.length - 1} onClick={() => setNo(no + 1)}><ChevronRight size={17} /></button></div>}
          <div className="pap-form" style={{ aspectRatio: `${page.w} / ${page.h}`, cursor: kind ? 'crosshair' : undefined }} onPointerDown={place} onPointerMove={move} onPointerUp={() => { grip.current = null; }} onPointerCancel={() => { grip.current = null; }}>
            <div ref={shot} />
            {fields.map((f) => <div key={f.id} className="pap-field" data-on={f.id === on || undefined} role="button" tabIndex={0} aria-label={f.key} style={{ left: `${(f.x / page.w) * 100}%`, top: `${(f.y / page.h) * 100}%`, width: `${(f.w / page.w) * 100}%`, height: `${(f.h / page.h) * 100}%` }}
              onFocus={() => setOn(f.id)} onPointerDown={(e) => { setOn(f.id); const [x, y] = spot(e); grip.current = { id: f.id, how: (e.target as HTMLElement).tagName === 'I' ? 'size' : 'move', x, y, at: f }; e.currentTarget.setPointerCapture(e.pointerId); }}
              onKeyDown={(e) => { const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (by) { e.preventDefault(); const k = e.shiftKey ? 10 : 1; change(f.id, { x: Math.max(0, Math.min(page.w - f.w, f.x + by[0] * k)), y: Math.max(0, Math.min(page.h - f.h, f.y + by[1] * k)) }); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); change(f.id, null); } }}><span>{f.kind === 'check' ? '' : f.key}</span><i /></div>)}
          </div>
        </div>
        {sel && <div className="grid-3">
          <label className="field"><span className="field-label">{t('sm.field-name')}</span><input type="text" value={sel.key} onChange={(e) => change(sel.id, { key: e.target.value, name: e.target.value })} /></label>
          {sel.kind === 'select' && <label className="field"><span className="field-label">{t('sm.options')}</span><textarea rows={3} value={(sel.options ?? []).join('\n')} onChange={(e) => change(sel.id, { options: e.target.value.split('\n') })} /></label>}
          <div className="row" style={{ alignItems: 'end' }}><button type="button" className="btn-ghost" onClick={() => change(sel.id, null)}><Trash2 size={15} /> {t('common.remove')}</button></div>
        </div>}
      </>}
      <div className="row"><button type="button" className="btn" disabled={!all.length || busy} onClick={() => void save()}>{busy ? t('common.working') : t('sm.export', { format: 'PDF' })}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}</div>
    </div>
  );
};
