import React, { useEffect, useState } from 'react';
import { Download, Undo2 } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { canPath, combined, type Mix } from '../../../studio/commands';
import { outline, toD, walk, type Node } from '../../../studio/model';
import { Select } from '../../parts/Select';
import { useResult } from '../../parts/files';
import type { Doc } from './from';
import { TO, made, readDoc, type To } from './paper';
import './paper.css';

const MIXES: [Mix, 'sm.join' | 'sm.subtract' | 'sm.overlap' | 'sm.exclude'][] = [['union', 'sm.join'], ['difference', 'sm.subtract'], ['intersection', 'sm.overlap'], ['xor', 'sm.exclude']], WAYS: To[] = ['svg', 'pdf', 'png'];
/** Everything on the page one beside another, out of its groups, so that every shape can be picked. */
const loose = (nodes: Node[]) => { const l: Node[] = []; walk(nodes, (n) => { if (n.type !== 'group' && !n.hidden) l.push(n); }); return l; };

/** Makes one shape out of several: joined, cut out of each other, only where they overlap, or only where they do not. */
export const ShapesTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [doc, setDoc] = useResult<Doc | null>(file, null), [err, setErr] = useResult(file, ''), [past, setPast] = useResult<Node[][]>(file, []), nodes = past[past.length - 1] ?? [], [on, setOn] = useState<string[]>([]), [to, setTo] = useState<To>('svg'), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(nodes, null);
  useEffect(() => { if (!file) return; let off = false; setErr(''); if (!file.size) { setErr(`${file.name}: ${t('sm.empty')}`); return; } void readDoc(file).then(({ doc: d }) => { if (off) return; const l = loose(d.pages[0].nodes); setDoc(d); setPast([l]); setOn(l.filter(canPath).map((n) => n.id)); }).catch((e) => !off && setErr(`${file.name}: ${(e as Error).message}`)); return () => { off = true; }; }, [file]);
  const page = doc?.pages[0], picked = nodes.filter((n) => on.includes(n.id) && canPath(n));
  const mix = async (how: Mix) => { setErr(''); try { const p = await combined(picked, how); if (!p) { setErr(t('sm.nothing-left')); return; } const top = picked[picked.length - 1].id; setPast((l) => [...l, nodes.flatMap((n) => (n.id === top ? [p] : on.includes(n.id) && canPath(n) ? [] : [n]))]); setOn([p.id]); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } };
  const save = async () => { try { const { blob } = await made({ ...doc!, pages: [{ ...page!, nodes }] }, { to, scale: 2, quality: 1, sideways: false }, () => false); setOut({ blob, name: `${baseName(file!.name)}-combined.${to}` }); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } };
  return (
    <div className="field pap" style={{ gap: 12 }}>
      <DropZone accept=".svg" label={t('sm.drop-svg')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {page && <>
        <svg className="pap-shapes" viewBox={`0 0 ${page.w} ${page.h}`} role="group" aria-label={t('sm.shapes')}>
          {nodes.map((n, i) => canPath(n) && <path key={n.id} d={toD(outline(n))} fillRule={n.type === 'path' && n.evenodd ? 'evenodd' : undefined} transform={`translate(${n.x} ${n.y}) rotate(${n.rot} ${n.w / 2} ${n.h / 2})`} fill={n.fill ?? n.grad?.stops[0]?.color ?? 'transparent'} stroke={n.stroke ?? undefined} strokeWidth={n.stroke ? n.strokeW : 0} opacity={n.opacity} data-on={on.includes(n.id) || undefined}
            role="checkbox" tabIndex={0} aria-checked={on.includes(n.id)} aria-label={`${n.name} ${i + 1}`} onClick={() => setOn((l) => (l.includes(n.id) ? l.filter((x) => x !== n.id) : [...l, n.id]))} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setOn((l) => (l.includes(n.id) ? l.filter((x) => x !== n.id) : [...l, n.id])); } }} />)}
        </svg>
        <p className="pap-wait" role="status">{t(picked.length < 2 ? 'sm.pick-two' : 'sm.picked', { count: picked.length })}</p>
        <div className="row">{MIXES.map(([k, name]) => <button key={k} type="button" className="btn-ghost" disabled={picked.length < 2} onClick={() => void mix(k)}>{t(name)}</button>)}<button type="button" className="btn-ghost" disabled={past.length < 2} onClick={() => { setPast((l) => l.slice(0, -1)); setOn((past[past.length - 2] ?? []).filter(canPath).map((n) => n.id)); }}><Undo2 size={15} /> {t('sm.undo')}</button></div>
        <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={to} onChange={(v) => { setTo(v); setOut(null); }}>{WAYS.map((k) => <option key={k} value={k}>{TO[k]}</option>)}</Select></div>
      </>}
      <div className="row"><button type="button" className="btn" disabled={!page} onClick={() => void save()}>{t('sm.export', { format: TO[to] })}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}</div>
    </div>
  );
};
