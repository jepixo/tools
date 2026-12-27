import React, { useMemo, useRef, useState } from 'react';
import { Copy, RotateCcw } from 'lucide-react';
import { useI18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import type { Cell } from '../../../studio/model';
import { colName, value } from '../../../studio/sheet/formula';
import './paper.css';

const FIRST = [['Item', 'City', 'Units', 'Price', 'Date'], ['Apple', 'Pune', '12', '40', '2026-01-15'], ['Pear', 'Goa', '8', '55', '2026-02-03'], ['Mango', 'Pune', '20', '90', '2026-02-20'], ['Apple', 'Delhi', '5', '42', '2026-03-09'], ['Plum', 'Goa', '16', '30', '2026-03-28']];
const TRY: [string, string][] = [['SUM', '=SUM(C2:C6)'], ['AVERAGE', '=AVERAGE(D2:D6)'], ['IF', '=IF(C2>10,"many","few")'], ['SUMIF', '=SUMIF(A2:A6,"Apple",C2:C6)'], ['COUNTIF', '=COUNTIF(B2:B6,"Goa")'], ['SUMPRODUCT', '=SUMPRODUCT(C2:C6,D2:D6)'], ['VLOOKUP', '=VLOOKUP("Mango",A2:D6,4,FALSE)'], ['XLOOKUP', '=XLOOKUP("Plum",A2:A6,D2:D6)'], ['INDEX', '=INDEX(A2:A6,MATCH(MAX(D2:D6),D2:D6,0))'], ['TEXT', '=TEXT(C2*D2,"#,##0.00")'], ['CONCAT', '=A2&" from "&B2'], ['ROUND', '=ROUND(D2/7,2)'], ['IFERROR', '=IFERROR(C2/0,"none")'], ['UNIQUE', '=TEXTJOIN(", ",TRUE,UNIQUE(A2:A6))']];
const WRONG: [RegExp, MessageKey][] = [[/^#NAME/, 'sm.err-name'], [/^#SYNTAX/, 'sm.err-syntax'], [/^#DIV/, 'sm.err-div'], [/^#REF/, 'sm.err-ref'], [/^#VALUE/, 'sm.err-value'], [/^#N\/A/, 'sm.err-na'], [/^#LOOP/, 'sm.err-loop'], [/^#NUM/, 'sm.err-num'], [/^#ERROR/, 'sm.err-value']];
const MOST = { r: 200, c: 26 };
/** Rows copied from a spreadsheet, a CSV or a table. */
const pasted = (s: string) => { const rows = s.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'); return rows.map((r) => r.split('\t')); };

const told = (v: string | number | boolean) => (typeof v === 'number' ? (Number.isFinite(v) ? String(+v.toPrecision(15)) : '#NUM!') : typeof v === 'boolean' ? String(v).toUpperCase() : v);

/** A formula with a little table to try it on. */
export const FormulaTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t, intlLocale } = useI18n(), given = attachedText.trim(), [formula, setFormula] = useState(given.startsWith('=') ? given : TRY[0][1]), [grid, setGrid] = useState<string[][]>(() => (given && !given.startsWith('=') && given.includes('\t') ? pasted(given).slice(0, MOST.r).map((r) => r.slice(0, MOST.c)) : FIRST)), [on, setOn] = useState<string | null>(null), field = useRef<HTMLTextAreaElement>(null), table = useRef<HTMLDivElement>(null);
  const wide = Math.max(6, ...grid.map((r) => r.length)), high = Math.max(8, grid.length + 1), cells = useMemo<Cell[][]>(() => Array.from({ length: high }, (_, r) => Array.from({ length: wide }, (_, c) => ({ t: grid[r]?.[c] ?? '' }))), [grid]);
  const own = formula.trim(), asked = own && !own.startsWith('=') ? `=${own}` : own, got = useMemo(() => (asked.length < 2 ? null : value(asked, [], cells, undefined, true)), [asked, cells]), said = got === null ? '' : told(got), wrong = typeof got !== 'string' && said !== '#NUM!' ? undefined : said === '#NAME?' && value(asked, [], cells) === '#SYNTAX' ? 'sm.err-syntax' : WRONG.find(([x]) => x.test(said))?.[1];
  const kind: MessageKey | null = got === null || wrong ? null : typeof got === 'number' ? 'sm.a-number' : typeof got === 'boolean' ? 'sm.a-yes-no' : 'sm.a-text';
  const put = (r: number, c: number, v: string[][]) => setGrid((g) => { const rows = Math.min(MOST.r, Math.max(g.length, r + v.length)); return Array.from({ length: rows }, (_, y) => { const row = [...(g[y] ?? [])]; v[y - r]?.forEach((x, i) => { if (c + i < MOST.c) { while (row.length < c + i) row.push(''); row[c + i] = x; } }); return row; }); });
  const move = (r: number, c: number) => (table.current?.querySelector(`[data-at="${r}:${c}"]`) as HTMLElement | null)?.focus();
  /** The cells the formula speaks of. */
  const lit = useMemo(() => { const s = new Set<string>(), spot = (x: string) => { const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(x)!; return [+m[2] - 1, [...m[1].toUpperCase()].reduce((n, k) => n * 26 + k.charCodeAt(0) - 64, 0) - 1]; }; for (const m of asked.replace(/"(?:[^"]|"")*"/g, '').matchAll(/(?<![\w.])(\$?[A-Z]{1,2}\$?\d+)(?::(\$?[A-Z]{1,2}\$?\d+))?(?![\w(])/gi)) { const [r0, c0] = spot(m[1]), [r1, c1] = spot(m[2] ?? m[1]); for (let r = Math.min(r0, r1); r <= Math.min(high, Math.max(r0, r1)); r++) for (let c = Math.min(c0, c1); c <= Math.min(wide, Math.max(c0, c1)); c++) s.add(`${r}:${c}`); } return s; }, [asked, high, wide]);
  return (
    <div className="field pap" style={{ gap: 12 }}>
      <textarea ref={field} className="textarea mono" rows={2} spellCheck={false} autoCapitalize="off" aria-label={t('sm.formula')} placeholder="=SUM(C2:C6)" value={formula} onChange={(e) => setFormula(e.target.value.replace(/[\u201c\u201d]/g, '"'))} />
      <div className={`pap-answer${wrong ? ' is-wrong' : ''}`} role="status" aria-label={t('sm.comes-to')}><b>{said || (got === null ? '' : '""')}</b><span>{wrong ? t(wrong) : kind ? t(kind) : t('sm.type-formula')}{typeof got === 'number' && !wrong && Math.abs(got) >= 1000 ? ` (${got.toLocaleString(intlLocale, { maximumFractionDigits: 10 })})` : ''}</span></div>
      <div className="pap-picks" role="group" aria-label={t('sm.examples')}>{TRY.map(([name, f]) => <button key={name} type="button" className={`btn-ghost btn-sm${own === f ? ' btn-ye' : ''}`} aria-pressed={own === f} onClick={() => { setFormula(f); }}>{name}</button>)}</div>
      <div ref={table} className="pap-try" tabIndex={-1}><table><thead><tr><th aria-hidden />{Array.from({ length: wide }, (_, c) => <th key={c} scope="col">{colName(c)}</th>)}</tr></thead><tbody>{cells.map((row, r) => <tr key={r}><th scope="row">{r + 1}</th>{row.map((k, c) => { const at = `${r}:${c}`, seen = on !== at && k.t.startsWith('=') ? told(value(k.t, [], cells, `${colName(c)}${r + 1}`, true)) : k.t; return <td key={c} className={lit.has(at) ? 'is-lit' : undefined}><input data-at={at} aria-label={`${colName(c)}${r + 1}`} value={seen} onFocus={() => setOn(at)} onBlur={() => setOn(null)} onChange={(e) => put(r, c, [[e.target.value]])}
        onPaste={(e) => { const s = e.clipboardData.getData('text/plain'); if (/[\t\n]/.test(s.trimEnd())) { e.preventDefault(); put(r, c, pasted(s)); } }}
        onKeyDown={(e) => { if (e.nativeEvent.isComposing) return; if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); move(r + 1, c); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(r - 1, c); } }} /></td>; })}</tr>)}</tbody></table></div>
      <div className="row">
        <button type="button" className="btn" disabled={!own} onClick={() => void navigator.clipboard.writeText(asked)}><Copy size={15} /> {t('sm.copy-formula')}</button>
        {said && !wrong && <button type="button" className="btn-ghost" onClick={() => void navigator.clipboard.writeText(said)}><Copy size={15} /> {t('sm.copy-answer')}</button>}
        <button type="button" className="btn-ghost" onClick={() => setGrid([])}>{t('sm.empty-table')}</button>
        {grid !== FIRST && <button type="button" className="btn-ghost" onClick={() => setGrid(FIRST)}><RotateCcw size={15} /> {t('sm.example-table')}</button>}
      </div>
      <p style={{ margin: 0, fontSize: 13, opacity: .65 }}>{t('sm.paste-table')}</p>
    </div>
  );
};
