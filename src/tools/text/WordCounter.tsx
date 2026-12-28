import React, { useDeferredValue, useMemo, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { OpenText } from '../parts/quick';
import { counted } from './count';

/** Counts while someone types. */
export const WordCounterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n(), [text, setText] = useState((preset?.text as string) || attachedText || ''), late = useDeferredValue(text), c = useMemo(() => counted(late), [late]);
  const n = (v: number) => v.toLocaleString(intlLocale), time = (m: number) => { const s = Math.round(m * 60); return s < 60 ? t('q.seconds', { count: s }) : t('text.minutes', { count: Math.round(m) }); };
  const card = (label: string, value: string) => <div className="stat-card"><div className="stat-label">{label}</div><Drum>{value}</Drum></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea grow" rows={8} placeholder={t('text.pastePlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="grid-3 count-cards">{card(t('text.words'), n(c.words))}{card(t('text.characters'), n(c.chars))}{card(t('text.noSpaces'), n(c.letters))}{card(t('text.sentences'), n(c.sentences))}{card(t('q.paragraphs'), n(c.paragraphs))}{card(t('text.lines'), n(c.lines))}{card(t('text.readTime'), time(c.minutes))}{card(t('q.aloud'), time(c.aloud))}</div>
      {c.often.length > 0 && <p className="quick-note">{t('q.often', { list: c.often.map(([w, k]) => `${w} (${n(k)})`).join(', ') })}</p>}
      <div className="row"><OpenText accept=".txt,.md,.csv,.json,.html,.srt,text/*" onText={setText} />{text && <button type="button" className="btn-ghost" onClick={() => setText('')}>{t('q.clear')}</button>}</div>
    </div>
  );
};
