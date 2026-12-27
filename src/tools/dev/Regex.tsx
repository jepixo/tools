import React, { useEffect, useRef, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Copy, More } from '../parts/quick';
import { Select } from '../parts/Select';
import { MOST, READY, type Found } from './regex';
import './dev.css';

/** The text with what was found marked in it; marks take turns, so that two side by side can be told apart. */
const Marked: React.FC<{ text: string; found: Found }> = ({ text, found }) => { const out: React.ReactNode[] = []; let at = 0; found.hits.forEach((h, i) => { if (h.at < at || !h.text) return; if (h.at > at) out.push(text.slice(at, h.at)); out.push(<mark key={i} data-odd={i % 2 || undefined}>{h.text}</mark>); at = h.at + h.text.length; }); out.push(text.slice(at, at + 200_000)); return <pre className="regex-text">{out}</pre>; };

export const RegexTesterTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t } = useI18n(), [pattern, setPattern] = useState(READY[0][1]), [flags, setFlags] = useState(READY[0][2]), [text, setText] = useState(attachedText || 'Contact asha@example.com or sales@example.org'), [put, setPut] = useState(''), [change, setChange] = useState(false);
  const [found, setFound] = useState<Found>({ hits: [], count: 0 }), [slow, setSlow] = useState(false), worker = useRef<Worker>(null), job = useRef(0);
  useEffect(() => {
    // Some patterns try for years. After a second and a half the search is ended from outside.
    const id = ++job.current, wait = window.setTimeout(() => { const w = (worker.current ??= new Worker(new URL('./regex.worker.ts', import.meta.url), { type: 'module' })); w.onmessage = (e: MessageEvent<Found & { id: number }>) => { if (e.data.id !== job.current) return; clearTimeout(end); setSlow(false); setFound(e.data); }; w.postMessage({ id, ask: { pattern, flags, text, put: change ? put : undefined } }); end = window.setTimeout(() => { worker.current?.terminate(); worker.current = null; setSlow(true); setFound({ hits: [], count: 0 }); }, 1500); }, 120); let end = 0;
    return () => { clearTimeout(wait); if (end) { clearTimeout(end); worker.current?.terminate(); worker.current = null; } };
  }, [pattern, flags, text, put, change]);
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  const flag = (f: string, label: string) => <label key={f} className="row quick-tick"><input type="checkbox" checked={flags.includes(f)} onChange={() => setFlags(flags.includes(f) ? flags.replaceAll(f, '') : flags + f)} /><span>{label} <code>{f}</code></span></label>, ready = READY.find((r) => r[1] === pattern)?.[0] ?? '';
  return (
    <div className="field" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('q.re.ready')}</span><Select label={t('q.re.ready')} value={ready} onChange={(k: string) => { const r = READY.find((x) => x[0] === k); if (r) { setPattern(r[1]); setFlags(r[2]); } }}><option value="">{t('q.re.mine')}</option>{READY.map(([k]) => <option key={k} value={k}>{t(`q.re.${k}`)}</option>)}</Select></label>
      <label className="field"><span className="field-label">{t('dev.pattern')}</span><input className="input mono" value={pattern} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => setPattern(e.target.value)} /></label>
      <div className="row" style={{ gap: 18 }}>{flag('i', t('q.ignoreCaps'))}{flag('m', t('q.re.lines'))}{flag('s', t('q.re.dot'))}</div>
      <label className="field"><span className="field-label">{t('q.re.text')}</span><textarea className="textarea grow mono" rows={4} value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} /></label>
      {slow ? <div className="notice warn" role="alert">{t('q.re.slow')}</div> : found.wrong ? <div className="notice warn" role="alert">{found.wrong}</div> : <div className="notice" role="status">{t('q.re.found', { count: found.count })}{found.count > MOST && ` ${t('q.re.first', { count: MOST })}`}</div>}
      {found.hits.length > 0 && <Marked text={text} found={found} />}
      {found.hits.some((h) => h.groups.length) && <ul className="regex-groups">{found.hits.slice(0, 50).map((h, i) => <li key={i}><b>{h.text}</b>{h.groups.map(([n, g], k) => <span key={k}><i>{n}</i> {g ?? '–'}</span>)}</li>)}</ul>}
      <label className="row quick-tick"><input type="checkbox" checked={change} onChange={(e) => setChange(e.target.checked)} /><span>{t('q.re.replace')}</span></label>
      {change && <><label className="field"><span className="field-label">{t('q.re.with')}</span><input className="input mono" value={put} placeholder="$1" onChange={(e) => setPut(e.target.value)} /></label>{found.put !== undefined && <><textarea className="textarea grow mono" rows={4} readOnly aria-label={t('calc.result')} value={found.put} /><div className="row"><Copy text={found.put} /></div></>}</>}
      <More><label className="field"><span className="field-label">{t('dev.flags')}</span><input className="input mono" style={{ maxWidth: 140 }} value={flags} onChange={(e) => setFlags(e.target.value)} /></label></More>
    </div>
  );
};
