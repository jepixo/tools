import React, { useState } from 'react';
import { IconArrowsExchange } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Copy, Num, numberIn } from '../parts/quick';
import { Select } from '../parts/Select';
import { asked, convert, KINDS, tidy, UNITS, type Kind, type Unit } from './units';
import './units.css';

export const UnitConverterTool: React.FC<ToolContextProps> = ({ initialQuery }) => {
  const { t, intlLocale, locale } = useI18n(), [first] = useState(() => asked(initialQuery));
  const [kind, setKind] = useState<Kind>(first?.kind ?? 'length'), [typed, setTyped] = useState(first?.n ?? '1'), all = UNITS[kind];
  const [from, setFrom] = useState(first?.from ?? all[0].id), [to, setTo] = useState(first?.to ?? all.find((x) => x.id !== (first?.from ?? all[0].id))!.id), [thousand, setThousand] = useState(false);
  const a = all.find((x) => x.id === from) ?? all[0], b = all.find((x) => x.id === to) ?? all[1], n = numberIn(typed) || 0, say = (x: Unit) => tidy(convert(n, a, x, thousand), intlLocale);
  const name = (x: Unit) => { if (x.own) return t(`q.unit.own.${x.own}`); if (!x.name) return ''; try { return new Intl.NumberFormat(intlLocale ?? locale, { style: 'unit', unit: x.name, unitDisplay: 'long' }).formatToParts(2).find((p) => p.type === 'unit')?.value ?? ''; } catch { return ''; } };
  const choices = all.map((x) => { const w = name(x); return { value: x.id, label: w && w !== x.sign ? `${x.sign} · ${w}` : x.sign }; });
  // The same unit on both sides means the two were meant to trade places.
  const pick = (side: 'from' | 'to') => (v: string) => { if (side === 'from') { if (v === b.id) setTo(a.id); setFrom(v); } else { if (v === a.id) setFrom(b.id); setTo(v); } };
  return (
    <div className="field units" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('calc.category')}</span><Select label={t('calc.category')} value={kind} onChange={(k) => { setKind(k); setFrom(UNITS[k][0].id); setTo(UNITS[k][1].id); }}>{KINDS.map((k) => <option key={k} value={k}>{t(`q.kind.${k}`)}</option>)}</Select></label>
      <div className="unit-pair">
        <Num label={t('calc.number')} value={typed} onChange={setTyped} />
        <label className="field"><span className="field-label">{t('q.from')}</span><Select label={t('q.from')} value={a.id} onChange={pick('from')}>{choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></label>
        <button type="button" className="btn-ghost" aria-label={t('q.swap')} onClick={() => { setFrom(b.id); setTo(a.id); }}><IconArrowsExchange size={19} /></button>
        <label className="field"><span className="field-label">{t('q.to')}</span><Select label={t('q.to')} value={b.id} onChange={pick('to')}>{choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></label>
      </div>
      <div className="stat-card with-copy"><div className="stat-label">{t('calc.result')}</div><Drum>{say(b)} {b.sign}</Drum><Copy small name={t('calc.result')} text={() => `${say(b)} ${b.sign}`} /></div>
      <ul className="unit-all">{all.filter((x) => x.id !== a.id && x.id !== b.id).map((x) => <li key={x.id}><button type="button" onClick={() => setTo(x.id)}><b>{say(x)}</b> <span>{x.sign}</span></button></li>)}</ul>
      {kind === 'data' && <label className="row quick-tick"><input type="checkbox" checked={thousand} onChange={(e) => setThousand(e.target.checked)} /><span>{t('q.unit.thousand')}</span></label>}
      {kind === 'area' && <p className="quick-note">{t('q.unit.land')}</p>}
    </div>
  );
};
