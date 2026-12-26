import React, { useState } from 'react';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Select } from '../parts/Select';

/** A number as text, or a dash when the sum has no answer. */
const shown = (n: number, write: (n: number) => string) => (Number.isFinite(n) ? write(n) : '—');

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
        <Drum>{((pct / 100) * ofVal).toFixed(2)}</Drum>
      </div>
      <div className="stat-card field" style={{ gap: 8 }}>
        <b>{t('calc.isWhatPct', { part, whole })}</b>
        <div className="row">
          <input className="input" style={{ width: 90 }} type="number" value={part} onChange={(e) => setPart(Number(e.target.value))} />
          <span>{t('calc.of')}</span>
          <input className="input" style={{ width: 110 }} type="number" value={whole} onChange={(e) => setWhole(Number(e.target.value))} />
        </div>
        <Drum>{whole ? ((part / whole) * 100).toFixed(2) : 0}%</Drum>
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
  const term = Math.max(1, months);
  const emi = r > 0 ? (principal * r) / (1 - Math.pow(1 + r, -term)) : principal / term;
  const total = emi * term;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('calc.loanAmount')}</span><input className="input" type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.annualRate')}</span><input className="input" type="number" step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
        <label className="field"><span className="field-label">{t('calc.tenure')}</span><input className="input" type="number" value={months} onChange={(e) => setMonths(Number(e.target.value))} /></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.monthlyEmi')}</div><Drum>{shown(emi, (n) => n.toFixed(2))}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalInterest')}</div><Drum>{shown(total - principal, (n) => n.toFixed(2))}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalPayment')}</div><Drum>{shown(total, (n) => n.toFixed(2))}</Drum></div>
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
          <Select label={t('calc.gstRate')} value={rate} onChange={(v) => setRate(v)}>
            {[5, 12, 18, 28].map((v) => <option key={v} value={v}>{v}%</option>)}
          </Select>
        </label>
        <label className="field"><span className="field-label">{t('calc.mode')}</span>
          <Select label={t('calc.mode')} value={mode} onChange={(v) => setMode(v)}>
            <option value="add">{t('calc.gstAdd')}</option>
            <option value="remove">{t('calc.gstRemove')}</option>
          </Select>
        </label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.netAmount')}</div><Drum>{net.toFixed(2)}</Drum></div>
        <div className="stat-card"><div className="stat-label">GST ({rate}%)</div><Drum>{gst.toFixed(2)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.total')}</div><Drum>{gross.toFixed(2)}</Drum></div>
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
  const [a, b] = d1 <= d2 ? [d1, d2] : [d2, d1];
  // A year is full once the same day and month have come round again.
  const years = b.getUTCFullYear() - a.getUTCFullYear() - (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate()) ? 1 : 0);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.fromDate')}</span><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('calc.toDate')}</span><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('calc.approxYears')}</div><Drum>{Number.isFinite(years) ? years : 0}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalDays')}</div><Drum>{Number.isFinite(days) ? days.toLocaleString(intlLocale) : 0}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.totalWeeks')}</div><Drum>{Number.isFinite(days) ? (days / 7).toFixed(1) : 0}</Drum></div>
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
        <Select label={t('calc.category')} value={cat} onChange={(v) => {
          const c = v;
          setCat(c);
          const ks = Object.keys(UNIT_FACTORS[c]);
          setFromU(ks[0]);
          setToU(ks[1]);
        }}>
          <option value="Length">{t('calc.unit.Length')}</option>
          <option value="Weight">{t('calc.unit.Weight')}</option>
          <option value="Data">{t('calc.unit.Data')}</option>
        </Select>
        <input className="input" type="number" aria-label={t('calc.number')} value={val} onChange={(e) => setVal(Number(e.target.value))} />
        <div className="row">
          <Select style={{ flex: 1 }} value={fromU} onChange={(v) => setFromU(v)}>{units.map((u) => <option key={u}>{u}</option>)}</Select>
          <span>→</span>
          <Select style={{ flex: 1 }} value={toU} onChange={(v) => setToU(v)}>{units.map((u) => <option key={u}>{u}</option>)}</Select>
        </div>
      </div>
      <div className="stat-card"><div className="stat-label">{t('calc.result')}</div><Drum>{Number.isFinite(out) ? Number(out.toPrecision(10)) : 0} {toU}</Drum></div>
    </div>
  );
};

/* 6. Number to Words */
export const NumberToWordsTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [num, setNum] = useState('12345');
  const toWords = (nStr: string) => {
    const whole = /^\s*([+-]?\d+)(\.\d*)?\s*$/.exec(nStr)?.[1];
    if (!whole && !(nStr.trim() && Number.isFinite(Number(nStr)))) return t('calc.enterInteger');
    const n = BigInt(whole?.replace('+', '') ?? Math.trunc(Number(nStr)));
    if (n === 0n) return 'zero';
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const chunk = (x: number): string => {
      if (x < 20) return ones[x];
      if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? '-' + ones[x % 10] : '');
      return ones[Math.floor(x / 100)] + ' hundred' + (x % 100 ? ' ' + chunk(x % 100) : '');
    };
    const scales = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
    let abs = n < 0n ? -n : n, i = 0, words: string[] = [];
    if (abs >= 1000n ** BigInt(scales.length)) return t('calc.enterInteger');
    while (abs > 0n) {
      const rem = Number(abs % 1000n);
      if (rem) words.unshift(chunk(rem) + (scales[i] ? ' ' + scales[i] : ''));
      abs /= 1000n;
      i++;
    }
    return (n < 0n ? 'minus ' : '') + words.join(' ');
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <input className="input" type="number" aria-label={t('calc.number')} value={num} onChange={(e) => setNum(e.target.value)} />
      <div className="stat-card"><div className="stat-label">{t('calc.inWords')}</div><Drum style={{ fontSize: 18 }}>{toWords(num)}</Drum></div>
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
        <div className="stat-card"><div className="stat-label">{t('calc.invested')}</div><Drum>{shown(invested, (n) => n.toLocaleString(intlLocale, { maximumFractionDigits: 0 }))}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.estReturns')}</div><Drum>{shown(total - invested, (n) => n.toLocaleString(intlLocale, { maximumFractionDigits: 0 }))}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.futureValue')}</div><Drum>{shown(total, (n) => n.toLocaleString(intlLocale, { maximumFractionDigits: 0 }))}</Drum></div>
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
        <div className="stat-card"><div className="stat-label">{t('calc.finalPrice')}</div><Drum>{(price - saved).toFixed(2)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.youSave')}</div><Drum>{saved.toFixed(2)}</Drum></div>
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
        <div className="stat-card"><div className="stat-label">BMI</div><Drum>{bmi.toFixed(1)}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('calc.category')}</div><Drum>{cat}</Drum></div>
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
      <div className="stat-card"><div className="stat-label">{t('calc.resultDate')}</div><Drum>{isNaN(target.getTime()) ? t('calc.invalid') : target.toLocaleDateString(intlLocale, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}</Drum></div>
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
