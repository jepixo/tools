import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerSkipBackFilled, IconPlayerSkipForwardFilled } from '@tabler/icons-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import { Select } from '../parts/Select';
import { usePdf } from './Grid';
import { blocks, sentences, tongue } from './say';
import '../parts/quick.css';
import './pages.css';

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
/** Reads a PDF aloud with the voices of the device, and shows where it is. */
export const ReadAloudTool: React.FC<ToolContextProps> = ({ attachedFiles, onOpenTool }) => {
  const { t, locale } = useI18n(), file = attachedFiles[0] ?? null, { doc, err } = usePdf(file), [pages, setPages] = useResult<string[][] | null>(file, null), [bad, setBad] = useResult(file, ''), lines = useMemo(() => pages?.flat() ?? [], [pages]), able = typeof speechSynthesis !== 'undefined';
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]), [voice, setVoice] = useState(''), [speed, setSpeed] = useState(1), [at, setAt] = useResult(file, 0), [on, setOn] = useState(false), turn = useRef(0), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!able) return; const get = () => setVoices(speechSynthesis.getVoices()); get(); speechSynthesis.addEventListener('voiceschanged', get); return () => { speechSynthesis.removeEventListener('voiceschanged', get); turn.current++; speechSynthesis.cancel(); }; }, []);
  useEffect(() => { turn.current++; if (able) speechSynthesis.cancel(); setOn(false); if (!doc) return; let off = false; void (async () => { try { const l: string[][] = []; for (let i = 1; i <= doc.numPages && !off; i++) { l.push(sentences(blocks((await (await doc.getPage(i)).getTextContent()).items.filter((x) => 'str' in x)))); if (i === 1 || i % 10 === 0) setPages([...l]); } if (!off) setPages(l); } catch (e) { if (!off) setBad(pdfTrouble(e, t, t('pdf.opFailed'))); } })(); return () => { off = true; }; }, [doc]);
  const lang = useMemo(() => tongue(lines.slice(0, 80).join(' '), locale), [lines.length > 0, file, locale]), fits = useMemo(() => voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(lang)), [voices, lang]), shown = fits.length ? fits : voices, now = shown.find((v) => v.voiceURI === voice) ?? shown.find((v) => v.default) ?? shown[0];
  const read = (i: number, how: { v?: SpeechSynthesisVoice; r?: number } = {}) => {
    const id = ++turn.current; speechSynthesis.cancel(); if (i >= lines.length) { setOn(false); setAt(0); return; } setAt(i); setOn(true); const u = new SpeechSynthesisUtterance(lines[i]), v = how.v ?? now; if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang; u.rate = how.r ?? speed;
    u.onend = () => { if (id === turn.current) read(i + 1, how); }; u.onerror = (e) => { if (id !== turn.current || e.error === 'interrupted' || e.error === 'canceled') return; setOn(false); setBad(t('q.sa.failed')); }; speechSynthesis.speak(u);
  };
  const rest = () => { turn.current++; speechSynthesis.cancel(); setOn(false); };
  useEffect(() => { const b = box.current, el = b?.querySelector<HTMLElement>('[data-now]'); if (!b || !el || !on) return; const y = el.offsetTop - b.offsetTop; if (y < b.scrollTop + 20 || y + el.offsetHeight > b.scrollTop + b.clientHeight - 40) b.scrollTo({ top: Math.max(0, y - b.clientHeight / 3), behavior: 'smooth' }); }, [at, on]);
  let k = 0; const empty = pages && doc && pages.length === doc.numPages && !lines.length;
  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={t('pdf.dropOne')} />
      {(err || bad || !able) && <div className="notice warn" role="alert">{err || bad || t('q.sa.failed')}</div>}
      {empty && <div className="notice warn" role="alert">{t('q.scan')} <button type="button" className="btn-ghost btn-sm" onClick={() => onOpenTool('ocr-text')}>{t('q.scanOpen')}</button></div>}
      {lines.length > 0 && able && <>
        <div className="row"><button type="button" className="btn" onClick={() => (on ? rest() : read(at))}>{on ? <IconPlayerPauseFilled size={17} /> : <IconPlayerPlayFilled size={17} />} {t(on ? 'q.sa.pause' : at ? 'q.sa.on' : 'q.sa.read')}</button><button type="button" className="btn-ghost" aria-label={t('q.sa.before')} disabled={!at} onClick={() => (on ? read(at - 1) : setAt(at - 1))}><IconPlayerSkipBackFilled size={16} /></button><button type="button" className="btn-ghost" aria-label={t('q.sa.next')} disabled={at >= lines.length - 1} onClick={() => (on ? read(at + 1) : setAt(at + 1))}><IconPlayerSkipForwardFilled size={16} /></button></div>
        <div className="grid-2">
          {shown.length > 0 && <div className="field"><span className="field-label">{t('q.sa.voice')}</span><Select label={t('q.sa.voice')} value={now?.voiceURI ?? ''} onChange={(v: string) => { setVoice(v); if (on) read(at, { v: shown.find((x) => x.voiceURI === v) }); }}>{shown.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{`${v.name} (${v.lang})`}</option>)}</Select></div>}
          <div className="field"><span className="field-label">{t('q.sa.speed')}</span><Select label={t('q.sa.speed')} value={speed} onChange={(r: number) => { setSpeed(r); if (on) read(at, { r }); }}>{SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}</Select></div>
        </div>
        {!fits.length && <p className="quick-note">{t('q.sa.none')}</p>}
        <div ref={box} className="say" tabIndex={0} role="region" aria-label={t('q.sa.words')} lang={lang}>{pages!.map((l, p) => l.length > 0 && <React.Fragment key={p}>{pages!.length > 1 && <h3>{t('pdf.pageN', { number: p + 1 })}</h3>}<div>{l.map((s) => { const i = k++; return <React.Fragment key={i}><span data-now={i === at || undefined} onClick={() => (on ? read(i) : setAt(i))}>{s}</span>{' '}</React.Fragment>; })}</div></React.Fragment>)}</div>
      </>}
    </div>
  );
};
