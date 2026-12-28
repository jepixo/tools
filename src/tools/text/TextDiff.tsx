import React, { useDeferredValue, useMemo, useState } from 'react';
import { IconArrowsExchange } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { OpenText } from '../parts/quick';
import { compare } from './diff';
import { DiffView } from './DiffView';

const OPENS = '.txt,.md,.csv,.json,.xml,.html,.css,.js,.ts,.tsx,.py,.java,.c,.cpp,.sql,.yml,.yaml,.log,.srt,text/*';
/** Compares while someone types. */
export const TextDiffTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t, intlLocale } = useI18n(), [a, setA] = useState(attachedText || ''), [b, setB] = useState(''), [spaces, setSpaces] = useState(false), [caps, setCaps] = useState(false), x = useDeferredValue(a), y = useDeferredValue(b);
  const made = useMemo(() => (x && y ? compare(x, y, { spaces, caps }) : null), [x, y, spaces, caps]), n = (v: number) => v.toLocaleString(intlLocale);
  const side = (label: string, value: string, set: (s: string) => void, hint: string) => <div className="field"><div className="row"><span className="field-label">{label}</span><OpenText accept={OPENS} name={label} onText={set} /></div><textarea className="textarea grow mono" rows={8} spellCheck={false} aria-label={label} placeholder={hint} value={value} onChange={(e) => set(e.target.value)} /></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2 two-texts">{side(t('dev.original'), a, setA, t('q.pasteOld'))}{side(t('dev.changed'), b, setB, t('q.pasteNew'))}</div>
      {made && <div className={`notice${made.gone || made.added ? '' : ' ok'}`} role="status">{made.gone || made.added ? t('q.changes', { gone: n(made.gone), added: n(made.added) }) : t('q.noChanges')}{made.far && ` ${t('q.tooFar')}`}</div>}
      {made && (made.gone > 0 || made.added > 0) && <DiffView rows={made.rows} label={t('q.changesList')} />}
      <div className="row">
        <label className="row"><input type="checkbox" checked={spaces} onChange={(e) => setSpaces(e.target.checked)} /><span>{t('q.ignoreSpaces')}</span></label>
        <label className="row"><input type="checkbox" checked={caps} onChange={(e) => setCaps(e.target.checked)} /><span>{t('q.ignoreCaps')}</span></label>
        {(a || b) && <button type="button" className="btn-ghost" onClick={() => { setA(b); setB(a); }}><IconArrowsExchange size={17} /> {t('q.swap')}</button>}
      </div>
    </div>
  );
};
