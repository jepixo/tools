import React, { useState } from 'react';
import { IconPlus, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Num, numberIn, within } from '../parts/quick';
import { Select } from '../parts/Select';
import { average, cgpaFor, own, percentOf, RULES, says } from './marks';
import './marks.css';

type Way = 'to' | 'back' | 'grades';
export const CgpaTool: React.FC<ToolContextProps> = ({ initialQuery }) => {
  const { t } = useI18n(), [way, setWay] = useState<Way>(/percent\w* to (c|s)?gpa/i.test(initialQuery ?? '') ? 'back' : 'to'), [typed, setTyped] = useState('8.5'), [marks, setMarks] = useState('75'), [pick, setPick] = useState('cbse'), [times, setTimes] = useState('9.5');
  const [rows, setRows] = useState(() => [['4', '9'], ['4', '8'], ['3', '9'], ['2', '10']].map(([credits, points], id) => ({ id, credits, points })));
  const rule = pick === 'own' ? own(within(times, 0, 100)) : RULES.find((r) => r.id === pick)!, given = way === 'grades' ? average(rows.map((r) => ({ credits: numberIn(r.credits), points: Math.min(10, numberIn(r.points)) }))) : way === 'to' ? numberIn(typed) : cgpaFor(rule, within(marks, 0, 100));
  const cgpa = given, known = Number.isFinite(given) && given >= 0, high = known && given > 10, ok = known && !high, set = (id: number, k: 'credits' | 'points', v: string) => setRows(rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)));
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('q.way')}</span><Select label={t('q.way')} value={way} onChange={setWay}><option value="to">{t('q.cgpa.to')}</option><option value="back">{t('q.cgpa.back')}</option><option value="grades">{t('q.cgpa.grades')}</option></Select></label>
        <label className="field"><span className="field-label">{t('q.cgpa.rule')}</span><Select label={t('q.cgpa.rule')} value={pick} onChange={setPick}>{RULES.map((r) => <option key={r.id} value={r.id}>{t(`q.cgpa.r.${r.id as 'cbse'}`)}</option>)}<option value="own">{t('q.cgpa.r.own')}</option></Select></label>
        {way === 'to' && <Num label={t('student.cgpa')} value={typed} onChange={setTyped} />}
        {way === 'back' && <Num label={t('q.cgpa.marks')} value={marks} onChange={setMarks} />}
        {pick === 'own' && <Num label={t('student.multiplier')} value={times} onChange={setTimes} />}
      </div>
      {way === 'grades' && <div className="field marks-rows">
        <div aria-hidden="true"><span>{t('q.cgpa.credits')}</span><span>{t('q.cgpa.points')}</span></div>
        {rows.map((r, i) => <div key={r.id}><input className="input" inputMode="decimal" aria-label={`${t('q.cgpa.credits')} ${i + 1}`} value={r.credits} onChange={(e) => set(r.id, 'credits', e.target.value)} /><input className="input" inputMode="decimal" aria-label={`${t('q.cgpa.points')} ${i + 1}`} value={r.points} onChange={(e) => set(r.id, 'points', e.target.value)} /><button type="button" className="btn-ghost btn-sm" aria-label={t('q.cgpa.remove', { row: i + 1 })} disabled={rows.length < 2} onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><IconX size={17} /></button></div>)}
        <button type="button" className="btn-ghost btn-sm" onClick={() => setRows([...rows, { id: Math.max(...rows.map((r) => r.id)) + 1, credits: '', points: '' }])}><IconPlus size={16} /> {t('q.cgpa.add')}</button>
      </div>}
      {high && <div className="notice warn">{t('q.cgpa.ten')}</div>}
      <div className="grid-2">
        {way !== 'to' && <div className="stat-card"><div className="stat-label">CGPA</div><Drum>{ok ? (way === 'back' ? Math.ceil(cgpa * 100 - 1e-6) / 100 : cgpa).toFixed(2) : '—'}</Drum></div>}
        {way !== 'back' && <div className="stat-card"><div className="stat-label">{t('student.equivalent')}</div><Drum>{ok ? `${percentOf(rule, cgpa).toFixed(2)}%` : '—'}</Drum></div>}
      </div>
      <p className="quick-note">{ok && `${says(rule, cgpa)}. `}{t('q.cgpa.note')}</p>
    </div>
  );
};
