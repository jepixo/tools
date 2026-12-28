import React from 'react';
import { useI18n } from '../../i18n';
import './money.css';

/** Money, grouped the Indian way unless the app speaks German or Spanish. A dash when there is no sum. */
export const useMoney = (cents = 0) => { const { locale } = useI18n(); return (n: number) => (Number.isFinite(n) && Math.abs(n) < 1e18 ? n.toLocaleString(locale === 'de' || locale === 'es' ? locale : 'en-IN', { minimumFractionDigits: cents, maximumFractionDigits: cents }) : '—'); };

/** One bar in two parts, with a word for each. */
export const Split: React.FC<{ a: number; b: number; names: [string, string] }> = ({ a, b, names }) => {
  const all = a + b; if (!(all > 0) || !Number.isFinite(all)) return null; const share = Math.round((Math.max(0, a) / all) * 100);
  return <div className="split"><div className="split-bar" aria-hidden="true"><i style={{ flexGrow: share }} /><i style={{ flexGrow: 100 - share }} /></div><div className="split-names"><span>{names[0]} {share}%</span><span>{names[1]} {100 - share}%</span></div></div>;
};
export const Table: React.FC<{ head: string[]; rows: (string | number)[][] }> = ({ head, rows }) => (
  <div className="money-table" tabIndex={0} role="region" aria-label={head.join(', ')}><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>
);
