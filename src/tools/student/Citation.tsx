import React, { useState } from 'react';
import { IconCopy, IconPlus, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { copyToClipboard } from '../../utils/format';
import { pad } from '../calc/days';
import { Select } from '../parts/Select';
import { asHtml, cite, inText, NOTHING, plain, sorted, STYLES, type Entry, type Run, type Source, type Style } from './cite';
import '../parts/quick.css';
import './cite.css';

const KEEP = 'jpxo_sources', KINDS: Source[] = ['website', 'article', 'book', 'video'];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const kept = (): Entry[] => { try { const all = JSON.parse(localStorage.getItem(KEEP) ?? '[]'); return Array.isArray(all) ? all.filter((x) => x && KINDS.includes(x.kind)).map((x) => Object.fromEntries(Object.keys(NOTHING).map((k) => [k, typeof x[k] === 'string' ? x[k] : ''])) as unknown as Entry) : []; } catch { return []; } };
const Text: React.FC<{ runs: Run[] }> = ({ runs }) => <>{runs.map(([s, i], n) => (i ? <i key={n}>{s}</i> : <React.Fragment key={n}>{s}</React.Fragment>))}</>;
/** Copies with the italics, for Word and Docs, and as plain text for everything else. */
async function copyRich(lines: Run[][]) {
  const text = lines.map(plain).join('\n'); try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'text/html': new Blob([lines.map((l) => `<p>${asHtml(l)}</p>`).join('')], { type: 'text/html' }) })]); return true; } catch { return copyToClipboard(text); }
}
const CopyRich: React.FC<{ lines: () => Run[][]; label: string }> = ({ lines, label }) => {
  const { t } = useI18n(), [done, setDone] = useState(false);
  return <button type="button" className="btn" data-done={done || undefined} onClick={() => void copyRich(lines()).then((ok) => { if (ok) { setDone(true); setTimeout(() => setDone(false), 1500); } })}><IconCopy size={17} /> {done ? t('q.copied') : label}</button>;
};

export const CitationTool: React.FC<ToolContextProps> = ({ initialQuery }) => {
  const { t } = useI18n(), [style, setStyle] = useState<Style>(() => STYLES.find((s) => new RegExp(`\\b${s.split(' ')[0]}\\b`, 'i').test(initialQuery ?? '')) ?? 'APA 7'), [e, setE] = useState<Entry>(() => ({ ...NOTHING, kind: /\bbook\b/i.test(initialQuery ?? '') ? 'book' : /\b(video|youtube)\b/i.test(initialQuery ?? '') ? 'video' : /\b(journal|article|paper)\b/i.test(initialQuery ?? '') ? 'article' : 'website', seen: today() })), [list, setList] = useState(kept);
  const change = (next: Entry[]) => { setList(next); try { localStorage.setItem(KEEP, JSON.stringify(next)); } catch { /* it stays for this visit */ } }, web = e.kind === 'website' || e.kind === 'video';
  const field = (k: keyof Entry, label: string, hint = '', type = 'text') => <label className="field"><span className="field-label">{label}</span><input className="input" type={type} placeholder={hint} value={e[k]} onChange={(x) => setE({ ...e, [k]: x.target.value })} /></label>;
  const ready = !!(e.title.trim() || e.authors.trim()), entry = web ? e : { ...e, seen: '' }, no = list.length + 1, short = inText(entry, style, no), all = sorted(list, style);
  return (
    <div className="field cites" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.cite.kind')}</span><Select label={t('q.cite.kind')} value={e.kind} onChange={(kind) => setE({ ...e, kind, seen: today() })}>{KINDS.map((k) => <option key={k} value={k}>{t(`q.cite.${k}`)}</option>)}</Select></label>
        <label className="field"><span className="field-label">{t('q.cite.style')}</span><Select label={t('q.cite.style')} value={style} onChange={setStyle}>{STYLES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></label>
      </div>
      <div className="grid-2">
        {field('title', t('student.title'))}
        <label className="field"><span className="field-label">{e.kind === 'video' ? t('q.cite.channel') : t('q.cite.authors')}</span><textarea className="textarea grow" rows={1} placeholder="Asha Rao" value={e.authors} onChange={(x) => setE({ ...e, authors: x.target.value })} /></label>
        {e.kind === 'website' && <>{field('url', t('q.cite.link'), 'https://', 'url')}{field('inside', t('q.cite.site'), 'BBC News')}{field('date', t('q.cite.date'), '', 'date')}{field('seen', t('q.cite.seen'), '', 'date')}</>}
        {e.kind === 'video' && <>{field('url', t('q.cite.link'), 'https://', 'url')}{field('date', t('q.cite.date'), '', 'date')}{field('seen', t('q.cite.seen'), '', 'date')}</>}
        {e.kind === 'book' && <>{field('inside', t('q.cite.publisher'), 'Penguin')}{field('year', t('student.year'), '2024')}{field('edition', t('q.cite.edition'), '2')}</>}
        {e.kind === 'article' && <>{field('inside', t('q.cite.journal'), 'Nature')}{field('year', t('student.year'), '2024')}<div className="cite-three">{field('volume', t('q.cite.volume'), '12')}{field('issue', t('q.cite.issue'), '3')}{field('pages', t('q.cite.pages'), '45-67')}</div>{field('url', t('q.cite.doi'), '10.1000/xyz')}</>}
      </div>
      {ready ? <>
        <div className="notice cite-out" role="status"><p><Text runs={cite(entry, style, no)} /></p>{short && <small>{t('q.cite.intext', { text: short })}</small>}</div>
        <div className="row"><CopyRich lines={() => [cite(entry, style, no)]} label={t('common.copy')} /><button type="button" className="btn-ghost" onClick={() => { change([...list, entry]); setE({ ...NOTHING, kind: e.kind, seen: today() }); }}><IconPlus size={17} /> {t('q.cite.add')}</button></div>
      </> : <p className="quick-note">{t('q.cite.start')}</p>}
      {all.length > 0 && <div className="field"><span className="field-label">{t('q.cite.list', { count: all.length })}</span>
        <ol className="cite-list">{all.map((x, i) => <li key={i}><p><Text runs={cite(x, style, i + 1)} /></p><button type="button" className="btn-ghost btn-sm quick-copy" aria-label={t('q.cite.remove', { row: i + 1 })} onClick={() => change(list.filter((y) => y !== x))}><IconX size={16} /></button></li>)}</ol>
        <div className="row"><CopyRich lines={() => all.map((x, i) => cite(x, style, i + 1))} label={t('q.cite.copyList')} /></div>
      </div>}
    </div>
  );
};
