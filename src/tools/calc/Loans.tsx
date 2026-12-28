import React, { useMemo, useState } from 'react';
import { IconDownload } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { triggerDownload } from '../../utils/format';
import { writeCsv } from '../dev/csv';
import { Drum } from '../parts/Drum';
import { More, Num, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { Split, Table, useMoney } from './MoneyParts';
import { emiOf, loan } from './money';

export const EmiCalcTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), money = useMoney(), exact = useMoney(2), [sum, setSum] = useState('5,00,000'), [rate, setRate] = useState('8.5'), [time, setTime] = useState('5'), [unit, setUnit] = useState<'y' | 'm'>('y');
  const [monthly, setMonthly] = useState(''), [once, setOnce] = useState(''), [at, setAt] = useState('12'), [by, setBy] = useState<'y' | 'm'>('y');
  const p = within(sum, 0, 1e15), r = within(rate, 0, 1000), n = Math.max(1, Math.round(Math.min(600, within(time, 0, 600) * (unit === 'y' ? 12 : 1)))), emi = emiOf(p, r, n), a = within(monthly, 0, 1e15), b = within(once, 0, 1e15), m = Math.round(within(at, 1, 600));
  const { rows, plain } = useMemo(() => { const plain = loan(p, r, n); return { plain, rows: a || b ? loan(p, r, n, { monthly: a, once: b, at: m }) : plain }; }, [p, r, n, a, b, m]);
  const cost = (l: typeof rows) => l.reduce((s, x) => s + x.interest, 0), interest = cost(rows), saved = cost(plain) - interest, sooner = plain.length - rows.length;
  const table = useMemo(() => (by === 'm' ? rows.map((x) => ({ ...x })) : rows.reduce<typeof rows>((out, x) => { const y = Math.ceil(x.month / 12), last = out[y - 1]; if (last) { last.interest += x.interest; last.paid += x.paid; last.left = x.left; } else out.push({ ...x, month: y }); return out; }, [])), [rows, by]);
  const head = [t(by === 'm' ? 'q.month' : 'q.year'), t('q.emi.sum'), t('q.emi.interest'), t('q.emi.left')], keep = () => triggerDownload(new Blob([`\ufeff${writeCsv([head, ...table.map((x) => [String(x.month), x.paid.toFixed(2), x.interest.toFixed(2), x.left.toFixed(2)])], ',')}\n`], { type: 'text/csv' }), 'loan.csv');
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <Num label={t('calc.loanAmount')} value={sum} onChange={setSum} /><Num label={t('q.rateYear')} value={rate} onChange={setRate} />
        <div className="field quick-pair"><Num label={t('q.for')} value={time} onChange={setTime} /><Select label={t('q.for')} value={unit} onChange={setUnit}><option value="y">{t('q.unit.year')}</option><option value="m">{t('q.unit.month')}</option></Select></div>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.monthlyEmi')}</div><Drum>{exact(emi)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalInterest')}</div><Drum>{money(interest)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalPayment')}</div><Drum>{money(p + interest)}</Drum></div>
      </div>
      <Split a={p} b={interest} names={[t('calc.loanAmount'), t('q.emi.interest')]} />
      <More label={t('q.emi.extra')}>
        <div className="grid-3"><Num label={t('q.emi.monthly')} value={monthly} onChange={setMonthly} /><Num label={t('q.emi.once')} value={once} onChange={setOnce} /><Num label={t('q.emi.at')} value={at} onChange={setAt} decimal={false} /></div>
        {(sooner > 0 || saved >= 0.5) && <div className="notice ok" role="status">{t('q.emi.saved', { count: sooner, money: money(saved) })}</div>}
      </More>
      <More label={t('q.table')}>
        <div className="row"><div style={{ width: 170 }}><Select label={t('q.table')} value={by} onChange={setBy}><option value="y">{t('q.byYear')}</option><option value="m">{t('q.byMonth')}</option></Select></div><button type="button" className="btn-ghost" onClick={keep}><IconDownload size={17} /> CSV</button></div>
        <Table head={head} rows={table.map((x) => [x.month, money(x.paid), money(x.interest), money(x.left)])} />
      </More>
    </div>
  );
};
