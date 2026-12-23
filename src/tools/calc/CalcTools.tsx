import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Percentage Calculator */
export const PercentageCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [pct, setPct] = useState(15);
  const [ofVal, setOfVal] = useState(200);
  const [part, setPart] = useState(30);
  const [whole, setWhole] = useState(120);
  return (
    <div className="grid-2">
      <div className="stat-card field" style={{ gap: 8 }}>
        <b>{t('calc.whatIsPct', { pct, of: ofVal })}</b>
        <div className="row">
          <input className="input" style={{ width: 90 }} type="number" value={pct} onChange={(e) => setPct(Number(e.target.value))} />
          <span>{t('calc.percentOf')}</span>
          <input className="input" style={{ width: 110 }} type="number" value={ofVal} onChange={(e) => setOfVal(Number(e.target.value))} />
        </div>
        <div className="stat-val">{((pct / 100) * ofVal).toFixed(2)}</div>
      </div>
      <div className="stat-card field" style={{ gap: 8 }}>
        <b>{t('calc.isWhatPct', { part, whole })}</b>
        <div className="row">
          <input className="input" style={{ width: 90 }} type="number" value={part} onChange={(e) => setPart(Number(e.target.value))} />
          <span>{t('calc.of')}</span>
          <input className="input" style={{ width: 110 }} type="number" value={whole} onChange={(e) => setWhole(Number(e.target.value))} />
        </div>
        <div className="stat-val">{whole ? ((part / whole) * 100).toFixed(2) : 0}%</div>
      </div>
    </div>
  );
};

/* 2. EMI Calculator */
export const EmiCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(8.5);
  const [months, setMonths] = useState(60);
  const r = rate / 12 / 100;
  const emi = r > 0 ? (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1) : principal / Math.max(1, months);
  const total = emi * months;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('calc.loanAmount')}</span><input className="input" type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.annualRate')}</span><input className="input" type="number" step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.tenure')}</span><input className="input" type="number" value={months} onChange={(e) => setMonths(Number(e.target.value))} /></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.monthlyEmi')}</div><div className="stat-val">{emi.toFixed(2)}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalInterest')}</div><div className="stat-val">{(total - principal).toFixed(2)}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalPayment')}</div><div className="stat-val">{total.toFixed(2)}</div></div>
      </div>
    </div>
  );
};

/* 3. GST Calculator */
export const GstCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [amount, setAmount] = useState(1000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState<'add' | 'remove'>('add');
  const gst = mode === 'add' ? (amount * rate) / 100 : amount - amount / (1 + rate / 100);
  const net = mode === 'add' ? amount : amount - gst;
  const gross = mode === 'add' ? amount + gst : amount;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('calc.amount')}</span><input className="input" type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.gstRate')}</span>
          <select className="select" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
            {[5, 12, 18, 28].map((v) => <option key={v} value={v}>{v}%</option>)}
          </select>
        </label>
        <label className="field"><span className="field-label">{t('calc.mode')}</span>
          <select className="select" value={mode} onChange={(e) => setMode(e.target.value as any)}>
            <option value="add">{t('calc.gstAdd')}</option>
            <option value="remove">{t('calc.gstRemove')}</option>
          </select>
        </label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.netAmount')}</div><div className="stat-val">{net.toFixed(2)}</div></div>
        <div className="stat-card"><div className="stat-label">GST ({rate}%)</div><div className="stat-val">{gst.toFixed(2)}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.total')}</div><div className="stat-val">{gross.toFixed(2)}</div></div>
      </div>
    </div>
  );
};

/* 4. Age & Date Difference */
export const AgeDiffTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [from, setFrom] = useState('2000-01-01');
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const d1 = new Date(from);
  const d2 = new Date(to);
  const days = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  const years = Math.floor(Math.abs(days) / 365.25);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.fromDate')}</span><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('calc.toDate')}</span><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.approxYears')}</div><div className="stat-val">{Number.isFinite(years) ? years : 0}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalDays')}</div><div className="stat-val">{Number.isFinite(days) ? days.toLocaleString(intlLocale) : 0}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalWeeks')}</div><div className="stat-val">{Number.isFinite(days) ? (days / 7).toFixed(1) : 0}</div></div>
      </div>
    </div>
  );
};

/* 5. Unit Converter */
const UNIT_FACTORS: Record<string, Record<string, number>> = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  Weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495 },
  Data: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
};

export const UnitConverterTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [cat, setCat] = useState<'Length' | 'Weight' | 'Data'>('Length');
  const [val, setVal] = useState(1);
  const units = Object.keys(UNIT_FACTORS[cat]);
  const [fromU, setFromU] = useState(units[0]);
  const [toU, setToU] = useState(units[1]);
  const factorFrom = UNIT_FACTORS[cat][fromU] ?? 1;
  const factorTo = UNIT_FACTORS[cat][toU] ?? 1;
  const out = (val * factorFrom) / factorTo;

  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <select className="select" aria-label={t('calc.category')} value={cat} onChange={(e) => {
          const c = e.target.value as any;
          setCat(c);
          const ks = Object.keys(UNIT_FACTORS[c]);
          setFromU(ks[0]);
          setToU(ks[1]);
        }}>
          <option value="Length">{t('calc.unit.Length')}</option>
          <option value="Weight">{t('calc.unit.Weight')}</option>
          <option value="Data">{t('calc.unit.Data')}</option>
        </select>
        <input className="input" type="number" aria-label={t('calc.number')} value={val} onChange={(e) => setVal(Number(e.target.value))} />
        <div className="row">
          <select className="select" style={{ flex: 1 }} value={fromU} onChange={(e) => setFromU(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select>
          <span>→</span>
          <select className="select" style={{ flex: 1 }} value={toU} onChange={(e) => setToU(e.target.value)}>{units.map((u) => <option key={u}>{u}</option>)}</select>
        </div>
      </div>
      <div className="stat-card"><div className="stat-label">{t('calc.result')}</div><div className="stat-val">{Number.isFinite(out) ? out.toPrecision(6).replace(/\.?0+$/, '') : 0} {toU}</div></div>
    </div>
  );
};

/* 6. Number to Words */
export const NumberToWordsTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [num, setNum] = useState('12345');
  const toWords = (nStr: string) => {
    const n = parseInt(nStr, 10);
    if (!Number.isFinite(n)) return t('calc.enterInteger');
    if (n === 0) return 'zero';
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const chunk = (x: number): string => {
      if (x < 20) return ones[x];
      if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? '-' + ones[x % 10] : '');
      return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + chunk(x % 100) : '');
    };
    const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
    let abs = Math.abs(n), i = 0, words: string[] = [];
    while (abs > 0) {
      const rem = abs % 1000;
      if (rem) words.unshift(chunk(rem) + (scales[i] ? ' ' + scales[i] : ''));
      abs = Math.floor(abs / 1000);
      i++;
    }
    return (n < 0 ? 'minus ' : '') + words.join(' ');
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <input className="input" type="number" aria-label={t('calc.number')} value={num} onChange={(e) => setNum(e.target.value)} />
      <div className="stat-card"><div className="stat-label">{t('calc.inWords')}</div><div className="stat-val" style={{ fontSize: 18 }}>{toWords(num)}</div></div>
    </div>
  );
};

/* 7. SIP & Compound Interest */
export const SipCompoundTool: React.FC<ToolContextProps> = ({ preset }) => {
  const { t, intlLocale } = useI18n();
  const [monthly, setMonthly] = useState(5000);
  const [lump, setLump] = useState(10000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(10);
  const isSip = preset?.mode !== 'ci';
  const r = rate / 100 / 12;
  const months = years * 12;
  const sipTotal = r > 0 ? monthly * ((Math.pow(1 + r, months) - 1) / r) * (1 + r) : monthly * months;
  const ciTotal = lump * Math.pow(1 + rate / 100, years);
  const invested = isSip ? monthly * months : lump;
  const total = isSip ? sipTotal : ciTotal;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        {isSip ? (
          <label className="field"><span className="field-label">{t('calc.monthlySip')}</span><input className="input" type="number" value={monthly} onChange={(e) => setMonthly(Number(e.target.value))} /></label>
        ) : (
          <label className="field"><span className="field-label">{t('calc.principal')}</span><input className="input" type="number" value={lump} onChange={(e) => setLump(Number(e.target.value))} /></label>
        )}
        <label className="field"><span className="field-label">{t('calc.annualReturn')}</span><input className="input" type="number" step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.years')}</span><input className="input" type="number" value={years} onChange={(e) => setYears(Number(e.target.value))} /></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.invested')}</div><div className="stat-val">{invested.toLocaleString(intlLocale, { maximumFractionDigits: 0 })}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.estReturns')}</div><div className="stat-val">{(total - invested).toLocaleString(intlLocale, { maximumFractionDigits: 0 })}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.futureValue')}</div><div className="stat-val">{total.toLocaleString(intlLocale, { maximumFractionDigits: 0 })}</div></div>
      </div>
    </div>
  );
};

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
        <div className="stat-card"><div className="stat-label">{t('calc.finalPrice')}</div><div className="stat-val">{(price - saved).toFixed(2)}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.youSave')}</div><div className="stat-val">{saved.toFixed(2)}</div></div>
      </div>
    </div>
  );
};

export const BmiCalcTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [kg, setKg] = useState(70);
  const [cm, setCm] = useState(175);
  const bmi = cm > 0 ? kg / Math.pow(cm / 100, 2) : 0;
  const cat = t(bmi < 18.5 ? 'calc.underweight' : bmi < 25 ? 'calc.normal' : bmi < 30 ? 'calc.overweight' : 'calc.obese');
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.weightKg')}</span><input className="input" type="number" value={kg} onChange={(e) => setKg(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.heightCm')}</span><input className="input" type="number" value={cm} onChange={(e) => setCm(Number(e.target.value))} /></label>
      </div>
      <div className="grid-2">
        <div className="stat-card"><div className="stat-label">BMI</div><div className="stat-val">{bmi.toFixed(1)}</div></div>
        <div className="stat-card"><div className="stat-label">{t('calc.category')}</div><div className="stat-val">{cat}</div></div>
      </div>
    </div>
  );
};

export const DateAdderTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [start, setStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [days, setDays] = useState(30);
  const target = new Date(new Date(start).getTime() + days * 86400000);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.startDate')}</span><input className="input" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('calc.addDays')}</span><input className="input" type="number" value={days} onChange={(e) => setDays(Number(e.target.value))} /></label>
      </div>
      <div className="stat-card"><div className="stat-label">{t('calc.resultDate')}</div><div className="stat-val">{isNaN(target.getTime()) ? t('calc.invalid') : target.toLocaleDateString(intlLocale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}</div></div>
    </div>
  );
};

export const NumberBaseTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [val, setVal] = useState('255');
  const [base, setBase] = useState(10);
  const parsed = parseInt(val, base);
  const valid = !isNaN(parsed);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <input className="input mono" aria-label={t('calc.number')} value={val} onChange={(e) => setVal(e.target.value)} />
        <select className="select" value={base} onChange={(e) => setBase(Number(e.target.value))}>
          <option value={10}>{t('calc.decimal')}</option>
          <option value={2}>{t('calc.binary')}</option>
          <option value={8}>{t('calc.octal')}</option>
          <option value={16}>{t('calc.hexadecimal')}</option>
        </select>
      </div>
      {valid && (
        <div className="grid-2">
          <div className="stat-card"><div className="stat-label">{t('calc.binary')}</div><div className="stat-val" style={{ fontSize: 16 }}>{parsed.toString(2)}</div></div>
          <div className="stat-card"><div className="stat-label">{t('calc.octal')}</div><div className="stat-val" style={{ fontSize: 16 }}>{parsed.toString(8)}</div></div>
          <div className="stat-card"><div className="stat-label">{t('calc.decimal')}</div><div className="stat-val" style={{ fontSize: 16 }}>{parsed.toString(10)}</div></div>
          <div className="stat-card"><div className="stat-label">{t('calc.hexadecimal')}</div><div className="stat-val" style={{ fontSize: 16 }}>{parsed.toString(16).toUpperCase()}</div></div>
        </div>
      )}
    </div>
  );
};
