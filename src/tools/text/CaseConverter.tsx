import React, { useState } from 'react';
import { IconArrowBackUp } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Copy } from '../parts/quick';
import { CASES, toCase, type Case } from './case';

/** Every press changes the text in its place, and one press takes it back. */
export const CaseConverterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, locale } = useI18n(), [text, setText] = useState((preset?.text as string) || attachedText || ''), [before, setBefore] = useState<string[]>([]);
  const change = (to: Case) => { const next = toCase(text, to, locale !== 'es' && locale !== 'de'); if (next === text) return; setBefore((b) => [...b.slice(-19), text]); setText(next); };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea grow" rows={7} placeholder={t('text.casePlaceholder')} value={text} onChange={(e) => { setText(e.target.value); setBefore([]); }} />
      <div className="row">{CASES.map(([c, name]) => <button key={c} type="button" className="btn-ghost btn-sm" disabled={!text} onClick={() => change(c)}>{name}</button>)}</div>
      <div className="row"><Copy className="btn" text={text} disabled={!text} /><button type="button" className="btn-ghost" disabled={!before.length} onClick={() => { setText(before.at(-1)!); setBefore(before.slice(0, -1)); }}><IconArrowBackUp size={17} /> {t('q.undo')}</button></div>
    </div>
  );
};
