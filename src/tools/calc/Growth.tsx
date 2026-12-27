import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { More, Num, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { Split, Table, useMoney } from './MoneyParts';
import { deposit, recurring, sip, sipFor, type Year } from './money';

const Outcome: React.FC<{ rows: Year[]; names: [string, string, string]; table: string }> = ({ rows, names, table }) => {
  const { t } = useI18n(), money = useMoney(), end = rows.at(-1) ?? { put: 0, gain: 0, total: 0 };
  return <>
    <div className="grid-3">{[end.put, end.gain, end.total].map((n, i) => <div key={i} className="stat-card"><div className="stat-label">{names[i]}</div><Drum>{money(n)}</Drum></div>)}</div>
    <Split a={end.put} b={end.gain} names={[names[0], names[1]]} />
    <More label={table}><Table head={[t('q.year'), ...names]} rows={rows.map((y) => [y.year, money(y.put), money(y.gain), money(y.total)])} /></More>
  </>;
};
/** Months from a number and its unit, from none to a hundred years. */
const span = (typed: string, unit: 'y' | 'm') => Math.round(Math.min(1200, within(typed, 0, 1200) * (unit === 'y' ? 12 : 1)));

export const CompoundTool: React.FC<ToolContextProps> = ({ initialQuery }) => {
  // Banks add the interest of a deposit every quarter. Someone who only looks for compound interest expects once a year.
  const { t } = useI18n(), [bank] = useState(() => /\b(fd|rd|deposit|bank)\b/i.test(initialQuery ?? '')), [kind, setKind] = useState<'once' | 'monthly'>(/\brd\b|recurring/i.test(initialQuery ?? '') ? 'monthly' : 'once');
  const [sum, setSum] = useState('10,000'), [rate, setRate] = useState('7'), [time, setTime] = useState('5'), [unit, setUnit] = useState<'y' | 'm'>('y'), [times, setTimes] = useState(bank ? 4 : 1), [touched, setTouched] = useState(bank);
  const rows = (kind === 'once' ? deposit : recurring)(within(sum, 0, 1e15), within(rate, 0, 1000), span(time, unit), times);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('q.put')}</span><Select label={t('q.put')} value={kind} onChange={(k) => { setKind(k); if (!touched) setTimes(k === 'monthly' ? 4 : 1); }}><option value="once">{t('q.put.once')}</option><option value="monthly">{t('q.put.monthly')}</option></Select></label>
        <Num label={t('calc.principal')} value={sum} onChange={setSum} /><Num label={t('q.rateYear')} value={rate} onChange={setRate} />
        <div className="field quick-pair"><Num label={t('q.for')} value={time} onChange={setTime} /><Select label={t('q.for')} value={unit} onChange={setUnit}><option value="y">{t('q.unit.year')}</option><option value="m">{t('q.unit.month')}</option></Select></div>
        <label className="field"><span className="field-label">{t('q.added')}</span><Select label={t('q.added')} value={times} onChange={(v) => { setTimes(v); setTouched(true); }}><option value={1}>{t('q.added.1')}</option><option value={2}>{t('q.added.2')}</option><option value={4}>{t('q.added.4')}</option><option value={12}>{t('q.added.12')}</option></Select></label>
      </div>
      <Outcome rows={rows} names={[t('calc.invested'), t('q.emi.interest'), t('calc.futureValue')]} table={t('q.table')} />
    </div>
  );
};

export const SipTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), money = useMoney(), [want, setWant] = useState<'grow' | 'goal'>('grow'), [monthly, setMonthly] = useState('5,000'), [goal, setGoal] = useState('1,00,00,000'), [rate, setRate] = useState('12'), [time, setTime] = useState('10'), [step, setStep] = useState(''), [first, setFirst] = useState(''), [rise, setRise] = useState('');
  const months = span(time, 'y'), r = within(rate, 0, 1000), up = within(step, 0, 100), start = within(first, 0, 1e15), aim = within(goal, 0, 1e15), need = want === 'goal' && months ? sipFor(aim, r, months, up, start) : 0;
  const rows = sip(want === 'goal' ? need : within(monthly, 0, 1e15), r, months, up, start), prices = within(rise, 0, 100), end = rows.at(-1)?.total ?? 0;
  return (
    <div className="field" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('q.sip.ask')}</span><Select label={t('q.sip.ask')} value={want} onChange={setWant}><option value="grow">{t('q.sip.grow')}</option><option value="goal">{t('q.sip.goal')}</option></Select></label>
      <div className="grid-3">
        {want === 'grow' ? <Num label={t('calc.monthlySip')} value={monthly} onChange={setMonthly} /> : <Num label={t('q.sip.reach')} value={goal} onChange={setGoal} />}
        <Num label={t('calc.annualReturn')} value={rate} onChange={setRate} /><Num label={t('calc.years')} value={time} onChange={setTime} />
      </div>
      {want === 'goal' && <div className="stat-card"><div className="stat-label">{t('q.sip.need')}</div><Drum>{months ? money(Math.ceil(need)) : '—'}</Drum></div>}
      <Outcome rows={rows} names={[t('calc.invested'), t('calc.estReturns'), t('calc.futureValue')]} table={t('q.table')} />
      <More>
        <div className="grid-3"><Num label={t('q.sip.step')} value={step} onChange={setStep} /><Num label={t('q.sip.first')} value={first} onChange={setFirst} /><Num label={t('q.sip.prices')} value={rise} onChange={setRise} /></div>
        {prices > 0 && end > 0 && <div className="notice" role="status">{t('q.sip.today', { money: money(end / (1 + prices / 100) ** (months / 12)), rate: prices })}</div>}
      </More>
      <p className="quick-note">{t('q.sip.note')}</p>
    </div>
  );
};
