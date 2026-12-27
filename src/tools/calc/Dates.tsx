import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type I18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { addTo, between, dateOf, dayOf, nextBirthday, today, type Day, type Unit } from './days';

const long = (d: Day, locale?: string) => dateOf(d).toLocaleDateString(locale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
/** "26 years, 6 months, 12 days", without the parts that are nothing. */
const spelled = (t: I18n['t'], x: { years: number; months: number; days: number }) => [x.years && t('q.years', { count: x.years }), x.months && t('q.months', { count: x.months }), (x.days || (!x.years && !x.months)) && t('q.days', { count: x.days })].filter(Boolean).join(', ');

/* Age & Date Difference */
export const AgeDiffTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n(), [from, setFrom] = useState('2000-01-01'), [to, setTo] = useState(() => today()), a = dayOf(from), b = dayOf(to), n = (v: number) => v.toLocaleString(intlLocale);
  const ok = a !== null && b !== null, [early, late] = ok && a > b ? [b, a] : [a, b], days = ok ? late! - early! : 0, next = ok && a <= b ? nextBirthday(a, b) : null;
  const card = (label: string, value: string, small?: boolean) => <div className="stat-card"><div className="stat-label">{label}</div><Drum style={small ? { fontSize: 19 } : undefined}>{value}</Drum></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.fromDate')}</span><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('calc.toDate')}</span><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {ok && <>{card(t('q.between'), spelled(t, between(early!, late!)))}
        <div className="grid-3">{card(t('calc.totalDays'), n(days))}{card(t('calc.totalWeeks'), days % 7 ? `${t('q.weeks', { count: Math.floor(days / 7), number: n(Math.floor(days / 7)) })}, ${t('q.days', { count: days % 7 })}` : t('q.weeks', { count: days / 7, number: n(days / 7) }), true)}
          {next && card(t('q.nextBirthday'), next.day === b ? t('q.birthdayToday', { age: next.age }) : `${long(next.day, intlLocale)} (${t('q.inDays', { count: next.day - b! })})`, true)}</div></>}
    </div>
  );
};

/* Date Calculator */
const UNITS: Unit[] = ['day', 'week', 'month', 'year', 'work'];
export const DateAdderTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n(), [start, setStart] = useState(() => today()), [way, setWay] = useState<1 | -1>(1), [typed, setTyped] = useState('30'), [unit, setUnit] = useState<Unit>('day');
  const from = dayOf(start), n = typed.trim() ? numberIn(typed) : 0, at = from === null || !Number.isFinite(n) ? null : addTo(from, n * way, unit), apart = at === null ? 0 : at - from!;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.startDate')}</span><input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('q.way')}</span><Select label={t('q.way')} value={way} onChange={setWay}><option value={1}>{t('q.later')}</option><option value={-1}>{t('q.earlier')}</option></Select></label>
        <label className="field"><span className="field-label">{t('q.howMany')}</span><input className="input" inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('q.unit')}</span><Select label={t('q.unit')} value={unit} onChange={setUnit}>{UNITS.map((u) => <option key={u} value={u}>{t(`q.unit.${u}`)}</option>)}</Select></label>
      </div>
      <div className="stat-card"><div className="stat-label">{t('calc.resultDate')}</div><Drum>{at === null ? t('calc.invalid') : long(at, intlLocale)}</Drum></div>
      {at !== null && unit !== 'day' && apart !== 0 && <p className="quick-note">{t(apart > 0 ? 'q.daysLater' : 'q.daysEarlier', { count: Math.abs(apart), number: Math.abs(apart).toLocaleString(intlLocale) })}{unit === 'work' && ` ${t('q.workNote')}`}</p>}
    </div>
  );
};
