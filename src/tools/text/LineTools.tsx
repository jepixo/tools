import React, { useState } from 'react';
import { IconArrowBackUp } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { below } from '../dev/random';
import { Copy, More } from '../parts/quick';
import { act, ACTS, around, join, linesOf, split, type Act } from './lines';

const NAMES: Record<Act, MessageKey> = { sort: 'text.sortAz', back: 'text.sortZa', dedupe: 'text.dedupe', empty: 'text.removeEmpty', trim: 'q.line.trim', turn: 'text.reverse', mix: 'q.line.mix', number: 'text.numberLines', count: 'q.line.count' };
export const LineToolsTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n(), [text, setText] = useState((preset?.text as string) || attachedText || ''), [was, setWas] = useState<string[]>([]), [before, setBefore] = useState(''), [after, setAfter] = useState(''), [sign, setSign] = useState(', ');
  const put = (next: string) => { if (next === text) return; setWas((w) => [...w.slice(-19), text]); setText(next); }, count = text ? linesOf(text).length : 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea grow mono" rows={9} placeholder={t('text.onePerLine')} value={text} onChange={(e) => { setText(e.target.value); setWas([]); }} />
      <span className="quick-note" role="status">{t('q.line.lines', { count, number: count.toLocaleString(intlLocale) })}</span>
      <div className="row">{ACTS.map((a) => <button key={a} type="button" className="btn-ghost btn-sm" disabled={!text} onClick={() => put(act(text, a, below))}>{t(NAMES[a])}</button>)}</div>
      <More>
        <div className="line-add"><label className="field"><span className="field-label">{t('q.line.before')}</span><input className="input mono" value={before} onChange={(e) => setBefore(e.target.value)} /></label><label className="field"><span className="field-label">{t('q.line.after')}</span><input className="input mono" value={after} onChange={(e) => setAfter(e.target.value)} /></label><button type="button" className="btn-ghost" disabled={!text || !(before || after)} onClick={() => put(around(text, before, after))}>{t('q.line.add')}</button></div>
        <div className="line-add"><label className="field"><span className="field-label">{t('q.line.sign')}</span><input className="input mono" value={sign} onChange={(e) => setSign(e.target.value)} /></label><button type="button" className="btn-ghost" disabled={!text} onClick={() => put(join(text, sign))}>{t('q.line.join')}</button><button type="button" className="btn-ghost" disabled={!text || !sign} onClick={() => put(split(text, sign))}>{t('q.line.split')}</button></div>
      </More>
      <div className="row"><Copy className="btn" text={text} disabled={!text} /><button type="button" className="btn-ghost" disabled={!was.length} onClick={() => { setText(was.at(-1)!); setWas(was.slice(0, -1)); }}><IconArrowBackUp size={17} /> {t('q.undo')}</button></div>
    </div>
  );
};
