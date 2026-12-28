import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { numberIn } from '../parts/quick';

const Ask: React.FC<{ title: string; a: string; b: string; names: [string, string]; from: [string, string]; children: (a: number, b: number) => React.ReactNode }> = ({ title, a, b, names, from, children }) => {
  const [x, setX] = useState(from[0]), [y, setY] = useState(from[1]);
  return (
    <div className="stat-card pct" role="group" aria-label={title}>
      <b>{title}</b>
      <div className="pct-row"><input className="input" inputMode="decimal" aria-label={`${title}: ${names[0]}`} value={x} onChange={(e) => setX(e.target.value)} /><span>{a}</span><input className="input" inputMode="decimal" aria-label={`${title}: ${names[1]}`} value={y} onChange={(e) => setY(e.target.value)} />{b && <span>{b}</span>}</div>
      {children(numberIn(x) || 0, numberIn(y) || 0)}
    </div>
  );
};

export const PercentageCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n(), show = (n: number) => (Number.isFinite(n) ? n.toLocaleString(intlLocale, { maximumFractionDigits: Math.abs(n) < 1 ? 6 : 2 }) : '—'), n = t('calc.number'), p = t('q.percent');
  return (
    <div className="grid-2">
      <Ask title={t('q.pct.of')} names={[p, n]} from={['15', '200']} a={t('calc.percentOf')} b="">{(a, b) => <Drum>{show((a / 100) * b)}</Drum>}</Ask>
      <Ask title={t('q.pct.share')} names={[n, t('calc.total')]} from={['30', '120']} a={t('calc.of')} b="">{(a, b) => <Drum>{b ? `${show((a / b) * 100)}%` : '—'}</Drum>}</Ask>
      <Ask title={t('q.pct.change')} names={[t('q.from'), t('q.to')]} from={['80', '100']} a="→" b="">{(a, b) => { const c = ((b - a) / Math.abs(a)) * 100; return <Drum>{a ? `${c > 0 ? '+' : ''}${show(c)}%` : '—'}</Drum>; }}</Ask>
      <Ask title={t('q.pct.add')} names={[n, p]} from={['1,000', '18']} a="±" b="%">{(a, b) => <><Drum>{show(a * (1 + b / 100))}</Drum><small>{t('q.pct.less', { value: show(a * (1 - b / 100)) })}</small></>}</Ask>
      <Ask title={t('q.pct.whole')} names={[n, p]} from={['45', '30']} a="=" b="%">{(a, b) => <Drum>{b ? show(a / (b / 100)) : '—'}</Drum>}</Ask>
    </div>
  );
};
