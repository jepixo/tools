import React, { useState } from 'react';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Select } from '../parts/Select';

/* 8. Discount & BMI & Date Adder & Base Converter */
export const DiscountCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [price, setPrice] = useState(120);
  const [off, setOff] = useState(25);
  const saved = (price * off) / 100;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.originalPrice')}</span><input className="input" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.discount')}</span><input className="input" type="number" value={off} onChange={(e) => setOff(Number(e.target.value))} /></label>
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">{t('calc.finalPrice')}</div><Drum>{(price - saved).toFixed(2)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.youSave')}</div><Drum>{saved.toFixed(2)}</Drum></div>
      </div>
    </div>
  );
};

/** A whole number of any size in the given base, or null when it has a digit that the base does not. */
const readWhole = (text: string, base: number): bigint | null => {
  const [, minus, digits] = /^([+-]?)(?:0[xbo](?=.))?([0-9a-z]+)$/.exec(text.replace(/[\s_,]/g, '').toLowerCase()) ?? [];
  if (!digits || [...digits].some((d) => !(parseInt(d, 36) < base))) return null;
  const n = [...digits].reduce((sum, d) => sum * BigInt(base) + BigInt(parseInt(d, 36)), 0n);
  return minus === '-' ? -n : n;
};

export const NumberBaseTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [val, setVal] = useState('255');
  const [base, setBase] = useState(10);
  const parsed = readWhole(val, base);
  const valid = parsed !== null;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <input className="input mono" aria-label={t('calc.number')} value={val} onChange={(e) => setVal(e.target.value)} />
        <Select value={base} onChange={(v) => setBase(v)}>
          <option value={10}>{t('calc.decimal')}</option>
          <option value={2}>{t('calc.binary')}</option>
          <option value={8}>{t('calc.octal')}</option>
          <option value={16}>{t('calc.hexadecimal')}</option>
        </Select>
      </div>
      {!valid && val.trim() && <div className="notice warn">{t('calc.enterInteger')}</div>}
      {valid && (
        <div className="grid-2">
          <div className="stat-card"><div className="stat-label">{t('calc.binary')}</div><Drum style={{ fontSize: 16 }}>{parsed.toString(2)}</Drum></div>
          <div className="stat-card"><div className="stat-label">{t('calc.octal')}</div><Drum style={{ fontSize: 16 }}>{parsed.toString(8)}</Drum></div>
          <div className="stat-card"><div className="stat-label">{t('calc.decimal')}</div><Drum style={{ fontSize: 16 }}>{parsed.toString(10)}</Drum></div>
          <div className="stat-card"><div className="stat-label">{t('calc.hexadecimal')}</div><Drum style={{ fontSize: 16 }}>{parsed.toString(16).toUpperCase()}</Drum></div>
        </div>
      )}
    </div>
  );
};
