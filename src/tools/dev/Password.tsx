import React, { useState } from 'react';
import { IconRefresh } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Copy, More, Num, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { bitsOf, bitsOfWords, KINDS, password, phrase, strength, type Kind } from './pass';
import './dev.css';

interface Rules { type: 'signs' | 'words'; length: number; kinds: Kind[]; clear: boolean; words: number; between: string; capital: boolean; digit: boolean }
const LEVELS = ['weak', 'fair', 'strong', 'best'];
export const PasswordGenTool: React.FC<ToolContextProps> = ({ initialQuery }) => {
  const { t } = useI18n(), [r, setR] = useState<Rules>(() => ({ type: /phrase|words/i.test(initialQuery ?? '') ? 'words' : 'signs', length: 16, kinds: KINDS, clear: true, words: 5, between: '-', capital: true, digit: true })), [many, setMany] = useState('1');
  const make = (x: Rules, count: number) => Array.from({ length: count }, () => (x.type === 'words' ? phrase(x.words, x.between, x.capital, x.digit) : password(x.length, x.kinds, x.clear))), count = Math.max(1, Math.round(within(many, 1, 100)));
  const [list, setList] = useState(() => make(r, 1)), change = (part: Partial<Rules>) => { const next = { ...r, ...part }; setR(next); setList(make(next, count)); }, bits = r.type === 'words' ? bitsOfWords(r.words, r.digit) : bitsOf(r.length, r.kinds, r.clear), level = strength(bits);
  const tick = (label: string, on: boolean, set: () => void, stuck = false) => <label key={label} className="row quick-tick"><input type="checkbox" checked={on} disabled={stuck} onChange={set} /><span>{label}</span></label>;
  return (
    <div className="field" style={{ gap: 14 }}>
      {list.length === 1 ? <div className="pass-out"><Drum each>{list[0]}</Drum><Copy small name={t('q.pw.one')} text={list[0]} /></div> : <textarea className="textarea mono" rows={Math.min(12, list.length)} readOnly aria-label={t('calc.result')} value={list.join('\n')} />}
      <div className="field"><div className="pass-bar" aria-hidden="true">{LEVELS.map((l, i) => <i key={l} data-on={i <= LEVELS.indexOf(level) || undefined} />)}</div><span className="quick-note" role="status">{t(`q.pw.${level}`)}</span></div>
      <div className="row"><button type="button" className="btn" onClick={() => setList(make(r, count))}><IconRefresh size={17} /> {t('student.regenerate')}</button>{list.length > 1 && <Copy text={list.join('\n')} />}</div>
      <label className="field"><span className="field-label">{t('q.pw.type')}</span><Select label={t('q.pw.type')} value={r.type} onChange={(type: Rules['type']) => change({ type })}><option value="signs">{t('q.pw.signs')}</option><option value="words">{t('q.pw.words')}</option></Select></label>
      {r.type === 'signs' ? <>
        <label className="field"><span className="field-label">{t('student.length', { count: r.length })}</span><input type="range" min={6} max={64} value={r.length} onChange={(e) => change({ length: Number(e.target.value) })} /></label>
        <div className="row" style={{ gap: 18 }}>{KINDS.map((k) => tick(t(`q.pw.${k}`), r.kinds.includes(k), () => change({ kinds: KINDS.filter((x) => (x === k ? !r.kinds.includes(x) : r.kinds.includes(x))) }), r.kinds.length === 1 && r.kinds[0] === k))}</div>
      </> : <><label className="field"><span className="field-label">{t('q.pw.count', { count: r.words })}</span><input type="range" min={3} max={12} value={r.words} onChange={(e) => change({ words: Number(e.target.value) })} /></label>
        <div className="row" style={{ gap: 18 }}>{tick(t('q.pw.capital'), r.capital, () => change({ capital: !r.capital }))}{tick(t('q.pw.withDigit'), r.digit, () => change({ digit: !r.digit }))}</div></>}
      <More>
        <Num label={t('q.pw.many')} value={many} decimal={false} onChange={(v) => { setMany(v); setList(make(r, Math.max(1, Math.round(within(v, 1, 100))))); }} />
        {r.type === 'signs' ? tick(t('q.pw.clear'), r.clear, () => change({ clear: !r.clear })) : <label className="field"><span className="field-label">{t('q.pw.between')}</span><Select label={t('q.pw.between')} value={r.between} onChange={(between: string) => change({ between })}><option value="-">-</option><option value=" ">{t('q.pw.space')}</option><option value=".">.</option><option value="_">_</option></Select></label>}
      </More>
      <p className="quick-note">{t('q.pw.stays')}</p>
    </div>
  );
};
