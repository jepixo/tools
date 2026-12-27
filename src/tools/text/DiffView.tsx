import React, { useMemo, useState } from 'react';
import { useI18n } from '../../i18n';
import type { Row } from './diff';
import './diff.css';

/** Lines kept around a change, and how many are drawn before a press for more. */
const NEAR = 3, FIRST = 1500;
type Part = { from: number; rows: Row[] } | { from: number; hidden: number };

/** The two texts as one list. Long runs of lines that are the same fold away. */
export const DiffView: React.FC<{ rows: Row[]; label: string }> = ({ rows, label }) => {
  const { t } = useI18n(), [open, setOpen] = useState<{ of: Row[]; at: number[] }>({ of: rows, at: [] }), [most, setMost] = useState(FIRST), shown = open.of === rows ? open.at : [];
  const parts = useMemo(() => {
    const out: Part[] = [];
    for (let i = 0; i < rows.length;) {
      let e = i; const same = rows[i].kind === 'same'; while (e < rows.length && (rows[e].kind === 'same') === same) e++;
      const top = i ? NEAR : 0, low = e < rows.length ? NEAR : 0;
      if (same && e - i > top + low + 2) { if (top) out.push({ from: i, rows: rows.slice(i, i + top) }); out.push({ from: i + top, hidden: e - i - top - low }); if (low) out.push({ from: e - low, rows: rows.slice(e - low, e) }); } else out.push({ from: i, rows: rows.slice(i, e) });
      i = e;
    }
    return out;
  }, [rows]);
  let left = most; const line = (r: Row, k: number) => <div key={k} className={`diff-line is-${r.kind}`}><i>{r.a}</i><i>{r.b}</i><b aria-label={r.kind === 'add' ? t('q.lineAdded') : r.kind === 'del' ? t('q.lineGone') : undefined}>{r.kind === 'add' ? '+' : r.kind === 'del' ? '−' : ''}</b><span>{r.bits.map((b, n) => (b.on ? <mark key={n}>{b.text}</mark> : b.text))}{'\n'}</span></div>;
  const draw = (list: Row[], from: number) => { const some = list.slice(0, Math.max(0, left)); left -= some.length; return some.map((r, k) => line(r, from + k)); };
  const body = parts.map((p) => (left <= 0 ? null : 'rows' in p ? draw(p.rows, p.from) : shown.includes(p.from) ? draw(rows.slice(p.from, p.from + p.hidden), p.from) : <button key={`f${p.from}`} type="button" className="diff-fold" onClick={() => setOpen({ of: rows, at: [...shown, p.from] })}>{t('q.sameLines', { count: p.hidden })}</button>));
  return <div className="diff" role="region" aria-label={label} tabIndex={0}>{body}{left <= 0 && <button type="button" className="diff-fold" onClick={() => setMost(most + FIRST)}>{t('q.showMore')}</button>}</div>;
};
