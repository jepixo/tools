import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { numberIn } from '../parts/quick';
import { Select } from '../parts/Select';

/** The rates since 22 September 2025. The small ones are for gold and jewellery, and for rough stones. */
const RATES = [5, 18, 40, 3, 0.25];
/** Grouped the Indian way in every language: 1,18,000.00. */
const money = (n: number) => (Number.isFinite(n) ? n : 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rateText = (n: number) => String(Number(n.toFixed(4)));

export const GstCalcTool: React.FC<ToolContextProps> = () => {
  const { t } = useI18n(), [typed, setTyped] = useState('1000'), [picked, setPicked] = useState<number | 'own'>(18), [own, setOwn] = useState('12'), [mode, setMode] = useState<'add' | 'remove'>('add');
  const amount = numberIn(typed) || 0, rate = Math.min(1000, Math.max(0, picked === 'own' ? numberIn(own) || 0 : picked));
  const net = mode === 'add' ? amount : amount / (1 + rate / 100), gst = (net * rate) / 100, name = (r: number) => (r === 3 ? t('q.gst.gold', { rate: '3%' }) : r === 0.25 ? t('q.gst.stones', { rate: '0.25%' }) : `${r}%`);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('calc.amount')}</span><input className="input" inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('calc.gstRate')}</span><Select label={t('calc.gstRate')} value={picked} onChange={setPicked}>{RATES.map((r) => <option key={r} value={r}>{name(r)}</option>)}<option value="own">{t('q.gst.own')}</option></Select></label>
        {picked === 'own' && <label className="field"><span className="field-label">{t('q.gst.ownRate')}</span><input className="input" inputMode="decimal" value={own} onChange={(e) => setOwn(e.target.value)} /></label>}
        <label className="field"><span className="field-label">{t('calc.mode')}</span><Select label={t('calc.mode')} value={mode} onChange={setMode}><option value="add">{t('calc.gstAdd')}</option><option value="remove">{t('calc.gstRemove')}</option></Select></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.netAmount')}</div><Drum>{money(net)}</Drum></div>
        <div className="stat-card"><div className="stat-label">GST ({rateText(rate)}%)</div><Drum>{money(gst)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.total')}</div><Drum>{money(net + gst)}</Drum></div>
      </div>
      <div className="notice gst-split"><span>{t('q.gst.inside')} <b>CGST {rateText(rate / 2)}%: {money(gst / 2)}</b> + <b>SGST {rateText(rate / 2)}%: {money(gst / 2)}</b></span><br /><span>{t('q.gst.outside')} <b>IGST {rateText(rate)}%: {money(gst)}</b></span></div>
    </div>
  );
};
