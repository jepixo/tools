import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Num, within } from '../parts/quick';
import { Select } from '../parts/Select';

/** Where underweight ends, and overweight and obese begin. South and East Asian adults run the same risks at a lower weight. */
const LIMITS = { world: [18.5, 25, 30], asia: [18.5, 23, 25] } as const;
const LB = 0.45359237;

export const BmiCalcTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), [unit, setUnit] = useState<'kg' | 'lb'>('kg'), [weight, setWeight] = useState('70'), [cm, setCm] = useState('175'), [ft, setFt] = useState('5'), [inch, setInch] = useState('9');
  const [who, setWho] = useState<keyof typeof LIMITS>(() => (Intl.DateTimeFormat().resolvedOptions().timeZone.startsWith('Asia/') ? 'asia' : 'world')), [low, over, obese] = LIMITS[who];
  const metric = unit === 'kg', kg = within(weight, 0, 2000) * (metric ? 1 : LB), m = metric ? within(cm, 0, 300) / 100 : (within(ft, 0, 9) * 12 + within(inch, 0, 108)) * 0.0254, bmi = m > 0.4 && kg > 0 ? kg / m ** 2 : NaN;
  // Judged as it is shown, so that 22.96 does not read as 23.0 and still count as less.
  const seen = Math.round(bmi * 10) / 10, word = seen < low ? 'calc.underweight' : seen < over ? 'calc.normal' : seen < obese ? 'calc.overweight' : 'calc.obese';
  const change = (to: 'kg' | 'lb') => { if (to === unit) return; setUnit(to); const w = within(weight, 0, 5000), all = Math.round(within(cm, 0, 300) / 2.54); if (to === 'lb') { setWeight(w ? String(Math.round((w / LB) * 10) / 10) : ''); setFt(String(Math.floor(all / 12))); setInch(String(all % 12)); } else { setWeight(w ? String(Math.round(w * LB * 10) / 10) : ''); setCm(String(Math.round(m * 100))); } };
  const each = (b: number) => ((b * m * m) / (metric ? 1 : LB)).toFixed(0), healthy = m > 0.4 ? t('q.bmi.range', { from: each(low), to: each(over - 0.1), unit }) : '—';
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('q.bmi.units')}</span><Select label={t('q.bmi.units')} value={unit} onChange={change}><option value="kg">{t('q.bmi.metric')}</option><option value="lb">{t('q.bmi.imperial')}</option></Select></label>
        <Num label={`${t('q.weight')} (${unit})`} value={weight} onChange={setWeight} />
        {metric ? <Num label={`${t('q.height')} (cm)`} value={cm} onChange={setCm} /> : <div className="field quick-pair" style={{ gridTemplateColumns: '1fr 1fr' }}><Num label={`${t('q.height')} (ft)`} value={ft} onChange={setFt} /><Num label="in" value={inch} onChange={setInch} /></div>}
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">BMI</div><Drum>{bmi ? seen.toFixed(1) : '—'}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.category')}</div><Drum>{bmi ? t(word) : '—'}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('q.bmi.healthy')}</div><Drum>{healthy}</Drum></div>
      </div>
      <label className="field"><span className="field-label">{t('q.bmi.limits')}</span><Select label={t('q.bmi.limits')} value={who} onChange={setWho}><option value="world">{t('q.bmi.world')}</option><option value="asia">{t('q.bmi.asia')}</option></Select></label>
      <p className="quick-note">{t('q.bmi.note')}</p>
    </div>
  );
};
