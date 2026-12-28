import React, { useState } from 'react';
import { IconArrowsExchange, IconCheck, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Color } from '../parts/Color';
import { Drum } from '../parts/Drum';
import { nearest, ratioOf } from './contrast';
import { readColor, writeColor } from './spaces';
import './contrast.css';

/** The levels of WCAG 2.2: what is judged, and how much contrast it takes for AA and AAA. */
const RULES = [['normal', 4.5, 7], ['large', 3, 4.5], ['icons', 3, 0]] as const;
export const ColorContrastTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), [fg, setFg] = useState('#777777'), [bg, setBg] = useState('#FFFFFF'), a = readColor(fg), b = readColor(bg), ratio = a && b ? ratioOf(a, b) : null, better = a && b && ratio !== null && ratio < 4.5 ? nearest(a, b, 4.5) : null, floor = (n: number) => (Math.floor(n * 100 + 1e-9) / 100).toFixed(2);
  const css = (p: typeof a, or: string) => (p ? writeColor(p).all.rgb : or), side = (label: string, v: string, set: (v: string) => void, p: typeof a) => <label className="field"><span className="field-label">{label}</span><span className="contrast-pick"><Color label={label} value={p ? writeColor(p).solid : '#000000'} onChange={set} /><input className="input mono" aria-label={label} aria-invalid={!p || undefined} spellCheck={false} value={v} onChange={(e) => set(e.target.value)} /></span></label>;
  const level = (need: number, name: string) => { if (!need) return null; const ok = ratio! >= need; return <span className="contrast-level" data-ok={ok || undefined}>{ok ? <IconCheck size={16} stroke={2.6} /> : <IconX size={16} stroke={2.6} />} {name} <small>{t(ok ? 'dev.pass' : 'dev.fail')}</small></span>; };
  return (
    <div className="field" style={{ gap: 14 }}>
      <div className="contrast-two">{side(t('dev.foreground'), fg, setFg, a)}<button type="button" className="btn-ghost" aria-label={t('q.swap')} onClick={() => { setFg(bg); setBg(fg); }}><IconArrowsExchange size={19} /></button>{side(t('dev.background'), bg, setBg, b)}</div>
      {ratio === null ? <div className="notice warn">{t('q.con.bad')}</div> : <>
        <div className="contrast-show" style={{ background: css(b, '#fff'), color: css(a, '#000') }}><b>{t('q.con.large')}</b><span>{t('q.con.sample')}</span></div>
        <div className="stat-card"><div className="stat-label">{t('dev.ratio')}</div><Drum>{`${floor(ratio)}:1`}</Drum></div>
        {better && <div className="notice contrast-fix"><i style={{ background: better }} /><span>{t('q.con.near', { color: better })}</span><button type="button" className="btn" onClick={() => setFg(better)}>{t('q.con.use')}</button></div>}
        <ul className="contrast-list">{RULES.map(([k, aa, aaa]) => <li key={k}><span>{t(`q.con.${k}`)}</span><span>{level(aa, 'AA')}{level(aaa, 'AAA')}</span></li>)}</ul>
      </>}
    </div>
  );
};
