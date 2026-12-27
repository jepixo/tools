import React, { useDeferredValue, useMemo, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Copy } from '../parts/quick';
import { clean, FIXES, hiddenIn, USUAL, type Fix } from './clean';

/** Paste on top, take it clean below. The text that was pasted is never touched. */
export const CleanTextTool: React.FC<ToolContextProps> = ({ attachedText, preset, initialQuery }) => {
  const { t, intlLocale } = useI18n(), [text, setText] = useState((preset?.text as string) || attachedText || ''), [on, setOn] = useState<Fix[]>(() => { const q = initialQuery ?? '', more: Fix[] = [...(/html|tag/i.test(q) ? ['tags' as const] : []), ...(/emoji/i.test(q) ? ['emoji' as const] : []), ...(/line break|newline/i.test(q) ? ['breaks' as const] : []), ...(/quote/i.test(q) ? ['quotes' as const] : []), ...(/accent|diacritic/i.test(q) ? ['marks' as const] : [])]; return [...USUAL, ...more]; });
  const later = useDeferredValue(text), out = useMemo(() => clean(later, on), [later, on]), less = later.length - out.length, hidden = useMemo(() => hiddenIn(later), [later]), tags = /<\/?[a-z][^<>]*>|&(#\d+|[a-z]+);/i.test(later.slice(0, 20_000));
  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea grow" rows={5} aria-label={t('dev.input')} placeholder={t('text.messyPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      {!!later && <><textarea className="textarea grow" rows={7} readOnly aria-label={t('calc.result')} value={out} /><div className="row"><Copy className="btn" text={out} disabled={!out} /><span className="quick-note" role="status">{less > 0 ? t('q.clean.less', { count: less, number: less.toLocaleString(intlLocale) }) : later === out ? t('q.clean.same') : ''}</span></div></>}
      <div className="fixes">{FIXES.map((f) => <label key={f} className="row quick-tick"><input type="checkbox" checked={on.includes(f)} onChange={() => setOn(on.includes(f) ? on.filter((x) => x !== f) : [...on, f])} /><span>{t(`q.clean.${f}`)}{f === 'hidden' && hidden > 0 && <b> ({hidden.toLocaleString(intlLocale)})</b>}{f === 'tags' && tags && !on.includes(f) && <b> !</b>}</span></label>)}</div>
    </div>
  );
};
